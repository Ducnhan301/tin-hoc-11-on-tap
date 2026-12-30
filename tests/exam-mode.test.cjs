// Không nối Supabase, không chạy SQL.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {execFileSync} = require('node:child_process');
const {readFileSync,existsSync} = require('node:fs');
const file = f=>join(__dirname,'..',f);
const read = f=>readFileSync(file(f),'utf8');
const bank = JSON.parse(JSON.stringify(require('../scripts/exam-mode.cjs')));
const {exams,key} = require('../scripts/exam-keys.cjs')(read('index.html'),read);
const sql = read('supabase/exam-mode.sql');
test('Kiểm tra · giữ đủ 27 đề, tách lựa chọn khỏi khóa và lời giải',()=>{
  execFileSync(process.execPath,[file('scripts/exam-mode.cjs')]);
  assert.equal(bank.length,27);
  assert.equal(new Set(bank.map(e=>e.subject)).size,9);
  assert.equal(bank.find(e=>e.subject==='Sinh học').questions.length,104);
  assert.equal(bank.flatMap(e=>e.questions).length,876);
  for(const b of bank) {
    const source=exams.find(e=>e.id===b.id).questions.filter(q=>q.type!=='essay');
    assert.equal(b.questions.length,source.length);
    assert.equal(b.answers.length,source.length);
    assert.doesNotMatch(JSON.stringify(b.questions),/"(?:answer|correct|solution|explain|answerHTML|alternatives|review)"\s*:/);
    b.questions.forEach((q,i)=>{
      const original=source[i], a=b.answers[i];
      assert.equal(q.prompt,original.prompt);
      assert.equal(JSON.stringify(q.options),JSON.stringify(original.options));
      assert.equal(JSON.stringify(q.statements),JSON.stringify(original.statements?.map(v=>v.text)));
      assert.equal(a.solution,original.solution||original.explain||undefined);
      if(q.type==='short') assert.deepEqual(a.correct,[original.answer,...(original.alternatives||[])]);
      else assert.equal(a.correct,key(original).slice(1));
      for(const block of q.contextBlocks||[]) if(block.type==='image') assert.ok(existsSync(file(block.src)));
    });
  }
});
test('Kiểm tra · trang thi chỉ tải ứng dụng riêng và SDK, không tải đề ôn hay Acrux',()=>{
  const html=read('exam/index.html');
  const sources=[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(sources,['theme.js','../vendor/supabase-js-2.121.0/supabase.js','exam.js']);
  assert.doesNotMatch(read('exam/exam.js'),/data\/.*\.js|service_role|\.from\(['"]quiz_attempts/);
  assert.match(read('.github/workflows/deploy-pages.yml'),/cp exam\/\{index.html,exam.css,exam.js,theme.js\}/);
});
test('Kiểm tra · rà cấu trúc tĩnh RLS, một lượt, khóa chỗ và thời điểm mở lời giải',()=>{
  for(const table of ['bank','links','runs']) assert.ok(sql.includes('alter table quiz_exam.'+table+' enable row level security'));
  assert.ok(sql.includes('primary key(link,candidate)'));
  assert.ok(sql.includes('revoke all on all tables in schema quiz_exam from public,anon,authenticated'));
  assert.ok(sql.includes('select * into l from quiz_exam.links where id=(p_input->>\'id\')::uuid for update'));
  assert.ok(sql.includes("interval '72 hours'"));
  assert.ok(sql.includes('if used>=l.capacity'));
  assert.ok(sql.includes('cardinality(r.departures)>=4'));
  const handler=sql.split('function quiz_exam.handle(p_action')[1].split('$fn$;')[0];
  assert.equal(handler.match(/b\.answers/g).length,1);
  assert.match(handler,/if closed and \(owner or r.link is not null\) then\s+result:=result\|\|jsonb_build_object\('questions',b.questions,'review',b.answers\)/);
  assert.ok(!handler.includes('p_input->>\'score\''));
});
test('Kiểm tra · ví dụ tính điểm độc lập và đối chiếu hằng số SQL',()=>{
  const tf=[0,10,25,50,100];
  function sample(subject,correctTF) {
    // 1 TN đúng + 1 đúng/sai + 1 câu ngắn bỏ trống.
    return Math.round(1000*(25+tf[correctTF])/(25+100+(subject==='Toán'?50:25)))/100;
  }
  assert.deepEqual(tf.map((_,i)=>sample('Tin học',i)),[1.67,2.33,3.33,5,8.33]);
  assert.deepEqual(tf.map((_,i)=>sample('Toán',i)),[1.43,2,2.86,4.29,7.14]);
  assert.ok(sql.includes('array[0,10,25,50,100]'));
  assert.ok(sql.includes("q->>'type'='short' and b.subject='Toán' then 50 else 25"));
  assert.ok(sql.includes('round(10.0*earned/maximum,2)'));
});

test('Vật lý HK1 · mã 1113 giữ đúng ba phần và khóa trong Word, bỏ hai câu tự luận',()=>{
  const exam = bank.find(b=>b.id==='vat-ly-hk1-01');
  assert.equal(exam.subject,'Vật lý');
  assert.equal(exam.semester,1);
  assert.deepEqual(exam.questions.map(q=>q.type),[
    ...Array(12).fill('mcq'), ...Array(2).fill('tf'), ...Array(8).fill('short')
  ]);
  assert.deepEqual(exam.answers.map(a=>a.correct),[
    ...Array.from('BDDDDDCCADBB',letter=>String('ABCD'.indexOf(letter))),
    '1111','1111',['0,04'],['50'],['48'],['3'],['1'],['500'],['30'],['500']
  ]);
  assert.ok(exam.answers.every(a=>a.solution));
  assert.match(read('supabase/upload-exam.sql'),/course not in \([^)]*'Vật lý'/);
});

test('Tiếng Anh HK1 · Đề 2 giữ đúng 27 câu trắc nghiệm chấm tự động và 8 câu tự luận trong đề ôn',()=>{
  const exam = bank.find(b=>b.id==='tieng-anh-hk1-02');
  const full = exams.find(e=>e.id==='tieng-anh-hk1-02');
  assert.equal(exam.subject,'Tiếng Anh');
  assert.equal(exam.semester,1);
  assert.equal(full.questions.length,35);
  assert.equal(full.questions.filter(q=>q.type==='essay').length,8);
  assert.equal(exam.questions.length,27);
  assert.ok(exam.questions.every(q=>q.type==='mcq'));
  assert.deepEqual(exam.answers.map(a=>a.correct),
    Array.from('AACAACA'+'CDBACDBDBBAAAABCBDBC',letter=>String('ABCD'.indexOf(letter))));
  assert.ok(exam.answers.every(a=>a.solution));
});
