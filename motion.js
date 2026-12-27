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

  new MutationObserver(() => {
    const next = document.body.dataset.screen;
    if (!next || next === lastScreen) return;
    const prevDepth = SCREEN_DEPTH[lastScreen] ?? 1;
    const nextDepth = SCREEN_DEPTH[next] ?? 1;
    document.body.dataset.motionNav =
      nextDepth > prevDepth ? 'forward' : nextDepth < prevDepth ? 'back' : 'lateral';
    lastScreen = next;
  }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });

  /* 2B. Chuyển câu mượt trong #questionCard (không khóa tương tác, không scale để giữ MathML) */
  const questionCard = document.getElementById('questionCard');
  const questionAnims = [];
  let lastQuestionHeader = '';

  if (questionCard) {
    new MutationObserver(mutations => {
      if (reduced.matches) return;
      const replacedQuestion = mutations.some(m =>
        [...m.addedNodes].some(n => n.nodeType === 1 && n.classList.contains('question-meta'))
      );
      if (!replacedQuestion) return;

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

  window.motionUI = { reduced, EASE_OUT, runAnim, cancelGroup };
})();
