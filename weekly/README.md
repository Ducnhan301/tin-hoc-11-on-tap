# Thi tuần và Thách bạn

Giai đoạn 2 trên nhánh `v2`. Mẫu A được dùng cho phần mới. Màn làm bài, đáp án, chữa bài và cách tính điểm tiếp tục dùng mã trong `index.html`.

## Chơi thử

1. Từ **Chọn môn**, bấm **Vào đường đua** và chọn môn. Có thể đi từ màn chọn đề của một môn hoặc từ bảng xếp hạng thường.
2. Chơi với tư cách khách để thử ngay. Muốn thi có xếp hạng, đăng nhập và đặt biệt danh trước khi mở lượt.
3. Làm đủ 20 câu. Khi sai, xem đáp án và bấm **Tiếp tục**. Thời gian thi tính chung cho cả lượt, kể cả quãng đọc lời giải giữa các câu. Thời điểm nộp là lúc trả lời câu 20, kể cả khi phải bấm **Tiếp tục** để xem kết quả.
4. Bấm **Thách bạn** trên màn kết quả để gửi đúng lượt vừa làm. Ở màn tuần, nút này dùng lượt tốt nhất đã biết của môn và tuần đang chọn. Nếu chưa có kết quả, hãy hoàn thành một lượt trước.
5. Người nhận mở liên kết và bấm **Nhận lời**. Sau khi làm xong, họ thấy cả hai điểm cùng thời gian. Có thể chia sẻ lại kết quả của mình. Liên kết cần trỏ đến địa chỉ web mà hai máy đều truy cập được. Địa chỉ `localhost` hoặc `file:` trên máy cá nhân chỉ dùng để thử trên chính máy đó.
6. Bấm **Tuần trước** để xem hạng cũ. Luyện đề đã chốt vẫn so điểm được, không gửi lượt vào bảng tuần hiện tại.

## Cài đặt thủ công trên Supabase

Tệp mới là [supabase/weekly.sql](../supabase/weekly.sql). Chủ dự án quyết định lúc cài đặt. Mã web và bài kiểm tra trong kho không chạy SQL.

- Nếu dự án đã có `schema.sql` và `fix-leaderboard.sql`, chỉ cần xem xét và chạy tệp mới trong SQL Editor với tài khoản quản trị dự án. Với dự án trống, thứ tự là `schema.sql`, `fix-leaderboard.sql` rồi `weekly.sql`.
- Giữ `quiz_private` ngoài danh sách schema công khai của Data API. Các lời gọi từ trang web đi qua ba hàm `public.quiz_weekly_board`, `public.quiz_weekly_start`, `public.quiz_weekly_finish` với phiên đăng nhập. Quyền trực tiếp trên bảng lượt mới bị thu hồi và RLS được bật.
- Chưa cài tệp mới hoặc đang mất kết nối thì vẫn ôn được. Tài khoản đã đăng nhập có thể chọn **Làm thử, không xếp hạng**. Chế độ khách không gọi RPC thi tuần.
- Sau khi cài, thử trên môi trường được phép với hai tài khoản. Kiểm tra bảng tuần, lượt tốt nhất, thứ tự điểm bằng nhau, nộp lại một mã lượt và liên kết. Xác nhận khách không ghi điểm, người khác không thể nộp thay và bảng đề thường vẫn riêng.

## Quy tắc và giới hạn

- Tuần ISO bắt đầu lúc 00 giờ thứ Hai tại Việt Nam. Trình duyệt dùng UTC+7, RPC dùng `Asia/Ho_Chi_Minh` và kiểm tra tuần khi bắt đầu lẫn khi nhận đáp án. Lượt qua mốc chốt tuần không cập nhật bảng. Tuần trước và tuần hiện tại có bảng riêng.
- Mỗi môn dùng ngân hàng V1 theo thứ tự cố định, từ bảy môn HK 1 có sẵn. Đã lọc câu trùng nội dung và câu tự luận do học sinh tự đánh giá. Chọn 20 mã khác nhau bằng số tuần, năm ISO và môn. Giữ nguyên thứ tự phương án, đoạn đọc, bảng và hình. Đề ôn thường vẫn có tự luận.
- Máy chủ đối chiếu mã câu, kiểm tra chủ lượt, tính lại điểm theo đáp án chuẩn hóa và thưởng chuỗi, chặn lượt dưới 10 giây theo ngưỡng cũ 0,5 giây mỗi câu. Mỗi tài khoản mở tối đa 6 lượt xếp hạng mỗi phút. Không nhận điểm hoặc thời gian do trình duyệt khai. Lượt tốt nhất được chọn theo điểm giảm dần rồi số mili giây tăng dần. Bằng cả hai thì đồng hạng.
- Dữ liệu chỉ lưu mã lượt, môn, tuần, người chơi, thời gian, điểm, số câu đúng và mã chia sẻ. Không lưu nội dung câu trả lời. Các lượt tuần nằm riêng trong `quiz_private.weekly_runs`. Xem thành tích tốt nhất ở bảng tuần. Lịch sử cá nhân và bảng đề thường vẫn đọc `quiz_attempts`.
- Liên kết dùng phần sau dấu `#` chứa phiên bản, môn, ngày thứ Hai, điểm, thời gian và mã chia sẻ ngẫu nhiên nếu có. Không chứa email, tên, mã người dùng hay mã nộp bài. Máy chủ đối chiếu mã chia sẻ của đúng môn và tuần khi người nhận đã đăng nhập và tuần còn xem được. Nếu không đối chiếu được, màn kết quả ghi rõ điểm chưa xác minh. Điểm trong liên kết không bao giờ được dùng để xếp hạng.
- Web tĩnh có sẵn đáp án cho việc tự ôn. Các kiểm tra máy chủ hạn chế khai khống điểm và thời gian. Chúng không chứng minh người làm đã tự trả lời. Thời gian máy chủ có thể bao gồm độ trễ mạng.

## Đối chiếu trước khi phát hành

Từ thư mục gốc, chạy `node scripts/weekly-bank.cjs` và `node --test tests/weekly.test.cjs`. Các lệnh này chỉ đọc tệp và kiểm tra bằng JavaScript. Bản V1 được cố định trong `weekly/roster.js` và khóa đáp án trong SQL. Khi bổ sung đề, giữ V1 để các liên kết đã chia sẻ vẫn mở cùng bộ câu hỏi. Dùng phiên bản mới khi thay ngân hàng.

Hình sách chạy, cờ, đường đua và cúp lấy từ mẫu A của dự án. Phông Barlow Condensed đi kèm [giấy phép SIL OFL](barlowcondensed-OFL.txt).
