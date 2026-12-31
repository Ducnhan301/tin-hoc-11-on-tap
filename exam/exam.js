import {displayWord} from './word-format.js';
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const app=$('app'), modal=$('modal');
  const esc = x => String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const rich = s => String(s??'').split(/(<\/?(?:b|i|u|sub|sup|code|math|mrow|mi|mn|mo|mfrac|msqrt|msub|msup|msubsup|mover|munder|munderover|mtext|mtable|mtr|mtd)>|&(?:amp|lt|gt);)/gi)
    .map((part,i)=>i%2?part:esc(part)).join('')
    .replace(/<math>/gi,'<span class="math-flow"><math>').replace(/<\/math>/gi,'</math></span>');
  const date = value => new Date(value).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'});
  const time = ms => {
    const seconds=Math.max(0,Math.ceil(ms/1000));
    return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  };
  const points = x => Number(x).toFixed(2).replace('.',',');
  const btn = (id,text,cls='')=>'<button type="button" id="'+id+'" class="'+cls+'">'+text+'</button>';
  const listen = (id,fn) => { if($(id)) $(id).onclick=fn; };
  const validId = id => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id);
  const base = new URL('./',location.href).href;
  const questionText=(q,text)=>q.plain===true?displayWord(text):rich(text);
  const link = id => base+'?id='+encodeURIComponent(id);
  const returnKey='on-tap-11.exam.return';
  const sharedPage=hash=>typeof hash==='string' &&
    /^#(?:contribute(?:\/(?:[a-zA-Z]|%[0-9A-Fa-f]{2}){1,64})?|submissions|moderation)$/.test(hash);
  const dashboardHash=hash=>['#word','#library'].includes(hash)||sharedPage(hash)?hash:'';
  const errors={
    exam_full:'Đề này đã đủ người làm.',exam_missing:'Không tìm thấy đề kiểm tra. Hãy kiểm tra lại link.',
    exam_login:'Phiên đăng nhập đã hết. Hãy đăng nhập lại.',exam_forbidden:'Chỉ người tạo được đóng link.',
    exam_invalid:'Dữ liệu chưa hợp lệ. Hãy kiểm tra lại.',
    PGRST202:'Máy chủ chưa cài chế độ kiểm tra. Bạn vẫn có thể ôn tập như thường.',
    '23505':'Biệt danh này đã có người dùng. Hãy chọn tên khác.'
  };
  const errorText=e=>errors[e?.message]||errors[e?.code]||'Chưa kết nối được máy chủ. Kiểm tra mạng và thử lại.';
  let practiceId=null, guardExit=null;
  function goHome(){location.assign('../');}
  listen('exitHome',()=>{
    if(running){
      const warning=practiceId?'Lựa chọn trong lần ôn riêng này sẽ không được lưu.':
        'Đồng hồ vẫn chạy khi bạn rời trang. Hệ thống ghi nhận một lần rời và tự nộp ở lần thứ 4. Chỉ phần đã lưu kịp mới được chấm.';
      ask('Về trang chủ?',warning,'Về trang chủ',()=>{
        if(!practiceId && running) away();
        goHome();
      });
    }else if(!guardExit?.('home')) goHome();
  });
  let id, client, uid, room, pollTimer, toastTimer, clockTimer;
  let draft,revision,events=[],queued=false,saving=false,dirty=false,delay,submit=false;
  let running=false, locked=false, hidden=false, lastTime, remaining, cacheKey, pendingRevision;
  let saveToken=0, localOK=true, offline=false, netAttempts=0;
  const storage = (which,fn) => { try{return fn(window[which]);}catch{return null;} };
  function toast(s){
    clearTimeout(toastTimer); $('toast').textContent=s;$('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,3500);
  }
  function openDialog(title,html){
    if(modal.open) modal.close();
    modal.innerHTML='<div class="stack"><div class="spread"><h2 id="dialog-title">'+esc(title)+'</h2>'+
      btn('cancelDialog','Đóng')+'</div>'+html+'</div>';
    modal.showModal();listen('cancelDialog',()=>modal.close());
  }
  function ask(title,detail,label,fn){
    openDialog(title,'<p>'+esc(detail)+'</p>'+btn('confirm',label,'primary'));
    listen('confirm',()=>{modal.close();fn();});
  }
  function poster(subject,title,detail){
    return '<div class="hero"><span class="eyebrow">'+esc(subject)+'</span><h2>'+esc(title)+'</h2><p>'+esc(detail)+'</p>'+
      '<svg viewBox="0 0 200 210" aria-hidden="true" fill="none"><g stroke="#86a4ff" opacity=".75"><path d="M-90 237Q98 180 118-8M-58 237Q119 180 137-8M-24 237Q140 180 156-8M13 237Q161 180 175-8"/></g>'+
      '<g stroke="#101f47" stroke-width="4" stroke-linejoin="round" transform="rotate(13 104 100)"><rect x="44" y="43" width="109" height="136" rx="10" fill="#ffce65"/><path d="M56 55H144V158L131 170H56Z" fill="white"/><path d="M76 59V40H90a10 10 0 1 1 20 0h14v19z" fill="#e3ff40"/><path d="M70 83h52m-52 16h36m-36 17h28m-28 29h19"/><path d="M91 128l10-10 14 13 35-44 13 10-47 58Z" fill="#e3ff40"/></g><path fill="#e3ff40" d="M31 43l5 16 16 5-16 5-5 16-5-16-16-5 16-5Z"/></svg></div>';
  }
  function screen(title,body){
    app.innerHTML='<h1>'+esc(title)+' <em>//</em></h1>'+body;
    document.title=title+' · Ôn tập 11';
    window.scrollTo({top:0,behavior:'instant'});
  }
  function blocked(message){
    screen('Kiểm tra','<section class="panel stack"><p role="alert">'+esc(message)+'</p>'+btn('retry','Thử lại','primary')+'<a href="../">Về trang ôn tập</a></section>');
    listen('retry',()=>location.reload());
  }
  async function rpc(action,input={},endpoint='quiz_exam_link'){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    try {
      const {data,error}=await client.rpc(endpoint,{p_action:action,p_input:input}).abortSignal(controller.signal);
      if(error) throw error;
      if(!data) throw Error('exam_missing');
      return data;
    } finally { clearTimeout(timeout); }
  }
  const wordRPC=(action,input)=>rpc(action,input,'quiz_word_exam');
  function login(message=''){
    const sharing=!id && sharedPage(location.hash);
    screen(sharing?'Đóng góp đề':'Kiểm tra','<div class="layout">'+poster('Ôn tập 11',sharing?'Gửi đề':id?'Lời mời':'Phòng thi',sharing?'File Word gốc · Tối đa 2 MB':id?'Kiểm tra qua link':'Tạo và quản lý đề')+
      '<section class="panel stack"><h2>Đăng nhập</h2><p>'+(sharing?'Đăng nhập để gửi tài liệu và theo dõi trạng thái duyệt.':id?'Đăng nhập để xem luật và thời gian làm bài. Đồng hồ chỉ chạy sau khi bạn bấm bắt đầu.':'Dùng tài khoản Google để tạo link, theo dõi lượt làm và xem kết quả.')+'</p>'+
      btn('google','Tiếp tục với Google','primary')+'<p class="error" id="note" role="alert">'+esc(message)+'</p></section></div>');
    listen('google',async()=>{
      $('google').disabled=true;
      try{
        if(!storage('sessionStorage',s=>{s.setItem(returnKey,id||dashboardHash(location.hash));return true;})) throw Error('storage');
        const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:base,queryParams:{prompt:'select_account'}}});
        if(error) throw error;
      }catch(e){$('note').textContent=e.message==='storage'?'Cho phép lưu dữ liệu trang này để giữ mã đề.':errorText(e);$('google').disabled=false;}
    });
  }
  function nickname(){
    screen('Biệt danh','<form class="panel stack" id="profile"><label>Tên hiển thị trên bảng điểm<input id="nickname" required maxlength="24" autocomplete="nickname"></label><button class="primary">Tiếp tục</button><p id="note" role="alert"></p></form>');
    $('profile').onsubmit=async e=>{
      e.preventDefault();
      const nickname=$('nickname').value.trim();
      if(!nickname) return;
      const {error}=await client.from('quiz_profiles').upsert({user_id:uid,nickname},{onConflict:'user_id',ignoreDuplicates:true});
      if(error) $('note').textContent=errorText(error); else location.reload();
    };
  }
  async function init(){
    const url=new URL(location.href);
    const callback=url.searchParams.has('code')||url.searchParams.has('error');
    const saved=callback?storage('sessionStorage',s=>s.getItem(returnKey)):null;
    const tab=dashboardHash(saved);
    id=url.searchParams.get('id')??(tab?null:saved);
    if(id!==null && id!=='' && !validId(id)) return blocked(errors.exam_missing);
    if(callback){
      history.replaceState(null,'',id?link(id):base+tab);
      storage('sessionStorage',s=>s.removeItem(returnKey));
    }
    if(!window.supabase) return blocked('Chưa tải được bộ đăng nhập. Hãy thử lại.');
    const store=['localStorage','sessionStorage'].map(k=>storage(k,s=>{s.setItem('exam-test','1');s.removeItem('exam-test');return s;})).find(Boolean);
    if(!store) return blocked('Hãy cho phép lưu dữ liệu trình duyệt để đăng nhập.');
    client=window.supabase.createClient('https://nbuwolquqmylzrawamqr.supabase.co','sb_publishable_qVaOK13Y4k7etDdUOdpKyg_Bx8-4_so',{
      auth:{flowType:'pkce',detectSessionInUrl:false,storage:store},
      global:{fetch:(url,options)=>{
        // A multipart upload may exceed the browser's 64 KiB keepalive budget.
        if(String(url).includes('/storage/v1/object/quiz-docx-private/')) {
          return fetch(url,{...options,keepalive:false,cache:'no-store',
            signal:options?.signal??AbortSignal.timeout?.(120000)});
        }
        return fetch(url,{...options,keepalive:options?.method==='POST' && typeof options.body==='string' && options.body.length<16000});
      }}
    });
    if(url.searchParams.has('error')) return login('Bạn đã hủy hoặc chưa hoàn tất đăng nhập.');
    if(url.searchParams.has('code')){
      const {error}=await client.auth.exchangeCodeForSession(url.searchParams.get('code'));
      if(error) return login('Không thể hoàn tất đăng nhập. Vui lòng thử lại.');
    }
    const {data:{session}}=await client.auth.getSession();
    if(!session||session.user.is_anonymous) return login();
    uid=session.user.id;
    client.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_OUT'||(session&&session.user.id!==uid)){
        if(running&&!practiceId) cache();
        stop(); location.reload();
      }
    });
    if(!id && sharedPage(location.hash)){
      // Opening a different contribution tab by URL must recheck its permissions.
      window.addEventListener('hashchange',()=>location.reload());
      window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
      const {mount}=await import('./contribute.js');
      return mount({screen,openDialog,modal,toast,client,
        rpc:(action,input={})=>rpc(action,input,'quiz_contribute')});
    }
    if(!id) return dashboard(await rpc('list'));
    cacheKey='on-tap-11.exam.'+uid+'.'+id;
    const data=await rpc('open',{id});
    if(data.mine&&!data.mine.finished) enter(data); else summary(data);
  }
  function dashboard({catalog,links,nickname}){
    $('name').textContent=nickname;
    screen('Tạo đề kiểm tra','<nav class="exam-tabs" aria-label="Nguồn đề">'+
      btn('stockTab','Đề có sẵn')+btn('wordTab','Từ file Word')+btn('libraryTab','Đề của tôi')+'</nav>'+
      '<div id="wordPane" hidden></div><div id="stock"><div class="layout"><section class="stack"><div id="poster"></div>'+
      '<div class="panel stack"><h2>Quy định</h2><p>Link mở trong 3 ngày. Mỗi tài khoản chỉ làm một lượt. Khi bạn đóng link, hệ thống nộp phần đã lưu và mở đáp án.</p></div></section>'+
      '<form class="panel stack" id="create"><h2>Thiết lập đề</h2><label>Môn học<select id="subject"></select></label><label>Đề có sẵn<select id="exam"></select></label>'+
      '<div class="pair"><label>Thời gian (phút)<input id="minutes" type="number" inputmode="numeric" required min="5" max="180" value="45"></label>'+
      '<label>Số người tối đa<input id="capacity" type="number" inputmode="numeric" required min="1" max="999999999" value="40"></label></div>'+
      '<p class="hint">Từ 5 đến 180 phút. Chỉ lấy câu chấm tự động.</p><button id="make" class="primary">Tạo link kiểm tra</button><p id="note" role="alert" hidden></p></form></div>'+
      '</div><section class="stack history" id="linkHistory"><h2>Link kiểm tra</h2><div class="list" id="links"></div></section>');
    const tabs=['stock','word','library'];
    let view=0;
    async function switchTab(tab,force=false){
      if(!force && (guardExit?.(tab)||$('wordPane').inert)) return;
      guardExit=null;
      if(tab==='home') return goHome();
      const turn=++view;
      const pane=$('wordPane');
      if(force) window.scrollTo({top:0,behavior:'instant'});
      for(const key of tabs) $(key+'Tab').setAttribute('aria-pressed',tab===key);
      $('stock').hidden=tab!=='stock';
      $('linkHistory').hidden=tab==='word';
      pane.hidden=tab==='stock';
      history.replaceState(null,'',base+(tab==='stock'?'':'#'+tab));
      if(pane.hidden){pane.replaceChildren();return;}
      pane.textContent='Đang mở…';
      try{
        const {mount}=await import('./upload.js');
        if(turn!==view) return;
        await mount({pane,tab,rpc:wordRPC,ask,toast,esc,link,openDialog,modal,
          startPractice,errorText,subjects:[...new Set(catalog.map(e=>e.subject))],
          active:()=>turn===view && pane.isConnected,setGuard:fn=>{guardExit=fn;},
          show:next=>switchTab(next,true)});
      }catch(e){if(turn===view) pane.textContent=errorText(e);}
    }
    for(const tab of tabs) listen(tab+'Tab',()=>switchTab(tab));
    switchTab(tabs.includes(location.hash.slice(1))?location.hash.slice(1):'stock');
    const subject=$('subject'),exam=$('exam');
    for(const name of new Set(catalog.map(e=>e.subject))) subject.add(new Option(name,name));
    if(catalog.some(e=>e.subject==='Toán')) subject.value='Toán';
    exam.onchange=()=>{
      const e=catalog.find(e=>e.id===exam.value);
      $('poster').innerHTML=poster('HK '+e.semester+' · '+e.title,e.subject,e.count+' câu hỏi');
    };
    subject.onchange=()=>{
      exam.replaceChildren();
      for(const e of catalog.filter(e=>e.subject===subject.value)) exam.add(new Option('HK '+e.semester+' · '+e.title+' · '+e.count+' câu',e.id));
      exam.onchange();
    };
    subject.onchange();
    $('create').onsubmit=async event=>{
      event.preventDefault();
      $('make').disabled=true;
      try{
        const data=await rpc('create',{exam:exam.value,minutes:Number($('minutes').value),capacity:Number($('capacity').value)});
        location.assign(link(data.id));
      }catch(e){$('make').disabled=false;$('note').hidden=false;$('note').textContent=errorText(e);}
    };
    $('links').innerHTML=links.map(l=>'<a class="item btn" href="'+esc(link(l.id))+'"><span><b>'+esc(l.subject)+' · '+esc(l.title)+'</b><small>'+
      (l.owner?'Bạn tạo':'Đã tham gia')+' · '+date(l.created)+' · '+l.used+'/'+l.capacity+' người</small></span><span class="chip">'+(l.closed?'Đã đóng':'Đang mở')+'</span></a>').join('')||'<p class="muted">Các đề bạn tạo hoặc tham gia sẽ hiện ở đây.</p>';
  }
  function board(data){
    if(!data.board?.length) return '<p class="muted">Chưa có bài '+(data.owner?'tham gia':'được nộp')+'.</p>';
    let rank=1;
    return '<div class="scroll"><table class="board"><thead><tr><th>#</th><th>Biệt danh</th><th>Điểm</th><th>Thời gian</th>'+(data.owner?'<th>Rời</th>':'')+
      '</tr></thead><tbody>'+data.board.map((r,i)=>{
        const prev=data.board[i-1];
        const badge=Number.isSafeInteger(r.dayStreak)&&r.dayStreak>0
          ? '<span class="day-badge" title="Chuỗi ngày học">'+r.dayStreak+' ngày</span>' : '';
        if(prev&&(prev.score!==r.score||prev.ms!==r.ms)) rank=i+1;
        return '<tr'+(r.me?' class="me"':'')+'><td>'+(r.score==null?'–':rank)+'</td><td>'+esc(r.name)+badge+(r.me?' (bạn)':'')+'</td><td>'+
          (r.score==null?'Đang làm':points(r.score))+'</td><td>'+time(r.ms)+'</td>'+(data.owner?'<td>'+r.away+'</td>':'')+'</tr>';
      }).join('')+'</tbody></table></div>';
  }
  function summary(data){
    stop();
    room=data;
    const m=data.mine, full=data.used>=data.capacity;
    if(m?.finished) storage('localStorage',s=>s.removeItem(cacheKey));
    const reason={away:'Tự nộp vì rời lần thứ 4',closed:'Người tạo đã đóng link',expired:'Link đã hết hạn',timeout:'Đã hết giờ',submitted:'Đã nộp bài'};
    const finished=m?.finished?'<section class="panel stack"><h2>'+esc(reason[m.reason])+'</h2><div class="score">'+points(m.score)+' / 10</div><p>Thời gian '+time(Date.parse(m.finished)-Date.parse(m.started))+' · Rời '+m.away+' lần</p></section>':'';
    const manage=data.owner?'<section class="panel stack"><h2>Link kiểm tra</h2><input readonly id="url" aria-label="Link kiểm tra" value="'+esc(link(id))+'"><div class="pair">'+
      btn('copy','Chép link','primary')+btn('share','Chia sẻ')+'</div>'+(!data.closed?btn('close','Đóng link','danger'):'')+'</section>':'';
    const rules='<section class="panel stack"><h2>Trước khi bắt đầu</h2><ol>'+
      '<li>Bạn có một lượt. Có thể sửa đáp án, đánh dấu và tải lại để làm tiếp. Đồng hồ vẫn chạy khi đóng trang.</li>'+
      '<li>Rời tab hoặc chuyển ứng dụng sẽ được ghi nhận. Tải lại có thể tính là một lần rời. Lần thứ 4 tự nộp. Không có Hỏi Acrux trong bài kiểm tra.</li>'+
      '<li>Hết giờ hoặc đóng link sẽ chốt phần máy chủ đã lưu. Khi mất mạng, hãy kết nối lại trước hạn.</li>'+
      '<li>Điểm quy về thang 10. Trắc nghiệm 0,25 điểm. Đúng 1–4 ý lần lượt được 0,1 / 0,25 / 0,5 / 1 điểm. Trả lời ngắn '+(data.subject==='Toán'?'0,5':'0,25')+' điểm.</li>'+
      '<li>Người tạo thấy điểm, thời gian và số lần rời. Bảng hạng theo biệt danh hiện sau khi nộp. Đáp án mở khi link đóng.</li></ol>'+
      '<label class="consent"><input type="checkbox" id="agree">Tôi đã đọc và đồng ý với luật thi</label><button id="start" class="primary" disabled>Bắt đầu làm bài</button></section>';
    const right=data.board?'<section class="panel stack"><div class="spread"><h2>Bảng xếp hạng</h2>'+btn('refresh','Cập nhật','link')+'</div><div id="board">'+board(data)+'</div><p class="hint">Điểm cao xếp trước. Bằng điểm thì ưu tiên thời gian ngắn hơn.'+(data.closed?'':' Đáp án mở khi link đóng.')+'</p></section>':
      data.closed||full?'<section class="panel stack"><h2>'+(data.closed?'Link đã đóng':'Đã đủ người làm')+'</h2><p>Không thể bắt đầu lượt mới.</p></section>':rules;
    screen(data.owner?'Quản lý đề':m?'Kết quả':'Đề kiểm tra','<div class="layout"><div class="stack">'+
      poster(data.title+' · '+(data.closed?'Đã đóng':'Đang mở'),data.subject,data.count+' câu · '+data.minutes+' phút')+
      '<div class="panel stack"><div>Người tạo · <b>'+esc(data.author||'Đã xóa tài khoản')+'</b></div><div id="used">'+data.used+'/'+data.capacity+' người đã vào làm</div>'+
      (!data.closed?'<p class="hint">Hạn nộp cuối · '+date(data.expires)+' (giờ Việt Nam)</p>':'')+'</div>'+finished+manage+'</div>'+right+'</div>'+
      '<p id="note" role="status"></p><section id="review" class="stack history"></section><a class="btn" href="./">Đề của tôi</a>');
    if(data.closed&&data.review) review(data);
    if($('agree')) $('agree').onchange=()=>$('start').disabled=!$('agree').checked;
    listen('start',async()=>{
      if(!$('agree').checked) return;
      $('start').disabled=true;
      try{
        const result=await rpc('start',{id});
        if(result.mine&&!result.mine.finished) enter(result); else summary(result);
      }catch(e){$('note').textContent=errorText(e);toast(errorText(e));$('start').disabled=false;}
    });
    listen('copy',async()=>{
      try{await navigator.clipboard.writeText(link(id));toast('Đã chép link');}
      catch{$('url').select();toast('Hãy chép link đã chọn.');}
    });
    if($('share')&&!navigator.share) $('share').hidden=true;
    listen('share',()=>navigator.share({title:'Kiểm tra '+data.subject,url:link(id)}).catch(()=>{}));
    listen('close',()=>ask('Đóng link?','Các bài đang làm sẽ được chấm theo phần đã lưu. Người tham gia được xem đáp án. Không thể mở lại.','Đóng link ngay',async()=>{
      try{summary(await rpc('close',{id}));}catch(e){toast(errorText(e));}
    }));
    const refresh=async()=>{
      try{
        const result=await rpc('poll',{id});
        if(running||room!==data) return;
        if(result.closed!==data.closed || !!result.mine!==!!m || (!data.board && (result.used>=result.capacity)!==full)) return location.reload();
        $('used').textContent=result.used+'/'+result.capacity+' người đã vào làm';
        if($('board')) $('board').innerHTML=board(result);
        $('note').textContent='';
      }catch(e){if($('note')) $('note').textContent=errorText(e);}
    };
    listen('refresh',refresh);
    if(!data.closed) pollTimer=setInterval(()=>{if(!document.hidden) refresh();},10000);
  }
  // Chỉ tách giữa các toán tử ngoài cùng. Giữ nguyên căn, chỉ số và phân số.
  function fitFormulas(root){
    for(const flow of root.querySelectorAll('.math-flow')){
      const math=flow.firstElementChild;
      if(!math||flow.clientWidth===0||flow.scrollWidth<=flow.clientWidth+1) continue;
      const chunks=[math.cloneNode(false)];
      let depth=0;
      for(const node of math.children){
        const op=node.localName==='mo'?node.textContent:'';
        const condition=node.localName==='mrow' && /^\(.*[≠∈].*\)$/.test(node.textContent);
        if(!depth && (condition||['=','⇔','⇒','≈'].includes(op)) && chunks.at(-1).childElementCount)
          chunks.push(math.cloneNode(false));
        if(['(','[','{'].includes(op)) depth++;
        if([')',']','}'].includes(op)) depth=Math.max(depth-1,0);
        chunks.at(-1).append(node.cloneNode(true));
      }
      if(chunks.length>1){
        flow.replaceChildren(...chunks.flatMap((chunk,i)=>i?[document.createElement('wbr'),chunk]:[chunk]));
        flow.classList.add('split');
      }
      if(flow.scrollWidth>flow.clientWidth+1){
        flow.title='Cuộn ngang để xem hết công thức';
        flow.classList.add('pan');
        if(!flow.closest('button')) flow.tabIndex=0;
      }
    }
  }
  function context(q){
    return (q.contextBlocks||[]).map(b=>{
      if(b.type==='table') return '<div class="scroll"><table>'+b.rows.map((row,i)=>'<tr>'+row.map(c=>i?'<td>'+rich(c)+'</td>':'<th>'+rich(c)+'</th>').join('')+'</tr>').join('')+'</table></div>';
      if(b.type==='image'&&/^data\/img\/[\w-]+\.(png|jpe?g|webp)$/i.test(b.src)) return '<button type="button" class="figure" title="Phóng to hình"><img src="../'+esc(b.src)+'" alt="'+esc(b.alt||'Hình của đề')+'"></button>';
      return '<p class="copy">'+rich(b.text)+'</p>';
    }).join('');
  }
  function stem(q){
    const prompt=q.plain===true?q.prompt:q.prompt.replace(/^\s*(?:<b>)?(?:Câu|Question)\s+\d+[.:](?:<\/b>)?\s*/iu,'');
    const title='<div class="stem copy">'+questionText(q,prompt)+'</div>';
    const blocks=context(q);
    return ['Tiếng Anh','Tin học'].includes(room.subject)?blocks+title:title+blocks;
  }
  document.addEventListener('click',e=>{
    const img=e.target.closest('.figure')?.querySelector('img');
    if(img) openDialog('Hình của đề','<img id="full" src="'+esc(img.src)+'" alt="'+esc(img.alt)+'">');
  });
  function readable(q,v){
    if(!v) return 'Chưa trả lời';
    if(q.type==='mcq') return [...v].map(k=>'ABCD'[k]).join(' hoặc ');
    if(q.type==='tf') return [...v].map((k,i)=>'abcd'[i]+') '+({'1':'Đúng','0':'Sai','-':'–'}[k])).join(' · ');
    return Array.isArray(v)?v.join(' hoặc '):v;
  }
  function review(data){
    const root=$('review');
    root.innerHTML='<h2>Đáp án và lời giải</h2>';
    data.questions.forEach((q,i)=>{
      const item=document.createElement('details'), answer=data.review[i], mine=data.mine?.draft.answers?.[i];
      const essay=q.type==='essay';
      item.innerHTML='<summary>Câu '+(i+1)+' · '+(essay?'Tự luận · Xem bài mẫu':esc(readable(q,answer.correct)))+'</summary>';
      item.ontoggle=()=>{
        if(!item.open||item.querySelector('.question')) return;
        const options=(q.options||q.statements||q.fields||[]).map((text,k)=>'<div class="copy">'+(q.fields?'':(q.options?'ABCD':'abcd')[k]+'. ')+questionText(q,text)+'</div>').join('');
        item.insertAdjacentHTML('beforeend','<div class="question stack">'+stem(q)+options+
          (data.mine?'<div class="copy">'+(essay?'Bài của bạn':'Bạn chọn')+' · '+esc(readable(q,mine))+'</div>':'')+
          (essay?'<div class="copy"><b>Bài mẫu</b>\n'+questionText(q,answer.correct)+'</div>':
            '<p><b>Đáp án · '+esc(readable(q,answer.correct))+'</b></p>')+
          (answer.solution?'<div class="copy">'+questionText(q,answer.solution)+'</div>':'')+'</div>');
        if(essay&&data.mine){
          const box=document.createElement('div');
          box.className='stack';
          box.innerHTML='<small>Tự đánh giá · Không tính điểm, chỉ hiện trong lần xem này</small>'+
            '<div class="pair" role="group" aria-label="Tự đánh giá"><button aria-pressed="false">Đã nhớ</button><button aria-pressed="false">Cần ôn lại</button></div>';
          const buttons=box.querySelectorAll('button');
          for(const button of buttons)button.onclick=()=>{
            for(const other of buttons)other.setAttribute('aria-pressed',String(other===button));
          };
          item.append(box);
        }
        fitFormulas(item);
      };
      root.append(item);
    });
  }
  const typeName={mcq:'Trắc nghiệm',tf:'Đúng / Sai',short:'Trả lời ngắn',word:'Điền một từ',essay:'Tự luận'};
  function completeness(q,v){
    if(!v||!v.replace(/[;\s]/g,'')) return '';
    if(q.type==='tf') return v==='----'?'':v.includes('-')?'partial':'done';
    if(q.fields&&v.split(';').some(x=>!x.trim())) return 'partial';
    return 'done';
  }
  function countDone(){
    return draft.answers.filter((v,i)=>completeness(room.questions[i],v)==='done').length;
  }
  function navigation(){
    const count=countDone();
    return '<div class="spread"><strong>Đã điền '+count+'/'+room.count+'</strong><small>'+draft.flags.length+' đánh dấu</small></div>'+
      '<div class="navgrid">'+room.questions.map((q,i)=>{
        const status=completeness(q,draft.answers[i]),mark=draft.flags.includes(i);
        return '<button class="'+status+(i===draft.pos?' here':'')+(mark?' flag':'')+'" data-go="'+i+'" aria-label="Câu '+(i+1)+
          (mark?', đánh dấu':'')+(status==='done'?', đã điền':status?', chưa đủ':', chưa làm')+'"'+(i===draft.pos?' aria-current="step"':'')+'>'+(i+1)+'</button>';
      }).join('')+'</div><small>Nền xanh · Đã điền<br>Góc vàng · Đánh dấu<br>Viền nét đứt · Chưa đủ ý</small>';
  }
  function updateNav(){
    const grid=$('sideNav').querySelector('.navgrid'), top=grid?.scrollTop||0;
    $('sideNav').innerHTML=navigation();
    $('sideNav').querySelector('.navgrid').scrollTop=top;
    $('jump').textContent='Câu '+(draft.pos+1)+'/'+room.count;
    $('away').textContent=practiceId?countDone()+'/'+room.count+' câu':'Rời '+Math.min(4,room.mine.away+events.length)+'/4';
  }
  function go(i){
    if(!running||locked||i<0||i>=room.count) return;
    if(modal.open) modal.close();
    draft.pos=i; question(); changed(150);
    window.scrollTo({top:0,behavior:'instant'});
    $('question').focus({preventScroll:true});
    const here=$('sideNav').querySelector('.here');
    if(here.offsetParent) here.parentElement.scrollTop=here.offsetTop-here.parentElement.offsetTop-90;
  }
  document.addEventListener('click',event=>{
    const target=event.target.closest('[data-go]');
    if(target&&running) go(Number(target.dataset.go));
  });
  function question(){
    const index=draft.pos, q=room.questions[index], v=draft.answers[index];
    const header='<div class="spread"><span class="chip">'+typeName[q.type]+'</span>'+btn('mark','Đánh dấu')+'</div><h2>Câu '+(index+1)+' / '+room.count+'</h2>';
    let html='';
    if(q.type==='mcq'){
      html=q.options.map((o,k)=>'<button class="pick" data-choice="'+k+'"><strong>'+'ABCD'[k]+'</strong><div class="copy">'+questionText(q,o)+'</div></button>').join('');
    }else if(q.type==='tf'){
      html=q.statements.map((s,k)=>'<div class="tf"><div class="copy"><b>'+'abcd'[k]+')</b> '+questionText(q,s)+'</div><div class="row" role="group" aria-label="Ý '+'abcd'[k]+'">'+
        '<button data-part="'+k+'" data-choice="1">Đúng</button><button data-part="'+k+'" data-choice="0">Sai</button></div></div>').join('');
    }else if(q.type==='essay'){
      html='<label>Bài viết của bạn<textarea rows="7" maxlength="4000" autocomplete="off">'+esc(v)+'</textarea></label>'+
        '<small>Tự đánh giá theo bài mẫu '+(practiceId?'sau khi nộp bài':'khi link đóng')+'. Câu này không tính điểm.</small>';
    }else if(q.type==='word'){
      html='<label>Điền một từ<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="128" value="'+esc(v)+'"></label>'+
        '<small>Không phân biệt chữ hoa, chữ thường. Bỏ qua khoảng trắng thừa.</small>';
    }else{
      const hint=q.formula?'Nhập công thức. Dùng dấu chấm để nối các phần.':q.requireReduced?'Nhập phân số tối giản dạng a/b.':
        q.power?'Nhập số thập phân hoặc dạng 10^n.':q.fields?'Điền đủ từng ô.':q.fraction?'Nhập phân số a/b hoặc số thập phân chính xác.':'Dùng dấu phẩy hoặc dấu chấm cho số thập phân.';
      html='<div class="panel stack"><p class="hint">'+hint+'</p>'+(q.fields||['Đáp số']).map((f,k)=>'<label><span>'+questionText(q,f)+'</span>'+
        '<input autocomplete="off" spellcheck="false" type="text" maxlength="'+(q.fields?64:128)+'" value="'+esc(v.split(';')[k])+'"></label>').join('')+'</div>';
    }
    const el=$('question');
    el.innerHTML=header+stem(q)+html+btn('clear','Xóa lựa chọn','link');
    fitFormulas(el);
    function paint(){
      const marked=draft.flags.includes(index);
      $('mark').textContent=marked?'Bỏ đánh dấu':'Đánh dấu';
      $('mark').setAttribute('aria-pressed',marked);
      el.querySelectorAll('[data-choice]').forEach(b=>{
        const a=draft.answers[index];
        const chosen=(q.type==='tf'?a[b.dataset.part]:a)===b.dataset.choice;
        b.classList.toggle('selected',chosen);
        b.setAttribute('aria-pressed',chosen);
      });
      $('clear').disabled=!draft.answers[index];
      updateNav();
    }
    listen('mark',()=>{
      if(locked) return;
      draft.flags=draft.flags.includes(index)?draft.flags.filter(i=>i!==index):draft.flags.concat(index);
      paint();changed();
    });
    listen('clear',()=>{
      if(locked) return;
      draft.answers[index]='';el.querySelectorAll('input,textarea').forEach(x=>x.value='');paint();changed();
    });
    el.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
      if(locked) return;
      if(q.type==='tf'){
        const parts=[...(draft.answers[index]||'----')];
        parts[b.dataset.part]=b.dataset.choice;
        draft.answers[index]=parts.join('');
      }else draft.answers[index]=b.dataset.choice;
      paint();changed();
    });
    el.querySelectorAll('input,textarea').forEach(input=>input.oninput=()=>{
      if(locked) return;
      if(q.type==='essay'||q.type==='word'){
        draft.answers[index]=input.value;
        paint();changed(450);return;
      }
      input.value=input.value.replaceAll(';','');
      draft.answers[index]=Array.from(el.querySelectorAll('input'),x=>x.value.trim()).join(';');
      paint();changed(450);
    });
    $('previous').disabled=index===0;
    $('next').textContent=index===room.count-1?(practiceId?'Chấm bài':'Nộp bài'):'Tiếp theo →';
    listen('previous',()=>go(index-1));
    listen('next',()=>index===room.count-1?confirmSubmit():go(index+1));
    paint();
  }
  function confirmSubmit(){
    if(locked) return;
    const unfilled=room.count-countDone();
    if(practiceId) return finishPractice(unfilled);
    ask('Nộp bài?',(unfilled?'Còn '+unfilled+' câu chưa điền đủ. ':'Đã điền đủ '+room.count+' câu. ')+
      'Bạn có '+draft.flags.length+' câu đánh dấu. Sau khi nộp không thể sửa đáp án.','Xác nhận nộp',()=>{
      submit=true;lock('Đang nộp bài…');changed(0);
    });
  }
  function cache(){
    if(!running) return;
    localOK=!!storage('localStorage',s=>{
      if(!dirty&&!events.length&&!submit) s.removeItem(cacheKey);
      else s.setItem(cacheKey,JSON.stringify({revision,draft,events,submit,pendingRevision}));
      return true;
    });
  }
  function restore(m){
    const saved=storage('localStorage',s=>JSON.parse(s.getItem(cacheKey)));
    revision=m.revision;
    draft=m.draft?.answers?m.draft:{answers:Array(room.count).fill(''),flags:[],pos:0};
    if(!saved) return;
    events=(saved.events||[]).filter(x=>validId(x)&&!m.events.includes(x)).slice(0,4);
    if(saved.draft?.answers?.length===room.count && (revision===saved.revision ||
        (revision===saved.pendingRevision && saved.pendingRevision===saved.revision+1))){
      draft=saved.draft;dirty=true;submit=!!saved.submit;
    }
  }
  function lock(message){
    locked=true;
    if(modal.open) modal.close();
    $('work').inert=true;
    $('jump').disabled=$('handIn').disabled=true;
    $('notice').hidden=false;
    $('notice').textContent=message;
  }
  function status(){
    if(!running) return;
    $('sync').classList.toggle('error',offline||!localOK);
    $('sync').textContent=offline?'Mất mạng':!localOK?'Không lưu cục bộ':dirty||saving?'Đang lưu…':'Đã lưu';
    if(offline){
      $('notice').hidden=false;
      $('notice').textContent=(locked?'Đã khóa bài. ':'')+(localOK?'Đang giữ bản nháp trên máy. ':'Chưa lưu được. ')+
        'Đang thử lại. Quá hạn chỉ chấm phần đã đến máy chủ.';
    }else if(!locked) $('notice').hidden=true;
  }
  function changed(ms=100){
    if(practiceId) return;
    dirty=true;saveToken++;cache();status();
    clearTimeout(delay);
    if(!ms) sync(); else delay=setTimeout(sync,ms);
  }
  function setTime(data){
    lastTime=performance.now();
    remaining=Date.parse(data.mine.deadline)-Date.parse(data.now);
  }
  function tick(){
    if(!running) return;
    const left=remaining-(performance.now()-lastTime);
    $('time').textContent=time(left);
    $('time').classList.toggle('late',left<=60000);
    if(left<=0&&!locked){
      lock('Đã hết giờ. Đang lấy kết quả từ máy chủ…');
      sync();
    }
  }
  function stop(){
    running=false;
    clearTimeout(delay);clearInterval(pollTimer);clearInterval(clockTimer);
    if(modal.open) modal.close();
    document.body.classList.remove('in-test');
    $('home').href='../';
  }
  async function sync(){
    if(!running||practiceId) return;
    if(saving){queued=true;return;}
    clearTimeout(delay);
    saving=true;queued=false;
    const token=saveToken, sending=dirty||submit||events.length>0;
    const payload=sending?{id,revision,events:events.slice(),draft:structuredClone(draft)}:{id};
    if(sending){pendingRevision=revision+1;cache();}
    try{
      const data=await rpc(sending?(submit?'submit':'save'):'poll',payload);
      if(!running) return;
      const m=data.mine;
      if(!m) return location.reload();
      if(m.finished) return summary(data);
      offline=false;netAttempts=0;setTime(data);
      events=events.filter(v=>!m.events.includes(v));
      room.mine=m;
      pendingRevision=null;
      if(data.stale||(!sending&&revision!==m.revision)){
        // Chỉ gửi lại bản nháp sau mất kết nối khi máy chủ đã nhận đúng các lựa chọn.
        const same=JSON.stringify(m.draft?.answers)===JSON.stringify(payload.draft?.answers)
          && JSON.stringify(m.draft?.flags)===JSON.stringify(payload.draft?.flags);
        if(!same){
          draft=m.draft;dirty=false;submit=false;
          question();
          toast('Bài đã thay đổi ở tab khác. Đã tải phần lưu trên máy chủ.');
        }else if(submit||dirty) queued=true;
      }else if(sending && token===saveToken) dirty=false;
      revision=m.revision;
      if(locked && !submit && remaining>0 && m.away+events.length<4){
        locked=false;$('work').inert=false;$('jump').disabled=$('handIn').disabled=false;
      }
      cache();$('away').textContent='Rời '+Math.min(4,m.away+events.length)+'/4';
      if(!locked) $('notice').hidden=true;
      tick();
    }catch(e){
      if(!running) return;
      if(e.message==='exam_invalid'){
        stop();
        storage('localStorage',s=>s.removeItem(cacheKey));
        blocked('Máy chủ không nhận bản nháp. Tải lại để tiếp tục với phần đã lưu.');
        return;
      }
      if(['exam_login','exam_profile','exam_missing'].includes(e.message)||e.code==='PGRST301'){
        cache();stop();blocked(errorText(e));return;
      }
      offline=true;
      cache();
      clearTimeout(delay);
      delay=setTimeout(sync,Math.min(7000,1000*2**Math.min(netAttempts++,3)));
    }finally{
      saving=false;status();
      if(queued&&running){queued=false;sync();}
    }
  }
  function startPractice(data){
    clearTimeout(toastTimer);$('toast').hidden=true;
    practiceId=data.id;
    enter(data);
  }
  function finishPractice(unfilled){
    ask('Chấm bài ôn?',(unfilled?'Còn '+unfilled+' câu chưa điền đủ. ':'')+
      'Điểm chỉ hiện trong lần ôn này. Bạn có thể làm lại bất cứ lúc nào.','Chấm bài',async()=>{
      if(locked) return;
      locked=true;$('work').inert=true;$('handIn').disabled=$('jump').disabled=true;
      try{
        const result=await wordRPC('grade',{id:practiceId,answers:draft.answers});
        stop();
        screen('Kết quả ôn riêng','<section class="panel stack"><h2>'+esc(room.title)+'</h2>'+
          '<div class="score">'+(result.score==null?'Tự đánh giá':points(result.score)+' / 10')+'</div><div class="pair">'+btn('again','Ôn lại','primary')+
          '<a class="btn" href="./#library" id="backLibrary">Đề của tôi</a></div></section><section id="review" class="stack history"></section>');
        review({...room,review:result.review,mine:{draft}});
        listen('again',()=>startPractice(room));
        listen('backLibrary',e=>{e.preventDefault();location.reload();});
      }catch(e){
        locked=false;$('work').inert=false;$('handIn').disabled=$('jump').disabled=false;
        toast(errorText(e));
      }
    });
  }
  function enter(data){
    stop();room=data;
    running=true;locked=false;dirty=false;submit=false;hidden=false;
    document.body.classList.add('in-test');
    $('home').removeAttribute('href');
    $('name').textContent=data.subject+' · '+data.title;
    if(practiceId) draft={answers:Array(data.count).fill(''),pos:0,flags:[]};
    else {restore(data.mine);setTime(data);}
    document.title='Làm bài · '+data.subject;
    app.innerHTML='<div class="timerbar"><div><div class="clock" id="time" role="timer"></div><div id="sync" aria-live="polite"></div></div>'+
      btn('jump','Câu','mobile')+'<div class="stack">'+btn('handIn','Nộp bài','primary')+'</div></div>'+
      '<div id="notice" class="error" role="alert" hidden></div><div id="work" class="test-grid"><div><section id="question" class="panel question" tabindex="-1"></section>'+
      '<div class="actions">'+btn('previous','← Trước')+'<small id="away"></small>'+btn('next','Tiếp theo →','primary')+
      '</div></div><aside class="side panel stack"><h2>Phiếu trả lời</h2><div class="stack" id="sideNav"></div></aside></div>';
    listen('handIn',confirmSubmit);
    listen('jump',()=>{
      openDialog('Phiếu trả lời',navigation());
      const current=modal.querySelector('.here');
      current?.scrollIntoView({block:'nearest'});
    });
    question();
    window.scrollTo({top:0,behavior:'instant'});
    if(practiceId){
      $('time').textContent='Ôn riêng';$('time').removeAttribute('role');
      $('sync').replaceWith(Object.assign(document.createElement('button'),{id:'exitPractice',className:'link',textContent:'Thoát ôn'}));
      listen('exitPractice',()=>ask('Thoát ôn riêng?','Lựa chọn trong lần ôn này sẽ không được lưu.','Thoát ôn',()=>location.reload()));
      $('handIn').textContent='Chấm bài';
      return;
    }
    if(submit||events.length+data.mine.away>=4) lock('Đang xác nhận nộp bài…');
    else if(data.mine.away+events.length) warn(data.mine.away+events.length);
    tick();status();
    clockTimer=setInterval(tick,300);
    pollTimer=setInterval(()=>{if(!document.hidden) sync();},5000);
    if(dirty||events.length||submit) sync();
  }
  function warn(n){
    openDialog('Đã rời '+n+'/4 lần','<p>Bạn vừa rời trang kiểm tra. Lần thứ 4 hệ thống tự nộp bài. Đồng hồ vẫn tiếp tục chạy.</p>');
    $('cancelDialog').textContent='Làm tiếp';
  }
  function away(){
    if(practiceId||!running||locked||hidden) return;
    hidden=true;
    events.push(crypto.randomUUID());
    const total=room.mine.away+events.length;
    if(total>=4){submit=true;lock('Đã rời lần thứ 4. Đang nộp bài…');}
    else warn(total);
    $('away').textContent='Rời '+total+'/4';changed(0);
  }
  function resume(){
    if(practiceId||!running||document.hidden) return;
    hidden=false;tick();sync();
  }
  document.addEventListener('visibilitychange',()=>document.hidden?away():resume());
  window.addEventListener('pagehide',away);
  window.addEventListener('pageshow',e=>{if(e.persisted) resume();});
  window.addEventListener('online',resume);
  window.addEventListener('offline',()=>{if(!practiceId){offline=true;status();}});
  init().catch(e=>e.message==='exam_profile'?nickname():blocked(errorText(e)));
})();
