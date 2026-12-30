// Chỉ đọc các đề và tệp SQL. --init chỉ dùng khi tạo mới khối V1 trống.
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { names } = require('../weekly/core.js');
const roster = require('../weekly/roster.js');
const path = file => join(__dirname, '..', file);
const read = file => readFileSync(path(file), 'utf8');
const { exams, key } = require('./exam-keys.cjs')(read('index.html'),read);
const questions = new Map(exams.flatMap(e => e.questions.map(q => [q.id,q])));
const entries = [];
const version = list => createHash('sha256').update(JSON.stringify(list)).digest('hex');
function entry(id, data) {
  assert(/^[a-z0-9/-]+$/.test(id) && data.subject);
  entries.push(`    when '${id}' then $bank$${JSON.stringify(data)}$bank$::jsonb`);
}
let counted = 0;
for (const exam of exams) {
  const subject = Object.keys(names).find(k => names[k] === exam.subject);
  const list = exam.questions.filter(q => q.type !== 'essay');
  assert(list.length && list.length <= 500);
  counted += list.length;
  entry(exam.id,{subject,version:version(list),keys:list.map(q=>[q.id,key(q)])});
}
for (const [subject, ids] of Object.entries(roster)) {
  entry('weekly/' + subject, {subject,version:version(ids.map(id => questions.get(id)))});
}
const expanded = require('../weekly/core.js').pool('lich-su','2027-01-04',roster);
entry('weekly/lich-su-v2', {subject:'lich-su',version:version(expanded.map(id=>questions.get(id)))});
const taExpanded = require('../weekly/core.js').pool('tieng-anh','2027-01-04',roster);
entry('weekly/tieng-anh-v2', {subject:'tieng-anh',version:version(taExpanded.map(id=>questions.get(id)))});
const file = 'supabase/matches.sql', sql = read(file);
const begin = '    -- BEGIN MATCH V1\n', end = '    -- END MATCH V1';
assert(sql.includes(begin) && sql.includes(end));
const updated = sql.slice(0,sql.indexOf(begin)+begin.length) + entries.join('\n') + '\n' + sql.slice(sql.indexOf(end));
if (process.argv[2] === '--init') {
  assert(sql.includes(begin+end), 'V1 đã đóng băng');
  writeFileSync(path(file),updated);
} else assert(updated===sql,'Khóa chấm hoặc nội dung đã thay đổi. Kiểm tra phiên bản trước khi phát hành.');
console.log(exams.length,'đề ·',counted,'câu chấm tự động ·',Object.keys(roster).length,'bộ tuần');
