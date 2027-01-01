/* Đường đua · Điều hướng và chỉ mục chữa bài. Không tính lại điểm khi xem lại. */
window.trackUI = (() => {
  'use strict';
  const nav = [...$('trackNav').querySelectorAll('button')];
  const tabs = { home:'home', exam:'exam', start:'exam', quiz:'exam', weekly:'weekly',
    match:'weekly', leaderboard:'weekly', result:'result' };
  let prior, report, reportRange, lastSubject = 'Toán';
  function notice(title, copy, action, next) {
    const modal = $('trackNotice');
    $('noticeHeading').textContent = title;
    $('noticeCopy').textContent = copy;
    $('noticeAction').textContent = action;
    modal.returnValue = '';
    modal.onclose = () => { if (modal.returnValue === 'ok') next(); };
    modal.showModal();
  }
  function go(tab) {
    if (matches.busy()) return;
    const playing = screens.quiz.classList.contains('active');
    if (tab === prior || (playing && tab === 'exam')) return window.scrollTo(0,0);
    if (playing) {
      notice('Rời lượt đang làm?',activeExam.match ?
        'Trận này chỉ có một lượt. Bạn sẽ không thể làm lại nếu rời bây giờ.' :
        activeExam.notebook ? 'Các câu chưa ôn vẫn ở trong sổ. Lịch mới chỉ được lưu khi có mạng.' :
        !activeExam.weekly && window.practiceSave?.save() ?
        'Bài ôn đã tự lưu trên thiết bị này. Bạn có thể làm tiếp trong 7 ngày.' :
        activeExam.weekly ? 'Lượt thử thách tuần đang làm sẽ không được lưu. Bạn vẫn muốn rời?' :
        'Không thể tự lưu trên thiết bị này. Nếu rời đi, bạn có thể mất tiến độ.', 'Rời lượt', () => {
          if (!screens.quiz.classList.contains('active')) return;
          weeklyRace.leave();
          matches.leave();
          showScreen('home');
          go(tab);
        });
      return;
    }
    if (tab === 'result') {
      if (report) {
        activeExam = report;
        selectedSubject = report.subject;
        // Nếu vừa xem thiết lập đề khác, dựng lại đúng đề và phần ôn của kết quả cũ.
        if (!report.weekly && !report.match && !report.notebook) {
          prepareExamSettings(report);
          $('rangeSelect').value = reportRange;
        }
        showScreen('result');
        if (report.notebook) studyHistory.notebook.summary();
        if (report.match) matches.result();
        if (report.weekly) weeklyRace.result();
        refreshMath();
      } else if (studyHistory.weeklyUser()) studyHistory.openAccount();
      else notice('Chưa có kết quả','Hoàn thành một lượt để xem điểm và chữa từng câu.','Chọn môn',() => go('home'));
    } else if (tab === 'exam') chooseSubject(lastSubject);
    else if (tab === 'weekly') $('openWeekly').click();
    else if (tab === 'login' && prior === 'match' && $('matchLogin')) $('matchLogin').click();
    else if (tab === 'login' && prior === 'weekly') $('weeklySignIn').click();
    else {
      showScreen('home');
      if (tab === 'login') studyHistory.login();
    }
  }
  function review() {
    const list = $('quickReview');
    list.replaceChildren();
    state.results.forEach((r,i) => {
      const line = document.createElement('button');
      line.type = 'button';
      line.className = r.correct ? 'correct' : 'incorrect';
      line.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#t-' + (r.correct?'check':'close') +
        '"/></svg><b>Câu ' + (i+1) + '</b><span>' + TYPE_LABEL[r.type] + '</span><strong>' +
        tfLabel(r.correct) + '</strong><svg class="icon" aria-hidden="true"><use href="#t-down"/></svg>';
      if (r.question.book) {
        const meta=line.querySelector('span');
        meta.textContent=r.question.book.subject;
        meta.append(document.createElement('small'));
      }
      line.onclick = () => {
        toggleResults(true);
        $('jumpList').children[i].click();
      };
      list.append(line);
    });
    list.scrollTop = 0;
    $('wrongCount').classList.toggle('needs-work',state.correct < state.results.length);
  }
  function screen(name) {
    if (prior === 'match' && name !== 'match') matches.leave();
    if (prior === 'weekly' && name !== 'weekly') weeklyRace.leave();
    if (prior === 'leaderboard' && name !== 'leaderboard') clearLeaderboard();
    prior = name;
    nav.forEach(el => {
      if (tabs[name] === el.dataset.destination) el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
    if (name === 'exam' || name === 'start' || name === 'quiz') {
      lastSubject = selectedSubject;
      $('examCrest').setAttribute('href',subjects[selectedSubject][1]);
      const team = 'team' + Object.values(Weekly.names).indexOf(selectedSubject);
      $('examCrest').parentElement.setAttribute('class','team-art ' + team);
      $('bookletArt').parentElement.setAttribute('class','art ' + team);
    }
    if (name === 'quiz') report = null;
    if (name === 'result') {
      report = activeExam;
      reportRange = $('rangeSelect').value;
      review();
    }
  }
  function progress(index,total) {
    const bar = $('progressBar');
    if (bar.children.length !== total+1) {
      bar.replaceChildren($('progressFill'),...Array.from({length:total},()=>document.createElement('i')));
    }
    for (let i=1;i<=total;i++) bar.children[i].classList.toggle('done',i<=index+1);
  }
  nav.forEach(el => el.onclick = () => go(el.dataset.destination));
  $('brand').onclick = () => go('home');
  for (const button of document.querySelectorAll('[data-go-home]')) button.onclick = () => go('home');
  $('guestLink').onclick = () => go('login');
  screen(document.body.dataset.screen);
  function forgetPractice() {
    if (report && !report.weekly && !report.match) report = null;
  }
  return {screen,progress,forgetPractice};
})();

// Two home banners, switched only by the visitor. The inactive one cannot
// receive focus, taps or replay events while it is outside the viewport.
(() => {
  const root = $('homeHighlights');
  const frame = $('highlightWindow'), rail = $('highlightRail');
  const weekly = $('openWeekly'), day = $('dayPanel');
  const picker = $('highlightSwitch'), buttons = [...picker.children];
  let current = 0, drag = null, blockClick = false;

  function select(index) {
    if (current === index) return;
    current = index;
    root.toggleAttribute('data-day', index === 1);
    weekly.inert = index !== 0;
    day.inert = index !== 1;
    buttons.forEach((btn,i) => btn.setAttribute('aria-pressed', String(i === index)));
    day.dispatchEvent(new Event('highlight-change'));
  }
  buttons.forEach((btn,i) => btn.addEventListener('click',()=>select(i)));
  root.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    select(e.key === 'ArrowRight' ? 1 : 0);
    buttons[current].focus({preventScroll:true});
  });

  // Lock only after a horizontal movement, leaving taps and vertical scroll alone.
  function cancel() {
    rail.classList.remove('dragging');
    rail.style.removeProperty('--drag');
    drag = null;
  }
  frame.addEventListener('pointerdown',e=>{
    blockClick = false;
    if (!e.isPrimary || e.button !== 0) return;
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, time:e.timeStamp, moved:false};
  });
  window.addEventListener('pointermove',e=>{
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.moved) {
      if (Math.max(Math.abs(dx),Math.abs(dy)) < 8) return;
      if (Math.abs(dx) <= Math.abs(dy)) return cancel();
      drag.moved = blockClick = true;
      frame.setPointerCapture(e.pointerId);
      rail.classList.add('dragging');
    }
    const width = frame.clientWidth;
    const offset = current ? Math.min(width,Math.max(0,dx)) : Math.max(-width,Math.min(0,dx));
    rail.style.setProperty('--drag',offset+'px');
  });
  window.addEventListener('pointerup',e=>{
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX-drag.x, dt = e.timeStamp-drag.time;
    if (drag.moved && (Math.abs(dx) >= Math.min(86,frame.clientWidth*.17) ||
        (dt < 260 && Math.abs(dx) >= 28))) select(dx < 0 ? 1 : 0);
    cancel();
  });
  window.addEventListener('pointercancel',e=>{ if (drag?.id === e.pointerId) cancel(); });
  window.addEventListener('blur',cancel);
  frame.addEventListener('click',e=>{
    if (!blockClick || !e.detail) return;
    blockClick = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  },true);

  // Trackpad horizontal scroll. Momentum in the same direction is idempotent.
  let distance=0, lastWheel=0;
  frame.addEventListener('wheel',e=>{
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (e.timeStamp-lastWheel > 180 || e.deltaX*distance < 0) distance=0;
    lastWheel=e.timeStamp;
    distance+=e.deltaX*(e.deltaMode===1?16:1);
    if (Math.abs(distance)>48) select(distance>0 ? 1 : 0);
  },{passive:false});
})();


// Administrative links only appear after a fresh server check for this account.
(() => {
  const link=$('moderateEntry');
  let turn=0;
  async function refresh() {
    const request=++turn;
    link.hidden=true;
    if (!document.hidden && await studyHistory.canReview() && request===turn) link.hidden=false;
  }
  document.addEventListener('study-account',refresh);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('online',refresh);
  refresh();
})();
