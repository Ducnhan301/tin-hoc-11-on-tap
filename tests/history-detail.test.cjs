const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const read = path => readFileSync(join(__dirname,'..',path),'utf8');
const html = read('index.html');
const {exams} = require('../scripts/exam-keys.cjs')(html,read);
const part = (from,to) => html.slice(html.indexOf(from),html.indexOf(to,html.indexOf(from)));
const review = runInNewContext([
  part('function countQuestionTypes(', 'function formatExamDate('),
  part('function latestExamDate(', 'function examCountText('),
  part('function randomCounts(', 'function addExamCard('),
  part('function sessionQuestion(', 'function startSession('),
  part('const attemptReview =','// Chỉ hai giá trị công khai'),
  '({ ...attemptReview, sessionQuestion, createRandomExam })'
].join('\n'),{examSets:exams,TextEncoder,TYPES:['mcq','tf','short','essay'],shuffle:xs=>[...xs].reverse()});

function sample(exam) {
  const results = [...exam.questions].reverse().map((q,i)=>{
    const choice = {mcq:i%4,tf:[true,false,false,true],short:'2,50',essay:i%2===1}[q.type];
    return {question:review.sessionQuestion(q,true),type:q.type,choice,correct:i%3!==0,timedOut:false,notes:'PRIVATE'};
  });
  const row = {subject:exam.subject,semester:exam.semester,exam_id:exam.id,section:'all',
    total_count:results.length,correct_count:results.filter(r=>r.correct).length};
  const answers = JSON.parse(JSON.stringify(review.pack(results)));
  return {results,row,answers};
}
test('Lịch sử có đủ mã câu, lựa chọn và thứ tự phương án của mọi đề, cả ngẫu nhiên',()=>{
  const random = [...new Set(exams.map(e=>e.subject))].map(subject=>
    review.createRandomExam(exams.filter(e=>e.subject===subject)));
  for(const exam of [...exams,...random]) {
    const {results,row,answers} = sample(exam);
    assert.ok(answers);
    assert.doesNotMatch(JSON.stringify(answers),/PRIVATE|"(answer|prompt|solution|notes|review)":/);
    const before = r=>[r.question.id,r.choice,r.correct,r.question.options?.map(o=>o.index)];
    const restored = review.unpack(row,answers);
    assert.deepEqual(JSON.stringify(restored.map(before)),JSON.stringify(results.map(before)));
    for(const item of answers.items) if(item.type==='essay') assert.ok(['Đã nhớ','Cần ôn lại'].includes(item.choice));
  }
});
test('Đổi phiên bản một đề nguồn, mã câu trùng hoặc thứ tự sai thì không ghép lịch sử',()=>{
  const random = review.createRandomExam(exams.filter(e=>e.subject==='Toán'));
  const {row,answers} = sample(random);
  const first = answers.items.find(i=>i.type==='mcq');
  const order = first.order;
  first.order = [0,0,1,2];
  assert.throws(()=>review.unpack(row,answers),/invalid_history/);
  first.order = order;
  const original = answers.items[0];
  answers.items[0] = answers.items[1];
  assert.throws(()=>review.unpack(row,answers),/invalid_history/);
  answers.items[0] = original;
  answers.versions[Object.keys(answers.versions)[0]] = '2001-01-01';
  assert.throws(()=>review.unpack(row,answers),/exam_changed/);
});
test('Hết giờ ở câu đúng/sai vẫn giữ cả bốn vị trí. Quá 64 KiB vẫn cho lưu điểm',()=>{
  const exam = exams.find(e=>e.subject==='Tin học');
  const {row,answers} = sample(exam);
  const item = answers.items.find(q=>q.type==='tf');
  if(item.correct) row.correct_count--;
  Object.assign(item,{choice:[false,null,true,null],timedOut:true,correct:false});
  const result = review.unpack(row,answers).find(q=>q.type==='tf');
  assert.deepEqual(result.choice,item.choice);
  const {results} = sample(exams.find(e=>e.subject==='Vật lý'));
  results.find(r=>r.type==='short').choice = '1'.repeat(65536);
  assert.equal(review.pack(results),null);
});
test('Danh sách không tải answers, truy vấn chi tiết giới hạn bằng cả hai mã',()=>{
  const list=part('async function loadAttempts(', "$('moreAttempts').addEventListener");
  assert.doesNotMatch(list,/answers|select\('\*'/);
  const detail=part('async function viewAttempt(', 'function renderAttempt(');
  assert.match(detail,/\.select\('answers'\)\s*\.eq\('user_id',owner.id\)\.eq\('attempt_id',row.attempt_id\)/);
  const sql=read('supabase/history-detail.sql');
  assert.match(sql,/octet_length\(answers::text\) <= 65536/);
  assert.doesNotMatch(sql,/create table|disable trigger|disable row level security|grant update|drop policy/i);
});
