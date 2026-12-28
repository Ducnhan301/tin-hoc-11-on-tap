// Chỉ tạo khóa chấm từ dữ liệu gốc, hoàn toàn ngoại tuyến.
const fs=require('node:fs'), assert=require('node:assert/strict'), path=require('node:path');
const read = f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {exams,key}=require('./exam-keys.cjs')(read('index.html'),read);
const lines=[];
function entry(id,subject,questions,shape) {
  const keys=Object.fromEntries(questions.map(q=>[q.id,q.type==='essay'?'e':key(q)]));
  assert.equal(Object.keys(keys).length,questions.length);
  assert.match(id,/^[a-z0-9-]+$/);
  lines.push("    when '"+id+"' then $practice$"+JSON.stringify({subject,shape,keys})+"$practice$::jsonb");
}
const sizes=qs=>['mcq','tf','short','essay'].map(type=>qs.filter(q=>q.type===type).length);
for(const e of exams)entry(e.id,e.subject,e.questions,sizes(e.questions));
for(const subject of new Set(exams.map(e=>e.subject))) {
  const group=exams.filter(e=>e.subject===subject && e.semester===1);
  const all=group.flatMap(e=>e.questions);
  const shape=sizes(subject==='Lịch sử'?all:group[0].questions);
  if(subject==='Toán')shape[3]=1;
  entry(group[0].id+(['Lịch sử','Toán'].includes(subject)?'-v2-random':'-random'),subject,all,shape);
}
for (const file of ['supabase/fix-leaderboard.sql','supabase/fix-audit.sql']) {
  const sql=read(file);
  const block=sql.match(/-- BEGIN PRACTICE\n(.*?)\n    -- END PRACTICE/s);
  assert.ok(block, file);
  if(process.argv[2]==='--write') fs.writeFileSync(path.join(__dirname,'..',file),sql.replace(block[0],()=> '-- BEGIN PRACTICE\n'+lines.join('\n')+'\n    -- END PRACTICE'));
  else assert.equal(block[1],lines.join('\n'),file);
}
console.log(lines.length,'bộ khóa chấm ôn tập');
