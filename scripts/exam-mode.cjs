// Build the private exam snapshot offline. Never copy this file or SQL to Pages.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const hash = value => require('node:crypto').createHash('sha256').update(JSON.stringify(value)).digest('hex');
const file = f => path.join(__dirname,'..',f);
const read = f => fs.readFileSync(file(f),'utf8');
const {exams,key} = require('./exam-keys.cjs')(read('index.html'),read);
function split(q) {
  const {type,prompt,options,fields,formula,power,requireReduced} = q;
  const statements = q.statements?.map(s=>s.text);
  const contextBlocks = q.contextBlocks?.map(({type,src,alt,text,rows})=>({type,src,alt,text,rows}));
  const short = type === 'short';
  const variants = short ? [q.answer,...(q.alternatives||[])] : [];
  const fraction = variants.some(v=>v.includes('/'));
  const item = {type,prompt,options,statements,contextBlocks,fields,formula,power,requireReduced,
    fraction:fraction||undefined, mass:short && q.answer.startsWith('m = ')||undefined};
  const correct = short ? variants : key(q).slice(1);
  return [item,{correct,solution:q.solution||q.explain||undefined}];
}
const bank=exams.map(e=>{
  const {id,title,subject,semester}=e;
  const list=e.questions.filter(q=>q.type!=='essay').map(split);
  assert.ok(list.length && list.length<=500);
  const entry={id,title,subject,semester,questions:list.map(r=>r[0]),answers:list.map(r=>r[1])};
  return {...entry,version:hash(entry)};
});
module.exports = bank;
if (require.main === module) {
  const name='supabase/exam-mode.sql';
  const sql=read(name);
  const rows=bank.map(e=>JSON.stringify(e)).join(',\n');
  assert.ok(!rows.includes('$exams$'));
  const match=sql.match(/-- BEGIN EXAM DATA\n[\s\S]*?\n-- END EXAM DATA/);
  assert.ok(match);
  const updated=sql.replace(match[0],()=> '-- BEGIN EXAM DATA\n$exams$[\n'+rows+'\n]$exams$::jsonb\n-- END EXAM DATA');
  if (process.argv[2]==='--write') fs.writeFileSync(file(name),updated);
  else assert.ok(sql===updated,'Chạy node scripts/exam-mode.cjs --write');
  console.log(bank.length,'đề,',bank.reduce((n,e)=>n+e.questions.length,0),'câu');
}
