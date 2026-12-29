# Kiểm tra qua link

Trang riêng ở đường dẫn exam/. Nút **Tạo đề kiểm tra** nằm trên trang chủ, cạnh chức năng bảng xếp hạng. Người tạo đăng nhập Google, chọn đề, nhập 5–180 phút và số người tối đa, sau đó chép link. **Đề của tôi** liệt kê các link đã tạo và các lượt đã vào làm.

## Cài đặt sau khi duyệt

1. Dùng dự án thử đã có schema hiện tại của web và fix-audit. Sao lưu định nghĩa và dữ liệu trước khi thay đổi. Giữ schema quiz_exam ngoài danh sách Exposed schemas. Nếu cần chốt định kỳ cả khi mọi người đã tắt máy, bật Supabase Cron trước khi cài.
2. Trong Supabase → Authentication → URL Configuration → Redirect URLs, thêm chính xác đường dẫn callback của môi trường triển khai, gồm dấu gạch cuối. Với GitHub Pages của dự án, dùng https://ducnhan301.github.io/tin-hoc-11-on-tap/exam/ . Với bản thử từ thư mục gốc chạy bằng Python ở cổng 8000, dùng http://127.0.0.1:8000/exam/ . Giữ các URL cũ. Không sửa Google Client Secret. OAuth PKCE quay về đường dẫn cố định, mã đề lưu trong sessionStorage của tab.
3. Sau khi kiểm tra trên bản sao, chủ dự án mở SQL Editor và chạy toàn bộ [exam-mode.sql](../supabase/exam-mode.sql) trong một giao dịch. Đây là tệp riêng có ngân hàng phiên bản, bảng, RLS và hàm. Không cần cài lại bốn tệp nền. Quyền đọc ghi trực tiếp bị thu hồi. Chỉ gọi RPC public.quiz_exam_link từ tài khoản đã xác thực có hồ sơ. Tệp không sửa cách chấm hoặc dữ liệu các chế độ cũ.
4. Chỉ phát hành trang sau khi xác nhận SQL và luồng đăng nhập trên hệ thống thử. Chạy từ thư mục gốc bằng lệnh dưới. Không mở tệp HTML trực tiếp.

    python -m http.server 8000 --bind 127.0.0.1

## Quy tắc thực tế

- Link hết hạn sau 72 giờ kể từ lúc tạo. Mỗi lượt kết thúc theo mốc đến trước giữa thời gian cá nhân, hạn link và thời điểm người tạo đóng link. Thời gian theo máy chủ. Khóa dòng link khi nhận lượt. Cặp mã link và tài khoản là khóa chính. Tải lại tiếp tục lượt hiện có. Không mở lượt thứ hai.
- Điểm tính từ đáp án của phiên bản đề lúc tạo link. Mỗi câu trắc nghiệm 0,25 điểm. Đúng 0/1/2/3/4 ý được 0/0,1/0,25/0,5/1 điểm. Câu ngắn Toán 0,5 điểm, các môn khác 0,25. Tổng điểm đạt được chia tổng tối đa, nhân 10 và làm tròn hai chữ số thập phân. Không dùng thưởng chuỗi hoặc tự luận.
- Trước khi đóng, RPC chỉ trả câu hỏi cho người đang thi, giữ khóa và lời giải ở máy chủ. Người nộp xem điểm và hạng. Người tạo xem danh sách, thời gian và số lần rời. Sau khi đóng, chủ và người đã vào thi xem đáp án kèm lời giải nếu có trong nguồn. Các đề ôn gốc vẫn công khai trên web và GitHub nên không dùng làm đề thi bí mật.
- Hãy để tab mở khi đồng bộ. Nếu mất mạng, trình duyệt lưu tạm bản nháp theo tài khoản và link. Khi kết nối lại trước hạn, gửi phần chưa đồng bộ. Tải lại cần mạng. Quá hạn chỉ chấm phần đã tới máy chủ, tránh nhận bài muộn. Khi có xung đột giữa các tab, ưu tiên phiên bản máy chủ.
- Rời trang được nhận biết qua visibilitychange và pagehide. Cùng một sự kiện gửi lại có cùng mã. Tải lại có thể bị tính một lần. Trình duyệt bị tắt đột ngột, mất mạng hoặc chặn sự kiện có thể làm thiếu lần rời. Đây là cơ chế cảnh báo, không thay thế giám sát thi.
- Đồng bộ khi đang làm mỗi 5 giây và khi sửa đáp án. Đóng link chốt ngay các bài đã lưu. Nếu đã bật pg_cron, tác vụ on-tap-exam-end chạy mỗi phút. Nếu chưa bật, lần truy cập kế tiếp của người thi hoặc người tạo sẽ chốt các bài quá hạn theo đúng thời điểm hết giờ, trước khi đọc hoặc ghi.

## Kiểm tra

- Dùng hai tài khoản Google trên hai trình duyệt. Tạo link với 1 chỗ, thử đồng thời bằng hai người nhận nếu có thêm tài khoản. Kiểm tra số lượt không vượt quá giới hạn, tải lại đúng câu và thời gian, ngắt mạng, hết hạn, đóng link giữa bài, rời 4 lần, xem lại sau khi đóng và từ chối làm lại.
- Kiểm tra phản hồi mạng khi đang thi không có khóa, lời giải, vai trò quản trị hoặc thông tin người dùng khác. Thử truy cập trực tiếp bảng bằng quyền khách và người dùng thường trên bản thử được phép.
- Tạo lại riêng ngân hàng sau khi cập nhật đề bằng lệnh đầu. Bỏ qua lệnh đầu nếu chỉ kiểm tra tính nhất quán. Tệp SQL có chứa khóa gốc, không đóng gói nó vào Pages.

    node scripts/exam-mode.cjs --write
    node scripts/exam-mode.cjs
    node --test tests/*.test.cjs
