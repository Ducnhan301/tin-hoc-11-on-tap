// Mẫu chỉ chạy trong bộ nhớ của tab. Không tài khoản, API, SQL hay điểm gửi lên máy chủ.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const page = $('#page');
  const name = document.documentElement.className;
  const demo = {track:'Đường đua',paper:'Sổ tay',pixel:'Sân trường pixel'}[name];
  const tabs = [
    ['mon-hoc','grid','Môn học'],['lam-bai','edit','Làm bài'],
    ['tuan','trophy','Thử thách'],['ket-qua','bars','Kết quả']
  ];
  const types = {mcq:'Trắc nghiệm',tf:'Đúng / Sai',short:'Trả lời ngắn',essay:'Tự luận'};
  const samples = [
    ['Toán','toan-01-1-6','toan-04-2-1','toan-11-3-1','toan-11-4-5'],
    ['Tin học','tin-3-mc-01','tin-2-tf-01','m9','tin-3-essay-01'],
    ['Lịch sử','lich-su-hk1-03-03','lich-su-hk1-03-12','lich-su-hk1-02-06','lich-su-hk1-03-10'],
    ['Hóa học','hoa-hoc-hk1-01-43','hoa-hoc-hk1-01-09','hoa-hoc-hk1-01-69','hoa-hoc-hk1-01-44'],
    ['Tiếng Anh','tieng-anh-hk1-01-15','tieng-anh-hk1-01-22','tieng-anh-hk1-01-18','tieng-anh-hk1-01-14'],
    ['Địa lí','dia-li-hk1-01-42','dia-li-hk1-01-65','dia-li-hk1-01-71','dia-li-hk1-01-15'],
    ['GDKT&PL','gdktpl-hk1-01-62','gdktpl-hk1-01-28','gdktpl-hk1-01-63','gdktpl-hk1-01-61']
  ];
  const subjects = samples.map(([title,...ids],i)=>{
    const exams = window.examData.filter(e=>e.subject===title && e.semester===1);
    const items = ids.map(id=>{
      const exam=exams.find(e=>e.questions.some(q=>q.id===id));
      const q=exam.questions.find(q=>q.id===id);
      return {...q, source:exam.title};
    });
    return {title,items,id:i,amount:exams.length};
  });
  // Danh sách minh họa cố định, chưa sinh thử thách tuần.
  const weeks=[
    {no:52,range:'21 – 27/12/2026',rows:[
      [0,'Minh Anh','2.850','06:42'], [1,'Hải Đăng','2.700','07:18'],
      [2,'Khánh Linh','2.700','08:03'],[3,'Ngọc Mai','2.600','07:54'],[4,'Gia Huy','2.550','09:12']
    ]},
    {no:51,range:'14 – 20/12/2026',rows:[
      [3,'Ngọc Mai','2.850','06:15'],[4,'Gia Huy','2.850','07:24'],
      [0,'Minh Anh','2.650','08:11'],[2,'Khánh Linh','2.600','07:38'],[1,'Hải Đăng','2.550','08:45']
    ]}
  ];
  let week=0, weekSubject=0, run=null, screen='mon-hoc';
  const flags = value=>value?'Đúng':'Sai';
  const ABC = n=>'ABCD'[n];
  const escape = value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function content(value) {
    const allowed=/(<\/?(?:b|i|u|sub|sup|code|math|mrow|mi|mn|mo|mfrac|msqrt|msub|msup|msubsup|mover|munder|munderover|mtext|mtable|mtr|mtd)>|&(?:amp|lt|gt);)/gi;
    return String(value??'').split(allowed).map((v,i)=>i%2?v:escape(v)).join('');
  }
  function prompt(q) {
    const text=q.prompt.replace(/^(?:<b>)?(?:Câu|Question)\s+\d+[.:](?:<\/b>)?\s*/i,'');
    return content(text||(q.type==='tf'?'Chọn đúng hoặc sai cho từng ý.':q.prompt));
  }
  function context(q) {
    return (q.contextBlocks||[]).map(b=>`<p class="reading">${content(b.text)}</p>`).join('');
  }
  const pad=v=>String(v).padStart(2,'0');
  function elapsed(ms) {
    const seconds=Math.floor(ms/1000);
    return pad(Math.floor(seconds/60))+':'+pad(seconds%60);
  }
  const theme=$('#theme');
  const startTheme=location.hash.split('/')[1];
  if(['dark','light'].includes(startTheme))document.documentElement.dataset.theme=startTheme;
  function updateTheme() {
    const dark=document.documentElement.dataset.theme==='dark';
    theme.setAttribute('aria-label',dark?'Chuyển sang chế độ sáng':'Chuyển sang chế độ tối');
    theme.title=theme.getAttribute('aria-label');
    theme.innerHTML=icon(dark?'sun':'moon');
  }
  theme.onclick=()=>{
    const html=document.documentElement;
    html.dataset.theme=html.dataset.theme==='dark'?'light':'dark';
    updateTheme();
  };
  function decorate(container) {
    for(const node of container.querySelectorAll('[data-art]')) node.innerHTML=art[node.dataset.art];
    for(const node of container.querySelectorAll('[data-icon]')) node.innerHTML=icon(node.dataset.icon);
  }
  $('nav').innerHTML=tabs.map(([id,key,label])=>`<a href="#${id}" data-go="${id}">${icon(key)}<span>${label}</span></a>`).join('');
  decorate($('.mast'));
  updateTheme();

  function home() {
    page.replaceChildren($('#home').content.cloneNode(true));
    decorate(page);
    $('.subjects').innerHTML=subjects.map(s=>`<button class="subject team${s.id}" data-subject="${s.id}">
        ${art.subject(s.id)}
        <span class="subject-name"><b>${s.title}</b><small>${s.amount} đề ôn</small></span>
        ${icon(name==='track'?'up':'next')}
      </button>`).join('');
  }
  function createRun(id) {
    return {subject:subjects[id],started:performance.now(),results:[],index:0,points:0,streak:0,best:0,draft:'',picks:[],opened:false};
  }
  // Các câu ngắn mẫu chỉ dùng đáp số thập phân. Chuẩn hóa dấu và số 0 trước khi so.
  function decimal(s) {
    const text=String(s).trim().replace(/−/g,'-').replace(',','.');
    const m=text.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
    if(!m)return null;
    const whole=BigInt(m[2]).toString(), fraction=(m[3]||'').replace(/0+$/,'');
    return (m[1]==='-'&&(whole!=='0'||fraction)?'-':'')+whole+'.'+fraction;
  }
  // Cùng thang điểm với recordResult của main, chỉ áp dụng 4 câu mẫu trên máy.
  function record(session,choice) {
    const q=session.subject.items[session.index];
    if(!q||session.results[session.index])return;
    const units=q.type==='tf'?q.statements.filter((s,i)=>s.correct===choice[i]).length:0;
    const correct=q.type==='tf'?units===q.statements.length:q.type==='essay'?choice===true:
      q.type==='short'?decimal(choice)===decimal(q.answer):q.answer===choice;
    const bonus=correct?Math.min(5,session.streak)*10:0;
    const points=(q.type==='tf'?[0,10,25,50,100][units]:correct?100:0)+bonus;
    session.results.push({q,choice,correct,points,units,draft:session.draft});
    session.streak=correct?session.streak+1:0;
    session.best=Math.max(session.best,session.streak);
    session.points+=points;
    if(session.results.length===session.subject.items.length)session.time=elapsed(performance.now()-session.started);
  }
  function previewResult(id) {
    const sample=createRun(id);
    sample.example=true;
    for(const [i,q] of sample.subject.items.entries()){
      sample.index=i;
      const c=q.type==='tf'?q.statements.map((s,j)=>i===1&&j===2?!s.correct:s.correct):
        q.type==='mcq'?(q.answer+(i===1?1:0))%4:q.type==='essay'?true:q.answer;
      record(sample,c);
    }
    sample.time='02:18';
    return sample;
  }
  const select=(id)=>`<label class="subject-select team${id}">${art.subject(id)}
    <select aria-label="Môn thử thách" id="subject-select">${subjects.map(s=>`<option value="${s.id}" ${s.id===id?'selected':''}>${s.title}</option>`).join('')}</select>${icon('down')}</label>`;
  function weekly() {
    const w=weeks[week];
    const rows=w.rows.map(([avatar,user,score,time],index)=>{
      const id=(avatar+weekSubject)%5;
      const label=weekSubject?weeks[0].rows[id][1]:user;
      return `<li class="rank rank${index+1}">
        <span class="place">${index+1}</span>${art.avatar(id)}
        <b>${label}</b><time>${time}</time><strong>${score}</strong></li>`;
    }).join('');
    page.innerHTML=`<section class="weekly">
      <div class="topline"><h1>Thử thách tuần</h1>
        <div class="switch" role="group" aria-label="Xem tuần">
          ${['Tuần này','Tuần trước'].map((v,i)=>`<button data-week="${i}" aria-pressed="${week===i}">${v}</button>`).join('')}
        </div>
      </div>
      <div class="weekly-body">
        <section class="week-poster">
          <div class="week-art">${art.weekly}</div>
          <div class="poster-copy">
            <p class="label">${icon('calendar')}Tuần ${w.no} · ${w.range}</p>
            <h2>20 câu hỏi</h2>
            <p class="week-description">Cùng bộ câu hỏi cho cả lớp.</p>
            ${select(weekSubject)}
            <div class="actions">
            <button class="action" data-subject="${weekSubject}">Thử 4 câu ${icon('arrow')}</button>
            <button class="action alt" data-act="invite">${icon('peers')}Thách bạn</button>
            </div>
          </div>
        </section>
        <div class="rules">
          <h3>${icon('flag')}Luật thi</h3>
          <p>Tính lượt có điểm cao nhất. Bằng điểm thì ai làm nhanh hơn xếp trên.</p>
          <p>Đề mới vào thứ Hai, lúc 0 giờ Việt Nam.</p>
        </div>
        <section class="ranking">
          <div class="rank-title"><h2>Bảng xếp hạng</h2><span class="sample">Minh họa</span></div>
          <div class="rank-label"><span>Hạng</span><span>Học sinh</span><span>Thời gian</span><span>Điểm</span></div>
          <ol>${rows}</ol>
        </section>
      </div>
    </section>`;
    $('#subject-select').onchange=e=>{ weekSubject=+e.target.value; weekly();$('#subject-select').focus({preventScroll:true}); };
  }
  function invite() {
    const id=screen==='tuan'?weekSubject:run?.subject.id??0;
    const title=subjects[id].title, d=$('#invite');
    const challenge=screen==='tuan'||screen==='mon-hoc';
    const left=challenge?'2.700':(run?.time?run:previewResult(id)).points;
    d.innerHTML=`<div class="invite-body">
      <button class="close" data-act="close" aria-label="Đóng">${icon('close')}</button>
      <span class="sample">Minh họa</span>
      <h2 id="inviteTitle">Thách bạn</h2>
      <p>${title} · ${challenge?'Tuần '+weeks[screen==='tuan'?week:0].no+' · 20 câu':'4 câu mẫu'}</p>
      <div class="duel"><div>${art.avatar(3)}<b>Bạn</b><strong>${left}</strong></div>
      <span>Điểm</span><div>${art.avatar(0)}<b>Minh Anh</b><strong>${challenge?'2.650':'350'}</strong></div></div>
      <p>Khi cả hai làm xong cùng một bộ câu hỏi, điểm sẽ hiện cạnh nhau như trên. Bản mẫu chưa gửi lời mời.</p>
      <button class="action" data-act="close">Đã hiểu ${icon('check')}</button>
      </div>`;
    d.showModal();
  }
  function answerKey(q) {
    if(q.type==='mcq')return ABC(q.answer)+'. '+content(q.options[q.answer]);
    if(q.type==='tf')return q.statements.map((v,i)=>'abcd'[i]+') '+flags(v.correct)).join(' · ');
    if(q.type==='short')return content(q.answer);
    return content(q.notes);
  }
  // Cho phép xuống dòng tại dấu bằng, giữ nguyên các phân số và chỉ số.
  function solutionText(value) {
    const template=document.createElement('template');
    template.innerHTML=content(value);
    for(const math of template.content.querySelectorAll('math')){
      const equalSigns=[...math.children].filter(n=>n.localName==='mo'&&n.textContent==='=');
      for(const sign of equalSigns.slice(1)){
        const part=math.cloneNode(false);
        while(math.firstChild!==sign)part.append(math.firstChild);
        math.before(part,document.createElement('wbr'));
      }
    }
    return template.innerHTML;
  }
  function explanation(q) {
    const text=q.solution||q.explain;
    return text?`<details class="solution"><summary>Hướng dẫn giải ${icon('down')}</summary><div class="prose">${solutionText(text)}</div></details>`:'';
  }
  function questionInputs(q,r) {
    const locked=r?'disabled':'';
    if(q.type==='mcq') return `<div class="options">${q.options.map((v,i)=>{
      const right=r&&q.answer===i, wrong=r&&!r.correct&&i===r.choice;
      return `<button data-option="${i}" class="option ${right?'right':wrong?'wrong':''}" ${locked}><span class="letter">${ABC(i)}</span><span>${content(v)}</span>${right||wrong?icon(right?'check':'close'):''}</button>`;
    }).join('')}</div>`;
    if(q.type==='tf')return `<div class="statements">${q.statements.map((v,i)=>`<div class="statement">
        <p><b>${'abcd'[i]})</b> ${content(v.text)}</p><div class="binary" role="group" aria-label="Ý ${'abcd'[i]}">
          ${[true,false].map(b=>`<button aria-pressed="${run.picks[i]===b}" data-pick="${i}" data-value="${+b}"
            class="${r?(v.correct===b?'right':r.choice[i]===b?'wrong':''):''}" ${locked}>${r&&v.correct===b?icon('check'):r&&r.choice[i]===b?icon('close'):''}${flags(b)}</button>`).join('')}
        </div></div>`).join('')}</div>
        ${r?'':'<button class="action send" data-act="submit-tf" disabled>Nộp câu trả lời '+icon('arrow')+'</button>'}`;
    if(q.type==='short')return `<form id="short"><label for="number">Đáp số</label>
      <input id="number" type="text" required autocomplete="off" placeholder="Nhập số, dùng dấu phẩy hoặc chấm" value="${escape(run.draft).replaceAll('"','&quot;')}" ${locked}>
      ${r?'':'<button class="action send" type="submit">Nộp câu trả lời '+icon('arrow')+'</button>'}</form>`;
    return `<label class="essay-label" for="draft">Ghi nhanh ý trả lời</label><textarea id="draft" rows="3" placeholder="Viết ra điều bạn nhớ…" ${locked}>${escape(run.draft)}</textarea>
      ${run.opened||r?`<div class="reference"><b>Đáp án tham khảo</b><p class="prose">${answerKey(q)}</p></div>`:
      '<button class="action alt reveal" data-act="reveal">'+icon('book')+'Xem đáp án tham khảo</button>'}
      ${r?'':'<div class="actions self"><button class="action alt" data-act="retry">Cần ôn lại</button><button class="action" data-act="know">Đã nhớ '+icon('check')+'</button></div>'}`;
  }
  function feedback(r) {
    const {correct,q,points}=r;
    return `<section class="feedback ${correct?'right':'wrong'}">
      <div role="status"><b>${icon(correct?'tick':'info')}${q.type==='essay'?correct?'Đã nhớ':'Cần ôn lại':correct?'Chính xác!':'Chưa đúng'}${points?' · +'+points+' điểm':''}</b>
      ${correct?'':q.type==='essay'?'<p>Nội dung ôn · '+content(q.review)+'</p>':'<p>Đáp án đúng · '+answerKey(q)+'</p>'}</div>
      ${explanation(q)}
      <button class="action" data-act="continue">Tiếp tục ${icon('arrow')}</button>
    </section>`;
  }
  function quiz() {
    if(!run)run=createRun(0);
    const {index,subject,points,results}=run, q=subject.items[index],r=results[index];
    const total=subject.items.length;
    const steps=subject.items.map((s,i)=>`<span class="step ${results[i]?results[i].correct?'right':'wrong':i===index?'current':''}" ${i===index?'aria-current="step"':''}>
      ${results[i]?icon(results[i].correct?'check':'close'):i+1}</span>`).join('');
    const source=q.prompt.match(/(?:Câu|Question)\s*\d+/)?.[0];
    const number=source&&!q.prompt.match(/^<b>Câu \d+:<\/b>$/)?' · '+source:'';
    page.innerHTML=`<div class="quiz team${subject.id}">
      <div class="quiz-head">
        <a class="back" href="#mon-hoc" aria-label="Chọn môn">${icon('left')}</a>
        <div><h1>${subject.title}</h1><span class="quiz-meta">Lượt mẫu · ${total} câu</span></div>
        <div class="running-score">${icon('bolt')}<strong>${points}</strong> điểm</div>
      </div>
      <div class="meter" aria-label="Tiến độ">${subject.items.map((_,i)=>`<span class="${i<=index?'on':''}"></span>`).join('')}</div>
      <div class="quiz-layout">
        <article class="sheet">
          <div class="item-head"><h2>Câu ${index+1}<small> / ${total}</small></h2><span class="badge">${types[q.type]}</span></div>
          ${context(q)}
          <div class="prompt">${prompt(q)}</div>
          ${questionInputs(q,r)}
          ${r?feedback(r):''}
          <p class="source">${icon('book')}${subject.title} · ${q.source}${number}</p>
        </article>
        <aside class="progress">
          <h3>Phiếu làm bài</h3><div class="steps">${steps}</div>
          <div class="mini-stats"><span>Đúng trọn câu <b>${results.filter(r=>r.correct).length}/${total}</b></span>
          <span>Chuỗi tốt nhất <b>${run.best}</b></span></div>
          <div class="support">${art.side}</div>
        </aside>
      </div>
    </div>`;
    if(!r&&q.type==='tf')updateSubmit();
    if(!r&&q.type==='short')$('#short').onsubmit=e=>{
      e.preventDefault();
      const n=$('#number');
      if(decimal(n.value)===null){n.setCustomValidity('Hãy nhập một số hợp lệ.');n.reportValidity();return;}
      submit(n.value);
    };
  }
  function updateSubmit() {
    const q=run.subject.items[run.index];
    $('[data-act="submit-tf"]').disabled=q.statements.some((_,i)=>typeof run.picks[i]!=="boolean");
  }
  function submit(value) {
    if(run.results[run.index])return;
    record(run,value);
    quiz();
    const next=$('[data-act="continue"]');
    next.focus({preventScroll:true});
    if(next.getBoundingClientRect().bottom>innerHeight-88)next.scrollIntoView({block:'center'});
  }
  function detail(row,n) {
    const {q,correct,choice}=row;
    const chosen=q.type==='mcq'?ABC(choice)+'. '+content(q.options[choice]):q.type==='essay'?choice?'Đã nhớ':'Cần ôn lại':escape(choice);
    const answers=q.type==='tf'?q.statements.map((v,i)=>`<div class="review-item"><p>${'abcd'[i]}) ${content(v.text)}</p>
        <p>Bạn chọn <b>${flags(choice[i])}</b> · Đáp án <b>${flags(v.correct)}</b> ${icon(choice[i]===v.correct?'check':'close')}</p></div>`).join(''):
        `<p>Bạn chọn <b>${chosen}</b></p><p>${q.type==='essay'?'Tham khảo':'Đáp án đúng'} · ${answerKey(q)}</p>`;
    return `<details class="review-line"><summary><span class="outcome ${correct?'right':'wrong'}">${icon(correct?'check':'close')}</span>
      <span>Câu ${n+1} <small>${types[q.type]}</small></span><b>${flags(correct)}</b>${icon('down')}</summary>
      <div class="correction">${context(q)}<p>${prompt(q)}</p>${answers}${explanation(q)}</div>
    </details>`;
  }
  function results() {
    const final=run?.time?run:previewResult(run?.subject.id??0);
    const correct=final.results.filter(v=>v.correct).length;
    page.innerHTML=`<section class="results">
      <div class="topline"><h1>Kết quả</h1><span class="sample">${final.subject.title} · ${final.example?'Minh họa':'Lượt mẫu'}</span></div>
      <div class="results-body">
        <div class="result-card">
          <div class="scoreboard">
            <div class="score-art">${art.score}</div>
            <div class="score"><span>Điểm của bạn</span><strong>${final.points}</strong></div>
          </div>
          <dl class="stats">
            <div><dt>Câu đúng</dt><dd>${correct}/${final.results.length}</dd></div>
            <div><dt>Thời gian</dt><dd>${final.time}</dd></div>
            <div><dt>Chuỗi tốt nhất</dt><dd>${final.best}</dd></div>
          </dl>
        </div>
        <div class="actions replay">
          <button class="action" data-subject="${final.subject.id}">${icon('repeat')}Làm lại</button>
          <button class="action alt" data-act="invite">${icon('peers')}Thách bạn</button>
        </div>
        <section class="review"><h2>Chữa bài</h2>${final.results.map(detail).join('')}</section>
      </div>
    </section>`;
  }
  function render(){
    screen=location.hash.slice(1).split('/')[0];
    if(!tabs.some(t=>t[0]===screen))screen='mon-hoc';
    if($('#invite').open)$('#invite').close();
    document.body.dataset.screen=screen;
    for(const tab of document.querySelectorAll('nav a')){
      if(tab.dataset.go===screen)tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    document.title=tabs.find(t=>t[0]===screen)[2]+' · '+demo+' · Ôn tập 11';
    ({'mon-hoc':home,'lam-bai':quiz,tuan:weekly,'ket-qua':results})[screen]();
    page.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  document.addEventListener('input',e=>{
    if(run&&['draft','number'].includes(e.target.id)){run.draft=e.target.value;e.target.setCustomValidity('');}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    // Chạm đúp để tiếp tục không được chọn luôn đáp án của câu mới.
    if(e.detail>1&&b.hasAttribute('data-option'))return;
    const d=b.dataset;
    if('subject' in d){
      weekSubject=+d.subject;
      run=createRun(weekSubject);
      if(screen==='lam-bai')render();else location.hash='lam-bai';
    }else if('week' in d){
      week=+d.week;weekly();$('[data-week="'+week+'"]').focus({preventScroll:true});
    }else if('option' in d)submit(+d.option);
    else if('pick' in d){
      run.picks[+d.pick]=d.value==='1';
      for(const t of b.parentElement.children)t.setAttribute('aria-pressed',String(t===b));
      updateSubmit();
    }else if(d.act==='submit-tf')submit([...run.picks]);
    else if(d.act==='reveal'){run.opened=true;quiz();$('.reference').scrollIntoView({block:'nearest'});}
    else if(d.act==='know'||d.act==='retry')submit(d.act==='know');
    else if(d.act==='invite')invite();
    else if(d.act==='close')$('#invite').close();
    else if(d.act==='continue'&&run.results[run.index]){
      if(run.time){location.hash='ket-qua';return;}
      run.index++;run.picks=[];run.draft='';run.opened=false;render();
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||screen!=='lam-bai'||$('#invite').open||!$('.option:not(:disabled)'))return;
    const index='abcd1234'.indexOf(e.key.toLowerCase());
    if(index>=0&&e.key.length===1)$('[data-option="'+index%4+'"]')?.click();
  });
  window.addEventListener('hashchange',render);
  render();
})();
