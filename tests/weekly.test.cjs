// node --test tests/weekly.test.cjs. Chỉ kiểm tra cục bộ, không có kết nối cơ sở dữ liệu.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const W = require('../weekly/core.js');
const roster = require('../weekly/roster.js');
const sql = readFileSync(join(__dirname, '../supabase/weekly.sql'), 'utf8');
const banks = Object.fromEntries([...sql.matchAll(/when '([^']+)' then \$keys\$(.*?)\$keys\$/gs)]
  .map(([, code, rows]) => [code, JSON.parse(rows)]));

test('Đổi tuần chính xác lúc 0 giờ thứ Hai ở Việt Nam, kể cả khi đổi năm ISO', () => {
  for (const [instant, date, year, week] of [
    ['2024-12-29T16:59:59.999Z', '2024-12-23', 2024, 52],
    ['2024-12-29T17:00:00.000Z', '2024-12-30', 2025, 1],
    ['2026-12-27T16:59:59.999Z', '2026-12-21', 2026, 52],
    ['2026-12-27T17:00:00.000Z', '2026-12-28', 2026, 53],
    ['2027-01-01T12:00:00.000Z', '2026-12-28', 2026, 53],
    ['2027-01-03T17:00:00.000Z', '2027-01-04', 2027, 1]
  ]) {
    assert.equal(W.monday(Date.parse(instant)), date);
    assert.deepEqual(W.isoWeek(date), { year, week });
    assert.equal(W.monday(W.nextReset(date)), W.shift(date, 7));
    assert.equal(W.monday(W.nextReset(date) - 1), date);
  }
});

test('Đủ 20 câu phân biệt cho mỗi môn, mỗi tuần, thứ tự trùng bản tính số nguyên', () => {
  assert.equal(Object.keys(W.names).length, 7);
  for (const key of Object.keys(W.names)) {
    const pool = roster[key];
    assert.deepEqual(banks[key].map(([id]) => id), pool);
    let previous;
    for (let i = 0; i < 520; i++) {
      const date = W.shift('2024-01-01', 7*i);
      const ids = W.draw(key, date, pool);
      assert.equal(ids.length, 20);
      assert.equal(new Set(ids).size, 20);
      assert.notDeepEqual(ids, previous);
      const { year, week } = W.isoWeek(date);
      let seed = BigInt((year * 100 + week) * 1009 + key.charCodeAt(0)*31 + key.length);
      const available = pool.slice();
      for (let pos = 0; pos < 20; pos++) {
        seed = (seed * 48271n) % 2147483647n;
        const j = pos + Number(seed % BigInt(pool.length - pos));
        assert.equal(ids[pos], available[j]);
        available[j] = available[pos];
      }
      previous = ids;
    }
  }
});

test('Liên kết giữ tuần, môn, điểm và thời gian, không mang theo truy vấn đăng nhập', () => {
  const ref = '31010000-1234-4000-9000-000000000001';
  for (const key of Object.keys(W.names)) {
    for (const id of [null, ref]) {
      const result = {score: 2850, ms: 70600, ref: id};
      const url = new URL(W.inviteURL('https://example.org/quiz/?code=example#x', key, '2026-12-28', result));
      assert.equal(url.search, '');
      assert.deepEqual(W.parseInvite(url.hash,'2027-02-01'),{key, day:'2026-12-28',result});
      assert.equal(W.parseInvite(url.hash, '2026-12-21'), null);
    }
  }
  for (const suffix of ['toan.2026-12-21.2855.10000','toan.2026-12-22.0.10000','toan.2026-02-30.0.10000',
    '__proto__.2026-12-21.1500.50000','toan.2026-12-21.1500.-1','toan.2026-12-21.1500.10000.<img>']) {
    assert.equal(W.parseInvite('#thach=v1.'+suffix, '2027-02-01'), null);
  }
});

test('Điểm trước, thời gian sau. Mã nộp chỉ chứa lựa chọn gốc', () => {
  assert(W.compare({score: 2850,ms:47000},{score: 2700,ms:44000}) < 0);
  assert(W.compare({score: 2700,ms:47000},{score: 2700,ms:46999}) > 0);
  assert.equal(W.compare({score: 2700,ms:47000},{score: 2700,ms:47000}),0);
  assert.equal(W.encode({type:'mcq',choice:0,question:{options:[{index:2}]}}),'2');
  assert.equal(W.encode({type:'tf',choice:[true,false,true,false]}),'1010');
  assert.equal(W.encode({type:'short',choice:'0.5'},()=> '1/2'),'1/2');
  assert.equal(W.encode({type:'tf',timedOut:true}),null);
  assert.throws(()=>W.encode({type:'essay',choice:true}));
});
