// node scripts/weekly-bank.cjs chỉ đối chiếu tệp, không kết nối cơ sở dữ liệu.
// Không tái tạo v1 khi có thêm đề. Muốn đổi ngân hàng, tạo phiên bản mới cho liên kết mới.
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { names } = require('../weekly/core.js');
const path = file => join(__dirname, '..', file);
const read = file => readFileSync(path(file), 'utf8');
const html = read('index.html');
const ctx = vm.createContext({ window: {} });
for (const [, file] of html.matchAll(/<script src="(data\/[\w-]+\.js)"><\/script>/g)) {
  vm.runInContext(read(file), ctx);
}
const normalize = vm.runInContext('(' + html.slice(html.indexOf('function normalizeNumber('),
  html.indexOf('function shortAnswerHTML(')).trim() + ')', ctx);
function key(q) {
  if (q.type === 'tf') {
    assert.equal(q.statements.length, 4);
    assert(q.statements.every(v => typeof v.correct === 'boolean'));
    return 't' + q.statements.map(v => Number(v.correct)).join('');
  }
  if (q.type === 'short') {
    const answer = normalize(q.answer, q);
    assert(answer && answer.length <= 128);
    return 's' + answer;
  }
  assert.equal(q.type, 'mcq');
  const indices = [q.answer].flat();
  assert(indices.length && q.options.length === 4 && indices.every(v => [0, 1, 2, 3].includes(v)));
  return 'm' + indices.join('');
}
const init = process.argv[2] === '--init';
const frozen = init ? null : require('../weekly/roster.js');
const registry = [], keys = [];
for (const [id, name] of Object.entries(names)) {
  const pool = ctx.window.examData.filter(e => e.subject === name && e.semester === 1)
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
if (init) {
  assert(!sql.includes('$keys$'), 'V1 đã đóng băng');
  writeFileSync(path('weekly/roster.js'), js);
  writeFileSync(path('supabase/weekly.sql'), updated);
} else {
  assert.equal(js, read('weekly/roster.js'));
  assert.equal(updated, sql, 'Khóa đáp án SQL không khớp dữ liệu');
}
