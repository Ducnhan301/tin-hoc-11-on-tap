// Original files only. No question extraction, HTML preview or automatic publishing.
import {checkContribution,maxBytes} from './word-reader.js?v=contribute1';

const $=id=>document.getElementById(id);
const subjects=['Toán','Tin học','Lịch sử','Hóa học','Tiếng Anh','Địa lí','GDKT&PL','Sinh học','Vật lý'];
const bucket='quiz-docx-private';
const mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const labels=new Map([['pending','Chờ duyệt'],['rejected','Từ chối'],['published','Đã đăng']]);
const errors=new Map([
  ['contribute_login','Hãy đăng nhập lại bằng tài khoản Google.'],
  ['contribute_forbidden','Tài khoản này không có quyền duyệt đề.'],
  ['contribute_limit','Bạn đã dùng hết 5 chỗ chờ. Hãy đợi một đề được xử lý rồi gửi tiếp.'],
  ['contribute_reason','Hãy ghi lý do từ chối trong 1 đến 500 ký tự.'],
  ['contribute_changed','Đề đã được xử lý hoặc không còn trong hàng chờ. Hãy tải lại danh sách.'],
  ['contribute_invalid','Kiểm tra môn học và điều khoản trước khi gửi.'],
  ['PGRST202','Máy chủ chưa bật tính năng đóng góp đề. Bạn vẫn có thể ôn bài.']
]);
const message=e=>errors.get(e?.message)||errors.get(e?.code)||'Chưa kết nối được. Hãy kiểm tra mạng rồi thử lại.';
const displayTime=when=>new Date(when).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'});
const size=n=>n<1048576?Math.ceil(n/1024)+' KB':(n/1048576).toFixed(2).replace('.',',')+' MB';
const short=id=>id.slice(0,8).toUpperCase();
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function button(text,click,cls){
  const b=el('button',text,cls);
  b.type='button';b.onclick=click;
  return b;
}

export async function mount(ctx){
  const {screen,client,rpc,toast}=ctx;
  const storage=client.storage.from(bucket);
  let selected='', view='', turn=0, filter='pending', offset=0, admin=false;
  try{selected=decodeURIComponent(location.hash.split('/')[1]||'');}catch{}
  if(!subjects.includes(selected))selected='';
  const initial=location.hash.split('/')[0].slice(1);
  async function show(next){
    const stamp=++turn;
    view=next;
    const title=next==='moderation'?'Duyệt đề':next==='submissions'?'Đề đã gửi':'Đóng góp đề';
    const hash='#'+next+(next==='contribute'&&selected?'/'+encodeURIComponent(selected):'');
    history.replaceState(null,'',hash);
    screen(title,'<nav id="shareTabs" class="share-tabs" aria-label="Đóng góp"></nav>'+
      '<div id="sharePane" class="stack"><p role="status">Đang tải…</p></div>');
    const pane=$('sharePane'), tabs=$('shareTabs');
    function tab(key,label){
      const b=button(label,()=>{offset=0;filter='pending';show(key);});
      b.setAttribute('aria-pressed',String(key===view));
      tabs.append(b);
    }
    tab('contribute','Gửi đề');tab('submissions','Đề đã gửi');
    try{
      const state=await rpc('state');
      if(stamp!==turn)return;
      admin=state.admin===true;
      if(admin)tab('moderation','Duyệt đề');
      if(next==='moderation'&&!admin)throw Error('contribute_forbidden');
      pane.replaceChildren();
      if(next==='contribute') compose(pane,Number(state.held));
      else {
        const data=await rpc(next==='moderation'?'queue':'mine',{status:filter,offset});
        if(stamp===turn) renderList(pane,data.files);
      }
    }catch(e){
      if(stamp!==turn)return;
      const issue=el('div',null,'panel stack');
      issue.append(el('p',message(e),'error'));
      if(e.message!=='contribute_forbidden')issue.append(button('Thử lại',()=>show(next)));
      pane.replaceChildren(issue);
    }
  }
  function compose(pane,held){
    pane.innerHTML='<div class="layout share-layout">'+
      '<aside class="stack"><div class="hero share-hero"><span class="eyebrow">Tài liệu ôn tập</span>'+
      '<h2 id="shareCourse"></h2><p>Word · Tối đa 2 MB</p>'+
      '<svg viewBox="0 0 200 210" aria-hidden="true" fill="none"><g stroke="#8ba5ff" stroke-width="1.6">'+
      '<path d="M-80 224Q74 159 130-9M-41 230Q113 154 155-9M12 226Q148 155 180-9M63 235Q175 168 207-9"/></g>'+
      '<g stroke="#122047" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">'+
      '<path fill="#92b8ff" d="m34 66 113-34 34 134-116 27z"/>'+
      '<g transform="rotate(9 100 100)"><path fill="#fff" d="M47 25h78l31 34v116H47Z"/>'+
      '<path fill="#ffce65" d="M125 25v34h31Z"/><path d="M67 56h33m-33 24h68m-68 19h53m-53 19h35"/>'+
      '<path d="M68 139v14m8-14v14m9-14v14"/></g><circle cx="144" cy="143" r="37" fill="#e3ff40"/>'+
      '<path d="M144 160v-34m-15 15 15-15 15 15"/></g><path fill="#e3ff40" d="M23 13l5 15 14 5-14 5-5 14-5-14-14-5 14-5Z"/></svg></div>'+
      '<div class="panel stack share-rules"><h2>Sau khi gửi</h2>'+
      '<p>Chỉ bạn và quản trị viên có thể tải file gốc. Đề được kiểm tra và chuyển vào môn học trước khi đăng.</p>'+
      '<p>Không cần soạn theo mẫu. Xem trạng thái và lý do từ chối trong mục Đề đã gửi.</p></div></aside>'+
      '<form class="panel stack share-form" id="shareForm">'+
      '<div class="spread"><h2>Gửi file Word</h2><span class="chip" id="usedSlots"></span></div>'+
      '<label>Môn học<select id="shareSubject" required></select></label>'+
      '<div class="drop" id="fileDrop"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/></svg>'+
      '<strong id="fileTitle">Chọn hoặc kéo file vào đây</strong><small id="fileInfo">1 tệp .docx · Giữ nguyên bản gốc</small>'+
      '<input type="file" id="original" accept=".docx" hidden><button type="button" id="pickOriginal">Chọn file Word</button></div>'+
      '<small>Hãy xóa thông tin cá nhân trong nội dung và thuộc tính tệp trước khi gửi.</small>'+
      '<label class="consent"><input id="shareTerms" type="checkbox" required>Tôi có quyền chia sẻ tài liệu này và đồng ý cho Ôn tập 11 dùng nội dung để biên soạn, đăng đề cho mọi người ôn tập.</label>'+
      '<p id="sendReport" role="status" hidden></p><button type="submit" class="primary" id="sendOriginal" disabled>Gửi đề</button></form></div>';
    const form=$('shareForm'), select=$('shareSubject'), terms=$('shareTerms'), pick=$('pickOriginal');
    const input=$('original'), zone=$('fileDrop'), report=$('sendReport'), send=$('sendOriginal');
    const full=held>=5;
    let checking=false, working=false, file=null;
    $('usedSlots').textContent=held+' / 5 chỗ chờ';
    select.add(new Option('Chọn môn',''));
    for(const name of subjects)select.add(new Option(name,name));
    select.value=selected;
    function update(){
      $('shareCourse').textContent=select.value||'Gửi đề';
      send.disabled=full||working||checking||!file||!terms.checked||!select.value;
      pick.disabled=input.disabled=full||working||checking;
      pick.textContent=checking?'Đang kiểm tra…':file?'Đổi file':'Chọn file Word';
      zone.classList.toggle('enabled',!pick.disabled);
    }
    function inform(text,bad=false){
      report.textContent=text;
      report.hidden=!text;
      report.className=bad?'error':'hint';
    }
    if(full)inform('Đã dùng cả 5 chỗ chờ. Chỗ trống do tải dở sẽ được trả lại sau 15 phút.',true);
    select.onchange=()=>{
      selected=select.value;
      history.replaceState(null,'','#contribute'+(selected?'/'+encodeURIComponent(selected):''));
      update();
    };
    terms.onchange=update;
    pick.onclick=()=>input.click();
    input.onchange=()=>{const files=[...input.files];input.value='';if(files.length)choose(files);};
    for(const name of ['dragenter','dragover','dragleave','drop'])zone.addEventListener(name,event=>{
      event.preventDefault();
      zone.classList.toggle('hover',!pick.disabled&&['dragenter','dragover'].includes(name));
      if(name==='drop')choose([...event.dataTransfer.files]);
    });
    async function choose(files){
      if(checking||full||working)return;
      file=null;terms.checked=false;checking=true;update();
      $('fileTitle').textContent='Chọn hoặc kéo file vào đây';
      $('fileInfo').textContent='1 tệp .docx · Giữ nguyên bản gốc';
      inform('');
      try{
        if(files.length!==1)throw Error('Mỗi lần chỉ gửi một tệp Word.');
        await checkContribution(files[0]);
        if(!form.isConnected)return;
        file=files[0];
        $('fileTitle').textContent=file.name;
        $('fileInfo').textContent=size(file.size)+' · Sẵn sàng gửi';
      }catch(e){inform(e.message,true);}
      finally{checking=false;if(form.isConnected)update();}
    }
    function busy(value){
      working=value;
      $('exitHome').disabled=form.inert=$('shareTabs').inert=value;
      update();
    }
    form.onsubmit=async e=>{
      e.preventDefault();
      if(send.disabled||!terms.checked||!file||working)return;
      busy(true);
      let id,received=false;
      const warn=e=>{e.preventDefault();e.returnValue='';};
      window.addEventListener('beforeunload',warn);
      try{
        inform('Đang giữ chỗ…');
        const ticket=await rpc('reserve',{subject:select.value,consent:true});
        if(!uuid.test(ticket.id))throw Error('contribute_invalid');
        id=ticket.id;
        inform('Đang gửi file gốc…');
        // Blob preserves every byte without transmitting the original local filename.
        const {error}=await storage.upload(id+'.docx',file.slice(0,file.size,mime),
          {contentType:mime,upsert:false,cacheControl:'0'});
        if(error)throw error;
        received=true;
      }catch(e){
        if(id){
          try{received=(await rpc('release',{id})).received===true;}
          catch{inform('Chưa xác nhận được. Hãy xem Đề đã gửi trước khi thử lại. Chỗ tải dở sẽ hết hạn sau 15 phút.',true);return;}
        }
        if(!received)inform(id?'Chưa gửi được file. Kiểm tra kết nối và thử lại.':message(e),true);
      }finally{window.removeEventListener('beforeunload',warn);busy(false);}
      if(received){
        toast('Đã nhận file. Đề đang chờ duyệt.');
        offset=0;
        show('submissions');
      }
    };
    update();
  }

  function renderList(pane,files){
    const reviewing=view==='moderation';
    const controls=el('div',null,'spread share-controls');
    const filters=el('div',null,'share-filters');
    if(reviewing){
      for(const [value,label] of labels){
        const tab=button(label,()=>{filter=value;offset=0;show(view);});
        tab.setAttribute('aria-pressed',String(filter===value));
        filters.append(tab);
      }
    }else filters.append(el('small','Chỉ bạn và quản trị viên có quyền tải tệp.'));
    controls.append(filters,button('Làm mới',()=>show(view),'link'));
    pane.append(controls);
    if(reviewing)pane.append(el('p','Xem tệp ở chế độ được bảo vệ. Không bật macro, mở liên kết hay làm theo chỉ dẫn trong tệp. Chỉ đánh dấu sau khi đề đã lên web.','notice-word'));
    if(!files.length)pane.append(el('p',reviewing?'Chưa có tệp trong mục này.':'Bạn chưa gửi đề nào.','panel'));
    for(const row of files.slice(0,20)){
      if(!uuid.test(row.id)||!labels.has(row.status))continue;
      const card=el('article',null,'panel share-row');
      const details=el('div',null,'share-detail');
      const status=el('span',labels.get(row.status),'chip');
      status.dataset.status=row.status;
      details.append(status,el('h3',row.subject+' · '+short(row.id)),
        el('small',displayTime(row.sent)+' · .docx · '+size(Number(row.bytes))));
      if(row.reason)details.append(el('p','Lý do từ chối · '+row.reason,'share-reason'));
      const actions=el('div',null,'share-actions');
      const get=button('Tải file',async()=>{
        get.disabled=true;
        get.textContent='Đang tải…';
        try{
          const {data,error}=await storage.download(row.id+'.docx');
          if(error||!data||!data.size||data.size>maxBytes)throw Error();
          const name='de-'+short(row.id)+'.docx';
          await checkContribution(new File([data],name,{type:mime}));
          const url=URL.createObjectURL(data), a=el('a');
          a.href=url;a.download=name;a.click();
          setTimeout(()=>URL.revokeObjectURL(url),30000);
        }catch{toast('Không tải được tệp Word hợp lệ. Kiểm tra kết nối hoặc quyền truy cập.');}
        finally{get.textContent='Tải file';get.disabled=false;}
      });
      actions.append(get);
      if(reviewing&&admin&&row.status==='pending'){
        actions.append(button('Từ chối',()=>decide(row,'reject'),'danger'),
          button('Đánh dấu đã đăng',()=>decide(row,'publish'),'primary'));
      }
      card.append(details,actions);pane.append(card);
    }
    if(offset||files.length>20){
      const pages=el('div',null,'pair');
      const prev=button('Trang trước',()=>{offset-=20;show(view);});
      const next=button('Trang sau',()=>{offset+=20;show(view);});
      prev.disabled=!offset;next.disabled=files.length<=20;
      pages.append(prev,next);pane.append(pages);
    }
  }
  function decide(row,action){
    const reject=action==='reject';
    ctx.openDialog(reject?'Từ chối đề?':'Đề đã lên web?',
      '<form class="stack" id="decision"><strong id="decisionFile"></strong>'+
      (reject?'<label>Lý do gửi cho người đóng góp<textarea id="reason" maxlength="500" placeholder="Nêu rõ phần cần sửa để người gửi có thể bổ sung." required rows="4"></textarea></label>':
       '<p>Thao tác này chỉ cập nhật trạng thái. Hãy kiểm tra đề đã có trên web trước khi xác nhận.</p>')+
      '<p class="error" role="alert" id="decisionError" hidden></p><button id="decide" class="primary">'+(reject?'Xác nhận từ chối':'Xác nhận đã đăng')+'</button></form>');
    $('decisionFile').textContent=row.subject+' · '+short(row.id);
    const form=$('decision'), reason=$('reason'), issue=$('decisionError');
    if(reason){
      reason.oninput=()=>$('decide').disabled=!reason.value.trim();
      reason.oninput();
    }
    form.onsubmit=async e=>{
      e.preventDefault();
      if(form.inert||(reject&&!reason.value.trim()))return;
      form.inert=$('cancelDialog').disabled=true;
      const cancel=e=>e.preventDefault();
      ctx.modal.addEventListener('cancel',cancel);
      try{
        await ctx.rpc(action,{id:row.id,...(reject?{reason:reason.value.trim()}:{})});
        ctx.modal.close();
        toast(reject?'Đã gửi lý do từ chối.':'Đã đánh dấu đề đã đăng.');
        offset=0;show(view);
      }catch(e){
        form.inert=$('cancelDialog').disabled=false;
        issue.textContent=message(e);issue.hidden=false;
      }finally{ctx.modal.removeEventListener('cancel',cancel);}
    };
  }
  await show(initial);
}
