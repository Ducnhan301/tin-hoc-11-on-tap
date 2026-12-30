const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const {execFileSync} = require('node:child_process');
const root = join(__dirname,'..');
const read = file=>readFileSync(join(root,file),'utf8');
const html = read('index.html');
const {exams,key} = require('../scripts/exam-keys.cjs')(html,read);
const weekly = require('../weekly/core.js');
const roster = require('../weekly/roster.js');

test('Đáp án Lịch sử chủ đề 4 theo hai bảng trong đề Word',()=>{
  const qs=Array.from(exams.find(e=>e.id==='lich-su-hk1-04').questions);
  assert.equal(qs.length,50);
  assert.equal(qs.slice(0,32).map(q=>'ABCD'[q.answer]).join(''),'ADDCDACBCADBAABBABCCBCDADBCDABBB');
  assert.equal(qs.slice(32,50).map(q=>key(q).slice(1).replaceAll('1','Đ').replaceAll('0','S')).join(' '),
    'SĐĐĐ ĐSĐS ĐSSS SĐSS SSĐĐ ĐĐĐS ĐĐĐS SĐSĐ ĐSSĐ SĐSĐ ĐSSS ĐSSĐ ĐSĐS SSĐS ĐSĐĐ ĐSSĐ SĐĐS ĐSĐS');
  assert.ok(qs.every((q,i)=>q.type===(i<32?'mcq':'tf')));
  assert.equal(exams.filter(e=>e.subject==='Lịch sử' && e.semester===1).flatMap(e=>e.questions).length,91);
  assert.equal(qs[36].contextBlocks.filter(c=>c.type==='table').length,1);
  assert.deepEqual(qs.flatMap((q,i)=>Array.from(q.contextBlocks||[]).filter(c=>c.type==='image').map(()=>i-31)),[8,15,16,16]);
});
test('Đổi kho Sử đúng nửa đêm thứ Hai ở Việt Nam, giữ nguyên bộ đã mở',()=>{
  const start = Date.parse('2027-01-04T00:00:00+07:00');
  for (const [time,size,added] of [[start-1,40,0],[start,90,5]]) {
    const day = weekly.monday(time);
    const pool = weekly.pool('lich-su',day,roster);
    assert.equal(new Set(pool).size,size);
    assert.equal(weekly.draw('lich-su',day,pool).filter(id=>id.startsWith('lich-su-hk1-04-')).length,added);
  }
});
test('Bản nâng cấp và cài mới giữ nguyên khóa, CSP đúng với script trên trang',()=>{
  for(const script of ['csp','practice-bank']) execFileSync(process.execPath,[join(root,'scripts',script+'.cjs')]);
  const patch=read('supabase/fix-audit.sql');
  for(const file of ['matches','weekly']) {
    const rows=read('supabase/'+file+'.sql').split('\n').filter(s=>s.includes('$bank$')||s.includes('$cd4$')||s.includes('$ta2$')||s.includes('lich-su-hk1-02-04'));
    assert.ok(rows.length && rows.every(line=>patch.includes(line)));
  }
});
test('Bằng điểm và thời gian cùng hạng, lượt kế tiếp vẫn có thứ tự đúng',()=>{
  const rank=runInNewContext('('+html.slice(html.indexOf('function rankAttempts('),html.indexOf('function renderYouDock('))+')');
  const rows=rank([10,10,12].map(timeSec=>({timeSec,score:500})));
  assert.deepEqual(Array.from(rows,r=>r.rank),[1,1,3]);
});
