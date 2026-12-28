# Cập nhật Worker Hỏi Acrux

GitHub Pages chỉ phát hành web tĩnh. Chủ dự án cập nhật Worker và Cloudflare D1 riêng. Các bước dưới đây dùng **Worker của Acrux đang phục vụ trang ôn tập**. Không cần đổi URL của web.

## 1. Sao lưu trước khi thay đổi

- Mở **Cloudflare → Workers & Pages**, chọn đúng Worker. Ghi lại phiên bản đang chạy trong **Deployments**, sao lưu mã nguồn và cấu hình hiện tại, gồm routes, compatibility date, flags, tên biến và bindings. Giữ tệp sao lưu ngoài repo. Không sao chép giá trị bí mật vào mã, ảnh chụp hay Git.
- Xác nhận đúng database D1 của binding `QUIZ_DB`. Tạo bản sao lưu hoặc điểm khôi phục D1 và kiểm tra khả năng phục hồi trước khi chạy SQL. Nên thử trên bản sao trước.
- Chuẩn bị tệp nguồn **trước khi ghép `/quiz/`**. Đối chiếu với bản đang chạy để bảo toàn những thay đổi riêng của Acrux. Nếu chỉ có bản đã ghép, lấy nguồn gốc tương ứng từ lịch sử hoặc bản sao lưu. Không ghép lần hai và không dùng bản nguồn cũ đã thiếu các thay đổi mới.

## 2. Ghép lại và kiểm tra cục bộ

Dùng Node.js 22 trở lên. Đặt tên đầu vào và đầu ra khác nhau, ví dụ `../acrux-base.js` và `../acrux-quiz.mjs`. Từ thư mục gốc repo, chạy từng dòng. Dừng ngay nếu có lỗi. Trên Windows dùng Command Prompt hoặc PowerShell 7.4 trở lên để giữ UTF-8 khi chuyển hướng đầu ra.

```sh
node --test tests/worker.test.cjs
node worker/build.mjs ../acrux-base.js > ../acrux-quiz.mjs
node --check ../acrux-quiz.mjs
```

So sánh mã ghép với bản sao lưu trước khi phát hành. Xác nhận các tuyến cũ, model, kiểm tra Turnstile, CORS và cách liên hệ nhà cung cấp vẫn khớp cấu hình đang dùng. Nếu công cụ báo nguồn khác phiên bản, dừng và kiểm tra các điểm ghép.

Công cụ đọc các tệp môn khai báo trong `index.html` và gắn mã SHA-256 của từng bộ hình PNG theo đúng thứ tự câu. Hiện có 8 môn, 78 hình trong 72 câu. Ghép lại sau khi thêm môn có hình, thêm ảnh hoặc thay đổi ảnh của đề.

## 3. Cập nhật D1 và kiểm tra bindings

1. Chọn database trong **D1 → Console**, chạy toàn bộ [quiz-quota.sql](quiz-quota.sql) một lần. Nếu database mới, liên kết nó với Worker dưới tên `QUIZ_DB`. Đây là SQL dành cho D1. Tệp [nâng cấp Supabase](../supabase/fix-audit.sql) phải chạy riêng trên Supabase.
2. Giữ bảng `quiz_daily` cùng bộ đếm đang có. Tệp SQL chỉ tạo đối tượng còn thiếu, gồm bảng vé `quiz_daily_slots` và chỉ mục. Lượt toàn trang đã dùng trong ngày vẫn được tính. Vì bộ đếm cũ không ghi IP, trần theo IP bắt đầu từ lúc bật bản mới.
3. Kiểm tra các thiết lập sau trong **Settings → Bindings** và **Variables and Secrets**. Hai binding giới hạn theo phút dùng namespace khác nhau. Không đổi binding dành riêng cho các tuyến Acrux cũ.

| Tên | Giá trị hoặc cách kiểm tra |
| --- | --- |
| `QUIZ_DB` | D1 đã nâng cấp ở trên |
| `QUIZ_IP_LIMIT` | Rate Limiting, gợi ý 120 lượt mỗi 60 giây theo IP, tách xác minh và hỏi |
| `QUIZ_PROOF_LIMIT` | Rate Limiting, gợi ý 8 lượt mỗi 60 giây theo proof |
| `QUIZ_DAILY_LIMIT` | Tùy chọn, mặc định 1.000 lượt mỗi ngày cho cả web ôn tập |
| `QUIZ_IP_DAILY_LIMIT` | Tùy chọn, mặc định 500 lượt mỗi IP mỗi ngày để nhiều học sinh dùng chung mạng trường |
| `REQUIRE_TURNSTILE` | `true`. Giữ `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET`, `PROOF_SECRET`, `OPENROUTER_API_KEY` hiện có trên Worker |
| `ALLOWED_ORIGINS` | Giữ các origin đang dùng và kiểm tra có `https://ducnhan301.github.io`. Kiểm tra cả hostname trên Turnstile |
| `ALLOWED_MODELS` | Nếu cấu hình riêng, kiểm tra có `openrouter::google/gemma-4-26b-a4b-it:free` và model này còn dùng được trên tài khoản của bạn |

Hai trần ngày là số nguyên dương. Trần thấp hơn có hiệu lực trước. D1 dùng ngày theo UTC+7, giữ chỗ cho cả hai trần trong một giao dịch rồi hoàn cả hai khi nhà cung cấp báo lỗi, trả nội dung trống, vượt 45 giây hoặc Worker nhận tín hiệu hủy. Lượt thử theo phút vẫn tính để hạn chế gửi dồn. Không thể hoàn chi phí ở nhà cung cấp qua bộ đếm này.

Bảng vé chỉ chứa mã ngẫu nhiên, ngày và mã HMAC của IP theo ngày. Khi có yêu cầu hợp lệ của ngày mới, Worker dọn vé tạm của ngày cũ. Không lưu IP gốc, đề, nội dung chat hoặc ảnh vào D1. Nếu D1 gián đoạn lúc hoàn, Worker thử lại một lần bằng cùng mã vé. Khi cả hai lần đều lỗi, lượt có thể còn trong bộ đếm đến hết ngày.

## 4. Phát hành thủ công và kiểm tra

1. Trong **Workers & Pages → Worker → Edit code**, dùng nội dung tệp `acrux-quiz.mjs` vừa kiểm tra. Đối chiếu bản thay đổi, giữ nguyên secrets, bindings, routes và cấu hình. Sau khi đã duyệt, chọn **Deploy** và ghi lại phiên bản mới.
2. Mở [GET /quiz/config](https://acrux-proxy-secure.nhanbui369092.workers.dev/quiz/config) từ origin được phép. Có thể kiểm tra trong Network khi gửi câu đầu tiên trên web ôn tập. Mong đợi HTTP 200, `requireTurnstile` bật và site key công khai.
3. Từ web ôn tập, mở Hỏi Acrux, xác minh Turnstile rồi gửi một câu. Kiểm tra `/quiz/challenge` và `/quiz/chat/completions` thành công. Thử thêm Sinh học câu 6 và Lịch sử Chủ đề 4 phần II câu 16 có hai hình. Không chia sẻ proof, mã xác minh hoặc thông tin cá nhân.
4. Mở web Acrux cũ, gửi một câu để kiểm tra tuyến cũ và action `acrux_proxy`. Tuyến quiz dùng `acrux_quiz`. Chỉ thử trần thấp, hủy và lỗi AI có chủ đích trên bản thử độc lập.
5. Nếu phát sinh lỗi, quay lại **Deployments** và khôi phục phiên bản đã sao lưu. Giữ nguyên bảng D1. Phiên bản trước vẫn dùng được bảng `quiz_daily`.

## Giới hạn đầu vào

Mỗi câu hỏi tối đa 1.200 ký tự, tư liệu 16.000 ký tự và 4 cặp hội thoại gần nhất trong 10.000 ký tự. Đầu ra tối đa 1.536 token. Tổng thân yêu cầu tối đa 9 MiB. Có thể gửi 10 ảnh JPG/PNG và 3 tài liệu PDF, DOCX hoặc TXT. Trình duyệt trích nội dung tài liệu trước khi gửi, tổng cộng tối đa 60.000 ký tự và 6 hình từ tài liệu. Mỗi ảnh được nén xuống tối đa 320 KiB và cạnh dài tối đa 1.600 px. Worker kiểm tra định dạng, kích thước và tách ảnh tải lên khỏi các bộ hình của đề. Dữ liệu gửi cho nhà cung cấp AI chịu chính sách xử lý dữ liệu của họ.
