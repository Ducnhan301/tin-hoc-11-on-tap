// Chạy đúng hàm đồng bộ của web với bộ nhớ tab, đồng hồ và Supabase giả.
const test = require('node:test');
const { strict: assert } = require('node:assert');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const html = readFileSync(join(__dirname,'../index.html'),'utf8');
const start = html.indexOf('const pendingKey =');
const end = html.indexOf('function start(exam, section)',start);
assert.ok(start > 0 && end > start);
function scenario(n, responses = []) {
  const owner = {id:'one',pending:Array.from({length:n},(_,i)=>({user_id:'one',attempt_id:String(i)}))};
  const calls=[], payloads=[], timers=[], storage=new Map(), events={};
  const nodes = {retryAttempt:{addEventListener(){}},saveNotice:{classList:{add(){},remove(){},toggle(){}}}};
  const sync = runInNewContext(html.slice(start,end) + '\n({cachePending,syncPending,restorePending})',{
    user:owner, $:id=>nodes[id], window:{addEventListener:(k,fn)=>{events[k]=fn;}},
    dialog:{open:false},refreshLeaderboard(){},
    sessionStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)},
    setTimeout:(fn,ms)=>timers.push({fn,ms}),
    client:{from:table=>({upsert:async (row,options)=>{
      payloads.push(row);
      calls.push([table,row.attempt_id,options.onConflict,options.ignoreDuplicates]);
      return {error:responses.shift()};
    }})}
  });
  sync.cachePending(owner);
  return {owner,calls,payloads,timers,cachePending:sync.cachePending,events,storage,send:()=>sync.syncPending(owner)};
}

test('Có mạng lại, đồng bộ bù 6 lượt liên tiếp bằng mã cũ', async ()=>{
  const s=scenario(6);
  await s.events.online();
  assert.equal(s.storage.size,0);
  assert.deepEqual(s.calls,Array.from({length:6},(_,i)=>['quiz_attempts',String(i),'user_id,attempt_id',true]));
  assert.equal(s.timers.length,0);
});

test('PT429 giữ hàng đợi trong tab, chỉ hẹn một lần và thử lại đúng lượt còn thiếu', async ()=>{
  const s=scenario(4,[null,{code:'PT429',message:'quiz_attempt_limit'}]);
  await s.send();
  await s.events.online();
  await s.send();
  assert.equal(s.timers.length,1);
  assert.equal(s.timers[0].ms,61000);
  const rows=JSON.parse(s.storage.get('on-tap-11.pending.one'));
  assert.deepEqual(rows.map(r=>r.attempt_id),['1','2','3']);
  assert.ok(rows.every(r=>!r.rejected));
  s.timers[0].fn();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(s.storage.size,0);
  assert.deepEqual(s.calls.map(c=>c[1]),['0','1','1','2','3']);
});

test('PT422 không làm kẹt các lượt hợp lệ hoặc tạo hẹn đồng bộ vô hạn', async ()=>{
  const s=scenario(3,[{code:'PT422',message:'quiz_attempt_invalid'}]);
  await s.send();
  assert.equal(s.owner.pending.length,1);
  assert.equal(s.owner.pending[0].rejected,true);
  assert.equal(s.calls.length,3);
  assert.equal(s.timers.length,0);
});

test('Thiếu cột answers thì gửi lại đúng mã lượt và giữ responses để chấm', async ()=>{
  for(const error of [{code:'PGRST204',message:"Could not find the 'answers' column"},
      {code:'42703',message:'column quiz_attempts.answers does not exist'},
      {code:'23514',message:'quiz_attempts_answers_size'}]) {
    const s=scenario(1,[error,null]);
    Object.assign(s.owner.pending[0],{answers:{schema:1}, responses:[['q1','0']]});
    await s.send();
    assert.equal(s.payloads.length,2);
    assert.ok(s.payloads[0].answers);
    assert.ok(!Object.hasOwn(s.payloads[1],'answers'));
    assert.equal(s.payloads[0].attempt_id,s.payloads[1].attempt_id);
    assert.deepEqual(s.payloads[0].responses,s.payloads[1].responses);
    assert.equal(s.owner.pending.length,0);
  }
});
test('Mất mạng hoặc lỗi cột khác không làm mất chi tiết lúc gửi lại',async ()=>{
  for(const error of [{code:'',message:'offline'},{code:'42703',message:'other column'}]){
    const s=scenario(1,[error,null]);
    const answers={schema:1,items:[{id:'x',choice:0,correct:true}]};
    s.owner.pending[0].answers=answers;
    s.cachePending(s.owner);
    await s.send();
    assert.equal(s.calls.length,1);
    assert.deepEqual(JSON.parse([...s.storage.values()][0])[0].answers,answers);
    await s.events.online();
    assert.deepEqual(s.payloads[1].answers,answers);
    assert.equal(s.storage.size,0);
  }
});
