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
        !activeExam.weekly && window.practiceSave?.save() ?
        'Bài ôn được lưu trên thiết bị này. Bạn có thể làm tiếp trong 7 ngày.' :
        'Bài chưa hoàn thành sẽ không được lưu.', 'Rời lượt', () => {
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
        if (!report.weekly && !report.match) {
          prepareExamSettings(report);
          $('rangeSelect').value = reportRange;
        }
        showScreen('result');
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
  $('guestLink').onclick = () => go('login');
  screen(document.body.dataset.screen);
  function forgetPractice() {
    if (report && !report.weekly && !report.match) report = null;
  }
  return {screen,progress,forgetPractice};
})();
