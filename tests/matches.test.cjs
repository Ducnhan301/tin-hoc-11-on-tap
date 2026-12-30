// Kiểm tra ngoại tuyến. Không kết nối Supabase, không thực thi SQL.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const round = require('../matches/round.js');
const weekly = require('../weekly/core.js');
const roster = require('../weekly/roster.js');
const read = file => readFileSync(join(__dirname,'..',file),'utf8');
const { exams, key } = require('../scripts/exam-keys.cjs')(read('index.html'),read);
const sql = read('supabase/matches.sql');
const bank = new Map([...sql.matchAll(/when '([^']+)' then \$bank\$(.*?)\$bank\$/g)]
  .map(([,id,raw])=>[id,JSON.parse(raw)]));

test('Link chỉ có mã trận, không lưu mã đăng nhập, bộ câu hay điểm', () => {
  const id = '31010000-1234-4000-9000-000000000001';
  const base = 'https://example.org/quiz/index.html?code=test&score=2000#thach=v1.1.2';
  assert.equal(round.url(base,id),'https://example.org/quiz/?match='+id);
  for (const invalid of [null,'',12,'#thach=v1',id+'.100',id+'&score=100',id.slice(0,-1)]) {
    assert.throws(()=>round.url(base,invalid));
  }
});

test('Mỗi đề giữ thứ tự câu, đáp án và phiên bản phương án. Tự luận vẫn có trong đề ôn', async () => {
  assert.equal(exams.length,27);
  let counted=0, essays=0;
  for (const e of exams) {
    const list = round.automatic(e);
    const record = bank.get(e.id);
    assert.equal(weekly.names[record.subject],e.subject);
    assert.equal(await round.version(list),record.version);
    assert.deepEqual(Array.from(list,q=>[q.id,key(q)]),record.keys);
    counted += list.length;
    essays += e.questions.filter(q=>q.type==='essay').length;
  }
  assert.equal(counted,876);
  assert.equal(essays,39);
  const list = round.automatic(exams[0]);
  const copy = structuredClone(list);
  copy[0].options.reverse();
  assert.notEqual(await round.version(copy),await round.version(list));
});

test('Trận từ lượt tuần đọc đúng phiên bản ngân hàng của cả 9 môn', async () => {
  const byId = new Map(exams.flatMap(e=>e.questions.map(q=>[q.id,q])));
  for (const [subject,ids] of Object.entries(roster)) {
    const list = ids.map(id=>byId.get(id));
    assert.equal(await round.version(list),bank.get('weekly/'+subject).version);
    assert(list.every(q=>q && q.type!=='essay'));
  }
  for (const subject of ['lich-su','tieng-anh']) {
    const list = weekly.pool(subject,'2027-01-04',roster).map(id=>byId.get(id));
    assert.equal(await round.version(list),bank.get('weekly/'+subject+'-v2').version);
    assert(list.every(q=>q && q.type!=='essay'));
  }
});

test('Ảnh Open Graph là PNG thật, đúng 1200 × 630', () => {
  const html = read('index.html');
  const png = readFileSync(join(__dirname,'../matches/thach-dau.png'));
  assert.equal(png.toString('ascii',1,4),'PNG');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,630]);
  assert.match(html,/property="og:image" content="https:\/\/ducnhan301\.github\.io\/tin-hoc-11-on-tap\/matches\/thach-dau\.png"/);
});
