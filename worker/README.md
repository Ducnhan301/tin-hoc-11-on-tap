# Worker cho Hỏi Acrux

Đây là phần mở rộng của Worker đã đính kèm. GitHub Pages không triển khai Worker. Không đặt bản Worker đã ghép, mã bí mật hay tệp môi trường vào thư mục web.

1. Sao lưu mã và cấu hình của Worker đang dùng. Từ gốc repo, chạy `node worker/build.mjs /duong-dan/worker-goc.js > ../acrux-worker.mjs` với bản gốc đã gửi. Kiểm tra bằng `node --check ../acrux-worker.mjs` và so sánh trước khi phát hành. Dùng tệp đầu ra riêng, không ghi đè bản gốc.
2. Trong **Cloudflare D1**, tạo một cơ sở dữ liệu riêng, liên kết với tên `QUIZ_DB`. Tạo bảng đếm một dòng trên D1. Không dùng Supabase cho bộ đếm này.

```sql
CREATE TABLE IF NOT EXISTS quiz_daily (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day TEXT NOT NULL,
  used INTEGER NOT NULL
);
```

3. Thêm hai Rate Limiting binding với namespace khác nhau và chưa dùng. Mức đề xuất dùng cửa sổ 60 giây. Đặt `QUIZ_IP_LIMIT` ở 120 lượt mỗi IP (tách xác minh và hỏi), `QUIZ_PROOF_LIMIT` ở 8 lượt mỗi proof. Các bộ giới hạn này áp dụng theo điểm hiện diện Cloudflare. Giữ nguyên các binding của Acrux.
4. Dùng các thiết lập Turnstile hiện có, `REQUIRE_TURNSTILE=true`, `PROOF_SECRET` và khóa OpenRouter trong Worker. Kiểm tra `https://ducnhan301.github.io` thuộc ALLOWED_ORIGINS và hostname thuộc Turnstile. Nếu dùng ALLOWED_MODELS tùy chỉnh, kiểm tra đã có `openrouter::google/gemma-4-26b-a4b-it:free`. Thiếu cấu hình thì nhánh quiz từ chối phục vụ. Trần toàn quiz mặc định 1.000 lần gọi/ngày, đổi qua QUIZ_DAILY_LIMIT. Đặt theo hạn mức thực của nhà cung cấp. Hạn mức đặt lại lúc 0 giờ Việt Nam và tính cả yêu cầu đã chuyển đến nhà cung cấp nhưng bị lỗi.
5. Sau khi duyệt, phát hành tệp Worker đã ghép trước khi bật giao diện. Thử `/quiz/config`, Turnstile với action `acrux_quiz`, `/quiz/challenge` và `/quiz/chat/completions` có X-Acrux-Proof. Kiểm tra lại app Acrux cũ với action `acrux_proxy`. Các trang dùng cùng origin có thể gọi cả hai luồng. Giới hạn quiz không thay thế chính sách của các API cũ.

Quiz gửi tối đa 1.200 ký tự câu hỏi, 16.000 ký tự tư liệu và 4 cặp hội thoại gần nhất trong 10.000 ký tự. Đầu ra tối đa 1.536 token. Tổng thân yêu cầu tối đa 1 MiB. D1 chỉ có ngày và bộ đếm. Nội dung gửi qua OpenRouter để xử lý, phụ thuộc điều khoản và chính sách lưu giữ của nhà cung cấp. Không bật ghi nội dung yêu cầu ở dịch vụ ngoài.

Ảnh do học sinh chọn được kiểm tra trên trình duyệt (một JPG/PNG, tối đa 4 MiB), vẽ lại và nén thành JPEG, cạnh dài tối đa 1.600 px. Worker chỉ nhận một trường photo dạng JPEG hoặc PNG, kiểm tra chữ ký, kích thước ảnh và dung lượng tối đa **320 KiB sau nén**. Trường images dành riêng cho các bộ hình gốc của đề, đối chiếu với danh sách tạo bởi build.mjs. Khi cập nhật hình trong kho đề, ghép lại Worker bằng cùng lệnh ở bước 1. Không lưu ảnh trong D1.
