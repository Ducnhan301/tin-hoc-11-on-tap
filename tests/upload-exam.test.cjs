// Local checks only. Never execute migrations or connect to a user database here.
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
let parseQuestion,splitQuestions,readWord;
before(async()=>{({parseQuestion,splitQuestions,readWord}=await import('../exam/word-reader.js'));});
const sample='Câu 1. Chọn số chẵn\nA. 1\n*B. 2\nC. 3\nD. 5\nGiải thích: 2 chia hết cho 2.';
test('Word · tách đúng câu và khóa của cả ba dạng',()=>{
  const groups=splitQuestions(sample+'\r\nCâu 2. Xét các ý\n a) [Đ] một\n b) [S] hai\n c) [Đ] ba\n d) [S] bốn\nCâu 3. Giá trị?\nĐáp án: 2,5');
  const results=groups.map(parseQuestion).map(x=>x.item);
  assert.deepEqual(results.map(q=>q.correct),['1','1010',['2,5']]);
  assert.deepEqual(results[0].options,['1','2','3','5']);
  assert.deepEqual(results[1].statements,['một','hai','ba','bốn']);
  assert.equal(results[0].solution,'2 chia hết cho 2.');
});
test('Word · không suy ra đáp án, không bỏ dòng thừa, không tự sửa số câu',()=>{
  for(const malformed of [sample.replace('*',''),sample.replace('C.','*C.'),sample.replace('B.','A.'),
    sample.replace('D. 5',''),sample.replace('1. Chọn','2. Chọn'),sample+'\nLời giải bị thừa',
    'Câu 1. A\na) [Đ] 1\nb) [S] 2\nc) 3\nd) [Đ] 4','Câu 1. Câu hỏi\nĐáp án: 1\nĐáp án: 2',
    'Câu 1. Câu hỏi\nĐáp án: 3/0','Câu 1. Câu hỏi\nĐáp án: ']){
    assert.ok(parseQuestion(malformed,0).error,malformed);
  }
  const blocks=splitQuestions('Tiêu đề chưa định dạng\n'+sample);
  assert.equal(blocks.length,1);
  assert.ok(parseQuestion(blocks[0],0).error);
  assert.equal(parseQuestion('Câu 1. Giá trị?\nĐáp án: -3/5',0).item.correct[0],'-3/5');
});
test('Word · từ chối tệp giả, sai đuôi, quá 2 MB và câu 201',async()=>{
  await assert.rejects(readWord({name:'sai.doc',size:15}),/\.docx/);
  await assert.rejects(readWord({name:'sai.docx',size:2*1024*1024+1}),/2 MB/);
  const fake=new Blob(['not Word']);fake.name='sai.docx';
  await assert.rejects(readWord(fake),/không phải/);
  const text=Array.from({length:200},(_,i)=>'Câu '+(i+1)+'. Số?\nĐáp án: 1').join('\n');
  assert.equal(splitQuestions(text).length,200);
  assert.throws(()=>splitQuestions(text+'\nCâu 201. Số?'),/200/);
});
test('Word · khóa phiên bản, hiển thị văn bản thuần, tệp mẫu được đưa vào gói web',()=>{
  assert.match(read('exam/word-reader.js'),/vendor\/zipjs-2\.30\.0/);
  assert.ok(fs.existsSync(path.resolve(__dirname,'../vendor/zipjs-2.30.0/LICENSE')));
  assert.equal(read('exam/de-mau.docx').slice(0,2),'PK');
  assert.match(read('.github/workflows/deploy-pages.yml'),/cp exam\/\{upload.js,word-reader.js,upload.css,de-mau.docx\}/);
  assert.match(read('exam/exam.js'),/q\.plain===true\?displayWord\(text\):rich\(text\)/);
  assert.doesNotMatch(read('exam/word-reader.js'),/innerHTML|fetch\(|localStorage|XMLHttpRequest/);
});
test('Word · rà cấu trúc riêng tư, giới hạn và hàm chấm trong SQL bằng văn bản',()=>{
  const sql=read('supabase/upload-exam.sql');
  for(const str of ['enable row level security','unique (owner_id,slot)','slot between 1 and 20',
    'jsonb_array_length(questions) between 1 and 200',"auth.jwt()->>'is_anonymous'",
    'where w.owner_id=who and w.id=',"quiz_exam.grade(snapshot,submitted)",
    "'plain',true",'paper.questions,paper.answers,false','delete from quiz_exam.word_papers w where w.id=paper.id and w.owner_id=who',
    'revoke all on quiz_exam.word_papers from public,anon,authenticated',
    'grant execute on function public.quiz_word_exam(text,jsonb) to authenticated']) assert.ok(sql.includes(str),str);
  assert.doesNotMatch(sql,/create or replace function quiz_exam\.(grade|handle)\(|delete from quiz_exam\.(bank|runs|links)|grant .* on quiz_exam.word_papers/i);
});
