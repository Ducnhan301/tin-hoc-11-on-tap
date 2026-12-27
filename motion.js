/* Điều phối chuyển động bổ sung · Không đổi logic làm bài · Tôn trọng prefers-reduced-motion */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const activeAnims = new Set();

  function runAnim(el, keyframes, options) {
    if (reduced.matches || !el?.animate) return null;
    const anim = el.animate(keyframes, options);
    activeAnims.add(anim);
    const clean = () => activeAnims.delete(anim);
    anim.addEventListener('finish', clean, { once: true });
    anim.addEventListener('cancel', clean, { once: true });
    return anim;
  }

  function cancelGroup(list) {
    while (list.length) list.pop()?.cancel();
  }

  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    for (const anim of activeAnims) anim.cancel();
    activeAnims.clear();
  });

  /* 2A. Chuyển màn có hướng dựa trên độ sâu luồng điều hướng */
  const SCREEN_DEPTH = {
    home: 0,
    exam: 1,
    weekly: 1,
    match: 1,
    leaderboard: 1,
    start: 2,
    quiz: 3,
    result: 4
  };
  let lastScreen = document.body.dataset.screen || 'home';

  /* Bộ nhớ tỉ lệ thanh tiến độ để chạy FLIP scaleX() trên compositor */
  const meterPrev = new WeakMap();
  const meterAnims = new WeakMap();

  function observeMeter(el) {
    if (!el) return;
    meterPrev.set(el, parseFloat(el.style.width) || 0);
    new MutationObserver(() => {
      const next = parseFloat(el.style.width) || 0;
      const prev = meterPrev.get(el) ?? 0;
      meterPrev.set(el, next);
      if (reduced.matches || next === prev || next <= 0) return;
      meterAnims.get(el)?.cancel();
      const fromRatio = Math.max(0, Math.min(1, prev / next));
      if (Math.abs(1 - fromRatio) < 0.01) return;
      const anim = runAnim(
        el,
        [{ transform: 'scaleX(' + fromRatio + ')' }, { transform: 'scaleX(1)' }],
        { duration: 240, easing: EASE_OUT }
      );
      if (anim) meterAnims.set(el, anim);
    }).observe(el, { attributes: true, attributeFilter: ['style'] });
  }

  ['progressFill', 'mcqMeter', 'tfMeter', 'shortMeter', 'essayMeter'].forEach(id => {
    observeMeter(document.getElementById(id));
  });

  new MutationObserver(() => {
    const next = document.body.dataset.screen;
    if (!next || next === lastScreen) return;
    const prevDepth = SCREEN_DEPTH[lastScreen] ?? 1;
    const nextDepth = SCREEN_DEPTH[next] ?? 1;
    document.body.dataset.motionNav =
      nextDepth > prevDepth ? 'forward' : nextDepth < prevDepth ? 'back' : 'lateral';
    if (next === 'quiz') {
      lastHudScore = 0;
      lastHudStreak = 0;
    }
    lastScreen = next;
  }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });

  /* 2B & 3A. Chuyển câu mượt + phản hồi trả lời ngắn sai trong #questionCard */
  const questionCard = document.getElementById('questionCard');
  const questionAnims = [];
  let lastQuestionHeader = '';
  let feedbackObserver = null;

  function watchFeedback() {
    feedbackObserver?.disconnect();
    const feedback = document.getElementById('feedback');
    if (!feedback) return;
    feedbackObserver = new MutationObserver(() => {
      if (reduced.matches || !feedback.classList.contains('show')) return;
      if (feedback.classList.contains('bad')) {
        const shortForm = document.getElementById('shortForm');
        if (shortForm) {
          runAnim(
            shortForm,
            [
              { transform: 'translate3d(0, 0, 0)' },
              { transform: 'translate3d(-5px, 0, 0)', offset: 0.24 },
              { transform: 'translate3d(4px, 0, 0)', offset: 0.52 },
              { transform: 'translate3d(-2px, 0, 0)', offset: 0.78 },
              { transform: 'translate3d(0, 0, 0)' }
            ],
            { duration: 240, easing: EASE_OUT }
          );
        }
      }
    });
    feedbackObserver.observe(feedback, { attributes: true, attributeFilter: ['class'] });
  }

  if (questionCard) {
    new MutationObserver(mutations => {
      const replacedQuestion = mutations.some(m =>
        [...m.addedNodes].some(n => n.nodeType === 1 && n.classList.contains('question-meta'))
      );
      if (!replacedQuestion) return;

      watchFeedback();
      if (reduced.matches) return;

      const header = questionCard.querySelector('.question-number')?.textContent || '';
      const isNextQuestion = lastQuestionHeader !== '' && header !== lastQuestionHeader;
      lastQuestionHeader = header;

      cancelGroup(questionAnims);

      const cardAnim = runAnim(
        questionCard,
        [
          { opacity: 0, transform: isNextQuestion ? 'translate3d(10px, 0, 0)' : 'translate3d(0, 8px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        { duration: 200, easing: EASE_OUT }
      );
      if (cardAnim) questionAnims.push(cardAnim);

      const items = questionCard.querySelectorAll(
        '.option-card, .tf-item, .short-answer-form, .recall-box, .essay-notes'
      );
      items.forEach((item, idx) => {
        const delay = Math.min(idx * 24, 72);
        const anim = runAnim(
          item,
          [
            { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 180, delay, easing: EASE_OUT, fill: 'backwards' }
        );
        if (anim) questionAnims.push(anim);
      });
    }).observe(questionCard, { childList: true });
  }

  /* 3B. Nhịp nảy một lần cho điểm số & chuỗi đúng trên HUD (không lặp vô tận) */
  let lastHudScore = 0;
  let lastHudStreak = 0;
  const hudScore = document.getElementById('hudScore');
  const hudStreak = document.getElementById('hudStreak');

  function pulseOnce(target) {
    if (!target) return;
    runAnim(
      target,
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.09)', offset: 0.45 },
        { transform: 'scale(1)' }
      ],
      { duration: 200, easing: EASE_OUT }
    );
  }

  if (hudScore) {
    new MutationObserver(() => {
      const val = Number((hudScore.textContent || '').replace(/\D/g, '')) || 0;
      if (val > lastHudScore) pulseOnce(hudScore.closest('.hud-pill') || hudScore);
      lastHudScore = val;
    }).observe(hudScore, { childList: true, characterData: true, subtree: true });
  }

  if (hudStreak) {
    new MutationObserver(() => {
      const val = Number(hudStreak.textContent) || 0;
      if (val > lastHudStreak) pulseOnce(hudStreak.closest('.hud-pill') || hudStreak);
      lastHudStreak = val;
    }).observe(hudStreak, { childList: true, characterData: true, subtree: true });
  }

  /* 4. Hỏi Acrux: hiện mượt nội dung trả lời khi dòng suy nghĩ (.u453) chuyển sang .is-done */
  const acruxMessages = document.getElementById('acruxMessages');
  const revealedThinking = new WeakSet();

  if (acruxMessages) {
    new MutationObserver(mutations => {
      if (reduced.matches) return;
      for (const m of mutations) {
        if (m.type !== 'attributes') continue;
        const thinking = m.target;
        if (!thinking.classList?.contains('u453') || !thinking.classList.contains('is-done')) continue;
        if (revealedThinking.has(thinking)) continue;
        revealedThinking.add(thinking);
        const reply = thinking.closest('.ac-reply');
        if (!reply) continue;
        requestAnimationFrame(() => {
          runAnim(
            reply,
            [
              { opacity: 0.45, transform: 'translate3d(0, 6px, 0)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0)' }
            ],
            { duration: 210, easing: EASE_OUT }
          );
          reply.querySelectorAll('pre').forEach((pre, idx) => {
            runAnim(
              pre,
              [
                { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
                { opacity: 1, transform: 'translate3d(0, 0, 0)' }
              ],
              { duration: 190, delay: Math.min((idx + 1) * 30, 90), easing: EASE_OUT, fill: 'backwards' }
            );
          });
        });
      }
    }).observe(acruxMessages, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });
  }

  /* 5A. Kết quả: lọc "Chỉ câu sai" (#errorsOnly) & mở danh sách chữa bài mượt mà, giữ nguyên MathML */
  const errorsOnly = document.getElementById('errorsOnly');
  const resultDetails = document.getElementById('resultDetails');
  const reviewAnims = [];

  if (errorsOnly && resultDetails) {
    new MutationObserver(() => {
      if (reduced.matches || document.getElementById('reviewList')?.hidden) return;
      cancelGroup(reviewAnims);
      const visibleCards = [...resultDetails.querySelectorAll('.result-detail-item:not([hidden])')].slice(0, 5);
      visibleCards.forEach((card, idx) => {
        const anim = runAnim(
          card,
          [
            { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 190, delay: Math.min(idx * 22, 66), easing: EASE_OUT, fill: 'backwards' }
        );
        if (anim) reviewAnims.push(anim);
      });
    }).observe(errorsOnly, { attributes: true, attributeFilter: ['aria-pressed'] });
  }

  /* 5B. Xếp hạng tuần: nút tải lại (#refreshWeekly) xoay một vòng gọn 240ms */
  const refreshWeekly = document.getElementById('refreshWeekly');
  refreshWeekly?.addEventListener('click', () => {
    const svg = refreshWeekly.querySelector('svg');
    runAnim(
      svg || refreshWeekly,
      [{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }],
      { duration: 240, easing: EASE_OUT }
    );
  });

  /* 5C. Thách đấu & Thử thách tuần: đổi tab / môn / đề mượt mà, không chặn thao tác */
  const matchBody = document.getElementById('matchBody');
  const matchAnims = [];
  if (matchBody) {
    new MutationObserver(mutations => {
      if (reduced.matches) return;
      const hasElements = mutations.some(m => [...m.addedNodes].some(n => n.nodeType === 1));
      if (!hasElements) return;
      cancelGroup(matchAnims);
      const panelAnim = runAnim(
        matchBody,
        [
          { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        { duration: 200, easing: EASE_OUT }
      );
      if (panelAnim) matchAnims.push(panelAnim);

      [...matchBody.querySelectorAll('.match-item, .match-player')].slice(0, 5).forEach((row, idx) => {
        const anim = runAnim(
          row,
          [
            { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 180, delay: Math.min(idx * 20, 60), easing: EASE_OUT, fill: 'backwards' }
        );
        if (anim) matchAnims.push(anim);
      });
    }).observe(matchBody, { childList: true });
  }

  const matchSubjectText = document.getElementById('matchSubjectText');
  const matchExamText = document.getElementById('matchExamText');
  if (matchSubjectText) {
    new MutationObserver(() => {
      if (reduced.matches || document.body.dataset.screen !== 'match') return;
      [matchSubjectText, matchExamText].forEach((el, idx) => {
        runAnim(
          el,
          [
            { opacity: 0.35, transform: 'translate3d(0, 5px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 180, delay: idx * 20, easing: EASE_OUT }
        );
      });
    }).observe(matchSubjectText, { childList: true, characterData: true, subtree: true });
  }

  const raceDate = document.getElementById('raceDate');
  const raceDescription = document.getElementById('raceDescription');
  if (raceDate) {
    new MutationObserver(() => {
      if (reduced.matches || document.body.dataset.screen !== 'weekly') return;
      [raceDate, raceDescription].forEach((el, idx) => {
        runAnim(
          el,
          [
            { opacity: 0.35, transform: 'translate3d(0, 4px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 180, delay: idx * 20, easing: EASE_OUT }
        );
      });
    }).observe(raceDate, { childList: true, characterData: true, subtree: true });
  }

  window.motionUI = { reduced, EASE_OUT, runAnim, cancelGroup, observeMeter };
})();
