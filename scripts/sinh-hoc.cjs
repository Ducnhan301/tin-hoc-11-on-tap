// Sinh học HK1 bổ sung vào V1. Tạo tệp cho SQL Editor, không kết nối Supabase:
// node scripts/sinh-hoc.cjs > Sinh-hoc-HK1.sql
// Cố định khóa và thứ tự như các môn hiện có để kiểm tra độc lập với data/.
const version = '12eae2e205e2a155fe30c3d5e6ebb53f4053e5e1d02c3566ce0116a505899329';
const answers = `
m2 m3 m0 m0 m1 m2 m2 m2 m1 m1
m0 m0 m0 m0 m2 m3 m1 m2 m0 m2
m0 m0 m0 m3 m0 m2 m3 m1 m1 m1
m2 m2 m0 m2 m1 m3 m1 m1 m0 m1
m1 m3 m3 m1 m1 m1 m2 m3 m1 m1
m1 m0 m2 m0 m0 m2 m1 m3 m3 m0
t1111 t1101 t1111 t1111 t1001 s4/1 s2/1 s2/1 s123/1 s4/1
s3/1 s1234/1 s4/1 s3/1 s1/1 s3/1 s1/1 s2/1 s2/1 s1/1
s4/1 s3/1 s1/1 s1/1 s1234/1 s2/1 s2/1 s3/1 s1/1 s4132/1
s2/1 s234/1 s4/1 s3/1 s3/1 s4/1 s135/1 s14/1 s124/1 s3/25
s27/100 s30/1 s31/100 s7/50
`.trim().split(/\s+/);
const keys = answers.map((key, i) => ['sinh-hoc-hk1-01-' + String(i + 1).padStart(3, '0'), key]);
const record = { subject: 'sinh-hoc', version };
const rows = [];
for (let i = 0; i < keys.length; i += 4) {
  rows.push('      ' + keys.slice(i, i + 4).map(pair => JSON.stringify(pair)).join(', '));
}

// Chỉ thêm nhánh CASE vào các hàm đã cài. Giữ các môn khác và quyền hiện có.
const patches = [
  ['quiz_private.weekly_bank_v1(text)', '    -- END V1 KEYS', "when 'sinh-hoc' then",
    "    when 'sinh-hoc' then $keys$[\n" + rows.join(',\n') + '\n    ]$keys$::jsonb'],
  ['quiz_duels.bank_v1(text)', "    when 'weekly/toan' then", "when 'sinh-hoc-hk1-01' then",
    "    when 'sinh-hoc-hk1-01' then $bank$" + JSON.stringify({ ...record, keys }) + '$bank$::jsonb'],
  ['quiz_duels.bank_v1(text)', '    -- END MATCH V1', "when 'weekly/sinh-hoc' then",
    "    when 'weekly/sinh-hoc' then $bank$" + JSON.stringify(record) + '$bank$::jsonb'],
  ['quiz_private.valid_attempt(public.quiz_attempts)', "    when a.subject = 'Tin học' and", "a.subject = 'Sinh học'",
    "    when a.subject = 'Sinh học' and a.exam_id in ('sinh-hoc-hk1-01','sinh-hoc-hk1-01-random') then array[60,5,39,0]"]
];

// Ghép cùng phần bổ sung khi đối chiếu các bản SQL gốc của bảy môn.
module.exports = function withBiology(sql) {
  for (const [, marker, , addition] of patches) {
    if (!sql.includes(addition)) sql = sql.replace(marker, () => addition + '\n' + marker);
  }
  return sql;
};

if (require.main === module) {
  const values = patches.map(row => '(' + row.map(value => '$bio$' + value + '$bio$').join(', ') + ')');
  console.log(`-- Ôn tập 11 · Sinh học HK1 · Chạy sau weekly.sql và matches.sql.
-- Cập nhật danh mục kiểm tra điểm nếu dự án đã cài fix-leaderboard.sql.
-- Không ghi lượt chơi, không sửa cách chấm, có thể chạy lại.
begin;
set local search_path = pg_catalog;
do $install$
declare
  item record;
  target regprocedure;
  definition text;
begin
  for item in select * from (values
    ${values.join(',\n    ')}
  ) as additions(signature, marker, label, fragment)
  loop
    target := to_regprocedure(item.signature);
    if target is null then
      if item.signature = 'quiz_private.valid_attempt(public.quiz_attempts)' then continue; end if;
      raise exception 'Chưa cài hàm %', item.signature;
    end if;
    definition := pg_get_functiondef(target);
    if strpos(definition, item.fragment) > 0 then continue; end if;
    if strpos(definition, item.label) > 0 or
       cardinality(string_to_array(definition, item.marker)) <> 2 then
      raise exception 'Hàm % khác phiên bản dự kiến. Đã dừng để bảo toàn dữ liệu.', item.signature;
    end if;
    execute replace(definition, item.marker, item.fragment || chr(10) || item.marker);
  end loop;
  if jsonb_array_length(quiz_private.weekly_bank_v1('sinh-hoc')) is distinct from 104
     or quiz_duels.bank_v1('sinh-hoc-hk1-01')->'keys' is distinct from quiz_private.weekly_bank_v1('sinh-hoc')
     or quiz_duels.bank_v1('weekly/sinh-hoc')->>'version' is distinct from '${version}'
     or quiz_duels.bank_v1('sinh-hoc-hk1-01')->>'version' is distinct from '${version}' then
    raise exception 'Chưa đồng bộ đủ 104 câu Sinh học';
  end if;
end;
$install$;
commit;
select 'Sinh học HK1' as mon,
  jsonb_array_length(quiz_private.weekly_bank_v1('sinh-hoc')) as so_cau,
  jsonb_array_length(quiz_duels.bank_v1('sinh-hoc-hk1-01')->'keys') as thach_dau;`);
}
