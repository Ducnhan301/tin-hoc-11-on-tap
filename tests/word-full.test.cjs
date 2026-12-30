const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
let assemble,parseQuestion,keyOf,encodeItem,displayWord;
before(async()=>{
  ({assemble,keyOf}=await import('../exam/word-keys.js'));
  ({parseQuestion}=await import('../exam/word-reader.js'));
  ({encodeItem,displayWord}=await import('../exam/word-format.js'));
});
const read=(...lines)=>assemble(lines.map(text=>typeof text==='string'?{text}:text));
const parse=(doc,i)=>parseQuestion(doc.blocks[i],i,doc);
const all=doc=>doc.blocks.map((_,i)=>{
  const result=parse(doc,i);
  assert.equal(result.error,undefined,doc.meta[i].label+' '+result.error);
  return result.item;
});
const choices=['A. Reading','B. Writing','C. Listening','D. Language'];
test('Giữ phần nghe, đọc và viết khi số câu trùng, thứ tự đáp án đảo',()=>{
  const doc=read('PHẦN I. LISTENING','Listen to the conversation.','Question 1: Which skill?',...choices,
    'Question 2. The sky is ___.','PHẦN II. READING','Read the following passage.','Text for both questions.',
    'Question 1. First?',...choices,'Question 2. Second?',...choices,
    'PHẦN III. WRITING','Question 1. Rewrite the sentence.','Original.','→ ...',
    'Question 2. Write a paragraph about school.','ĐÁP ÁN','Phần II','2B 1D','Phần I','1C','2: blue',
    'Phần III','1. Model sentence.','2. Line 1.','Line 2.');
  const items=all(doc);
  assert.equal(doc.records.filter(r=>r.problem).length,0);
  assert.deepEqual(doc.meta.map(q=>q.listening),[true,true,false,false,false,false]);
  assert.deepEqual(items.map(q=>q.type),['mcq','word','mcq','mcq','essay','essay']);
  assert.deepEqual(items.map(q=>q.correct),['2',['blue'],'3','1','Model sentence.','Line 1.\nLine 2.']);
  assert.ok(items.slice(2,4).every(q=>q.prompt.includes('Text for both')));
  assert.ok(items[4].prompt.includes('Original.'));
  for(const item of items)assert.doesNotMatch(item.prompt,/Line 1|Model sentence|ĐÁP ÁN/);
});
test('Sắp xếp giữ nguyên a–e, tách phương án A–D ở dòng, ô hoặc cùng hàng',()=>{
  for(const mark of ['.',')']){
    const letters=[...'abcde'].map(x=>x+mark+' Text '+x);
    const options=['A. abcde','B. bcdea','C. edcba','D. other'];
    for(const lines of [[...options],[{rows:[options]}],[options.join(' ')]]){
      const [item]=all(read('Mark the letter for the best arrangement.','Question 7:',...letters,...lines,'ĐÁP ÁN','7C'));
      assert.equal(item.type,'mcq');
      assert.equal(item.correct,'2');
      assert.deepEqual(item.options,['abcde','bcdea','edcba','other']);
      assert.ok(letters.every(s=>item.prompt.includes(s)));
    }
  }
  const doc=read('Read the following passage.','Blank (1) here.',{rows:[['Question 1:',...choices]]},'ANSWER KEY','1. C');
  assert.equal(all(doc)[0].correct,'2');
});
test('Nghe điền từ trong một đoạn và đáp án gộp dòng, giữ số gốc',()=>{
  const doc=read('SECTION A. LISTENING','Part 1. Fill in each gap with ONE WORD.',
    'We (8) ___ books and (9) ____ songs.','SECTION B. WRITING','Part 1. Rewrite the sentences.',
    '1. He is nice.','ANSWER KEY','SECTION B. WRITING','Part 1. Rewrite','1. A nice person.',
    'SECTION A. LISTENING','Part 1. Fill in the gaps','9: sing 8: read');
  assert.deepEqual(doc.meta.map(q=>q.number),[8,9,1]);
  assert.deepEqual(all(doc).map(q=>q.correct),[['read'],['sing'],'A nice person.']);
  assert.match(doc.blocks[1],/trống \(9\)/);
});
test('Bài viết không có số, bài mẫu nhiều dòng và ký tự đặc biệt vẫn an toàn',()=>{
  const doc=read('PHẦN IV. TỰ LUẬN','Write a paragraph about science.',
    'Đáp án','PHẦN IV. TỰ LUẬN','Example: H<sub>2</sub>O','<img onerror="x">');
  const item=all(doc)[0];
  assert.equal(item.type,'essay');
  const html=displayWord(encodeItem(item).correct);
  assert.match(html,/H<sub>2<\/sub>O/);
  assert.doesNotMatch(html,/<img/);
  assert.match(html,/&lt;img/);
  const noSample=read('Writing','Question 1. Write an email.');
  assert.ok(parse(noSample,0).needsChoice);
  noSample.meta[0].choice='Model';
  assert.equal(all(noSample)[0].correct,'Model');
});
test('Bắt buộc xác nhận riêng dự kiến, dự đoán trong tiêu đề, dòng và ô',()=>{
  for(const key of [['ĐÁP ÁN (dự kiến)','1: colour'],['BẢNG ĐÁP ÁN','1: colour (dự đoán)'],
    ['ĐÁP ÁN',{rows:[['Câu','1'],['Đáp án','colour (DỰ KIẾN)']]}]]){
    const doc=read('Listening','Question 1. My favourite ___.',...key);
    assert.match(parse(doc,0).error,/xác nhận/);
    doc.meta[0].choice='colour\ncolor';
    assert.deepEqual(all(doc)[0].correct,['colour','color']);
  }
  const doc=read('Phần I. Writing','Câu 1. Viết lại câu','ĐÁP ÁN','Phần I. Writing (dự đoán)','1: I am here.');
  assert.ok(parse(doc,0).needsChoice);
});
test('Điền một từ không đoán theo số hoặc chữ A, chặn câu trả lời nhiều từ',()=>{
  for(const v of ['A','B','2026','blue-green',"isn't"]){
    const doc=read('LISTENING','Question 1. Fill in one word.','Đáp án: '+v);
    assert.deepEqual(all(doc)[0].correct,[v]);
  }
  assert.deepEqual(keyOf('  colour  / color \nCOLOUR ','word').correct,['colour','color','COLOUR']);
  for(const v of ['', 'new york','a'.repeat(101),Array(21).fill('x').join('\n')])assert.equal(keyOf(v,'word'),null);
});
test('Đáp án thiếu và trùng số chưa ghép không được coi là hợp lệ',()=>{
  const doc=read('Part I. Listening','Question 1. ___','Part II. Writing','Question 1. Rewrite it.',
    'ĐÁP ÁN','1. apple');
  assert.ok(doc.records[0].problem);
  assert.ok(parse(doc,0).error&&parse(doc,1).error);
  doc.records[0].target=0;
  assert.equal(parse(doc,0).item.correct[0],'apple');
  assert.ok(parse(doc,1).error);
});
test('SQL riêng giữ chấm gốc, khóa tách biệt và mốc vá hàm link, không thực thi SQL',()=>{
  const sql=name=>fs.readFileSync(path.join(__dirname,'../supabase',name+'.sql'),'utf8');
  const patch=sql('word-full'),base=sql('exam-mode');
  const grade=x=>x.split('function quiz_exam.grade(')[1].split('$fn$;')[0];
  const restored=grade(patch).replace(/    if q->>'type'='essay'.*\n/,'')
    .replace(/    when 'word' then[\s\S]+?(?=    when 'short')/,'')
    .replace('nullif(maximum,0)','maximum');
  assert.equal(restored,grade(base));
  assert.match(grade(patch),/lower\(btrim\(regexp_replace\(v,/);
  assert.match(patch,/auth\.jwt\(\)->>'is_anonymous'/);
  assert.match(patch,/where w.owner_id=who and w.id=/);
  assert.ok(grade(patch).indexOf("='essay' then continue")<grade(patch).indexOf('maximum:=maximum+weight'));
  const anchors=[...patch.matchAll(/\(\$a\$([\s\S]*?)\$a\$,\s*\$b\$([\s\S]*?)\$b\$\)/g)];
  assert.equal(anchors.length,3);
  let body=base.split('function quiz_exam.handle(')[1].split('$fn$;')[0];
  for(const [,src,dst] of anchors){
    assert.equal(body.split(src).length,2);
    body=body.replace(src,dst);
  }
  assert.match(body,/if closed and \(owner or r.link is not null\) then\s+result:=.*'review',b.answers/);
  assert.match(body,/then 4000 else 512/);
  assert.doesNotMatch(patch,/drop table|truncate |disable row level security/i);
});
test('Nhận chỉ dẫn nghe và nhãn dự kiến ngay trong câu, không lộ khóa trong đề',()=>{
  const doc=read('Part I. Listen to the speaker and complete each gap.',
    'Question 1. A ___ day.','Đáp án dự kiến: sunny');
  const check=parse(doc,0);
  assert.equal(doc.meta[0].listening,true);
  assert.ok(check.needsChoice);
  assert.doesNotMatch(check.item.prompt,/sunny/);
  assert.deepEqual(check.candidates[0].parsed.correct,['sunny']);
  const flagged=read('Listening','1. ___','ĐÁP ÁN DỰ KIẾN:','1. green');
  assert.ok(parse(flagged,0).needsChoice);
});
test('Chuyển từ nghe chọn phương án sang nghe điền từ ngay trong cùng phần',()=>{
  const doc=read('PHẦN I. LISTENING','Listen to the announcement.','Question 1. When?',
    'A. Monday\tB. Friday\tC. Saturday\tD. Sunday','Listen again and fill in each gap with ONE WORD.',
    'Question 2. Bring a ___.','ĐÁP ÁN','PHẦN I. LISTENING','1. B — Friday.','2. notebook');
  const items=all(doc);
  assert.deepEqual(items.map(i=>i.type),['mcq','word']);
  assert.deepEqual(items[1].correct,['notebook']);
  assert.match(items[1].prompt,/Listen again/);
  assert.doesNotMatch(items[0].prompt,/Listen again/);
});
test('Ghép khóa có nhãn Điền từ, dấu chú thích và bài mẫu bên dưới bảng',()=>{
  const doc=read('PHẦN IV. NGHE','Listen to the speaker.','Question 19. When?',...choices,
    'Listen again. Use ONE WORD.','1. Bring a ___.','2. On the ___.',
    'PHẦN V. VIẾT ĐOẠN VĂN','Write a paragraph about your school.','Things to consider:',
    'BẢNG ĐÁP ÁN',{rows:[['Phần','Câu','Đáp án'],['IV','Điền từ 2','bus*'],['V','1','Bài văn mẫu bên dưới bảng.'],
    ['IV','19','D*'],['IV','Điền từ 1','book*']]},'* Phần nghe chưa được xác minh vì không có bản ghi âm.',
    'Bài văn mẫu – Phần V (6 từ)','I love my school.','Every day.');
  assert.deepEqual(doc.records.map(r=>r.target),[2,3,0,1]);
  assert.equal(doc.notices.length,1);
  for(let i=0;i<3;i++){
    const result=parse(doc,i);
    assert.ok(result.needsChoice);
    assert.doesNotMatch(result.candidates[0].value,/\*/);
    doc.meta[i].choice=result.candidates[0].value;
  }
  assert.deepEqual(all(doc).map(q=>q.correct),['3',['book'],['bus'],'I love my school.\nEvery day.']);
  assert.ok(doc.blocks.every(text=>!text.includes('Every day.')));
  const missing=read('Phần V. Viết đoạn văn','Write a paragraph about classes.','ĐÁP ÁN',
    {rows:[['Phần','Câu','Đáp án'],['V','1','Bài văn mẫu bên dưới bảng.']]});
  assert.ok(parse(missing,0).needsChoice);
});
test('Đoạn điền khuyết sau câu sắp xếp phải đi theo từng câu, không dính phương án D',()=>{
  const doc=read('Question 1. Order','a. a','b. b','c. c','d. d','e. e',...choices,
    'Our class (2) ____ books.','We also (3) ____ songs.','Question 2:',...choices,'Question 3:',...choices,
    'Đáp án','1A 2C 3B');
  const items=all(doc);
  assert.equal(items[0].options[3],'Language');
  for(const item of items.slice(1)){
    assert.ok(item.prompt.includes('Our class')&&item.prompt.includes('We also'));
    assert.ok(!item.prompt.includes('Order'));
  }
});
