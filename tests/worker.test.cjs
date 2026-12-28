// Không kết nối Cloudflare, D1 hay nhà cung cấp AI. Chỉ dùng IP ví dụ của RFC 5737.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const read = file => readFileSync(join(__dirname,'..',file),'utf8');
const { exams } = require('../scripts/exam-keys.cjs')(read('index.html'),read);
const origin = 'https://test.invalid';
const json = (data,status) => Response.json(data,{ status });
const helpers = {
  json, limited: () => true, readValidProof: () => ({ nonce: 1 }),
  allowedModels: () => ({ has: () => true }), upstreamConfig: () => ({url:origin})
};
const success = () => json({choices:[{message:{content:'ok'}}]},200);
const ip = '192.0.2.1';
function request(address = ip, images = [], signal) {
  return new Request(origin + '/quiz/chat/completions', {
    method:'POST', headers:{'Content-Type':'application/json','CF-Connecting-IP':address},
    body:JSON.stringify({question:'test',images}), signal
  });
}

// Mô hình giao dịch để thử hành vi của handler. Không thực thi chuỗi SQL.
function environment(total = 1000, perIP = 500) {
  const db = {
    day:'', slots:new Map(), used:0,
    prepare(sql) { return {bind:(...values)=>({sql,values})}; },
    async batch(statements) {
      const [first,second] = statements;
      if (first.sql.startsWith('INSERT INTO quiz_daily_slots')) {
        const [ticket,day,tag,cap,ipCap] = first.values;
        assert.match(first.sql,/day=\?2 AND used>=\?4/);
        assert.match(first.sql,/day=\?2 AND ip_tag=\?3\) < \?5/);
        assert.match(second.sql,/WHERE EXISTS .*ticket=\?2 AND day=\?1/);
        assert.deepEqual(second.values,[day,ticket]);
        assert.match(tag,/^[\w+/]{43}=$/);
        if (day<this.day) return [{results:[]}];
        if (day>this.day) {this.day=day;this.used=0;this.slots.clear();}
        if (this.used>=cap || [...this.slots.values()].filter(x=>x===tag).length>=ipCap) return [{results:[]}];
        this.slots.set(ticket,tag);
        this.used++;
        if (this.lostClaim) {this.lostClaim=false;throw new Error('lost response');}
        return [{results:[{ticket}]}];
      }
      assert.match(first.sql,/UPDATE quiz_daily SET used=used-1 .*day=\?1 .*ticket=\?2/);
      assert.match(second.sql,/DELETE FROM quiz_daily_slots WHERE day=\?1 AND ticket=\?2/);
      const [day,ticket]=first.values;
      assert.deepEqual(second.values,[day,ticket]);
      if (this.day===day && this.slots.delete(ticket)) this.used--;
      if (this.lostRefund) {this.lostRefund=false;throw new Error('lost response');}
      return [];
    }
  };
  return {QUIZ_DB:db, QUIZ_DAILY_LIMIT:total, QUIZ_IP_DAILY_LIMIT:perIP,
    QUIZ_ALLOWED_MODEL:'openrouter::nvidia/nemotron-3.5-super-vl:free',TURNSTILE_SECRET:true,TURNSTILE_SITE_KEY:true,REQUIRE_TURNSTILE:'true',
    QUIZ_IP_LIMIT:{},QUIZ_PROOF_LIMIT:{},OPENROUTER_API_KEY:true,PROOF_SECRET:crypto.randomUUID()};
}
async function ask(env,address,signal) {
  const {handleQuiz}=await import('../worker/quiz.mjs');
  return handleQuiz(request(address,[],signal),env,origin,{},helpers);
}

test('Ghép với Worker mẫu, xác nhận mọi bộ hình và chặn hình bị thay thế', async t => {
  const dir=mkdtempSync(join(tmpdir(),'quiz-build-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const base=join(dir,'base.mjs'), out=join(dir,'compiled.mjs');
  writeFileSync(base,[
    'async function checkTurnstile(request, env, origin, token) {',
    '  const result = {action:token};',
    '  return result.action === "acrux_proxy";',
    '}',
    'var index_default = {',
    '  async fetch(request, env) {',
    '    const url = new URL(request.url), origin = url.origin, cors = {};',
    '    const {json,limited,mintProof,readValidProof,upstreamConfig,allowedModels}=env.helpers;',
    '    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });',
    '    return Response.json(await checkTurnstile(request,env,origin,"acrux_proxy"));',
    '  }',
    '};',
    'export default index_default;'
  ].join('\n'));
  const built=execFileSync(process.execPath,[join(__dirname,'../worker/build.mjs'),base],{encoding:'utf8'});
  writeFileSync(out,built);
  execFileSync(process.execPath,['--check',out]);
  const worker=(await import(pathToFileURL(out).href)).default;
  const env={...environment(),helpers};
  const task=[];
  const ctx={waitUntil:p=>task.push(p)};
  assert.equal(await (await worker.fetch(new Request(origin+'/config'),env,ctx)).json(),true);
  assert.equal((await (await worker.fetch(new Request(origin+'/quiz/config'),env,ctx)).json()).requireTurnstile,true);
  const ai=t.mock.method(globalThis,'fetch',success);
  let count=0, questions=0;
  for (const q of exams.flatMap(e=>e.questions)) {
    const urls=(q.contextBlocks||[]).filter(b=>b.type==='image').map(b=>
      'data:image/png;base64,'+readFileSync(join(__dirname,'..',b.src)).toString('base64'));
    if (!urls.length)continue;
    const result=await worker.fetch(request(ip,urls),env,ctx);
    assert.equal(result.status,200,q.id);
    count+=urls.length;questions++;
  }
  assert.equal((await worker.fetch(request(ip,['data:image/png;base64,AAAA']),env,ctx)).status,400);
  assert.equal(ai.mock.callCount(),questions);
  assert.equal(task.length,questions+2);
  await Promise.all(task);
  assert.equal(count,78);
  assert.equal(questions,72);
  t.diagnostic(count+' hình · '+questions+' câu · '+new Set(exams.map(e=>e.subject)).size+' môn');
});

test('Hai IP, nhiều yêu cầu đồng thời và trần chung trước khi gọi AI', async t => {
  const ai=t.mock.method(globalThis,'fetch',success);
  const env=environment(3,2);
  const replies=await Promise.all(Array.from({length:8},()=>ask(env)));
  assert.equal(replies.filter(r=>r.status===200).length,2);
  assert.equal(replies.filter(r=>r.status===429).length,6);
  assert.equal((await ask(env,'192.0.2.2')).status,200);
  assert.equal((await ask(env,'192.0.2.3')).status,429);
  assert.equal(ai.mock.callCount(),3);
  assert.equal(env.QUIZ_DB.used,3);
});

test('Hoàn đúng một lượt khi lỗi HTTP, mạng, nội dung rỗng, JSON lỗi hoặc mất phản hồi D1', async t => {
  const env=environment(2,2), db=env.QUIZ_DB;
  let answer=success;
  t.mock.method(globalThis,'fetch',()=>answer());
  assert.equal((await ask(env)).status,200);
  for (const [reply,status] of [
    [()=>new Response(null,{status:429}),429], [()=>new Response(null,{status:500}),502],
    [()=>{throw new Error('network');},503], [()=>new Response('malformed'),502],
    [()=>json({choices:[{message:{content:' '}}]},200),502],
    [()=>json({error:{},choices:[{message:{content:'partial'}}]},200),502],
    [()=>json({choices:[{finish_reason:'error',message:{content:'partial'}}]},200),502]
  ]) {
    answer=reply;db.lostRefund=true;
    assert.equal((await ask(env)).status,status);
    assert.equal(db.used,1);
    assert.equal(db.slots.size,1);
  }
  db.lostClaim=true;answer=success;
  assert.equal((await ask(env)).status,503);
  assert.equal(db.used,1);
  assert.equal((await ask(env)).status,200);
});

test('Hết 45 giây khi đợi tiêu đề hoặc thân trả lời và hủy từ trình duyệt đều hoàn lượt', async t => {
  const env=environment(1,1);
  let expire;
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{assert.equal(ms,45000);expire=fn;return 1;});
  const controller=new AbortController();
  const seen=[];
  t.mock.method(globalThis,'fetch',(_,init)=>{
    seen.push(init.signal);
    if (seen.length===1) {queueMicrotask(expire);return new Promise(()=>{});}
    if (seen.length===2) return {ok:true,json(){queueMicrotask(expire);return new Promise(()=>{});}};
    queueMicrotask(()=>controller.abort());
    return new Promise(()=>{});
  });
  for (const status of [504,504,502]) {
    const response=await ask(env,ip,controller.signal);
    assert.equal(response.status,status);
    assert.ok(seen.at(-1).aborted);
    assert.equal(env.QUIZ_DB.used,0);
    assert.equal(env.QUIZ_DB.slots.size,0);
  }
});

test('Đổi ngày lúc 0 giờ Việt Nam, yêu cầu lỗi hôm trước không trừ lượt hôm sau',async t=>{
  let now=Date.parse('2026-12-28T16:59:59Z'),release;
  t.mock.method(Date,'now',()=>now);
  const env=environment(1,1);
  let started;
  const ready=new Promise(resolve=>{started=resolve;});
  t.mock.method(globalThis,'fetch',()=>{
    if(release)return success();
    return new Promise(resolve=>{release=resolve;started();});
  });
  const old=ask(env);
  await ready;
  const tag=[...env.QUIZ_DB.slots.values()][0];
  now+=1000;
  assert.equal((await ask(env)).status,200);
  assert.equal(env.QUIZ_DB.day,'2026-12-29');
  assert.notEqual([...env.QUIZ_DB.slots.values()][0],tag);
  release(new Response(null,{status:500}));
  assert.equal((await old).status,502);
  assert.equal(env.QUIZ_DB.used,1);
  assert.equal((await ask(env)).status,429);
});
