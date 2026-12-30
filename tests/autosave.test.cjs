// Chạy mã lưu/khôi phục của trang với kho đề thật, đồng hồ và bộ nhớ giả.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {runInNewContext} = require('node:vm');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const read = file => readFileSync(join(__dirname,'..',file),'utf8');
const html = read('index.html');
const {exams} = require('../scripts/exam-keys.cjs')(html,read);
const Weekly = require('../weekly/core.js');
const code = html.slice(html.indexOf('window.practiceSave ='),html.indexOf('</script>',html.indexOf('window.practiceSave =')));
function part(begin,end) {
  return html.slice(html.indexOf('function '+begin+'('),html.indexOf('function '+end+'('));
}
function tab(store, user = 'guest') {
  const elements = {}, events = {}, messages = [];
  const $ = id => elements[id] ??= {
    addEventListener(){}, close(){this.open=false;}, showModal(){this.open=true;},
    querySelectorAll(){return [];}, replaceChildren(){}
  };
  const types = ['mcq','tf','short','essay'];
  const ctx = {
    window:{addEventListener:(event,fn)=>{events[event]=fn;}},
    document:{addEventListener(){},querySelector(){return null;},readyState:'complete'},
    $ , Weekly, TYPES:types, TYPE_LABEL:{}, examSets:exams, state:{}, activeExam:null,
    screens:{home:{classList:{contains:()=>true}},quiz:{classList:{contains:()=>true}}},
    localStorage:{
      getItem:k=>store.get(k)??null, setItem:(k,v)=>store.set(k,v), removeItem:k=>store.delete(k)
    },
    studyHistory:{ticket:()=>user==='guest'?null:{id:'00000000-1234-4000-8000-000000000111',timed:true}},
    prepareExamSettings(){},startSession(saved){ctx.restored=saved;},
    shuffle:items=>[...items].reverse(), Date,clearTimeout,queueMicrotask:fn=>fn(),
    toast:message=>messages.push(message),selectedSubject:''
  };
  runInNewContext(part('countQuestionTypes','formatExamDate')+part('latestExamDate','examCountText')+
    part('randomCounts','addExamCard')+part('sessionQuestion','startSession')+code,ctx);
  const api = ctx.window.practiceSave;
  api.account(user);
  api.home();
  function start(exam) {
    ctx.activeExam=exam;
    $('rangeSelect').value='all';
    $('timeSelect').value='0';
    $('speedSelect').value='manual';
    $('shuffleQuestions').checked=$('shuffleOptions').checked=true;
    Object.assign(ctx.state,{startedAt:Date.now(),practiceOwner:user,index:0,answered:false,score:0,correct:0,
      streak:0,bestStreak:0,sound:false,deadline:0,tfAnswers:new Map(),results:[],
      list:ctx.shuffle(exam.questions).map(q=>ctx.sessionQuestion(q,true))});
    api.begin();
  }
  return {ctx,api,events,$,messages,start};
}
const slot = 'on-tap-11.practice.guest';
test('Ôn ngẫu nhiên cả 9 môn giữ đúng bộ câu và phương án, kể cả phương án cố định',()=>{
  for(const subject of Object.values(Weekly.names)){
    const store=new Map(), t=tab(store);
    const group=exams.filter(e=>e.subject===subject);
    const exam=t.ctx.createRandomExam(group);
    t.start(exam);
    const q=t.ctx.state.list[0];
    if(q.type==='short') t.$('shortForm').querySelectorAll=()=>Array(q.fields?.length||1).fill({value:'0,'});
    if(q.type==='essay') {t.$('essayNotes').value='nháp';t.$('showAllBlanks').hidden=false;}
    t.events.pagehide();
    const raw=store.get(slot);
    assert.equal(JSON.parse(raw).quizId, group[0].id);
    assert.doesNotMatch(raw,/"(solution|prompt|answer|statements|explain|access_token|refresh_token)":/);
    const next=tab(store);
    next.ctx.shuffle=()=>assert.fail('Không trộn lại khi khôi phục');
    assert.ok(next.$('resumeDialog').open,subject);
    next.$('resumeGo').onclick();
    const order=qs=>JSON.stringify(qs.map(q=>[q.id,q.options?.map(o=>o.index)]));
    assert.equal(order(next.ctx.restored.list),order(t.ctx.state.list));
    assert.equal(next.ctx.restored.exam.id,exam.id);
  }
});
test('Bản lưu tách theo chủ sở hữu, tab cũ không ghi đè và không làm sống lại bài đã xóa',()=>{
  const store=new Map(), first=tab(store);
  first.start(exams.find(e=>e.subject==='Tiếng Anh'));
  assert.equal(first.api.save(),true);
  const other=tab(store,'another-user');
  assert.ok(!other.$('resumeDialog').open);
  const second=tab(store);
  second.$('resumeDrop').onclick();
  first.events.pagehide();
  assert.equal(store.size,0);
});
test('Đề nguồn đổi, dữ liệu hỏng, quá hạn hoặc sai tài khoản đều bị loại và có thông báo',()=>{
  const store=new Map(), t=tab(store);
  t.start(t.ctx.createRandomExam(exams.filter(e=>e.subject==='Tin học')));
  t.api.save();
  const raw=store.get(slot);
  for(const mutate of [
    d=>{d.versions[1][1]='2025-11-02';},d=>{d.questionOrder[1]=d.questionOrder[0];},
    d=>{d.currentQuestionIndex=-1;},d=>{d.userId='other';},d=>{d.mode='weekly';},
    d=>{d.startedAt=d.lastSavedAt=Date.now()-8*86400000;},
    d=>{Object.values(d.optionOrder)[0][1]=42;}
  ]){
    const data=JSON.parse(raw);
    mutate(data);
    store.set(slot,JSON.stringify(data));
    const next=tab(store);
    assert.ok(!next.$('resumeDialog').open);
    assert.equal(store.size,0);
    assert.equal(next.messages.length,1);
  }
});
test('Không ghi khi thi tuần, thách đấu hoặc không thể truy cập localStorage',()=>{
  const store=new Map(), t=tab(store);
  t.start(exams.find(e=>e.subject==='Tiếng Anh'));
  for(const flag of ['weekly','match']){
    t.ctx.activeExam={...t.ctx.activeExam,[flag]:{}};
    assert.equal(t.api.save(),false);
    delete t.ctx.activeExam[flag];
  }
  t.ctx.localStorage.getItem=()=>{throw Error('blocked');};
  assert.equal(t.api.save(),false);
  assert.doesNotThrow(()=>t.api.leave());
  assert.equal(store.size,0);
});
