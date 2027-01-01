// JS thật của trang, RPC giả theo ngày Việt Nam. Chỉ kiểm tra văn bản SQL.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const read=path=>readFileSync(require('node:path').join(__dirname,'..',path),'utf8');
const html=read('index.html');
const sql=read('supabase/review-notebook.sql');
const {exams}=require('../scripts/exam-keys.cjs')(html,read);
const source=html.slice(html.indexOf('function createReviewNotebook('),html.indexOf('const attemptReview ='));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const localDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
const day=86400000;
const midnight=Date.parse('2027-01-01T17:00:00Z');

function mockServer() {
  const db=new Map(),calls=[];
  const server={db,calls,now:midnight-1,missing:false};
  server.add=(owner,exam,id,due,stage=0)=>{
    db.set(owner+'/'+id,{exam_id:exam,question_id:id,due_on:due,stage});
  };
  server.request=async args=>{
    calls.push(args);
    if (server.missing) return {error:{code:'PGRST202'}};
    const {p_owner:owner,p_exam:exam,p_action:action,p_question:id,p_offset:offset}=args;
    const today=localDate.format(server.now), add=n=>localDate.format(server.now+n*day);
    if (action==='due') {
      const rows=[...db].filter(([key,row])=>key.startsWith(owner+'/') && row.due_on<=today)
        .map(([,row])=>row).sort((a,b)=>a.due_on.localeCompare(b.due_on));
      return {data:{items:rows.slice(offset,offset+10),today,resetMs:Date.parse(add(1)+'T00:00:00+07:00')-server.now}};
    }
    const key=owner+'/'+id, row=db.get(key);
    let stage=0;
    if (action==='review') {
      if (!row || exam!==row.exam_id || args.p_stage!==row.stage || args.p_due!==row.due_on ||
        row.due_on>today) return {data:{stale:true}};
      if (args.p_correct) stage=1+row.stage;
      if (stage===3) { db.delete(key); return {data:{removed:true}}; }
    } else assert.equal(action,'miss');
    const due=add([1,3,7][stage]);
    server.add(owner,exam,id,due,stage);
    return {data:{due}};
  };
  return server;
}
function tab(server,account='A') {
  const nodes={},events={};
  const $=id=>nodes[id]??={hidden:true,disabled:false,textContent:''};
  let owner=account?{id:account}:null, timer;
  const listen=(key,cb)=>events[key]=cb;
  const page={
    $, examSets:exams, activeExam:exams[0],state:{practiceOwner:account,results:[],index:0},
    screens:{home:{classList:{contains:()=>true}},result:{classList:{contains:()=>false}}},
    document:{addEventListener:listen},window:{addEventListener:listen},navigator:{onLine:true},
    setTimeout(fn,ms){timer={fn,ms};},clearTimeout(){timer=null;},
    startSession(){page.opens++;},toast(){},opens:0,formatExamDate:s=>s
  };
  const api=runInNewContext(source+';createReviewNotebook',page)(()=>owner,args=>server.request(args));
  return {page,$,api,events,get timer(){return timer;},
    switchTo(id){owner=id?{id}:null;page.state.practiceOwner=id;api.reset();},
    async open(){await $('notebookEntry').onclick();return page.activeExam.questions;},
    async submit(question,correct){
      const result={question,correct};
      page.state.results=[result];api.submit(result);await tick();return result.bookStatus;
    }};
}
test('Sai trước 0h Việt Nam, đúng sau 1, 3, 7 ngày rồi ra khỏi sổ',async()=>{
  const server=mockServer(),a=tab(server);
  await a.submit(exams[0].questions[0],false);
  assert.equal(server.db.get('A/m1').due_on,'2027-01-02');
  assert.equal(a.$('notebookEntry').hidden,true);
  assert.equal(a.timer.ms,101);
  server.now=midnight;
  await a.timer.fn();
  for (const [stage,due,expected] of [[0,0,'2027-01-05'],[1,3,'2027-01-12'],[2,10,'removed']]) {
    server.now=midnight+due*day;
    await a.api.refresh();
    assert.equal(a.$('notebookCount').textContent,1);
    const [question]=await a.open();
    assert.equal(question.book.stage,stage);
    assert.equal(await a.submit(question,true),expected);
    assert.equal(a.$('notebookEntry').hidden,true);
  }
  assert.equal(server.db.size,0);
});
test('Ôn sai ở bậc 7 ngày về 1 ngày, hai tab không tăng trùng, không hồi sinh câu đã thuộc',async()=>{
  const server=mockServer(),a=tab(server),b=tab(server);
  server.add('A','tin-1','t1','2026-12-27',2);
  const [first]=await a.open(),[other]=await b.open();
  assert.equal(await a.submit(first,false),'2027-01-02');
  assert.equal(server.db.get('A/t1').stage,0);
  assert.equal(await b.submit(other,true),'stale');
  assert.equal(server.db.get('A/t1').stage,0);
  server.add('A','tin-1','t1','2027-01-01',2);
  const [last]=await a.open();
  assert.equal(await a.submit(last,true),'removed');
  assert.equal(await b.submit(last,false),'stale');
  assert.equal(server.db.size,0);
});
test('Bù trang chứa câu đã gỡ, loại câu sai nguồn, chỉ lấy 10 câu cũ nhất',async()=>{
  const server=mockServer(),a=tab(server);
  server.add('A','tin-1','gone','2026-11-01');
  server.add('A','tin-2','e1','2026-11-02');
  for (let n=14;n>0;n--) server.add('A','tin-1','m'+n,'2026-12-'+String(n).padStart(2,'0'));
  server.add('A','tin-1','m15','2027-01-02');
  const batch=await a.open();
  assert.deepEqual(Array.from(batch,q=>q.id),Array.from({length:10},(_,i)=>'m'+(i+1)));
  assert.deepEqual(server.calls.map(x=>x.p_offset),[0,10]);
});
test('Câu sai ôn ngẫu nhiên của cả 9 môn về mã đề thật. Không lấy điểm, lựa chọn, nội dung hoặc ghi chú',async()=>{
  const server=mockServer(),a=tab(server);
  a.page.activeExam={id:'tin-1-random'};
  a.page.screens.home.classList.contains=()=>false;
  for (const exam of exams) for (const q of exam.questions) {
    a.api.submit({question:q,choice:'riêng tư',notes:'ghi chú',correct:false});
    const sent=server.calls.at(-1);
    assert.deepEqual({...sent},{p_action:'miss',p_owner:'A',p_exam:exam.id,p_question:q.id});
  }
  await tick();
  assert.equal(server.db.size,exams.reduce((n,e)=>n+e.questions.length,0));
});
test('Khách, tuần, trận và câu đúng ôn thường không ghi sổ. Tách hai tài khoản cả khi trả lời đến muộn',async()=>{
  const server=mockServer(),a=tab(server,null),q=exams[0].questions[0];
  await a.api.refresh();await a.submit(q,false);
  a.switchTo('A');
  for(const mode of ['weekly','match']){a.page.activeExam={[mode]:{}};await a.submit(q,false);}
  a.page.activeExam=exams[0];await a.submit(q,true);
  assert.equal(server.calls.length,0);
  server.add('A','tin-1','m1','2026-12-30');
  const pending=a.api.refresh();
  a.switchTo('B');
  await pending;
  assert.equal(a.$('notebookEntry').hidden,true);
  server.add('B','tin-1','t1','2027-01-01');
  const [item]=await a.open();
  assert.equal(item.id,'t1');
  await a.submit(item,true);
  assert.equal(server.db.get('A/m1').stage,0);
  assert.equal(server.db.get('B/t1').stage,1);
  a.switchTo(null);
  assert.equal(a.$('notebookCount').textContent,'');
});
test('Thiếu RPC, mất mạng, có mạng lại và đăng xuất giữa chừng',async()=>{
  const server=mockServer(),a=tab(server);
  server.missing=true;
  await a.api.refresh();
  assert.equal(a.$('notebookEntry').hidden,true);
  await a.submit(exams[0].questions[0],false);
  assert.equal(server.calls.length,1);
  server.missing=false;
  a.page.navigator.onLine=false;a.events.offline();
  a.events.online();
  await a.submit(exams[0].questions[1],false);
  assert.equal(server.db.size,0);
  a.page.navigator.onLine=true;a.events.online();await tick();
  assert.equal(server.db.get('A/m2').stage,0);
  a.page.navigator.onLine=false;
  await a.submit(exams[0].questions[2],false);
  a.switchTo('B');a.page.navigator.onLine=true;a.events.online();await tick();
  assert.equal(server.db.size,1);
});
test('Đọc tĩnh SQL – RLS, chủ phiên, đồng hồ Việt Nam, CAS, nguồn lịch sử và cách ly điểm',()=>{
  assert.match(sql,/review_notebook enable row level security/);
  assert.match(sql,/owner_id=\(select auth.uid\(\)\)/);
  assert.match(sql,/who is distinct from p_owner/);
  assert.match(sql,/auth\.jwt\(\)->>'is_anonymous'\) is distinct from 'false'/);
  assert.match(sql,/revoke all on quiz_private.review_notebook from public,anon,authenticated/);
  assert.match(sql,/primary key \(owner_id,exam_id,question_id\)/);
  assert.match(sql,/if to_regclass\('quiz_private.review_notebook'\) is null/);
  assert.match(sql,/a.answers->'items'/);
  assert.match(sql,/item->'correct'='false'::jsonb/);
  assert.match(sql,/order by n.due_on,n.exam_id,n.question_id limit 10/);
  assert.match(sql,/instant at time zone 'Asia\/Ho_Chi_Minh'/);
  assert.match(sql,/p_correct and p_stage=2 then\s+delete from quiz_private.review_notebook/);
  assert.match(sql,/today \+ case when not p_correct then 1 when p_stage=0 then 3 else 7 end/);
  assert.equal(sql.split('stage=p_stage and due_on=p_due and due_on<=today').length-1,2);
  assert.doesNotMatch(sql,/quiz_exam\.|quiz_duels\.|weekly_runs|study_days|(?:insert into|update|delete from) public.quiz_attempts/i);
});
