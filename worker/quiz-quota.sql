-- Chỉ dùng trên Cloudflare D1 của QUIZ_DB. Sao lưu trước khi chạy.
-- Tương thích với bảng đếm đã có, không đặt lại số lượt hôm nay.
CREATE TABLE IF NOT EXISTS quiz_daily (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day TEXT NOT NULL,
  used INTEGER NOT NULL
);

-- Vé không chứa IP gốc, nội dung, ảnh hay định danh tài khoản.
CREATE TABLE IF NOT EXISTS quiz_daily_slots (
  ticket TEXT PRIMARY KEY NOT NULL,
  day TEXT NOT NULL,
  ip_tag TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS quiz_slots_by_day_ip ON quiz_daily_slots (day, ip_tag);
