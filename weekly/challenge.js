/* Chơi với bạn. Mọi lượt đều dùng màn làm bài và recordResult của trang chính. */
const weeklyRace = (() => {
  'use strict';
  const bank = new Map(examSets.flatMap(exam => exam.questions.map(q => [q.id, q])));
  const personal = new Map();
  const number = value => value.toLocaleString('vi-VN');
  const duration = ms => formatDuration(Math.floor(ms / 1000)) + ',' + String(ms % 1000).padStart(3, '0');
  const account = studyHistory.weeklyUser;
  const active = () => screens.weekly.classList.contains('active');
  const subject = $('raceSubject');
  const share = $('weeklyShare');
  const start = $('startWeekly');
  const returnKey = 'quiz.weekly.return';
  let key = 'toan', previous = false, invitation = null, invalidLink = false;
  let revision = 0, busy = false, best = null, peer = null;
  let serverOffset = 0, weekTimer, stopwatch;

  for (const [code, name] of Object.entries(Weekly.names)) subject.add(new Option(name, code));
  const codeFor = name => Object.keys(Weekly.names).find(code => Weekly.names[code] === name);
  const current = () => Weekly.monday(Date.now() + serverOffset);
  const selectedDay = () => invitation?.day || Weekly.shift(current(), previous ? -7 : 0);
  const localId = (owner, code, date) => [owner || 'guest', code, date].join('/');
  function period(day) {
    const d = value => value.slice(8) + '/' + value.slice(5, 7);
    return 'Tuần ' + Weekly.isoWeek(day).week + ' · ' + d(day) + ' – ' + formatExamDate(Weekly.shift(day, 6));
  }
  function setBusy(value) {
    busy = value;
    for (const el of [start, $('challengeFriend'), $('thisWeek'), $('lastWeek'), subject,
      $('refreshWeekly'), $('leaveInvite'), $('practiceOnly'), $('weeklySignIn')]) el.disabled = value;
    start.setAttribute('aria-busy', String(value));
  }
  function notice(message, practice = false) {
    $('raceNotice').textContent = message;
    $('practiceOnly').hidden = !practice;
  }
  function schedule() {
    clearTimeout(weekTimer);
    const day = current();
    $('weekLabel').textContent = 'Tuần ' + Weekly.isoWeek(day).week + ' · 20 câu mỗi môn';
    weekTimer = setTimeout(() => {
      schedule();
      if (active() && !busy) refresh();
    }, Math.max(100, Weekly.nextReset(day) - Date.now() - serverOffset + 50));
  }
  function paintWeek(day) {
    const now = current();
    $('thisWeek').setAttribute('aria-pressed', String(day === now));
    $('lastWeek').setAttribute('aria-pressed', String(day === Weekly.shift(now, -7)));
    $('raceDate').textContent = period(day);
    $('raceDescription').textContent = day === now ? 'Cùng đề, cùng thứ tự cho cả lớp.' : 'Luyện lại đề cũ, không tính hạng.';
    start.textContent = invitation ? 'Nhận lời' : day === now ? 'Bắt đầu' : 'Luyện lại';
    subject.value = key;
    $('inviteNote').hidden = !invitation && !invalidLink;
    $('inviteHeading').textContent = invalidLink ? 'Liên kết không hợp lệ' : 'Bạn được thách đấu môn ' + Weekly.names[key];
    $('inviteDetail').textContent = invalidLink ? 'Hãy xin lại liên kết. Bên dưới là thử thách tuần này.' :
      'Làm xong 20 câu để so điểm. Đổi môn hoặc tuần sẽ rời lời thách.';
    document.body.dataset.subject = Weekly.names[key];
  }
  function showBoard(list) {
    const ranks = $('weeklyRanks');
    ranks.replaceChildren();
    let place = 0;
    for (const [i, row] of list.entries()) {
      if (!i || Weekly.compare(list[i - 1], row)) place = i + 1;
      const li = document.createElement('li');
      li.className = 'race-columns';
      if (row.isYou) li.classList.add('race-you');
      const rank = document.createElement('span');
      rank.textContent = place;
      rank.dataset.place = place;
      const name = document.createElement('span');
      name.textContent = row.name;
      if (row.isYou) {
        const tag = document.createElement('small');
        tag.textContent = 'Bạn';
        name.append(' ', tag);
      }
      const time = document.createElement('span');
      time.textContent = duration(row.ms);
      const score = document.createElement('strong');
      score.textContent = number(row.score);
      li.append(rank, name, time, score);
      ranks.append(li);
    }
    $('weeklyRankTable').hidden = !list.length;
    $('weeklyRankStatus').textContent = list.length ? '' : 'Chưa có lượt xếp hạng của môn này trong tuần đã chọn.';
  }
  function updateNotice(day, user) {
    if (day !== current()) return notice('Đã chốt bảng tuần này. Bạn vẫn có thể thách bạn bè.');
    if (!user) return notice('Chơi với tư cách khách. Bạn có thể so điểm bằng liên kết, nhưng lượt này không lên bảng.');
    if (!user.named) return notice('Chọn biệt danh trước khi thi để được xếp hạng.', true);
    notice('Điểm cao nhất và biệt danh của bạn sẽ hiện với người đã đăng nhập.');
  }
  async function refresh() {
    if (!active() || busy) return;
    const seq = ++revision;
    let day = selectedDay();
    const user = account();
    best = personal.get(localId(user?.id, key, day)) || null;
    peer = invitation ? { ...invitation.result, verified: false } : null;
    paintWeek(day);
    updateNotice(day, user);
    $('weeklySignIn').hidden = !!user;
    $('weeklyRanks').replaceChildren();
    $('weeklyRankTable').hidden = true;
    const status = $('weeklyRankStatus');
    if (day < Weekly.shift(current(), -7)) {
      status.textContent = 'Chỉ xem được bảng tuần này và tuần trước.';
      $('weeklySignIn').hidden = true;
      return;
    }
    if (!user) {
      status.textContent = 'Đăng nhập để xem thứ hạng theo môn và ghi nhận thành tích tuần.';
      return;
    }
    status.textContent = 'Đang tải thứ hạng…';
    const prev = day !== current();
    try {
      const data = await studyHistory.weeklyRPC('board', {
        p_subject: key, p_previous: prev, p_ref: invitation?.result.ref || null
      }, user.id);
      if (seq !== revision || !active() || busy) return;
      if (!Array.isArray(data?.rows) || !Number.isFinite(data.serverMs) ||
          Weekly.shift(Weekly.monday(data.serverMs), prev ? -7 : 0) !== data.week ||
          !data.rows.every(r => Weekly.validResult(r) && typeof r.name === 'string')) throw new Error();
      serverOffset = data.serverMs - Date.now();
      schedule();
      if (selectedDay() !== data.week) {
        if (invitation && invitation.day > current()) {
          clearInvite();
          invalidLink = true;
        }
        return refresh();
      }
      day = data.week;
      paintWeek(day);
      updateNotice(day, user);
      if (invitation?.result.ref && Weekly.validResult(data.rival)) peer = { ...data.rival, verified: true };
      const mine = data.rows.find(r => r.isYou);
      if (mine) best = mine;
      showBoard(data.rows);
    } catch {
      if (seq !== revision || !active() || busy) return;
      status.textContent = 'Chưa tải được bảng tuần. Bạn có thể thử tải lại.';
      if (day === current()) notice('Chưa kết nối được bảng tuần. Có thể thử thi lại hoặc chơi không xếp hạng.', true);
    }
  }
  function clearInvite() {
    invitation = null;
    invalidLink = false;
    if (location.hash.startsWith('#thach=')) history.replaceState(history.state, '', location.pathname + location.search);
  }
  function open(code, prev = false, fromLink = false) {
    if (!fromLink) clearInvite();
    key = code;
    previous = prev;
    activeExam = null;
    selectedSubject = Weekly.names[key];
    setBusy(false);
    showScreen('weekly');
    refresh();
  }
  function home() {
    ++revision;
    setBusy(false);
    clearInvite();
    showScreen('home');
    $('openWeekly').focus({ preventScroll: true });
  }
  function loadLink() {
    if (!location.hash.startsWith('#thach=') || screens.quiz.classList.contains('active')) return;
    invitation = Weekly.parseInvite(location.hash, current());
    invalidLink = !invitation;
    open(invitation?.key || 'toan', false, true);
  }
  function changeWeek(prev) {
    clearInvite();
    previous = prev;
    refresh();
  }
  $('openWeekly').onclick = () => open('toan');
  $('weeklySubjectEntry').onclick = () => open(codeFor(selectedSubject));
  $('weeklyLeaderboardEntry').onclick = () => { clearLeaderboard(); open(codeFor(lbState.subject)); };
  $('backFromWeekly').onclick = home;
  $('chooseAnother').addEventListener('click', clearInvite);
  $('leaveInvite').onclick = () => changeWeek(false);
  $('thisWeek').onclick = () => changeWeek(false);
  $('lastWeek').onclick = () => changeWeek(true);
  subject.onchange = () => {
    if (invitation) previous = invitation.day === Weekly.shift(current(), -7);
    clearInvite();
    key = subject.value;
    refresh();
  };
  $('refreshWeekly').onclick = refresh;
  $('weeklySignIn').onclick = () => {
    try {
      sessionStorage.setItem(returnKey, JSON.stringify({ key, previous, hash: location.hash, time: Date.now() }));
    } catch { /* Vẫn cho đăng nhập dù bộ nhớ phiên bị tắt. */ }
    home();
    $('googleLogin').focus();
  };
  document.addEventListener('study-account', () => {
    if (active()) {
      setBusy(false);
      refresh();
    } else if (screens.home.classList.contains('active') && account()) {
      try {
        const target = JSON.parse(sessionStorage.getItem(returnKey));
        sessionStorage.removeItem(returnKey);
        if (!target || Date.now() - target.time > 600000 || !Object.hasOwn(Weekly.names, target.key)) return;
        if (Weekly.parseInvite(target.hash, current())) {
          history.replaceState(history.state, '', location.pathname + target.hash);
          loadLink();
        } else open(target.key, target.previous);
        if (!account().named) studyHistory.openAccount('settings');
      } catch { /* Bộ nhớ phiên có thể bị tắt. */ }
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    schedule();
    if (active() && !busy) refresh();
  });
  window.addEventListener('hashchange', loadLink);

  // Nếu bấm nhận lời trước khi bảng tuần tải xong, đối chiếu lại mà không chặn câu đầu.
  async function verifyRival(run) {
    if (!run.owner || run.peer?.verified || !run.peer?.ref || run.day < Weekly.shift(current(), -7)) return;
    try {
      const data = await studyHistory.weeklyRPC('board', {
        p_subject: run.key, p_previous: run.day !== current(), p_ref: run.peer.ref
      }, run.owner);
      if (data?.week !== run.day || !Weekly.validResult(data.rival)) return;
      run.peer = { ...data.rival, verified: true };
      if (screens.result.classList.contains('active') && activeExam?.weekly === run) result();
    } catch { /* Khi không xác minh được, giữ nhãn điểm từ liên kết. */ }
  }
  function startLocal(run) {
    const title = 'Tuần ' + Weekly.isoWeek(run.day).week;
    selectedSubject = Weekly.names[run.key];
    activeExam = {
      id: 'week-' + run.key + '-' + run.day, title, semester: 1, subject: selectedSubject,
      questions: run.ids.map(id => bank.get(id)), weekly: run
    };
    ++revision;
    setBusy(false);
    $('saveRow').hidden = true;
    $('weeklyResult').hidden = true;
    run.started = performance.now();
    startSession();
    verifyRival(run);
    const showClock = () => {
      $('weeklyClock').textContent = formatDuration(Math.floor((performance.now() - run.started) / 1000));
    };
    showClock();
    stopwatch = setInterval(showClock, 500);
  }
  async function play(practice = false) {
    if (busy || !active()) return;
    const user = account();
    const day = selectedDay();
    if (day === current() && user && !user.named && !practice) {
      studyHistory.openAccount('settings');
      return;
    }
    const ids = Weekly.draw(key, day, WeeklyRoster[key]);
    if (!ids.every(id => bank.has(id))) {
      notice('Thiếu dữ liệu câu hỏi. Hãy tải lại trang để đồng bộ bộ đề.');
      return;
    }
    const run = { ids, day, key, owner: user?.id, peer, invitation };
    if (practice || !user || day !== current()) return startLocal(run);
    const seq = ++revision;
    setBusy(true);
    notice('Đang mở lượt thi…');
    try {
      const ticket = await studyHistory.weeklyRPC('start', { p_subject: key, p_monday: day, p_ids: ids }, user.id);
      if (seq !== revision || !active()) return;
      if (!Weekly.uuid(ticket)) throw new Error();
      run.ticket = ticket;
      startLocal(run);
    } catch (err) {
      if (seq !== revision || !active()) return;
      setBusy(false);
      if (err?.message === 'weekly_closed') {
        refresh();
        toast('Tuần thi đã thay đổi. Hãy kiểm tra lại lịch.');
      } else {
        const reason = new Map([
          ['weekly_limit', 'Bạn mở quá nhiều lượt. Hãy đợi một phút.'],
          ['weekly_profile', 'Bạn cần đặt biệt danh trước khi thi.'],
          ['weekly_mismatch', 'Bộ câu chưa đồng bộ. Hãy tải lại trang.']
        ]).get(err?.message);
        notice(reason || 'Chưa mở được lượt có xếp hạng. Hãy kiểm tra kết nối và thử lại.', true);
      }
    }
  }
  start.onclick = () => play();
  $('practiceOnly').onclick = () => play(true);

  function remember(run) {
    const id = localId(run.owner, run.key, run.day);
    const prior = personal.get(id);
    if (!prior || Weekly.compare(run.result, prior) < 0) personal.set(id, run.result);
  }
  function submit() {
    const run = activeExam.weekly;
    if (run.result) return;
    clearInterval(stopwatch);
    const ms = Math.round(performance.now() - run.started);
    run.result = { score: state.score, ms, correct: state.correct };
    $('weeklyClock').textContent = formatDuration(Math.floor(ms / 1000));
    run.message = run.day === current() ? 'Lượt chơi không xếp hạng.' : 'Lượt luyện tập ngoài tuần thi.';
    if (run.ticket) {
      run.answers = state.results.map(r => Weekly.encode(r, normalizeNumber));
      save(run);
    } else remember(run);
  }
  async function save(run) {
    if (run.saving || run.result.ref) return;
    run.saving = true;
    run.retry = false;
    run.message = 'Đang đối chiếu đáp án và thời gian…';
    if (screens.result.classList.contains('active')) result();
    try {
      const data = await studyHistory.weeklyRPC('finish', { p_run: run.ticket, p_answers: run.answers }, run.owner);
      if (!data) throw new Error('weekly_unavailable');
      if (!Weekly.validResult(data) || !Weekly.uuid(data.ref) ||
          data.score !== run.result.score || data.correct !== run.result.correct) throw new Error('weekly_mismatch');
      run.result = data;
      remember(run);
      run.message = 'Đã lưu lượt thi. Bảng tuần lấy lượt tốt nhất của bạn.';
    } catch (err) {
      const reason = new Map([
        ['weekly_too_fast', 'Lượt dưới 10 giây không được xếp hạng.'],
        ['weekly_closed', 'Tuần thi đã kết thúc. Lượt này không được xếp hạng.'],
        ['weekly_session', 'Tài khoản đã thay đổi. Không thể xác nhận lượt này.'],
        ['weekly_mismatch', 'Kết quả chưa khớp máy chủ. Hãy kiểm tra phiên bản đề.']
      ]).get(err?.message);
      run.retry = !reason;
      run.message = reason || 'Chưa xác nhận được kết quả. Hãy thử lưu lại khi có mạng.';
    } finally {
      run.saving = false;
      if (screens.result.classList.contains('active') && activeExam?.weekly === run) result();
    }
  }
  function result() {
    const run = activeExam.weekly;
    const own = run.result;
    $('weeklyTime').textContent = duration(own.ms);
    $('weeklySave').textContent = run.message;
    $('weeklyRetrySave').hidden = !run.retry;
    $('shareWeeklyResult').disabled = !!run.saving;
    $('weeklyCompare').hidden = !run.peer;
    if (!run.peer) return;
    $('raceYourScore').textContent = number(own.score);
    $('raceYourTime').textContent = duration(own.ms);
    $('racePeerScore').textContent = number(run.peer.score);
    $('racePeerTime').textContent = duration(run.peer.ms);
    const diff = Weekly.compare(own, run.peer);
    $('weeklyOutcome').textContent = !diff ? 'Hai bạn hòa nhau.' : own.score === run.peer.score ?
      (diff < 0 ? 'Bằng điểm, bạn nhanh hơn.' : 'Bằng điểm, người thách nhanh hơn.') :
      (diff < 0 ? 'Bạn hơn ' : 'Người thách hơn ') + number(Math.abs(diff)) + ' điểm.';
    $('weeklyVerification').textContent = run.peer.verified ? 'Điểm người thách đã được máy chủ xác nhận.' :
      'Điểm người thách lấy từ liên kết, chưa xác minh. Chỉ dùng để so sánh.';
  }
  $('weeklyRetrySave').onclick = () => save(activeExam.weekly);
  function returnToBoard() {
    const run = activeExam.weekly;
    invitation = run.invitation;
    open(run.key, run.day === Weekly.shift(current(), -7), !!invitation);
  }
  function replay() {
    const run = activeExam.weekly;
    if (!run.invitation && run.day !== current() && run.day !== Weekly.shift(current(), -7)) {
      return startLocal({ key: run.key, day: run.day, owner: account()?.id, ids: run.ids });
    }
    returnToBoard();
    play();
  }

  function shareRun(code, day, outcome) {
    $('weeklyLinkBox').hidden = !outcome;
    $('playToShare').hidden = !!outcome;
    $('linkNotice').textContent = '';
    const what = Weekly.names[code] + ' · ' + period(day);
    if (!outcome) {
      $('shareSummary').textContent = what + '. Hoàn thành 20 câu để gửi điểm của bạn cùng bộ câu hỏi này.';
    } else {
      $('shareSummary').textContent = what + '. Bạn đạt ' + number(outcome.score) + ' điểm. Người nhận sẽ thấy điểm hai bên sau khi làm bài.';
      $('weeklyLink').value = Weekly.inviteURL(location.href, code, day, outcome);
      $('sendWeekly').hidden = !navigator.share;
    }
    share.showModal();
  }
  $('challengeFriend').onclick = () => shareRun(key, selectedDay(), best);
  $('shareWeeklyResult').onclick = () => {
    const run = activeExam.weekly;
    shareRun(run.key, run.day, run.result);
  };
  $('playToShare').onclick = () => { share.close(); play(); };
  $('weeklyLink').onclick = event => event.target.select();
  $('copyWeekly').onclick = async () => {
    const field = $('weeklyLink');
    try {
      await navigator.clipboard.writeText(field.value);
      $('linkNotice').textContent = 'Đã sao chép liên kết.';
    } catch {
      field.focus();
      field.select();
      $('linkNotice').textContent = 'Hãy sao chép liên kết đã chọn.';
    }
  };
  $('sendWeekly').onclick = async () => {
    try { await navigator.share({ title: 'Thử thách tuần · Ôn tập 11', url: $('weeklyLink').value }); }
    catch (error) {
      if (error.name !== 'AbortError') $('linkNotice').textContent = 'Không mở được chia sẻ. Hãy sao chép liên kết.';
    }
  };

  schedule();
  loadLink();
  return { submit, result, replay, returnToBoard };
})();
