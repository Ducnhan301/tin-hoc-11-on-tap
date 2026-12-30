const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
let assemble,answerLine,answerTable,parseQuestion,format,displayWord,encodeItem;
before(async()=>{
  ({assemble,answerLine,answerTable}=await import('../exam/word-keys.js'));
  ({parseQuestion}=await import('../exam/word-reader.js'));
  ({format,displayWord,encodeItem}=await import('../exam/word-format.js'));
});
const mcq=(n,correct)=>['Câu '+n+'. Chọn số',...Array.from('ABCD',(k,i)=>(k===correct?'*':'')+k+'. '+(i+1))];
const read=(...lines)=>assemble(lines.map(text=>typeof text==='string'?{text}:text));
const check=doc=>doc.blocks.map((s,i)=>parseQuestion(s,i,doc));
const keys=doc=>check(doc).map(c=>{assert.equal(c.error,undefined);return c.item.correct;});

test('Đáp án ngang, dọc, dạng chữ và số dùng khóa gốc, không dùng vị trí',()=>{
  for(const src of [{rows:[['Câu','2','1'],['Đáp án','C','A']]},
    {rows:[['Câu','Đáp án'],['2','C'],['1','A']]},'2C 1A','1.A 2.C']){
    const doc=read(...mcq(1),...mcq(2),'BẢNG ĐÁP ÁN',src);
    assert.deepEqual(keys(doc),['0','2']);
    assert.equal(doc.blocks.length,2);
  }
  assert.deepEqual(answerLine('61: Đ S Đ S 66: 2,5'),[{number:61,value:'Đ S Đ S'},{number:66,value:'2,5'}]);
  for(const text of ['66 -2','66: -2','Câu 66. -2'])assert.equal(answerLine(text)[0].value,'-2');
  for(const text of ['1.25','12345','1A ??? 2C','1: 3/0 thừa'])assert.deepEqual(answerLine(text),[]);
  const doc=read('Câu 66. Tìm x','ĐÁP ÁN','66: -2,5');
  assert.deepEqual(keys(doc),[['-2,5']]);
});
test('Ma trận đúng sai theo cả hai chiều, không đoán ô trống',()=>{
  const rows=[['Ý','Câu 1','Câu 2'],['a)','Đúng','Sai'],['b)','Sai','Đúng'],['c)','Đ','S'],['d)','S','Đ']];
  const questions=[1,2].flatMap(n=>['Câu '+n+'. Xét','a) Ý a','b) Ý b','c) Ý c','d) Ý d']);
  for(const table of [rows,rows[0].map((_,i)=>rows.map(r=>r[i]))]){
    const doc=read(...questions,'ĐÁP ÁN',{rows:table});
    assert.deepEqual(keys(doc),['1010','0101']);
  }
  rows[2][1]='';
  assert.ok(check(read(...questions,'ĐÁP ÁN',{rows}))[0].needsChoice);
});
test('Ba phần cùng bắt đầu từ 1, có và không có nhãn phần',()=>{
  const intro=['PHẦN I',...mcq(1),'PHẦN II',...mcq(1),'PHẦN III',...mcq(1),'ĐÁP ÁN'];
  const rows=[['Phần','Câu','Đáp án'],['III','1','D'],['II','1','C'],['I','1','A']];
  assert.deepEqual(keys(read(...intro,{rows})),['0','2','3']);
  assert.deepEqual(keys(read(...intro,'Phần 2','1C','Phần 1','1.A','Phần 3','1D')),['0','2','3']);
  const ambiguous=read(...intro,'1A 1C 1D');
  assert.ok(ambiguous.records.every(r=>r.problem&&r.target===undefined));
  assert.ok(check(ambiguous).every(c=>c.needsChoice));
  ambiguous.records.forEach((r,i)=>r.target=i);
  assert.deepEqual(keys(ambiguous),['0','2','3']);
});
test('Thiếu, trùng, thừa, khác dấu * hoặc lời giải đều cần can thiệp',()=>{
  const missing=read(...mcq(1),...mcq(2),'ĐÁP ÁN','1A');
  assert.ok(check(missing)[1].needsChoice);
  assert.ok(check(read(...mcq(1,'A'),'ĐÁP ÁN',{rows:[['Câu','1'],['Đáp án','']]}))[0].error);
  assert.ok(check(read(...mcq(1),'ĐÁP ÁN','1C 1C'))[0].needsChoice);
  assert.ok(read(...mcq(1),'ĐÁP ÁN','1C 2A').records[1].problem);
  const doc=read(...mcq(1,'C'),'ĐÁP ÁN','1A');
  assert.equal(check(doc)[0].item.correct,undefined);
  assert.ok(check(doc)[0].needsChoice);
  doc.meta[0].choice='C';
  assert.deepEqual(keys(doc),['2']);
  assert.deepEqual(keys(read(...mcq(1,'C'),'ĐÁP ÁN','1C')),['2']);
  assert.ok(check(read(...mcq(1),'ĐÁP ÁN','1C','Câu 1 – B: lời giải'))[0].error);
  assert.equal(answerTable([['1','2'],['3','4']])[0].number,null);
  const uncertain=read('Phần I',...mcq(1),'Phần II',...mcq(1),'ĐÁP ÁN','Hướng dẫn giải','Câu 1 – B: Giải','Phần I','1A','Phần II','1B');
  const solution=uncertain.records.find(r=>r.explanation);
  assert.equal(solution.number,1);
  assert.equal(solution.target,undefined);
  solution.target=0;
  assert.ok(check(uncertain)[0].needsChoice);
  solution.target=1;
  assert.deepEqual(keys(uncertain),['0','1']);
});
test('Bảng và chỉ số giữ nguyên trong bản xem trước, bản lưu và bản đọc',()=>{
  const rows=[['Chất','Đơn vị'],['H<sub>2</sub>O','m<sup>2</sup>']];
  const doc=read('Câu 1. Xem bảng',{rows},...mcq(1,'C').slice(1),'Giải thích: x<sup>2</sup>.');
  const item=check(doc)[0].item;
  const saved=encodeItem(item);
  for(const name of ['prompt','solution'])assert.equal(displayWord(saved[name]),format(item[name]));
  assert.match(displayWord(saved.prompt),/<td>H<sub>2<\/sub>O<\/td>/);
  assert.match(displayWord(saved.prompt),/class="word-table"/);
  assert.equal(displayWord('H<sub>2</sub>O'),'H&lt;sub&gt;2&lt;/sub&gt;O');
  const injection='<script>alert(1)</script><img src=x onerror=alert(1)><td style=x><sub id=x><b>abc</b>';
  const html=displayWord(encodeItem({prompt:'x<sup>2</sup>'+injection}).prompt);
  assert.doesNotMatch(html,/<(?:script|img|td|sub|b)\b/);
  assert.ok(html.includes('&lt;script&gt;')&&html.includes('<sup>2</sup>'));
  for(const broken of ['<sub>','</td>','<table><td>abc</td></table>','<tr></tr>'])assert.equal(format(broken),null);
});
test('Đề có lời giải, phần tự luận và lỗi theo vị trí',()=>{
  const doc=read('PHẦN I',...mcq(1),'PHẦN IV. TỰ LUẬN','Câu 1. Viết bài','ĐÁP ÁN VÀ HƯỚNG DẪN GIẢI','Phần I',
    '1B','Hướng dẫn giải','Câu 1 – B: Giải','Dòng tiếp','Phần IV. Tự luận','Câu 1. Gợi ý');
  assert.equal(doc.blocks.length,2);
  assert.equal(check(doc)[1].item.type,'essay');
  assert.equal(check(doc)[1].item.correct,'Gợi ý');
  assert.equal(check(doc)[0].item.solution,'Câu 1 – B: Giải\nDòng tiếp');
  assert.throws(()=>read('PHẦN II',{text:'Câu 3. X',faults:['hình ảnh']},{text:'Câu 4. Y',faults:['công thức Word']}),/Phần II · Câu 3 · hình ảnh\nPhần II · Câu 4 · công thức Word/);
});
test('Các mô-đun và mẫu Word mới có trong danh sách phát hành',()=>{
  const root=path.join(__dirname,'..');
  const workflow=fs.readFileSync(path.join(root,'.github/workflows/deploy-pages.yml'),'utf8');
  for(const file of ['word-format.js','word-xml.js','word-keys.js','word-review.js','de-mau-bang-dap-an.docx']){
    assert.ok(fs.existsSync(path.join(root,'exam',file)));
    assert.ok(workflow.includes(file));
  }
});

test('Đề Word · chỉ chọn môn theo tiêu đề rõ ràng trong tệp vừa mở',async()=>{
  const {wordHeading}=await import('../exam/upload.js');
  const read=notes=>wordHeading(notes,['Toán','Tin học']);
  assert.deepEqual(read(['Tên trường | Kiểm tra\nMÔN: VẬT LÝ\n45 phút','Số báo danh ...\tMã đề 1113','Môn: Vật lí – Mã đề 1113']),{subject:'Vật lý',code:'1113'});
  assert.deepEqual(read(['Môn: Toán – Mã đề 0123']),{subject:'Toán',code:'0123'});
  assert.equal(read(['MÔN: VẬT LÝ','MÔN: TOÁN']).subject,undefined);
  assert.equal(read(['Môn: Tin học','Mã đề 123','Mã đề 456']).code,undefined);
  assert.equal(read(['Dùng kiến thức môn Toán trong Vật lý']).subject,undefined);
  assert.equal(read([]).subject,undefined);
});
