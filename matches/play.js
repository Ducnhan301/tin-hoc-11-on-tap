/* Thách đấu. Mã mời là thông tin duy nhất của trận được phép xuất hiện trong URL. */
const matches = (() => {
  'use strict';
  const body = $('matchBody');
  const account = studyHistory.weeklyUser;
  const rpc = studyHistory.matchRPC;
  const codes = Object.keys(Weekly.names);
  const subjectOf = exam => codes.find(k => Weekly.names[k] === exam?.subject);
  const questions = new Map(examSets.flatMap(e => e.questions.map(q => [q.id,q])));
  const active = () => screens.match.classList.contains('active');
  const key = 'on-tap-11.match.return';
  const pageSize = 20;
  let screen = 'new', picked = 'toan', examId, current, generation = 0;
  let inFlight = false, clock;
  const statusText = {
    match_profile: 'Bạn cần đặt biệt danh trước khi tham gia.',
    match_login: 'Phiên đăng nhập đã thay đổi. Hãy đăng nhập lại.',
    match_version: 'Bộ đề chưa đồng bộ. Hãy tải lại trang trước khi thi.',
    match_limit: 'Bạn vừa tạo nhiều trận. Hãy đợi một phút rồi thử lại.',
    match_fast: 'Lượt quá ngắn nên không được ghi nhận.',
    match_expired: 'Lời thách đã hết hạn 7 ngày.',
    match_used: 'Bạn đã dùng lượt của trận này.',
    match_unknown: 'Không tìm thấy trận. Hãy kiểm tra lại liên kết.',
    match_answers: 'Chưa xác nhận được đáp án. Hãy kiểm tra phiên bản đề.',
    match_storage: 'Hãy cho phép lưu dữ liệu trang này để quay lại đúng trận sau đăng nhập.',
    match_context: 'Cần mở trang bằng HTTPS hoặc localhost để kiểm tra phiên bản đề.'
  };
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(title, onClick, id, primary = false) {
    const el = node('button',title,primary ? 'primary-button' : 'secondary-button');
    el.type = 'button';
    el.onclick = onClick;
    if (id) el.id = id;
    return el;
  }
  const errorText = err => statusText[err?.message] || 'Chưa kết nối được máy chủ thách đấu. Bạn vẫn có thể ôn bài.';
  const subject = code => Object.hasOwn(Weekly.names,code) ? Weekly.names[code] : '';
  const examFor = id => examSets.find(e => e.id === id);
  const { automatic, version } = MatchRound;
  const examName = info => info.exam ? examFor(info.exam)?.title : 'Tuần ' + Weekly.isoWeek(info.monday).week;
  const when = value => new Date(value).toLocaleString('vi-VN', {
    timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'
  });
  const link = id => MatchRound.url(location.href,id);
  function route(id) {
    const url = new URL(location.href);
    if (Weekly.uuid(id)) url.searchParams.set('match',id);
    else url.searchParams.delete('match');
    if (url.hash.startsWith('#thach=')) url.hash = '';
    if (url.href !== location.href) history.replaceState(history.state,'',url);
  }
  function setBusy(value) {
    inFlight = value;
    body.setAttribute('aria-busy',String(value));
    for (const control of document.querySelectorAll('#matchScreen button,#matchScreen select')) control.disabled = value;
  }
  function poster(label, heading, description) {
    $('matchLabel').textContent = label;
    $('matchSubjectText').textContent = heading;
    $('matchExamText').textContent = description;
  }
  function enter(mode, id = null) {
    ++generation;
    screen = mode;
    current = id;
    route(id);
    setBusy(false);
    showScreen('match');
    $('matchNewTab').setAttribute('aria-pressed',String(mode === 'new'));
    $('matchMineTab').setAttribute('aria-pressed',String(mode === 'mine'));
    $('matchTitle').textContent = mode === 'mine' ? 'Trận của tôi' : 'Thách đấu';
    $('matchTitle').focus({preventScroll:true});
    body.replaceChildren();
  }
  function leave() {
    ++generation;
    clearInterval(clock);
    setBusy(false);
    route();
  }
  function message(box, text) {
    let n = box.querySelector('[role="status"]');
    if (!n) {
      n = node('p');
      n.setAttribute('role','status');
      box.append(n);
    }
    n.textContent = text;
  }
  function failed(err, retry) {
    body.replaceChildren(node('h2','Chưa thể mở trận'),node('p',errorText(err)));
    if (retry) body.append(button('Thử lại',retry));
  }
  async function login() {
    // Ưu tiên mã trên URL trả về. Nếu Supabase dùng Site URL mặc định thì đọc lại từ tab vừa đăng nhập.
    try {
      sessionStorage.setItem(key,JSON.stringify({ screen, current, examId, time: Date.now() }));
      sessionStorage.removeItem('quiz.weekly.return');
    } catch {
      if (!Weekly.uuid(current)) { message(body,statusText.match_storage); return; }
    }
    if ($('googleLogin').disabled) { message(body,'Đang kiểm tra tài khoản…'); return; }
    const seq = generation;
    setBusy(true);
    message(body,'Đang mở Google…');
    await studyHistory.matchLogin(current);
    if (seq !== generation) return;
    setBusy(false);
    if (!$('googleLogin').disabled) message(body,$('loginNote').textContent);
  }
  function readyButton(title, callback, id) {
    const user = account();
    if (!user) return button(screen === 'invite' ? 'Nhận lời · Đăng nhập Google' : 'Đăng nhập Google',
      login,'matchLogin',true);
    if (!user.named) return button('Đặt biệt danh',() => studyHistory.openAccount('settings'),'matchNickname',true);
    return button(title,callback,id,true);
  }
  function setup(preferred) {
    if (inFlight) return;
    if (preferred) {
      picked = subjectOf(preferred) || 'toan';
      examId = preferred.id;
    }
    enter('new');
    const choose = (id, title) => {
      const label = node('label',title,'field-label');
      const wrap = node('div',null,'select-wrap');
      const sel = node('select');
      sel.id = label.htmlFor = id;
      wrap.append(sel);
      body.append(label,wrap);
      return sel;
    };
    body.append(node('h2','Chọn đề thách đấu'));
    const field = choose('matchSubject','Môn học');
    for (const code of codes) field.add(new Option(subject(code),code));
    const exam = choose('matchExam','Đề thi');
    const note = node('p');
    function paint() {
      const e = examFor(examId = exam.value);
      const size = automatic(e).length;
      poster('Tạo trận',e.subject,e.title + ' · ' + size + ' câu');
      const skip = e.questions.length - size;
      note.textContent = (skip ? 'Bỏ ' + skip + ' câu tự luận tự đánh giá. ' : '') +
        'Bạn làm trước. Sau khi nộp, hãy gửi link cho các bạn làm cùng đề, cùng thứ tự câu và phương án.';
    }
    function update() {
      picked = field.value;
      exam.replaceChildren();
      for (const e of examSets.filter(e => e.subject === subject(picked))) {
        exam.add(new Option('HK ' + e.semester + ' · ' + e.title + ' · ' + automatic(e).length + ' câu',e.id));
      }
      if (examFor(examId)?.subject === subject(picked)) exam.value = examId;
      paint();
    }
    field.value = picked;
    field.onchange = update;
    exam.onchange = paint;
    update();
    body.append(note,readyButton('Bắt đầu làm bài',() => begin({exam:examId,subject:picked}),'matchStart'));
  }
  function invite(info) {
    if (info.status === 'invalid' || info.status === 'expired') {
      current = null;
      route();
      const expired = info.status === 'expired';
      poster('Thách đấu','Lời mời',expired ? 'Đã hết hạn' : 'Không hợp lệ');
      body.replaceChildren(node('h2',expired ? 'Link đã hết hạn' : 'Link không hợp lệ'),
        node('p',expired ? 'Trận đã đóng sau 7 ngày. Hãy nhờ bạn tạo trận mới.' : 'Kiểm tra lại đường dẫn hoặc xin bạn một link mới.'),
        button('Tạo trận mới',() => setup(),'matchInstead',true));
      return;
    }
    if (info.id !== current || !subject(info.subject) || !examName(info)) throw new Error('match_version');
    poster('Thách đấu',subject(info.subject),examName(info) + ' · ' + info.count + ' câu');
    body.replaceChildren();
    if (info.status === 'finished') {
      body.append(node('h2','Kết quả trận đấu'));
      comparison(body,info);
      body.append(button('Cập nhật kết quả',() => open(info.id),'matchReload'));
      return;
    }
    body.append(node('h2',info.archived ? 'Người thách đã xóa tài khoản' : info.host + ' thách bạn'),node('p',subject(info.subject) + ' · ' + examName(info) + ' · ' + info.count + ' câu'),
      node('p','Hạn nộp ' + when(info.expires) + ' (giờ Việt Nam).'));
    if (info.status === 'started') {
      body.append(node('p','Bạn đã dùng lượt. Nếu vẫn đang làm bài, hãy trở lại tab ban đầu.'));
    } else if (info.status === 'open') {
      body.append(readyButton('Nhận lời và bắt đầu',() => begin(info),'matchAccept'));
    }
  }
  async function open(id) {
    if (inFlight) return;
    if (Weekly.uuid(id)) id = id.toLowerCase();
    enter('invite',id);
    const seq = generation;
    if (!Weekly.uuid(id)) return invite({status:'invalid'});
    poster('Lời mời','Thách đấu','Đang tải trận…');
    message(body,'Đang kiểm tra liên kết…');
    if (!studyHistory.ready()) return;
    try {
      const info = await rpc('preview',{id},account()?.id);
      if (seq === generation && active()) invite(info);
    } catch (err) {
      if (seq !== generation || !active()) return;
      if (err.message === 'match_unknown') return invite({status:'invalid'});
      if (err.message === 'match_expired') return invite({status:'expired'});
      poster('Lời mời','Thách đấu','Kiểm tra kết nối');
      failed(err,() => open(id));
    }
  }
  async function mine(offset = 0) {
    if (inFlight) return;
    enter('mine');
    const seq = generation;
    const user = account();
    poster('Thách đấu','Trận của tôi','Đã tạo và đã nhận');
    if (!user) {
      body.append(node('h2','Xem lại trận đấu'),node('p','Đăng nhập để xem các trận của bạn.'),readyButton());
      return;
    }
    message(body,'Đang tải các trận…');
    try {
      const list = await rpc('list',{offset},user.id);
      if (seq !== generation || !active()) return;
      body.replaceChildren(node('h2','Các trận gần đây'));
      for (const item of list.slice(0,pageSize)) {
        const row = button('',() => open(item.id));
        row.className = 'match-item';
        const title = node('span',subject(item.subject) + ' · ' + examName(item));
        const owner = item.archived ? 'Người thách đã xóa tài khoản' : item.isHost ? 'Bạn tạo' : item.host + ' thách';
        title.append(node('small',owner + ' · ' + when(item.started)),
          node('small',item.archived ? 'Đã đóng lời mời' : item.expired ? 'Đã hết hạn' : 'Còn hạn'));
        row.append(title,node('b',item.score == null ? 'Chưa nộp' : item.score.toLocaleString('vi-VN') + ' đ'));
        body.append(row);
      }
      if (!list.length) body.append(node('p','Chưa có trận nào. Hãy chọn đề để thách bạn.'),button('Tạo trận',() => setup()));
      if (offset) body.append(button('Mới hơn',() => mine(offset-pageSize)));
      if (list.length > pageSize) body.append(button('Cũ hơn',() => mine(offset+pageSize)));
    } catch (err) { if (seq === generation && active()) failed(err,() => mine(offset)); }
  }
  async function weekly(ref) {
    if (inFlight) return;
    enter('weekly');
    const seq = generation;
    poster('Thử thách tuần','Thách bạn','Cùng bộ 20 câu');
    message(body,'Đang lấy kết quả tuần…');
    try {
      const info = await rpc('weekly',{ref},account()?.id);
      if (seq === generation && active()) open(info.id);
    } catch (err) { if (seq === generation && active()) failed(err,() => weekly(ref)); }
  }
  async function begin(info) {
    if (inFlight || !active()) return;
    const user = account();
    if (!user?.named) return;
    const seq = generation;
    setBusy(true);
    message(body,'Đang kiểm tra đề…');
    try {
      const e = info.exam ? examFor(info.exam) : null;
      const pool = e ? null : Weekly.pool(info.subject,info.monday,WeeklyRoster);
      const bank = e ? automatic(e) : pool.map(id => questions.get(id));
      let list = e ? bank : Weekly.draw(info.subject,info.monday,pool).map(id => questions.get(id));
      let stamp = await version(bank);
      // Chỉ link đã phát hành trước đính chính 28/12 dùng khóa chấm đã đóng băng.
      if (info.id && info.monday === '2026-12-28' && info.subject === 'lich-su' &&
          info.version === 'b3dd25d6cff7a713e7c692551392a832e4483f4c686a7748149f91a8e73054ad' &&
          stamp === 'af612a62eb16c3b7c4218e34a9a1775e6509ceeab1b1b5a95637173e94958a02') {
        stamp = info.version;
        list = list.map(q => q.id !== 'lich-su-hk1-02-04' ? q : {
          ...q, statements:q.statements.map((s,i)=>i===3 ? {...s,correct:false} : s),
          solution:'Trận này giữ khóa chấm lúc tạo. Đáp án ôn tập đã đính chính ý d là Đúng.\n' + q.solution
        });
      }
      if (!list.length || !list.every(Boolean) || (info.id && (info.version !== stamp || list.length !== info.count))) {
        throw new Error('match_version');
      }
      if (seq !== generation || !active()) return;
      const ticket = info.id ? await rpc('join',{id:info.id,version:stamp},user.id) :
        await rpc('create',{exam:e.id,version:stamp},user.id);
      if (seq !== generation || !active()) return;
      if (!Weekly.uuid(ticket.id) || (info.id && ticket.id !== info.id)) throw new Error('match_unknown');
      selectedSubject = subject(info.subject);
      const run = {id:ticket.id,owner:user.id,started:performance.now()};
      activeExam = { id: e?.id || 'match-weekly',subject:selectedSubject,semester:e?.semester || 1,
        title:examName(info),questions:list,match:run };
      $('matchResult').replaceChildren();
      $('saveRow').hidden = $('weeklyResult').hidden = true;
      setBusy(false);
      route();
      startSession();
      function tick() { $('weeklyClock').textContent = formatDuration(Math.floor((performance.now()-run.started)/1000)); }
      tick();
      clock = setInterval(tick,500);
    } catch (err) {
      if (seq !== generation || !active()) return;
      setBusy(false);
      if (['match_used','match_expired','match_unknown'].includes(err.message) && info.id) return open(info.id);
      message(body,errorText(err));
    }
  }
  function submit() {
    clearInterval(clock);
    const run = activeExam.match;
    if (run.answers) return;
    run.answers = state.results.map(r => Weekly.encode(r,normalizeNumber));
    save(run);
  }
  async function save(run) {
    if (run.pending || run.info) return;
    run.pending = true;
    run.error = null;
    if (screens.result.classList.contains('active')) result();
    try {
      const data = await rpc('finish',{id:run.id,answers:run.answers},run.owner);
      if (data.id !== run.id || !data.rows?.some(row => row.isYou)) throw new Error('match_unavailable');
      run.info = data;
    } catch (err) { run.error = err; }
    finally {
      run.pending = false;
      if (screens.result.classList.contains('active') && activeExam?.match === run) result();
    }
  }
  function shareControls(box,info) {
    const group = node('div',null,'match-share');
    const field = node('input');
    field.readOnly = true;
    field.setAttribute('aria-label','Liên kết trận');
    field.value = link(info.id);
    field.onclick = () => field.select();
    const copy = button('Chép',async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        message(group,'Đã chép liên kết.');
      } catch {
        field.focus();
        field.select();
        message(group,'Đã chọn liên kết. Hãy chọn Sao chép.');
      }
    },null,true);
    const send = button('Chia sẻ',async () => {
      const text = 'Thách đấu ' + subject(info.subject) + ' · ' + info.count + ' câu';
      if (!navigator.share) {
        try {
          await navigator.clipboard.writeText(text + ' ' + field.value);
          message(group,'Đã chép lời mời và link. Dán vào cuộc trò chuyện để gửi.');
        } catch {
          field.focus();
          field.select();
          message(group,'Trình duyệt chưa hỗ trợ chia sẻ. Hãy chép link đã chọn.');
        }
        return;
      }
      try { await navigator.share({title:'Thách đấu · Ôn tập 11',text,url:field.value}); }
      catch (err) { if (err.name !== 'AbortError') message(group,'Không thể chia sẻ. Bạn có thể chép liên kết.'); }
    });
    group.append(node('small','Hết hạn ' + when(info.expires) + ' (giờ Việt Nam)'),field,copy,send);
    box.append(group);
  }
  function comparison(box,info) {
    const you = info.rows.find(r => r.isYou);
    const host = info.rows.find(r => r.isHost);
    const rows = node('div',null,'match-rows');
    for (const r of info.rows) {
      const row = node('div',null,'match-player' + (r.isYou ? ' is-you' : ''));
      const name = node('span',r.name);
      if (r.isHost || r.isYou) name.append(node('small',r.isYou ? 'Bạn' : 'Người thách'));
      row.append(name,node('b',r.score.toLocaleString('vi-VN') + ' đ'),
        node('span',r.correct + '/' + info.count + ' đúng'),
        node('time',formatDuration(Math.floor(r.ms/1000)) + ',' + String(r.ms%1000).padStart(3,'0')));
      rows.append(row);
    }
    box.append(rows);
    if (you && host && !you.isHost) {
      const diff = Weekly.compare(you,host);
      box.append(node('p',!diff ? 'Hai bạn hòa nhau.' : you.score === host.score ?
        (diff < 0 ? 'Bằng điểm, bạn nhanh hơn.' : 'Bằng điểm, người thách nhanh hơn.') :
        (diff < 0 ? 'Bạn hơn ' : 'Người thách hơn ') + Math.abs(diff) + ' điểm.'));
    } else if (info.rows.length === 1 && !info.expired && !info.archived) box.append(node('p','Gửi link cho bạn bè. Xem điểm của các bạn ở Trận của tôi.'));
    if (info.archived) box.append(node('p','Người thách đã xóa tài khoản. Bạn vẫn xem được kết quả.'));
    else if (info.expired) box.append(node('p','Trận đã đóng. Bạn vẫn xem được kết quả.'));
    else shareControls(box,info);
  }
  function result() {
    const run = activeExam.match;
    const box = $('matchResult');
    box.replaceChildren(node('h2','Thách đấu'));
    $('finalScore').textContent = '—';
    if (run.owner !== account()?.id) return message(box,'Đăng nhập đúng tài khoản để xem trận.');
    if (run.info) {
      const you = run.info.rows.find(r => r.isYou);
      $('finalScore').textContent = you.score.toLocaleString('vi-VN');
      $('finalCorrect').textContent = you.correct + '/' + run.info.count;
      $('wrongCount').textContent = (run.info.count - you.correct) + ' câu';
      $('finalAccuracy').textContent = Math.round(you.correct * 100 / run.info.count) + '%';
      comparison(box,run.info);
      return;
    }
    if (run.pending) return message(box,'Đang xác nhận kết quả…');
    message(box,errorText(run.error));
    if (!statusText[run.error?.message]) box.append(button('Thử nộp lại',() => save(run),'matchRetry'));
  }
  function changed() {
    if (screens.result.classList.contains('active') && activeExam?.match) result();
    if (!active()) return;
    setBusy(false);
    if (screen === 'invite' && current) open(current);
    if (screen === 'mine') mine(0);
    if (screen === 'new') setup();
  }
  $('matchBack').onclick = () => showScreen('home');
  $('newMatch').onclick = $('matchNewTab').onclick = () => setup();
  $('myMatches').onclick = $('matchMineTab').onclick = () => mine(0);
  $('resultChallenge').onclick = () => setup(activeExam);
  document.addEventListener('study-account',changed);

  // Khôi phục đúng trận sau Google, chỉ tính lượt khi người chơi bấm bắt đầu.
  const search = new URLSearchParams(location.search);
  let back;
  try {
    if (studyHistory.callback) back = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
  } catch { /* Vẫn đọc được liên kết trực tiếp. */ }
  if (search.has('match')) open(search.get('match'));
  else if (back && Date.now()-back.time < 30*60*1000) {
    if (back.screen === 'invite') open(back.current);
    else if (back.screen === 'mine') mine();
    else setup(examFor(back.examId));
  } else if (location.hash.startsWith('#thach=')) open(null);

  return { mine, weekly, result, submit, leave, busy: () => inFlight };
})();
