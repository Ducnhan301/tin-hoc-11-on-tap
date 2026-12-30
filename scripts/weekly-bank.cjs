// node scripts/weekly-bank.cjs chỉ đối chiếu tệp, không kết nối cơ sở dữ liệu.
// Không tái tạo v1 khi có thêm đề. Muốn đổi ngân hàng, tạo phiên bản mới cho liên kết mới.
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { names } = require('../weekly/core.js');
const path = file => join(__dirname, '..', file);
const read = file => readFileSync(path(file), 'utf8');
const html = read('index.html');
const { exams, key } = require('./exam-keys.cjs')(html,read);
const init = process.argv[2] === '--init';
const frozen = init ? null : require('../weekly/roster.js');
const registry = [], keys = [];
for (const [id, name] of Object.entries(names)) {
  const pool = exams.filter(e => e.subject === name && e.semester === 1)
    .flatMap(e => e.questions).filter(q => q.type !== 'essay');
  const index = new Map(pool.map(q => [q.id, q]));
  assert.equal(index.size, pool.length);
  const seen = new Set();
  const ids = frozen ? frozen[id] : [...index.keys()].sort().filter(qid => {
    const q = index.get(qid);
    const stem = q.prompt.replace(/^(?:<b>)?(?:Câu|Question)\s*\d+[.:](?:<\/b>)?\s*/i, '');
    const content = JSON.stringify([stem, q.contextBlocks, q.statements?.map(x => x.text), q.options?.slice().sort()]);
    if (seen.has(content)) return false;
    seen.add(content);
    return true;
  });
  assert(ids.length >= 20 && new Set(ids).size === ids.length);
  const rows = ids.map(qid => {
    assert(/^[a-z0-9-]+$/.test(qid) && index.has(qid), qid);
    return [qid, key(index.get(qid))];
  });
  console.log(name, rows.length);
  registry.push(`  '${id}': [\n${group(ids.map(v => JSON.stringify(v)), 6)}\n  ]`);
  keys.push(`    when '${id}' then $keys$[\n${group(rows.map(v => JSON.stringify(v)), 4)}\n    ]$keys$::jsonb`);
}
function group(items, count) {
  return items.reduce((s, item, i) => s + (i ? ',' : '') + (i % count ? ' ' : (i ? '\n' : '') + '      ') + item, '');
}
const js = `// V1 · Mã câu cố định, chỉ đọc nội dung từ data/*.js. Xem scripts/weekly-bank.cjs.
const WeeklyRoster = {
${registry.join(',\n')}
};
if (typeof module !== 'undefined') module.exports = WeeklyRoster;
`;
const sql = read('supabase/weekly.sql');
const start = '    -- BEGIN V1 KEYS\n', end = '    -- END V1 KEYS';
assert(sql.includes(start) && sql.includes(end));
const updated = sql.slice(0, sql.indexOf(start) + start.length) + keys.join('\n') + '\n' + sql.slice(sql.indexOf(end));
const history = exams.find(e=>e.id==='lich-su-hk1-04').questions.filter(q=>q.type!=='essay');
const extra = JSON.parse(sql.match(/\$cd4\$(.*?)\$cd4\$/)[1]);
assert.deepEqual(extra,Array.from(history,q=>[q.id,key(q)]));
const pool=require('../weekly/core.js').pool('lich-su','2027-01-04',frozen);
assert.deepEqual(pool,frozen['lich-su'].concat(extra.map(([id])=>id)));
assert.equal(new Set(pool).size,90);
console.log('Lịch sử từ 04/01/2027',pool.length);
const english = exams.find(e=>e.id==='tieng-anh-hk1-02').questions.filter(q=>q.type!=='essay');
const extraTa = JSON.parse(sql.match(/\$ta2\$(.*?)\$ta2\$/)[1]);
assert.deepEqual(extraTa,Array.from(english,q=>[q.id,key(q)]));
const taPool=require('../weekly/core.js').pool('tieng-anh','2027-01-04',frozen);
assert.deepEqual(taPool,frozen['tieng-anh'].concat(extraTa.map(([id])=>id)));
assert.equal(new Set(taPool).size,63);
console.log('Tiếng Anh từ 04/01/2027',taPool.length);
if (init) {
  assert(!sql.includes('$keys$'), 'V1 đã đóng băng');
  writeFileSync(path('weekly/roster.js'), js);
  writeFileSync(path('supabase/weekly.sql'), updated);
} else {
  assert.equal(js, read('weekly/roster.js'));
  assert.equal(updated, sql, 'Khóa đáp án SQL không khớp dữ liệu');
}
