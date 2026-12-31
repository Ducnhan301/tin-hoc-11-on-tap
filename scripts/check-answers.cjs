// Đối chiếu ngoại tuyến. Chỉ chạy mã nguồn của chính web. Khóa tham chiếu là JSON thuần.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');

function findExam(id) {
  const {exams,key} = require('./exam-keys.cjs')(read('index.html'),read);
  const matches = exams.filter(exam => exam.id === id);
  if (matches.length !== 1 || !matches[0].questions.length) throw Error('Không tìm thấy đúng một đề có câu hỏi. Kiểm tra mã đề.');
  const seen = new Set();
  for (const e of exams) for (const q of e.questions) {
    if (!q.id || seen.has(q.id)) throw Error('Mã câu trống hoặc trùng trong kho đề.');
    seen.add(q.id);
  }
  for (const q of matches[0].questions) if (q.type !== 'essay') key(q);
  return matches[0];
}
function template(exam) {
  return {examId:exam.id,questions:exam.questions.map(({id,type,alternatives}) => ({
    id,type,answer:'',...(alternatives?.length ? {alternatives:alternatives.map(()=> '')} : {})
  }))};
}
function text(value) {
  if (typeof value !== 'string' && typeof value !== 'number') throw Error('cần đáp án dạng chữ hoặc số');
  const normalized = String(value).normalize('NFC').trim().replace(/\s+/gu,' ');
  if (!normalized) throw Error('đáp án còn trống');
  return normalized;
}
function choice(value) {
  const letters=text(value).toUpperCase().split(/\s*\/\s*/);
  if (!letters.every(letter=>/^[A-D]$/.test(letter)) || new Set(letters).size!==letters.length)
    throw Error('cần A đến D, phân cách các đáp án được chấp nhận bằng /');
  return letters.sort().join('/');
}
function expected(q) {
  if (q.type==='mcq') return choice([q.answer].flat().map(index=>'ABCD'[index]).join('/'));
  if (q.type==='tf') return q.statements.map(s=>s.correct?'Đ':'S').join('');
  if (q.type==='short') return text(q.answer);
  if (q.type==='essay') {
    const parts=q.answerParts?.map(p=>typeof p==='string'?p:text(p.blank)).join('');
    return text(parts||q.notes||q.review);
  }
  throw Error('dạng câu chưa hỗ trợ');
}
function compare(exam,reference) {
  const issues=[];
  if (reference?.examId!==exam.id || !Array.isArray(reference?.questions)) return ['Sai mã đề hoặc thiếu danh sách câu.'];
  const source=reference.questions, seen=new Set();
  if (source.length!==exam.questions.length) issues.push('Số câu trong khóa '+source.length+' khác số câu trên web '+exam.questions.length+'.');
  for (const [i,q] of exam.questions.entries()) {
    const row=source[i];
    try {
      if (!row || row.id!==q.id || row.type!==q.type || seen.has(row.id)) throw Error('thiếu, trùng, sai thứ tự, mã hoặc dạng câu');
      seen.add(row.id);
      let answer=text(row.answer);
      if (q.type==='mcq') answer=choice(answer);
      if (q.type==='tf') {
        answer=answer.toUpperCase().replace(/\s/g,'');
        if (!/^[ĐS]{4}$/.test(answer)) throw Error('cần đủ bốn ý Đ hoặc S');
      }
      if (answer!==expected(q)) throw Error('đáp án khác bản gốc');
      const alternatives=row.alternatives===undefined?[]:row.alternatives;
      if (!Array.isArray(alternatives) ||
          JSON.stringify(alternatives.map(text).sort())!==JSON.stringify(Array.from(q.alternatives||[],text).sort()))
        throw Error('các đáp án thay thế không khớp');
    } catch (error) { issues.push('Câu '+(i+1)+' ('+q.id+') — '+error.message+'.'); }
  }
  return issues;
}
if (require.main===module) {
  try {
    const [id,source,...extra]=process.argv.slice(2);
    if (!id||!source||extra.length) throw Error('Dùng node scripts/check-answers.cjs <mã-đề> <--template | tệp.json>');
    const exam=findExam(id);
    if (source==='--template') console.log(JSON.stringify(template(exam),null,2));
    else {
      const raw=fs.readFileSync(source,'utf8').replace(/^\uFEFF/,'');
      let reference;
      try { reference=JSON.parse(raw); } catch { throw Error('Khóa đối chiếu phải là JSON hợp lệ.'); }
      const issues=compare(exam,reference);
      if (issues.length) throw Error(issues.join('\n'));
      console.log(id+' — khớp '+exam.questions.length+'/'+exam.questions.length+' câu với khóa đối chiếu.');
    }
  } catch (error) { console.error(error.message); process.exitCode=1; }
}
module.exports={compare,findExam,template};
