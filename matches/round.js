/* Dùng chung cho trình duyệt và phép đối chiếu ngoại tuyến. */
const MatchRound = (() => {
  'use strict';
  const automatic = exam => exam.questions.filter(q => q.type !== 'essay');
  function url(base, id) {
    if (typeof id !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) {
      throw new Error('match_unknown');
    }
    // Không sao chép mã OAuth, tham số khác hoặc fragment vào link mời.
    const destination = new URL('./',base);
    destination.searchParams.set('match',id.toLowerCase());
    return destination.href;
  }
  async function version(list) {
    if (!globalThis.crypto?.subtle) throw new Error('match_context');
    const data = new TextEncoder().encode(JSON.stringify(list));
    const hash = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',data));
    return Array.from(hash,b => b.toString(16).padStart(2,'0')).join('');
  }
  return { automatic, url, version };
})();
if (typeof module !== 'undefined') module.exports = MatchRound;
