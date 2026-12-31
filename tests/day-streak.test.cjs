// Chạy JS của trang với đồng hồ và RPC giả. Phần SQL bên dưới chỉ đọc văn bản.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const read = path => readFileSync(join(__dirname,'..',path),'utf8').replaceAll('\r\n','\n');
const html = read('index.html');
const sql = read('supabase/day-streak.sql');
const source = html.slice(html.indexOf('function dayBadge('),html.indexOf('const studyHistory ='));
const midnight = Date.parse('2026-12-30T17:00:00Z');
const day = 86400000;
function makePage() {
  const nodes = {}, calls = [];
  let now = midnight-1000, timer, owner = {}, refreshes=0;
  const el=()=>({hidden:true,dataset:{},setAttribute(k,v){this[k]=v;},replaceChildren(...items){this.items=items;}});
  const $=id=>nodes[id]??=el();
  const ui = runInNewContext(source+';({createDayStreak,dayBadge})',{
    $, Date:class extends Date{static now(){return now;}},Event,
    document:{addEventListener(){},createElement:el,dispatchEvent(){refreshes++;}},
    window:{addEventListener(){}},screens:{leaderboard:{classList:{contains:()=>false}}},
    setTimeout(fn,ms){timer={fn,ms};},clearTimeout(){timer=null;}
  });
  const page = {
    $,calls,owner,badge:ui.dayBadge,
    advance(){now+=timer.ms;timer.fn();return new Promise(resolve=>setImmediate(resolve));},
    change(){owner={};page.api.reset();},
    get refreshes(){return refreshes;},
    response(count,current,best=8,hidden=false){
      const resetMs=midnight+(Math.floor((now-midnight)/day)+1)*day;
      return {data:{serverMs:now,resetMs,count,current,best,hidden,week:[0,0,0,0,3,3,count]}};
    }
  };
  page.api=ui.createDayStreak(()=>owner,args=>{calls.push({...args});return page.reply(args);},()=>page.restore());
  return page;
}

test('Khôi phục chỉ gọi một lần, chờ kết quả máy chủ và không giữ dữ liệu sau đăng xuất', async()=>{
  const p=makePage();
  p.reply=()=>({data:{...p.response(0,0).data,canRestore:true,restoresLeft:3}});
  let finish, requests=0;
  p.restore=()=>new Promise(resolve=>{requests++;finish=resolve;});
  await p.api.read();
  const button=p.$('dayRestore');
  assert.equal(button.hidden,false);
  const pending=button.onclick();
  await button.onclick();
  assert.equal(requests,1);
  assert.equal(button.disabled,true);
  assert.equal(p.$('dayCurrent').textContent,0);
  finish({data:{...p.response(0,8).data,canRestore:false,restoresLeft:2}});
  await pending;
  assert.equal(p.$('dayCurrent').textContent,8);
  assert.match(p.$('dayRestoreNotice').textContent,/2\/3/);
  assert.equal(button.hidden,true);
  p.change();
  assert.equal(p.$('dayCurrent').textContent,'');
  assert.equal(p.$('dayRestoreNotice').textContent,'');
  assert.equal(p.$('dayIntro').hidden,false);
});

test('Ẩn khôi phục khi máy chủ cũ, hết lượt hoặc thiếu dữ liệu', async()=>{
  const p=makePage();
  p.reply=()=>p.response(1,0);
  await p.api.read();
  assert.equal(p.$('dayRestore').hidden,true);
  p.reply=()=>({data:{...p.response(1,0).data,canRestore:true,restoresLeft:0}});
  await p.api.read();
  assert.equal(p.$('dayRestore').hidden,true);
  assert.match(p.$('dayRestoreNotice').textContent,/hết 3 lượt/);
  p.reply=()=>({error:{code:'PGRST202'}});
  await p.api.read();
  assert.equal(p.$('dayIntro').hidden,false);
  assert.equal(p.$('dayJoin').hidden,true);
  assert.equal(p.$('dayCard').hidden,true);
  assert.equal(p.$('dayWeek').items.length,0);
});

test('Đúng 0h Việt Nam, tải lại chuỗi từ máy chủ và cập nhật số câu còn thiếu',async()=>{
  const p=makePage();
  p.reply=()=>p.response(3,7);
  await p.api.read();
  assert.equal(p.$('dayCurrent').textContent,7);
  assert.equal(p.$('dayWeek').items[6].textContent,'T4');
  p.reply=()=>p.response(0,7);
  await p.advance();
  assert.equal(p.$('dayWeek').items[6].textContent,'T5');
  assert.match(p.$('dayStatus').textContent,/Còn 3 câu.*24 giờ/);
  assert.equal(p.$('dayCurrent').textContent,7);
  p.reply=()=>p.response(2,7);
  await p.api.read();
  assert.match(p.$('dayStatus').textContent,/Còn 1 câu/);
  p.reply=()=>p.response(0,0);
  for(let i=0;i<1440;i++) await p.advance();
  assert.equal(p.$('dayCurrent').textContent,0);
  p.reply=()=>p.response(3,1);
  await p.api.read();
  assert.equal(p.$('dayCurrent').textContent,1);
  assert.equal(p.$('dayBest').textContent,8);
});
test('Chờ vé ôn thật, chỉ gửi mã câu và vé. Phản hồi muộn không lộ sang tài khoản mới',async()=>{
  const p=makePage();
  let done;
  p.reply=()=>new Promise(resolve=>{done=resolve;});
  await p.api.submit(null,'guest');
  await p.api.submit({owner:{}},'other');
  const inflight=p.api.submit({owner:p.owner,ticketReady:Promise.resolve('ticket')},'q1');
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(p.calls,[{p_ticket:'ticket',p_question:'q1'}]);
  p.change();
  done(p.response(3,22,22));
  await inflight;
  assert.equal(p.$('dayCard').hidden,true);
  assert.equal(p.$('dayBest').textContent,'');
  const submit=html.slice(html.indexOf('function submitAnswer('),html.indexOf('function lockAnswer('));
  assert.match(submit,/if \(!activeExam.weekly && !activeExam.match\) \{\s*practiceSave.save\(\);\s*if \(!timedOut\) studyHistory.noteSubmission\(question.id\)/);
});
test('Ẩn chuỗi được xác nhận bởi máy chủ, lỗi mạng giữ cài đặt cũ, thiếu RPC thì ẩn tính năng',async()=>{
  const p=makePage();
  p.reply=()=>p.response(1,4);
  await p.api.read();
  const toggle=p.$('dayHide');
  toggle.checked=true;
  p.reply=()=>p.response(1,4,8,true);
  await toggle.onchange();
  assert.deepEqual(p.calls.at(-1),{p_hidden:true});
  assert.equal(p.refreshes,1);
  assert.equal(p.$('dayCurrent').textContent,4);
  toggle.checked=false;
  p.reply=async()=>{throw Error('offline');};
  await toggle.onchange();
  assert.equal(toggle.checked,true);
  assert.match(p.$('dayNotice').textContent,/Chưa lưu/);
  p.reply=()=>({error:{code:'PGRST202'}});
  await p.api.read();
  const n=p.calls.length;
  await p.api.read();
  assert.equal(p.calls.length,n);
  assert.ok(p.$('dayCard').hidden && p.$('dayPrivacy').hidden);
  for(const invalid of [0,-1,null,undefined,1.5,'<img src=x>'])assert.equal(p.badge(invalid),'');
  assert.match(p.badge(10),/10 ngày/);
});
test('SQL tĩnh · RLS, khóa theo tài khoản, vé và mã câu, không thay điểm hoặc công khai ngày học',()=>{
  for (const t of ['study_days','day_privacy']) assert.ok(sql.includes('alter table quiz_private.'+t+' enable row level security'));
  for (const marker of ["(auth.jwt()->>'is_anonymous') is distinct from 'false'",'pg_advisory_xact_lock',
    'c.owner_id=uid and c.attempt_id=p_ticket',"practice_bank(exam_id)->'keys'",'not (p_question=any(ids))',
    'yesterday+1','s.study_day=today-1',"at time zone 'Asia/Ho_Chi_Minh'",'primary key (owner_id,study_day)']) assert.ok(sql.includes(marker),marker);
  assert.doesNotMatch(sql,/grant (?:select|update|insert)|update public.quiz_attempts|drop table|truncate /i);
  const badge=sql.split('function quiz_private.day_badge(p_owner uuid)')[1].split('$$;')[0];
  assert.match(badge,/not exists.*p.hidden/);
  assert.match(badge,/max\(s.chain\) > 0/);
  assert.doesNotMatch(badge,/'(?:user_id|owner_id|week|best|hidden|study_day)'/);
  assert.match(sql,/revoke all on function quiz_private.day_badge\(uuid\) from public,anon,authenticated/);
});
test('SQL tĩnh · mỗi vị trí nối huy hiệu khớp đúng một lần cả cài mới và fix-audit',()=>{
  const targets=[...sql.matchAll(/\('([^(']+)\([^']*\)'::regprocedure,\s*\$a\$(.*?)\$a\$, '([^']+)'\)/gs)];
  assert.equal(targets.length,3);
  const files=[['fix-leaderboard','fix-audit'],['weekly','fix-audit'],['exam-mode']];
  targets.forEach(([,name,anchor,id],i)=>{
    for(const file of files[i]){
      const original=read('supabase/'+file+'.sql').split('create or replace function '+name+'(')[1].split(i===2?'$fn$;':'$$;')[0];
      assert.equal(original.split(anchor).length,2,name);
      assert.ok(original.includes('security definer'));
      const decorated=original.replace(anchor,anchor+' || quiz_private.day_badge('+id+')');
      assert.deepEqual(decorated.match(/order by[^\n]*/ig),original.match(/order by[^\n]*/ig));
    }
  });
});
