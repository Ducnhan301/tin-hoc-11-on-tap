// Lịch thi dùng ngày thứ Hai ở Việt Nam. Không đọc múi giờ của thiết bị.
const Weekly = (() => {
  'use strict';
  const DAY = 86400000;
  const OFFSET = 7 * 3600000;
  const names = {
    toan: 'Toán', 'tin-hoc': 'Tin học', 'lich-su': 'Lịch sử', 'hoa-hoc': 'Hóa học',
    'tieng-anh': 'Tiếng Anh', 'dia-li': 'Địa lí', gdktpl: 'GDKT&PL'
  };
  const format = ms => new Date(ms).toISOString().slice(0, 10);
  const midnight = day => Date.parse(day + 'T00:00:00Z');
  const shift = (day, days) => format(midnight(day) + days * DAY);
  function monday(now = Date.now()) {
    const local = new Date(now + OFFSET);
    return format(local.getTime() - ((local.getUTCDay() + 6) % 7) * DAY);
  }
  function isoWeek(day) {
    // Năm ISO là năm của thứ Năm, kể cả khi thứ Hai nằm ở cuối tháng 12.
    const thursday = midnight(day) + 3 * DAY;
    const year = new Date(thursday).getUTCFullYear();
    const week = 1 + Math.floor((thursday - Date.UTC(year, 0, 1)) / (7 * DAY));
    return { year, week };
  }
  function validMonday(day) {
    return /^20\d\d-\d\d-\d\d$/.test(day) && Number.isFinite(midnight(day)) &&
      monday(midnight(day)) === day;
  }
  function draw(key, day, pool) {
    if (!Object.hasOwn(names, key) || !validMonday(day) || !pool || pool.length < 20) {
      throw new Error('weekly_pool');
    }
    const { year, week } = isoWeek(day);
    // Fisher–Yates một phần. Cùng thứ tự ngân hàng và phép toán số nguyên với weekly.sql.
    let seed = (year * 100 + week) * 1009 + key.charCodeAt(0) * 31 + key.length;
    const order = pool.slice();
    for (let i = 0; i < 20; ++i) {
      seed = seed * 48271 % 2147483647;
      const j = i + seed % (order.length - i);
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order.slice(0, 20);
  }
  function compare(a, b) { return b.score - a.score || a.ms - b.ms; }
  function validResult(r) {
    return !!r && Number.isInteger(r.score) && r.score >= 0 && r.score <= 2850 && r.score % 5 === 0 &&
      Number.isSafeInteger(r.ms) && r.ms >= 0 && r.ms <= 7 * DAY;
  }
  const uuid = value => typeof value === 'string' &&
    /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
  // Liên kết không chứa mã tài khoản, tên hoặc nội dung câu trả lời.
  function inviteURL(base, key, day, r) {
    if (!validResult(r) || !validMonday(day) || !Object.hasOwn(names, key)) throw new Error('weekly_link');
    const url = new URL(base);
    url.search = '';
    url.hash = ['thach=v1', key, day, r.score, r.ms, ...(uuid(r.ref) ? [r.ref] : [])].join('.');
    return url.href;
  }
  function parseInvite(hash, today = monday()) {
    if (typeof hash !== 'string' || hash.length > 140) return null;
    const parts = hash.split('.');
    const [version, key, day, score, ms, ref] = parts;
    const result = { score: Number(score), ms: Number(ms), ref: ref || null };
    if (version !== '#thach=v1' || !Object.hasOwn(names, key) || !validMonday(day) || day > today ||
        !/^\d{1,4}$/.test(score) || !/^\d{1,9}$/.test(ms) || !validResult(result) ||
        !(parts.length === 5 || (parts.length === 6 && uuid(ref)))) return null;
    return { key, day, result };
  }
  // Không truyền điểm, đúng/sai do máy tự chấm, hay nội dung tự luận tới RPC.
  function encode(result, normalize) {
    const { question: q, type, choice, timedOut } = result;
    if (timedOut) return null;
    if (type === 'mcq') return String(q.options[choice].index);
    if (type === 'tf') return choice.map(v => v ? '1' : '0').join('');
    if (type === 'short') {
      const canonical = normalize(choice, q);
      return canonical && canonical.length <= 128 ? canonical : null;
    }
    throw new Error('weekly_type');
  }
  return { names, monday, shift, isoWeek, draw, compare, validResult, uuid, inviteURL, parseInvite, encode,
    nextReset: day => midnight(shift(day, 7)) - OFFSET };
})();
if (typeof module !== 'undefined') module.exports = Weekly;
