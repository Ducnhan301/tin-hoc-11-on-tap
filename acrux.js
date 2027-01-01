/* Hỏi Acrux. Các luồng chỉ sống trong tab, độc lập với tài khoản và lịch sử điểm. */
window.acrux = (() => {
  const endpoint = 'https://acrux-proxy-secure.nhanbui369092.workers.dev/quiz';
  const chat = $('acruxChat'), input = $('acruxInput'), feed = $('acruxMessages');
  const scroll = $('acruxScroll'), status = $('acruxStatus'), verify = $('acruxVerification');
  const conversations = new WeakMap();
  const general = {};
  let thread, pending, resume, proof, turnstileReady;

  const form = $('acruxForm'), send = $('acruxSend');
  const photos = setupAcruxPhoto(items => { thread.attachments = items; syncPhoto(); updateInput(); });
  function syncPhoto() {
    photos.display(thread?.attachments, !!pending);
    $('acruxGreeting').textContent = thread?.attachments?.length ? 'Bạn muốn hỏi gì về tệp đính kèm?' :
      thread?.context ? 'Bạn muốn hiểu rõ phần nào?' : 'Bạn đang ôn gì hôm nay?';
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let ready = false;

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
    const source = q.book || activeExam;
    const label = source.subject + ' · ' + source.title + ' · Câu ' + (q.book?.number || index + 1);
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
    const prompt = plain(displayPrompt(q));
    if (source.subject === 'Tiếng Anh') lines.push(...passage, prompt);
    else lines.push(prompt, ...passage);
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

  // Lucian UX/UI Prompt #453 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#453
  let panelNumber = 0;
  function finishThinking(line, { elapsed, summary }) {
    const star = line.querySelector('.u453-ic svg');
    const spin = star.getAnimations?.()[0];
    const phase = spin?.effect.getComputedTiming().progress;
    line.classList.add('is-done');
    const done = line.querySelector('.u453-b');
    done.title = 'Thời gian từ lúc gửi đến khi nhận được câu trả lời, kể cả thời gian xác minh';
    done.textContent = 'Đã nghĩ trong ' + (elapsed / 1000).toLocaleString('vi-VN', {
      maximumFractionDigits: elapsed < 100 ? 3 : 1
    }) + 's';
    line.querySelector('.u453-a').setAttribute('aria-hidden', 'true');
    done.removeAttribute('aria-hidden');
    if (phase != null && !reduced.matches) {
      const deg = phase * 360;
      const scale = .78 + .44 * Math.abs(.5 - phase);
      star.animate([
        { transform: 'rotate(' + deg + 'deg) scale(' + scale + ')' },
        { transform: 'rotate(' + Math.ceil((deg + 25) / 90) * 90 + 'deg)' }
      ], { duration: 750, easing: 'cubic-bezier(.3,1.45,.5,1)' });
    }
    // Only a public summary supplied with this reply can be expanded.
    if (!summary) return;
    const label = line.querySelector('.u453-h');
    const button = element('button', null, 'u453-h');
    button.type = 'button';
    label.querySelector('.u453-cv').removeAttribute('hidden');
    button.append(...label.childNodes);
    label.replaceWith(button);
    const panel = element('div', null, 'u453-pn');
    panel.id = 'acrux-summary-' + (++panelNumber);
    const inner = element('div', null, 'u453-in');
    inner.append(element('div', summary, 'u453-ls'));
    panel.append(inner);
    line.append(panel);
    button.setAttribute('aria-controls', panel.id);
    function expand(open) {
      button.setAttribute('aria-expanded', String(open));
      panel.setAttribute('aria-hidden', String(!open));
    }
    expand(false);
    button.onclick = () => expand(button.getAttribute('aria-expanded') !== 'true');
    button.onkeydown = event => {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        event.preventDefault();
        event.stopPropagation();
        expand(false);
      }
    };
  }

  function appendReply(bubble, text) {
    // Chỉ tạo nút văn bản và ba kiểu định dạng tĩnh, không nhận HTML hay URL từ mô hình.
    let offset = 0;
    for (const m of text.matchAll(/```(?:[\w+-]*\n)?([\s\S]*?)```|\*\*([^*\n]+)\*\*|`([^`\n]+)`/g)) {
      bubble.append(text.slice(offset,m.index), element(m[1] != null ? 'pre' : m[2] ? 'strong' : 'code', m[1] ?? m[2] ?? m[3]));
      offset = m.index + m[0].length;
    }
    bubble.append(text.slice(offset));
  }
  function showMessage(role, text, timing) {
    const bubble = element('div', null, role === 'user' ? 'ac-user' : 'ac-reply');
    if (role === 'user') bubble.textContent = text;
    else {
      const line = $('acruxThinking').content.firstElementChild.cloneNode(true);
      if (timing) finishThinking(line, timing);
      bubble.append(line);
      if (text) appendReply(bubble, text);
    }
    feed.append(bubble);
    return bubble;
  }

  // Lucian UX/UI Prompt #452 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#452
  function bump(scale) {
    if (reduced.matches || !send.animate) return;
    send.animate([1,scale,1.06,1].map(n => ({ transform: 'scale(' + n + ')' })),
      { duration: 460, easing: 'ease-out' });
  }
  function fly(text) {
    if (reduced.matches || !input.animate || !text) return;
    const copy = element('div',text,'u452-fly');
    copy.setAttribute('aria-hidden','true');
    const box = form.querySelector('.u452-box');
    copy.style.left = box.offsetLeft + input.offsetLeft + 'px';
    copy.style.top = box.offsetTop + input.offsetTop + 'px';
    copy.style.width = input.clientWidth + 'px';
    form.append(copy);
    const anim = copy.animate([{ opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(-22px) scale(.97)', filter: 'blur(3px)' }],
      { duration: 420, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' });
    anim.oncancel = anim.onfinish = () => copy.remove();
  }
  function updateInput() {
    const prev = input.offsetHeight;
    input.style.transition = 'none';
    input.style.height = '0px';
    const height = input.scrollHeight;
    input.style.height = prev + 'px';
    void input.offsetHeight;
    input.style.transition = '';
    input.style.height = Math.max(24,Math.min(96,height)) + 'px';
    input.style.overflowY = height > 96 ? 'auto' : 'hidden';
    $('acruxLength').hidden = input.value.length < 1000;
    $('acruxLength').textContent = input.value.length + '/1200';
    const canSend = !!(input.value.trim() || thread?.attachments?.length);
    if (!ready && canSend && !pending) bump(.86);
    ready = canSend;
    send.disabled = !pending && !canSend;
    send.setAttribute('aria-disabled', String(send.disabled));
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
    for (const { role, content, timing } of turns) showMessage(role, content, timing);
    $('acruxWelcome').hidden = !!turns.length;
    $('acruxReset').hidden = !turns.length;
    const prompts = context
      ? ['Giải thích đáp án từng bước', 'Chỉ mình chỗ dễ nhầm', 'Cho mình một câu tương tự']
      : ['Khi nào dùng cấp số nhân?', 'Giúp mình ôn câu lệnh SQL', 'Đố mình 3 câu tiếng Anh'];
    $('acruxPrompts').replaceChildren(...prompts.map(prompt => {
      const button = element('button', prompt);
      button.type = 'button';
      const arrow = document.querySelector('.race-go svg').cloneNode(true);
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
    syncPhoto();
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
    button.removeAttribute('title');
    button.removeAttribute('aria-label');
    button.querySelector('span').textContent = 'Hỏi về câu này';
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
        400: 'Nội dung hoặc tệp đính kèm không hợp lệ. Kiểm tra lại rồi gửi.',
        401: 'Phiên xác minh đã hết hạn. Hãy thử lại.',
        403: 'Chưa xác minh được trang này với Cloudflare.',
        413: 'Tin nhắn quá lớn. Hãy rút gọn hoặc bớt tệp đính kèm.',
        429: data?.code === 'daily' ? 'Đã hết lượt hôm nay. Hãy quay lại vào ngày mai.' : 'Có nhiều yêu cầu cùng lúc. Hãy đợi một phút rồi gửi lại.',
        502: body?.documents || body?.photos ? 'AI chưa trả lời được. Thử lại hoặc chia nhỏ nhóm đính kèm.' : 'Chưa nhận được câu trả lời. Hãy thử lại.',
        504: 'AI đã hết thời gian xử lý. Hãy thử lại hoặc gửi ít tệp hơn.',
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
    const history = turns.slice(-8).map(({ role, content }) => ({ role, content }));
    while (history.reduce((n,m) => n + m.content.length,0) > 10000) history.splice(0,2);
    const images = await Promise.all((context?.images || []).map(b => imageData(b, signal)));
    const payload = { question, context: context?.text || '', images, history };
    Object.assign(payload, photos.pack(session.attachments));
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await ensureProof(signal);
      notify();
      try {
        const data = await request('/chat/completions', signal, payload, token);
        const message = data.choices?.[0]?.message;
        const text = message?.content;
        if (typeof text !== 'string' || !text.trim()) throw new Error('Phản hồi trống. Hãy thử lại.');
        const summary = message.reasoning_summary;
        return { text: text.trim(), summary: typeof summary === 'string' ? summary.trim() : '' };
      } catch (error) {
        if (error.status !== 401) throw error;
        proof = null;
        if (attempt) throw error;
      }
    }
  }
  function busy(value) {
    input.readOnly = value;
    form.classList.toggle('is-gen', value);
    send.setAttribute('aria-label', value ? 'Dừng trả lời' : 'Gửi câu hỏi');
    bump(value ? .82 : .9);
    syncPhoto();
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
    if (pending) { cancel(); return; }
    const text = input.value.trim() || (thread.attachments?.length ? 'Giúp mình giải thích nội dung đính kèm.' : '');
    if (!text || !chat.open) return;
    const sentAt = performance.now();
    fly(input.value);
    const operation = new AbortController();
    pending = operation;
    thread.draft = text;
    busy(true);
    input.value = '';
    updateInput();
    $('acruxWelcome').hidden = true;
    $('acruxContext').open = false;
    const sent = thread.attachments?.length ? '[' + photos.summary(thread.attachments) + ']\n' + text : text;
    const userMessage = showMessage('user', sent);
    const answer = showMessage('assistant');
    notify();
    scroll.scrollTop = scroll.scrollHeight;
    const timer = setTimeout(() => operation.abort(), 165000);
    try {
      const reply = await callQuiz(text, thread, operation.signal);
      if (operation !== pending) return;
      operation.signal.throwIfAborted();
      const timing = { elapsed: performance.now() - sentAt, summary: reply.summary };
      finishThinking(answer.firstElementChild, timing);
      appendReply(answer, reply.text);
      thread.turns.push({ role: 'user', content: sent }, { role: 'assistant', content: reply.text, timing });
      thread.draft = '';
      thread.attachments = [];
      notify();
      $('acruxReset').hidden = false;
      answer.scrollIntoView({ block: 'start' });
    } catch (error) {
      if (operation !== pending) return;
      answer.remove();
      userMessage.remove();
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
        const retry = !$('acruxRetry').hidden;
        updateInput();
        $('acruxRetry').hidden = !retry;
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
  chat.addEventListener('cancel', event => {
    if (pending) { event.preventDefault(); cancel(); }
  });
  form.querySelector('.u452-box').addEventListener('mousedown', event => {
    if (event.target === event.currentTarget) { event.preventDefault(); input.focus(); }
  });
  $('acruxReset').onclick = () => { thread.turns = []; thread.draft = ''; thread.attachments = []; draw(); input.focus(); };
  $('acruxClose').onclick = () => chat.close();
  chat.addEventListener('close', () => {
    cancel();
    thread.draft = input.value;
    thread = null;
    syncPhoto();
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
