/* Hỏi Acrux. Các luồng chỉ sống trong tab, độc lập với tài khoản và lịch sử điểm. */
window.acrux = (() => {
  const endpoint = 'https://acrux-proxy-secure.nhanbui369092.workers.dev/quiz';
  const chat = $('acruxChat'), input = $('acruxInput'), feed = $('acruxMessages');
  const scroll = $('acruxScroll'), status = $('acruxStatus'), verify = $('acruxVerification');
  const conversations = new WeakMap();
  const general = {};
  let thread, pending, resume, proof, turnstileReady;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  // Chỉ phân tích định dạng trong kho đề. Không ghép hai vế phân số thành một số.
  function plain(source) {
    const tpl = document.createElement('template');
    tpl.innerHTML = safePromptHTML(source ?? '');
    const format = {
      mfrac: ([n, d]) => '(' + n + ')/(' + d + ')',
      msqrt: parts => '√(' + parts.join('') + ')',
      msup: ([a,b]) => a + '^(' + b + ')',
      msub: ([a,b]) => a + '_(' + b + ')',
      msubsup: ([a,b,c]) => a + '_(' + b + ')^(' + c + ')',
      munder: ([a,b]) => a + '_(' + b + ')',
      mover: ([a,b]) => b + '(' + a + ')',
      munderover: ([a,b,c]) => a + '_(' + b + ')^(' + c + ')',
      mtr: parts => parts.join(' | '),
      mtable: parts => parts.join('\n'),
      sup: parts => '^(' + parts.join('') + ')'
    };
    function visit(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.data;
      const parts = [...node.childNodes].map(visit);
      return format[node.localName]?.(parts) ?? parts.join('');
    }
    return visit(tpl.content);
  }

  function questionContext(result, index) {
    const { question: q, type, choice, timedOut } = result;
    const label = activeExam.subject + ' · ' + activeExam.title + ' · Câu ' + (index + 1);
    const images = [], lines = [label + ' · ' + q.topic];
    const passage = [];
    for (const block of q.contextBlocks || []) {
      if (block.type === 'image') {
        if (!/^data\/img\/[\w-]+\.png$/i.test(block.src)) continue;
        images.push(block);
        passage.push('[Hình ' + images.length + '] ' + (block.alt || ''));
      } else if (block.type === 'table') {
        passage.push(block.rows.map(row => row.map(plain).join(' | ')).join('\n'));
      } else passage.push(plain(block.text));
    }
    if (activeExam.subject === 'Tiếng Anh') lines.push(...passage, plain(q.prompt));
    else lines.push(plain(q.prompt), ...passage);
    let answer, selected;
    if (type === 'mcq') {
      const option = (o, i) => LETTERS[i] + '. ' + plain(o.text);
      lines.push(...q.options.map(option));
      answer = q.options.flatMap((o,i) => o.correct ? [option(o,i)] : []).join(' hoặc ');
      if (!timedOut) selected = LETTERS[choice];
      if (q.solution && q.options.some((o,i) => o.index !== i)) {
        lines.push('Phương án hiện tại → gốc: ' + q.options.map((o,i) => LETTERS[i] + ' → ' + LETTERS[o.index]).join(', '));
      }
    } else if (type === 'tf') {
      const part = i => String.fromCharCode(97+i) + ') ';
      lines.push(...q.statements.map((s,i) => part(i) + plain(s.text)));
      answer = q.statements.map((s,i) => part(i) + tfLabel(s.correct)).join(' · ');
      if (choice) selected = choice.map((v,i) => part(i) + tfLabel(v)).join(' · ');
    } else if (type === 'short') {
      lines.push(...(q.fields || []).map(plain));
      answer = q.answerHTML ? plain(q.answerHTML) : [q.answer, ...(q.alternatives || [])].join(' hoặc ');
      // Không tự gửi nội dung tự nhập hay ghi chú cá nhân.
    } else {
      const sample = (q.answerParts || []).map(p => typeof p === 'string' ? p : p.blank).join('');
      answer = [plain(sample), plain(q.notes), q.sqlAnswer].filter(Boolean).join('\n');
      if (!timedOut) selected = choice ? 'Đã nhớ' : 'Cần ôn lại';
    }
    lines.push('', 'Kết quả: ' + (timedOut ? 'Hết giờ' : tfLabel(result.correct)));
    if (selected) lines.push('Bạn chọn: ' + selected);
    lines.push('Đáp án theo đề: ' + answer);
    const solution = [q.solution, q.explain, q.review].filter(Boolean).map(plain).join('\n');
    if (solution) lines.push('Lời giải và nội dung ôn theo đề: ' + solution);
    return { label, images, text: lines.join('\n') };
  }

  function showMessage(role, text) {
    const bubble = element('div', null, role === 'user' ? 'ac-user' : 'ac-reply');
    // Chỉ tạo nút văn bản và ba kiểu định dạng tĩnh, không nhận HTML hay URL từ mô hình.
    if (role === 'user') bubble.textContent = text;
    else {
      let offset = 0;
      for (const m of text.matchAll(/```(?:[\w+-]*\n)?([\s\S]*?)```|\*\*([^*\n]+)\*\*|`([^`\n]+)`/g)) {
        bubble.append(text.slice(offset,m.index), element(m[1] != null ? 'pre' : m[2] ? 'strong' : 'code', m[1] ?? m[2] ?? m[3]));
        offset = m.index + m[0].length;
      }
      bubble.append(text.slice(offset));
    }
    feed.append(bubble);
  }

  function updateInput() {
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 'px';
    $('acruxLength').hidden = input.value.length < 1000;
    $('acruxLength').textContent = input.value.length + '/1200';
    $('acruxSend').disabled = !input.value.trim() || !!pending;
    $('acruxRetry').hidden = true;
  }
  function notify(message = '', error = false) {
    status.textContent = message;
    status.toggleAttribute('data-error', error);
    if (message) scroll.scrollTop = scroll.scrollHeight;
  }
  function draw() {
    const { context, turns, draft } = thread;
    feed.replaceChildren();
    for (const { role, content } of turns) showMessage(role, content);
    $('acruxWelcome').hidden = !!turns.length;
    $('acruxReset').hidden = !turns.length;
    $('acruxGreeting').textContent = context ? 'Bạn muốn hiểu rõ phần nào?' : 'Bạn đang ôn gì hôm nay?';
    const prompts = context
      ? ['Giải thích đáp án từng bước', 'Chỉ ra chỗ dễ nhầm trong câu này', 'Cho mình một câu tương tự để luyện']
      : ['Cách phân biệt cấp số cộng và cấp số nhân', 'Giúp mình ôn câu lệnh SQL', 'Đố mình 3 câu về khoảng cách thế hệ'];
    $('acruxPrompts').replaceChildren(...prompts.map(prompt => {
      const button = element('button', prompt);
      button.type = 'button';
      const arrow = document.querySelector('#acruxSend svg').cloneNode(true);
      button.append(arrow);
      button.onclick = () => { input.value = prompt; input.focus(); updateInput(); };
      return button;
    }));
    $('acruxContext').hidden = !context;
    $('acruxContext').open = false;
    const excerpt = $('acruxExcerpt');
    excerpt.replaceChildren();
    if (context) {
      $('acruxSource').textContent = context.label;
      excerpt.textContent = context.text;
      for (const block of context.images) {
        const pic = new Image();
        pic.alt = block.alt || 'Hình trong đề';
        pic.src = block.src;
        excerpt.append(pic);
      }
    }
    input.value = draft;
    updateInput();
    notify();
    scroll.scrollTop = turns.length ? scroll.scrollHeight : 0;
  }

  function open(result, index, pause) {
    if (chat.open || (screens.quiz.classList.contains('active') &&
        (!state.answered || result !== state.results[state.index]))) return;
    const key = result || general;
    if (!conversations.has(key)) conversations.set(key, {
      turns: [], draft: '', context: result ? questionContext(result, index) : null
    });
    thread = conversations.get(key);
    resume = pause?.();
    chat.showModal();
    draw();
    if (matchMedia('(pointer: fine)').matches) input.focus();
  }
  function attach(container, result, index, pause) {
    const button = $('askAcrux').cloneNode(true);
    button.removeAttribute('id');
    button.hidden = false;
    button.lastChild.textContent = 'Hỏi về câu này';
    button.onclick = () => open(result, index, pause);
    if (pause) container.prepend(button);
    else container.append(button);
  }

  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!turnstileReady) turnstileReady = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        turnstileReady = null;
        reject(new Error('Chưa tải được Cloudflare. Hãy kiểm tra kết nối và thử lại.'));
      };
      const timer = setTimeout(fail, 15000);
      script.onload = () => {
        if (!window.turnstile) return fail();
        clearTimeout(timer);
        resolve(window.turnstile);
      };
      script.onerror = fail;
      document.head.append(script);
    });
    return turnstileReady;
  }
  async function challenge(sitekey, signal) {
    const api = await loadTurnstile();
    signal.throwIfAborted();
    verify.hidden = false;
    notify('Xác minh với Cloudflare…');
    return new Promise((resolve, reject) => {
      let widget, settled = false;
      const cancel = () => finish();
      const timer = setTimeout(cancel, 120000);
      function finish(token) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
        if (widget != null) api.remove(widget);
        verify.hidden = true;
        verify.replaceChildren();
        if (token) resolve(token);
        else reject(new Error('Không thể xác minh. Hãy thử lại.'));
      }
      signal.addEventListener('abort', cancel, { once: true });
      try {
        widget = api.render(verify, {
          sitekey, action: 'acrux_quiz', theme: document.documentElement.dataset.theme,
          size: verify.clientWidth < 300 ? 'compact' : 'flexible',
          callback: finish, 'error-callback': () => { cancel(); return true; },
          'expired-callback': cancel, 'timeout-callback': cancel
        });
      } catch { cancel(); }
    });
  }
  async function request(path, signal, body, token) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers['X-Acrux-Proof'] = token;
    let response;
    try {
      response = await fetch(endpoint + path, {
        method: body ? 'POST' : 'GET', headers, signal, cache: 'no-store', credentials: 'omit',
        referrerPolicy: 'no-referrer', body: body ? JSON.stringify(body) : undefined
      });
    } catch {
      throw new Error('Không kết nối được với Acrux. Hãy kiểm tra mạng và thử lại.');
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      const message = {
        401: 'Phiên xác minh đã hết hạn. Hãy thử lại.',
        403: 'Chưa xác minh được trang này với Cloudflare.',
        413: 'Nội dung quá dài. Hãy rút gọn hoặc mở cuộc trò chuyện mới.',
        429: data?.code === 'daily' ? 'Đã hết lượt hôm nay. Hãy quay lại vào ngày mai.' : 'Có nhiều yêu cầu cùng lúc. Hãy đợi một phút rồi gửi lại.',
        503: 'Acrux chưa sẵn sàng. Bạn có thể tiếp tục ôn bài.'
      }[response.status] || 'Chưa nhận được câu trả lời. Hãy thử lại.';
      throw Object.assign(new Error(message), { status: response.status });
    }
    return data;
  }
  async function ensureProof(signal) {
    if (proof && proof.expiresAt > Date.now() + 60000) return proof.proof;
    notify('Đang kết nối…');
    const config = await request('/config', signal);
    if (config.requireTurnstile !== true || !config.turnstileSiteKey) throw new Error('Thiếu cấu hình xác minh Cloudflare.');
    const turnstileToken = await challenge(config.turnstileSiteKey, signal);
    proof = await request('/challenge', signal, { turnstileToken });
    if (!proof.proof || !(proof.expiresAt > Date.now())) {
      proof = null;
      throw new Error('Xác minh không thành công.');
    }
    return proof.proof;
  }
  async function imageData(block, signal) {
    try {
      const resp = await fetch(block.src, { signal, credentials: 'omit' });
      if (!resp.ok) throw new Error();
      const blob = await resp.blob();
      if (blob.type !== 'image/png') throw new Error();
      return await new Promise((resolve,reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch {
      throw new Error('Chưa tải được hình trong đề. Hãy thử lại khi có kết nối.');
    }
  }
  async function callQuiz(question, session, signal) {
    const { context, turns } = session;
    const history = turns.slice(-8);
    while (history.reduce((n,m) => n + m.content.length,0) > 10000) history.splice(0,2);
    const images = await Promise.all((context?.images || []).map(b => imageData(b, signal)));
    const payload = { question, context: context?.text || '', images, history };
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await ensureProof(signal);
      notify('Acrux đang trả lời…');
      try {
        const data = await request('/chat/completions', signal, payload, token);
        const text = data.choices?.[0]?.message?.content;
        if (typeof text !== 'string' || !text.trim()) throw new Error('Phản hồi trống. Hãy thử lại.');
        return text.trim();
      } catch (error) {
        if (error.status !== 401) throw error;
        proof = null;
        if (attempt) throw error;
      }
    }
  }
  function busy(value) {
    input.readOnly = value;
    $('acruxSend').hidden = value;
    $('acruxStop').hidden = !value;
    $('acruxReset').disabled = value;
  }
  function cancel() {
    if (!pending) return;
    pending.abort();
    pending = null;
    busy(false);
    draw();
  }
  async function submit(event) {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || pending || !chat.open) return;
    const operation = new AbortController();
    pending = operation;
    thread.draft = text;
    busy(true);
    input.value = '';
    updateInput();
    $('acruxWelcome').hidden = true;
    $('acruxContext').open = false;
    showMessage('user', text);
    notify('Đang gửi…');
    const timer = setTimeout(() => operation.abort(), 165000);
    try {
      const reply = await callQuiz(text, thread, operation.signal);
      if (operation !== pending) return;
      operation.signal.throwIfAborted();
      thread.turns.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
      thread.draft = '';
      showMessage('assistant', reply);
      notify();
      $('acruxReset').hidden = false;
      feed.lastElementChild.scrollIntoView({ block: 'start' });
    } catch (error) {
      if (operation !== pending) return;
      feed.lastElementChild?.remove();
      input.value = text;
      updateInput();
      notify(operation.signal.aborted ? 'Đã hết thời gian chờ.' : error.message, true);
      $('acruxRetry').hidden = false;
      scroll.scrollTop = scroll.scrollHeight;
    } finally {
      clearTimeout(timer);
      if (operation === pending) {
        pending = null;
        busy(false);
        $('acruxSend').disabled = !input.value.trim();
      }
    }
  }
  input.oninput = updateInput;
  input.onkeydown = event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && matchMedia('(pointer: fine)').matches) {
      event.preventDefault();
      $('acruxForm').requestSubmit();
    }
  };
  $('acruxForm').onsubmit = submit;
  $('acruxRetry').onclick = () => $('acruxForm').requestSubmit();
  $('acruxStop').onclick = cancel;
  $('acruxReset').onclick = () => { thread.turns = []; thread.draft = ''; draw(); input.focus(); };
  $('acruxClose').onclick = () => chat.close();
  chat.addEventListener('close', () => {
    cancel();
    thread.draft = input.value;
    thread = null;
    feed.replaceChildren();
    $('acruxExcerpt').replaceChildren();
    input.value = '';
    resume?.();
    resume = null;
  });
  $('askAcrux').onclick = () => open();
  $('askAcrux').hidden = screens.quiz.classList.contains('active');
  return { attach };
})();
