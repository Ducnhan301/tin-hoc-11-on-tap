/* Điều phối chuyển động bổ sung · Không đổi logic làm bài · Tôn trọng prefers-reduced-motion */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const activeAnims = new Set();

  function trackAnim(anim) {
    if (!anim) return null;
    activeAnims.add(anim);
    const clean = () => activeAnims.delete(anim);
    anim.addEventListener('finish', clean, { once: true });
    anim.addEventListener('cancel', clean, { once: true });
    return anim;
  }

  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    for (const anim of activeAnims) anim.cancel();
    activeAnims.clear();
  });

  window.motionUI = { reduced, trackAnim };
})();
