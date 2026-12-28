// Chỉ đọc tệp cục bộ. Không kết nối Supabase hoặc chạy SQL.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const read = file => readFileSync(join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const html = read('index.html');
const { exams, key } = require('../scripts/exam-keys.cjs')(html, read);
const matches = read('supabase/matches.sql');
const weekly = read('supabase/weekly.sql');
const ranking = read('supabase/fix-leaderboard.sql');
const patch = read('supabase/fix-audit.sql');

test('Sinh học được cài trực tiếp cho lượt thường, ngẫu nhiên, tuần và thách đấu', () => {
  const bio = exams.find(e => e.id === 'sinh-hoc-hk1-01');
  const counts = ['mcq','tf','short','essay'].map(t => bio.questions.filter(q => q.type === t).length);
  assert.deepEqual(counts, [60,5,39,0]);
  assert.ok(ranking.includes("when a.subject = 'Sinh học' and a.exam_id in ('sinh-hoc-hk1-01','sinh-hoc-hk1-01-random') then array[" + counts + "]"));
  const keys = Array.from(bio.questions, q => [q.id,key(q)]);
  assert.deepEqual(JSON.parse(weekly.match(/when 'sinh-hoc' then \$keys\$(.*?)\$keys\$/s)[1]), keys);
  const duel = JSON.parse(matches.match(/when 'sinh-hoc-hk1-01' then \$bank\$(.*?)\$bank\$/)[1]);
  const shared = JSON.parse(matches.match(/when 'weekly\/sinh-hoc' then \$bank\$(.*?)\$bank\$/)[1]);
  assert.deepEqual(duel.keys, keys);
  assert.deepEqual(shared, { subject: 'sinh-hoc', version: duel.version });
});

test('Nâng cấp V1 dùng cùng hàm, giới hạn, chính sách và quyền như cài mới', () => {
  const functions = [
    [ranking, 'quiz_private.valid_attempt'], [weekly, 'quiz_private.weekly_bank_v1'],
    [matches, 'quiz_duels.bank_v1'], [matches, 'quiz_duels.preview'], [matches, 'quiz_duels.play']
  ];
  for (const [file, name] of functions) {
    const start = file.indexOf('create or replace function ' + name + '(');
    const revoke = file.indexOf('revoke all on function ' + name + '(', start);
    const end = file.indexOf('\n\n', revoke);
    assert.ok(start >= 0 && revoke > start && end > revoke);
    assert.ok(patch.includes(file.slice(start, end)), name);
  }
  assert.doesNotMatch(patch, /\b(?:delete from|truncate|drop table)\b/i);
  const schema = read('supabase/schema.sql');
  for (const [file,first,last] of [
    [schema,'drop policy if exists quiz_profiles_permanent','-- Chỉ công bố'],
    [ranking,'create or replace function quiz_private.guard_attempt','commit;'],
    [weekly,'create or replace function quiz_private.weekly_start','create or replace function public.quiz_weekly_start']
  ]) {
    const start = file.indexOf(first), end = file.indexOf(last, start);
    assert.ok(start >= 0 && end > start && patch.includes(file.slice(start,end).trim()), first);
  }
});

test('Rà văn bản SQL về phiên ẩn danh, khóa theo người và lượt gửi lại', () => {
  const schema = read('supabase/schema.sql');
  for (const file of [schema, patch]) {
    assert.equal(file.match(/as restrictive for all to authenticated\s+using \(\(select auth.jwt\(\)->>'is_anonymous'\) = 'false'\)\s+with check \(\(select auth.jwt\(\)->>'is_anonymous'\) = 'false'\)/g).length, 2);
  }
  for (const file of [schema, ranking, patch]) {
    assert.match(file, /where \(select auth.uid\(\)\) is not null\s+and \(select auth.jwt\(\)->>'is_anonymous'\) = 'false'/);
  }
  assert.equal(weekly.match(/if uid is null or \(auth.jwt\(\)->>'is_anonymous'\) is distinct from 'false'/g).length, 3);
  assert.equal(matches.match(/\(auth.jwt\(\)->>'is_anonymous'\) is distinct from 'false'/g).length, 2);
  assert.match(ranking, /auth.uid\(\) is distinct from new.user_id\s+or \(auth.jwt\(\)->>'is_anonymous'\) is distinct from 'false'/);
  assert.match(ranking, /pg_advisory_xact_lock\(hashtextextended\('quiz_attempts:' \|\| new.user_id::text, 0\)\);\s+new.completed_at := clock_timestamp\(\);/);
  assert.match(ranking, /a.user_id = new.user_id and a.completed_at > new.completed_at - interval '1 minute'\s+and a.completed_at <= new.completed_at\) >= 20/);
  assert.match(ranking, /a.attempt_id = new.attempt_id\) then\s+raise sqlstate 'PT429' using message = 'quiz_attempt_limit'/);
});

test('Rà văn bản SQL V1 về khóa ngoại, lịch sử sau khi xóa tài khoản và giới hạn tạo trận', () => {
  for (const source of [matches,patch]) {
    assert.match(source, /(?:host uuid|foreign key \(host\))\s+references public\.quiz_profiles\(user_id\) on delete set null/);
    assert.match(source, /(?:source_run uuid unique|foreign key \(source_run\))\s+references quiz_private\.weekly_runs\(run_id\) on delete set null/);
    assert.match(source, /(?:player uuid not null|foreign key \(player\))\s+references public\.quiz_profiles\(user_id\) on delete cascade/);
    assert.match(source, /left join public\.quiz_profiles p on p\.user_id=d\.host/);
    assert.match(source, /if not found or m\.host is null or m\.published_at is null then raise exception 'match_unknown'/);
    const reuse = source.indexOf('if found then return quiz_duels.preview(m.id)');
    const quota = source.indexOf("if p_action in ('create','weekly') then");
    const create = source.indexOf('insert into quiz_duels.matches');
    assert.ok(reuse > 0 && reuse < quota && quota < create);
    assert.match(source.slice(quota,create), /interval '1 minute'\)>=6 then raise exception 'match_limit'/);
    assert.equal(source.match(/raise exception 'match_limit'/g).length, 1);
    assert.match(source, /on conflict \(match_id,player\) do nothing/);
  }
});

test('Chỉ bỏ nhãn số ở đầu đề, giữ tham chiếu và nội dung gốc', () => {
  const start = html.indexOf('function displayPrompt(');
  const end = html.indexOf('function questionBody(', start);
  const display = runInNewContext('(' + html.slice(start,end) + ')');
  assert.equal(display({prompt:'Câu 12. Xem Câu 3.'}), 'Xem Câu 3.');
  assert.equal(display({prompt:'<b>Câu 12:</b> <i>X</i>'}), '<i>X</i>');
  assert.equal(display({prompt:'Câu chuyện'}), 'Câu chuyện');
  assert.equal(display({prompt:'<b>Question 3:</b>'}), '');
  assert.equal(display({prompt:'<b>Question 8:</b> Read Question 2.'}), 'Read Question 2.');
  for (const e of exams) for (const q of e.questions) {
    const source = q.prompt;
    assert.doesNotMatch(display(q), /^(?:<b>)?Câu\s+\d+[.:]/iu);
    assert.equal(q.prompt,source);
  }
});

test('SDK Supabase nằm trong vendor giữ LF và khớp mã toàn vẹn trên trang', () => {
  const file = html.match(/loadScript\('\.\/(vendor\/[^']+\.js)'/)[1];
  const bytes = readFileSync(join(__dirname,'..',file));
  assert.match(read('.gitattributes'), /^vendor\/\*\* text eol=lf$/m);
  assert.ok(!bytes.includes('\r\n'));
  const sri = 'sha384-' + createHash('sha384').update(bytes).digest('base64');
  assert.ok(html.includes(sri));
});
