// Đọc dữ liệu đề và hàm chuẩn hóa của web, chỉ dùng để đối chiếu ngoại tuyến.
const vm = require('node:vm');
const assert = require('node:assert/strict');
module.exports = (html, read) => {
  const ctx = vm.createContext({ window: {} });
  for (const [, file] of html.matchAll(/<script src="(data\/[\w-]+\.js)(?:\?[^"]*)?"><\/script>/g)) {
    vm.runInContext(read(file), ctx);
  }
  const normalize = vm.runInContext('(' + html.slice(html.indexOf('function normalizeNumber('),
    html.indexOf('function shortAnswerHTML(')).trim() + ')', ctx);
  function key(q) {
    if (q.type === 'tf') {
      assert.equal(q.statements.length, 4);
      assert(q.statements.every(v => typeof v.correct === 'boolean'));
      return 't' + q.statements.map(v => Number(v.correct)).join('');
    }
    if (q.type === 'short') {
      const answer = normalize(q.answer, q);
      assert(answer && answer.length <= 128);
      return 's' + answer;
    }
    assert.equal(q.type, 'mcq');
    const indices = [q.answer].flat();
    assert(indices.length && q.options.length === 4 && indices.every(v => [0, 1, 2, 3].includes(v)));
    return 'm' + indices.join('');
  }
  return { exams: ctx.window.examData, key };
};
