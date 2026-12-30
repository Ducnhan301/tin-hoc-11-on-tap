import {format,encodeItem} from './word-format.js';
import {reviewImport,reviewChoice} from './word-review.js';
import {readWord,parseQuestion,types} from './word-reader.js';

const $=id=>document.getElementById(id);
const messages={
  word_limit:'Bạn đã lưu 20 đề. Hãy xóa bớt một đề trước khi lưu.',
  word_missing:'Đề này không còn trong thư viện của bạn.',
  word_invalid:'Đề chưa đúng mẫu. Hãy kiểm tra nội dung và đáp án.',
  word_ungraded:'Link có điểm cần ít nhất một câu chấm tự động. Bạn vẫn có thể ôn riêng đề tự luận.',
  word_size:'Nội dung văn bản quá lớn. Hãy chia đề thành các tệp nhỏ hơn.',
  PGRST202:'Chưa cài phần lưu đề Word trên máy chủ. Đề có sẵn vẫn dùng được.'
};
const issue=(e,ctx)=>messages[e.message]||messages[e.code]||ctx.errorText(e);
const fileIcon='<svg viewBox="0 0 76 78" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="M19 12 57 6l9 57-40 6z" fill="var(--gold)"/><path d="M10 10h36l13 13v44H10z" fill="var(--paper)"/><path d="M46 10v13h13M22 36h24M22 45h17M22 54h12"/><circle cx="56" cy="56" r="15" fill="var(--lime)" stroke="var(--deep)"/><path d="m50 56 4 4 8-9" stroke="var(--deep)"/></g></svg>';

export async function mount(ctx){
  const {pane,tab,show,active}=ctx;
  if(tab==='library'){
    try {await library(ctx);}
    catch(e){
      if(!active())return;
      pane.innerHTML='<div class="panel stack"><p class="error" role="alert"></p><button id="tryLibrary">Thử lại</button></div>';
      pane.querySelector('p').textContent=issue(e,ctx);
      $('tryLibrary').onclick=()=>show('library');
    }
    return;
  }
  pane.innerHTML='<div class="layout word-start"><section class="panel stack"><div class="spread"><h2>Tạo đề từ file Word</h2><span class="chip">.docx</span></div>'+
    '<p>File được đọc trên thiết bị này. Chỉ khi bạn bấm lưu, nội dung đề và đáp án mới được gửi vào thư viện riêng.</p>'+
    '<label class="consent"><input type="checkbox" id="terms">Tôi đồng ý chỉ dùng tài liệu mình có quyền chia sẻ và không đưa dữ liệu cá nhân vào đề.</label>'+
    '<div class="drop" id="drop">'+fileIcon+'<strong id="dropText">Kéo tệp vào đây</strong><small>1 file .docx · Tối đa 2 MB · 200 câu</small>'+
    '<input id="docx" type="file" accept=".docx" hidden disabled><button type="button" class="primary" id="choose" disabled>Chọn file Word</button></div>'+
    '<p role="alert" id="fileError" class="error" hidden></p>'+
    '<p class="hint">Nhận bảng, chỉ số và đánh số tự động. Bỏ qua đầu và chân trang. Chưa nhận hình hoặc công thức Word.</p></section>'+
    '<aside class="panel stack guide"><h2>Cách soạn đề</h2><p>Mỗi câu bắt đầu bằng <b>Câu 1.</b> hoặc số tự động. Nếu đánh số lại, hãy ghi cùng tên phần ở đề và ở đáp án.</p>'+
    '<div><h3>01 &nbsp; Trắc nghiệm</h3>Viết đủ A. đến D. Dùng * hoặc bảng đáp án cuối file.<code>*B. Hà Nội</code></div>'+
    '<div><h3>02 &nbsp; Đúng / Sai</h3>Khi không có bảng đáp án, ghi [Đ] hoặc [S] ở cả bốn ý a) đến d).<code>a) [Đ] Số 2 là số chẵn.<br>b) [S] Số 3 là số chẵn.</code></div>'+
    '<div><h3>03 &nbsp; Trả lời ngắn</h3>Ghi một số nguyên, số thập phân hoặc phân số.<code>Đáp án: 2,5</code></div>'+
    '<div><h3>04 &nbsp; Đáp án cuối file</h3>Đặt tiêu đề ĐÁP ÁN rồi ghi bảng ngang, bảng dọc hoặc từng dòng.<code>1A 2C<br>61: Đ S Đ S<br>66: 2,5</code></div>'+
    '<div><h3>05 &nbsp; Nghe và điền một từ</h3>Ghi tiêu đề phần nghe. Với câu điền từ, thêm các cách viết được chấp nhận khi xem trước.<code>Phần I. Listening<br>Question 1. The sky is ____.<br>Đáp án: blue</code></div>'+
    '<div><h3>06 &nbsp; Viết lại câu và đoạn văn</h3>Đặt tiêu đề Tự luận hoặc Writing, đánh số câu và ghi bài mẫu ở phần đáp án. Người làm tự đánh giá, không cộng điểm.</div>'+
    '<p class="hint">Có thể thêm một dòng <b>Giải thích:</b> cuối mỗi câu.</p></aside></div>';
  const zone=$('drop'), input=$('docx'), pick=$('choose'), consent=$('terms'), error=$('fileError');
  const guide=pane.querySelector('.guide');
  const download=document.createElement('a');
  download.href='de-mau.docx'; download.download='de-mau.docx';download.className='btn sample';
  const samples=document.createElement('div');
  samples.className='samples';
  const second=download.cloneNode();
  second.href=second.download='de-mau-bang-dap-an.docx';
  download.textContent='↓ Mẫu dấu *';second.textContent='↓ Mẫu bảng đáp án';
  samples.append(download,second);
  pane.querySelector('.word-start section').insertBefore(samples,consent.parentElement);
  let reading=false;
  function controls(){
    pick.disabled=input.disabled=reading||!consent.checked;
    consent.disabled=reading;
    pick.textContent=reading?'Đang đọc…':'Chọn file Word';
    zone.classList.toggle('enabled',!pick.disabled);
    $('dropText').textContent=reading?'Đang đọc trên máy…':'Kéo tệp vào đây';
  }
  consent.onchange=()=>{controls();error.hidden=true;};
  pick.onclick=()=>input.click();
  input.onchange=()=>{const files=Array.from(input.files);input.value='';if(files.length) load(files);};
  for(const ev of ['dragenter','dragover','dragleave','drop']) zone.addEventListener(ev,event=>{
    event.preventDefault();
    zone.classList.toggle('hover',!pick.disabled&&['dragenter','dragover'].includes(ev));
    if(ev==='drop') load(Array.from(event.dataTransfer.files));
  });
  async function load(files){
    if(reading)return;
    error.hidden=true;
    if(!consent.checked||files.length!==1){
      error.hidden=false;
      error.textContent=!consent.checked?'Hãy đồng ý điều khoản trước khi chọn file.':'Mỗi lần chỉ chọn một tệp Word.';
      return;
    }
    reading=true;controls();
    try{
      const doc=await readWord(files[0]);
      if(active()) editor(ctx,doc,guide,files[0].name);
    }catch(e){
      if(!active())return;
      reading=false;controls();
      error.textContent=e.message;
      error.hidden=false;
      error.scrollIntoView({block:'nearest'});
    }
  }
}

// Use explicit Word headings only. A file name or a question about a subject is not a subject declaration.
export function wordHeading(notes,subjects){
  const names=new Map([...subjects,'Vật lý'].map(name=>[name.toLowerCase(),name]));
  const labels=new Set(),codes=new Set();
  for(const note of notes){
    for(const line of note.normalize('NFC').split(/[\n|]/)){
      const m=/^\s*môn(?:\s+học)?\s*:\s*(.+?)\s*(?:[–—-]\s*mã\s+đề\s*:?\s*\d+)?\s*$/iu.exec(line);
      if(m)labels.add(m[1].trim().toLowerCase().replace(/\s+/g,' ').replace(/^vật lí$/u,'vật lý'));
      const code=/\bmã\s+đề\s*:?\s*(\d{1,12})\s*$/iu.exec(line);
      if(code)codes.add(code[1]);
    }
  }
  const subject=labels.size===1?names.get([...labels][0]):undefined;
  return {subject,code:codes.size===1?[...codes][0]:undefined};
}

function editor(ctx,doc,guide,fileName){
  const {blocks,title,meta}=doc;
  const {pane,subjects,esc,show,ask,toast,rpc,active,setGuard}=ctx;
  pane.innerHTML='<section class="panel stack edit-head"><div class="spread"><h2>Xem trước đề</h2><button class="link" id="replaceFile">Đổi file</button></div>'+
    '<div class="hint" id="sourceFile"></div>'+
    '<div class="meta-grid"><label>Tên đề<input id="docTitle" autocomplete="off" placeholder="Nhập tên đề" required maxlength="100"></label>'+
    '<label>Môn học<select id="docSubject" autocomplete="off" required><option value="">Chọn môn</option></select></label></div>'+
    '<p id="titleError" class="hint" role="status"></p><div id="importInfo" class="stack"></div></section>'+
    '<div class="edit-grid"><aside class="panel stack scan"><div class="spread"><h2>Phiếu câu hỏi</h2><span class="chip" id="total"></span></div>'+
    '<button id="findIssue" class="error" hidden></button><div class="navgrid" id="docNav"></div>'+
    '<small>Chọn số để xem và sửa câu. Dấu ! chỉ câu cần sửa.</small><button id="store" class="primary" disabled>Lưu vào Đề của tôi</button>'+
    '<p role="alert" class="error" hidden id="storeIssue"></p></aside>'+
    '<section id="inspect" class="panel stack" tabindex="-1"><div class="spread"><h2 id="number"></h2><span id="kind" class="chip"></span></div>'+
    '<p id="lineIssue" role="alert" class="error" hidden></p><div id="keyDecision" class="exceptions stack" hidden></div><div id="preview" class="stack"></div>'+
    '<label>Dạng câu<select id="docType"><option value="">Nhận dạng từ đề</option><option value="word">Điền một từ</option><option value="essay">Tự luận</option><option value="short">Trả lời ngắn bằng số</option></select></label>'+
    '<label for="source">Sửa nội dung câu hỏi</label><textarea id="source" spellcheck="false" rows="7" aria-describedby="lineIssue"></textarea>'+
    '<small id="formatHelp" hidden>Giữ nguyên các cặp thẻ khi sửa chỉ số hoặc bảng. Nếu sửa câu, hãy kiểm tra lại đáp án.</small>'+
    '<details id="help"><summary>Xem quy tắc soạn đề</summary></details>'+
    '<div class="pair"><button id="before">Câu trước</button><button id="after">Câu sau</button></div></section></div>';
  $('help').append(guide);
  const heading=wordHeading(doc.notes,subjects);
  const category=heading.subject&&!subjects.includes(heading.subject)?'Khác':heading.subject;
  $('sourceFile').textContent='Tệp đã chọn · '+fileName;
  $('docTitle').value=title||(heading.subject?heading.subject+(heading.code?' · Mã đề '+heading.code:''):'');
  for(const subject of [...subjects,'Khác']){
    const label=category==='Khác'&&subject==='Khác'?heading.subject+' (nhóm Khác)':subject;
    $('docSubject').add(new Option(label,subject));
  }
  $('docSubject').value=category||'';
  if(category==='Khác')doc.notices.unshift('Trong tệp ghi môn '+heading.subject+'. Thư viện lưu môn này trong nhóm Khác.');
  const check=i=>parseQuestion(blocks[i],i,doc);
  const checks=blocks.map((_,i)=>check(i));
  let current=0,busy=false;
  window.scrollTo({top:0,behavior:'instant'});
  const uploadOnly=()=>active()&&$('docNav');
  const warn=e=>{if(uploadOnly()){e.preventDefault();e.returnValue='';}};
  window.addEventListener('beforeunload',warn);
  function release(){window.removeEventListener('beforeunload',warn);setGuard(null);}
  function leave(tab){
    if(!busy) ask('Bỏ bản đang sửa?','Nội dung chưa lưu sẽ mất khi rời trang.','Bỏ bản nháp',()=>{release();show(tab);});
    return true;
  }
  setGuard(leave);
  $('replaceFile').onclick=()=>leave('word');
  $('total').textContent=blocks.length+' câu';
  const keys=blocks.map((_,i)=>{
    const key=document.createElement('button');
    key.onclick=()=>select(i,true);
    $('docNav').append(key);
    return key;
  });
  const included=(_,i)=>doc.audio!=='omit'||!meta[i].listening;
  const problem=(c,i)=>included(c,i)&&c.error;
  const pending=reviewImport(doc,()=>{
    checks.forEach((_,i)=>{checks[i]=check(i);keyState(i);});
    preview();
  });
  function validate(){
    const count=checks.filter(problem).length;
    const selected=checks.filter(included);
    const kept=selected.length;
    $('total').textContent=kept===blocks.length?kept+' câu':'Lưu '+kept+' / '+blocks.length;
    const title=$('docTitle').value.trim();
    const missing=!title||title.length>100||!$('docSubject').value;
    $('findIssue').hidden=!count;
    const confirmOnly=selected.every(c=>!c.error||c.needsConfirmation);
    $('findIssue').textContent=count+(confirmOnly?' đáp án cần xác nhận':' câu cần kiểm tra')+' · Xem';
    const tips=[];
    if(!kept)tips.push('Không còn câu nào để lưu. Hãy giữ phần nghe.');
    if(missing)tips.push('Nhập tên đề và chọn môn để lưu. Nếu thiếu môn, chọn Khác và ghi môn vào tên đề.');
    const kinds=new Set(selected.map(c=>c.item?.type));
    if(kinds.has('word'))tips.push('Điền một từ tính 0,25 điểm.');
    if(kinds.has('essay'))tips.push(kinds.size===1?'Đề chỉ có tự luận dùng để ôn riêng.':'Tự luận không tính điểm.');
    if(kinds.has('short')&&!missing)tips.push('Trả lời ngắn tính '+($('docSubject').value==='Toán'?'0,5':'0,25')+' điểm trước khi quy về thang 10.');
    $('titleError').textContent=tips.join(' ');
    $('titleError').hidden=!tips.length;
    $('store').disabled=busy||!kept||!!count||missing||!!pending();
  }
  function keyState(i){
    const key=keys[i],bad=!!problem(checks[i],i);
    key.classList.toggle('omitted',!included(null,i));
    key.textContent=(i+1)+(bad?'!':'');
    key.classList.toggle('bad',bad);
    key.title=meta[i].label+(included(null,i)?'':' · Không lưu');
    key.setAttribute('aria-label',key.title+(bad?(checks[i].needsConfirmation?', cần xác nhận':', cần sửa'):''));
    key.setAttribute('aria-current',String(i===current));
  }
  function preview(){
    const {item,error,needsConfirmation}=checks[current];
    const omitted=!included(null,current);
    $('lineIssue').hidden=!error||omitted;$('lineIssue').textContent=error||'';
    $('source').setAttribute('aria-invalid',String(!!error&&!needsConfirmation&&!omitted));
    $('formatHelp').hidden=!/<(?:table|sub|sup)>/.test(blocks[current]);
    $('docType').value=meta[current].override||'';
    $('docType').parentElement.hidden=!meta[current].override&&['mcq','tf'].includes(item?.type);
    $('kind').textContent=omitted?'Không lưu':needsConfirmation?'Cần xác nhận':error?'Cần sửa':types[item.type];
    $('inspect').classList.toggle('invalid',!!error&&!omitted);
    reviewChoice(checks[current],value=>{
      meta[current].choice=value;checks[current]=check(current);preview();$('editKey')?.focus();
    });
    $('keyDecision').hidden=omitted||!item;
    $('preview').hidden=!item;
    $('preview').replaceChildren();
    if(item){
      let html='<div class="stem copy">'+format(item.prompt)+'</div>';
      if(item.options) html+=item.options.map((v,i)=>'<div class="choice-line'+(item.correct===String(i)?' correct':'')+'"><b>'+'ABCD'[i]+'.</b><div class="copy">'+format(v)+'</div>'+(item.correct===String(i)?'<b>Đúng</b>':'')+'</div>').join('');
      if(item.statements) html+=item.statements.map((v,i)=>'<div class="choice-line"><b>'+'abcd'[i]+')</b><div class="copy">'+format(v)+'</div><b>'+(item.correct?(item.correct[i]==='1'?'Đúng':'Sai'):'?')+'</b></div>').join('');
      if(item.type==='short'&&item.correct) html+='<p class="correct">Đáp án · '+esc(item.correct[0])+'</p>';
      if(item.type==='word'&&item.correct)html+='<p class="correct">Chấp nhận · '+esc(item.correct.join(' / '))+'</p>';
      if(item.type==='essay'&&item.correct)html+='<div class="copy"><b>Bài mẫu · Không tính điểm</b>\n'+format(item.correct)+'</div>';
      if(item.solution) html+='<div class="hint copy">Giải thích · '+format(item.solution)+'</div>';
      $('preview').innerHTML=html;
    }
    keyState(current);
    validate();
  }
  function select(i,scroll){
    if(i<0||i>=blocks.length||busy)return;
    keys[current].setAttribute('aria-current','false');current=i;
    const nav=$('docNav'),cell=keys[i],y=cell.getBoundingClientRect().top-nav.getBoundingClientRect().top;
    if(y<0||y+cell.offsetHeight>nav.clientHeight)nav.scrollTop+=y-nav.clientHeight/2;
    $('number').textContent=meta[i].part?meta[i].label:meta[i].label+' / '+blocks.length;
    $('source').value=blocks[i];
    $('before').disabled=i===0;
    $('after').textContent=i===blocks.length-1?'Kiểm tra lại':'Câu sau →';
    preview();
    if(scroll){
      $('inspect').focus({preventScroll:true});
      $('inspect').scrollIntoView({block:'start'});
    }
  }
  $('before').onclick=()=>select(current-1,true);
  $('after').onclick=()=>current===blocks.length-1?$('store').scrollIntoView({block:'center'}):select(current+1,true);
  $('findIssue').onclick=()=>select(checks.findIndex(problem),true);
  $('docType').onchange=()=>{
    meta[current].override=$('docType').value;
    delete meta[current].choice;
    checks[current]=check(current);
    preview();
  };
  $('source').oninput=()=>{
    const top=$('source').getBoundingClientRect().top;
    blocks[current]=$('source').value;
    const previous=meta[current].choice,old=checks[current];
    delete meta[current].choice;
    checks[current]=check(current);
    const updated=checks[current];
    // A spelling edit must not restore a key the author already corrected.
    if(previous&&updated.item?.type===old.item.type&&JSON.stringify(old.candidates)===JSON.stringify(updated.candidates)){
      meta[current].choice=previous;
      checks[current]=check(current);
    }
    preview();
    const shift=$('source').getBoundingClientRect().top-top;
    if(shift) window.scrollBy({top:shift,behavior:'instant'});
  };
  $('docTitle').oninput=$('docSubject').onchange=validate;
  keys.forEach((_,i)=>keyState(i));
  select(Math.max(0,checks.findIndex(problem)),false);
  $('store').onclick=async()=>{
    validate();if($('store').disabled)return;
    const payload={title:$('docTitle').value.trim(),subject:$('docSubject').value,consent:true,items:checks.filter(included).map(c=>encodeItem(c.item))};
    busy=true;validate();pane.inert=true;$('store').textContent='Đang lưu…';$('storeIssue').hidden=true;
    try{
      const saved=await rpc('save',payload);
      if(saved.issue)throw Error(saved.issue);
      if(!saved.id)throw Error('word_invalid');
      release();toast('Đã lưu đề riêng tư.');pane.inert=false;show('library');
    }catch(e){
      busy=false;pane.inert=false;
      const extended=payload.items.some(q=>q.type==='essay'||q.type==='word');
      $('storeIssue').textContent=extended&&(e.message==='word_invalid'||e.code==='PGRST202')?
        'Máy chủ chưa nhận dạng đề này. Kiểm tra bản cập nhật word-full.sql. Bản nháp vẫn ở đây.':issue(e,ctx);
      $('storeIssue').hidden=false;
      $('store').textContent='Lưu vào Đề của tôi';validate();
    }
  };
}

async function library(ctx){
  const {pane,rpc,esc,ask,toast,show,active,startPractice}=ctx;
  const {papers}=await rpc('list',{});
  if(!active())return;
  pane.innerHTML='<section class="panel stack"><div class="spread"><h2>Đề của tôi</h2><span class="chip">'+papers.length+' / 20 đề</span></div>'+
    '<p class="hint">Chỉ bạn thấy thư viện này. Người có link kiểm tra phải đăng nhập mới làm được bài.</p>'+
    '<div id="papers" class="list"></div><button class="primary" id="addWord" '+(papers.length>=20?'disabled':'')+'>'+(papers.length>=20?'Đã lưu đủ 20 đề':'+  Tạo đề từ file Word')+'</button></section>';
  $('addWord').onclick=()=>show('word');
  if(!papers.length)$('papers').textContent='Bạn chưa lưu đề Word nào.';
  for(const paper of papers){
    const row=document.createElement('article');
    row.className='paper-row';
    row.innerHTML='<div><small>'+esc(paper.subject)+' · '+paper.count+' câu</small><h3>'+esc(paper.title)+'</h3></div>'+
      '<div class="paper-actions"><button class="practice">Ôn riêng</button><button class="primary make-link">Tạo link</button><button class="danger remove">Xóa</button></div>';
    $('papers').append(row);
    row.querySelector('.practice').onclick=async()=>{
      pane.inert=true;
      try{
        const data=await rpc('practice',{id:paper.id});
        if(active())startPractice(data);
      }catch(e){if(active())toast(issue(e,ctx));}
      finally{pane.inert=false;}
    };
    row.querySelector('.make-link').onclick=()=>makeLink(ctx,paper);
    row.querySelector('.remove').onclick=()=>ask('Xóa đề khỏi thư viện?',paper.title+' sẽ bị xóa. Các link đã tạo và bài nộp vẫn được giữ. Đóng link trước nếu bạn muốn ngừng nhận bài.','Xóa đề',async()=>{
      pane.inert=true;
      try{
        await rpc('remove',{id:paper.id});
        if(active()){toast('Đã xóa đề khỏi thư viện.');show('library');}
      }catch(e){if(active())toast(issue(e,ctx));}
      finally{pane.inert=false;}
    });
  }
}

function makeLink(ctx,paper){
  const {openDialog,esc,rpc,link,modal}=ctx;
  openDialog('Tạo link kiểm tra','<p><b>'+esc(paper.title)+'</b> · '+paper.count+' câu</p>'+
    '<form id="wordLink" class="stack"><label>Thời gian (phút)<input id="duration" type="number" required min="5" max="180" value="45"></label>'+
    '<label>Số người tối đa<input id="seats" type="number" required min="1" max="999999999" value="40"></label>'+
    '<small>Link mở trong 3 ngày. Mỗi người có một lượt. Đáp án chỉ mở khi đóng link.</small>'+
    '<button id="publish" class="primary">Tạo link kiểm tra</button><p id="publishError" class="error" role="alert" hidden></p></form>');
  const form=$('wordLink');
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form.inert)return;
    form.inert=true;
    const cancel=e=>e.preventDefault();
    modal.addEventListener('cancel',cancel);$('cancelDialog').disabled=true;
    try{
      const created=await rpc('create',{id:paper.id,minutes:Number($('duration').value),capacity:Number($('seats').value)});
      location.assign(link(created.id));
    }catch(e){
      form.inert=false;$('cancelDialog').disabled=false;
      $('publishError').hidden=false;$('publishError').textContent=issue(e,ctx);
    }finally{modal.removeEventListener('cancel',cancel);}
  };
}
