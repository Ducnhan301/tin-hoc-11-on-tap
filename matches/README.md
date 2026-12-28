# Thách đấu cùng bạn

## Cài đặt thủ công

**Sao lưu trước khi chạy SQL.** Nếu đã cài đủ V1, xem [hướng dẫn nâng cấp và kiểm tra môn Sinh](../README.md#cài-đặt-và-nâng-cấp-supabase) trước. Các bước cài bốn tệp bên dưới dành cho dự án mới.

1. Mở đúng dự án Supabase của trang ôn tập. Xem **Authentication → Sign In / Providers → Google** để xác nhận đã bật Google. Giữ nguyên Callback URL của nhà cung cấp Google. Không đưa bất kỳ secret nào vào trang tĩnh.
2. Trong **Authentication → URL Configuration → Redirect URLs**, bấm **Add URL**. Giữ những địa chỉ đã có và thêm các dòng còn thiếu tương ứng với nơi chạy bản `v2`.

   | Nơi chạy | Trở về sau đăng nhập | Lời mời có mã trận |
   | --- | --- | --- |
   | GitHub Pages sau khi xuất bản | `https://ducnhan301.github.io/tin-hoc-11-on-tap/` | `https://ducnhan301.github.io/tin-hoc-11-on-tap/?match=*` |
   | Thử trên máy, cổng 8000 | `http://localhost:8000/` | `http://localhost:8000/?match=*` |

   Bấm **Save changes**. Dùng đúng hostname, đường dẫn và dấu `/` cuối. Với địa chỉ HTTPS thử nghiệm riêng, thêm hai URL tương ứng trên tên miền đó. Không mở rộng cho mọi tên miền. Nếu Pages là trang chính của dự án, kiểm tra **Site URL** trỏ đúng đường dẫn Pages ở trên. Tham khảo [Redirect URLs của Supabase](https://supabase.com/docs/guides/auth/redirect-urls).
3. Kiểm tra **Data API → Exposed schemas**. Giữ `public` và để `quiz_private`, `quiz_duels` ngoài danh sách. Trong **SQL Editor → New query** kiểm tra các tệp đã cài. Cài lần lượt những tệp **còn thiếu**, mỗi tệp trong một truy vấn riêng. Dừng nếu Supabase báo lỗi.

   1. [schema.sql](../supabase/schema.sql) tạo hồ sơ, lượt ôn và bảng xếp hạng.
   2. [fix-leaderboard.sql](../supabase/fix-leaderboard.sql) kiểm tra lượt ôn. Nếu đã chạy hai tệp này thì giữ nguyên.
   3. [weekly.sql](../supabase/weekly.sql) thêm thi tuần. Thách đấu dùng kết quả tuần và hàm dựng bộ 20 câu từ tệp này.
   4. [matches.sql](../supabase/matches.sql) thêm thách đấu. Khi ba tệp trước đã có, chỉ cần sao chép **toàn bộ** tệp này, bấm **Run** một lần. Tệp có giao dịch riêng, không xóa hay sửa kết quả ôn cũ.

4. Mở đúng bản `v2`. Để thử trên máy, mở terminal ở thư mục có `index.html`, chạy `python3 -m http.server 8000 --bind 127.0.0.1` rồi vào [localhost](http://localhost:8000/). Dùng hai hồ sơ trình duyệt trên cùng máy. Khi gửi cho thiết bị khác, cả hai phải truy cập được cùng một địa chỉ HTTPS đang phục vụ bản mới. Việc đẩy nhánh `v2` không tự thay đổi trang Pages đang chạy từ `main`.

## Kiểm tra trên hai tài khoản

- Tài khoản A đăng nhập, đặt biệt danh, chọn **Thách đấu** từ trang chủ hoặc kết quả. Chọn môn và đề, bấm **Bắt đầu làm bài**. Sau khi máy chủ ghi nhận kết quả, bấm **Chép** hoặc **Chia sẻ**. Trình duyệt không có Web Share sẽ chép lời mời kèm link nếu được cấp quyền dùng bộ nhớ tạm. URL chỉ có tham số `match` với mã ngẫu nhiên.
- Mở link trong trình duyệt B chưa đăng nhập. Kiểm tra biệt danh A, môn, đề, số câu và hạn nộp. Bấm **Nhận lời · Đăng nhập Google**. Khi trở về đúng trận, đặt biệt danh nếu được yêu cầu. Bấm **Nhận lời và bắt đầu**. Cả hai máy dùng cùng nội dung, cùng thứ tự câu và phương án.
- Làm xong, đối chiếu điểm, số câu đúng và thời gian hai bên. Mở lại link bằng B để kiểm tra chỉ còn kết quả. A mở **Trận của tôi** và chọn trận để xem các bạn đã hoàn thành. Có thể gửi cùng link cho người khác.
- Dùng hai tab của cùng B mở một lời mời mới, bấm bắt đầu ở cả hai. Chỉ một tab được vào lượt. Thử link sai và link sau hạn 7 ngày. Trận đã hoàn thành vẫn xem được trong lịch sử riêng. Kiểm tra khách vẫn làm đề ôn bình thường.
- Sau khi phát hành đúng phiên bản, thử gửi một link mới trên Zalo và Messenger. Ảnh [1200 × 630](thach-dau.png) và nội dung xem trước dùng chung cho các trận nên không để lộ tên hay kết quả. Nền tảng có thể lưu đệm ảnh và tiêu đề.

## Quy tắc triển khai

- Một lượt được tính ngay khi máy chủ nhận bắt đầu. Tải lại hoặc rời tab giữa chừng không cấp lượt mới. Mỗi mã có hiệu lực 168 giờ từ khi người tạo nộp thành công hoặc xuất bản kết quả tuần. Phải nộp trước khi hết hạn. Giờ hiển thị theo Việt Nam.
- 24 đề có 777 câu chấm tự động. Tự luận do người học tự đánh giá chỉ nằm trong ôn thường. Câu đúng/sai chấm từng ý và thưởng chuỗi giữ như bài ôn. Điểm trận được tính lại từ các lựa chọn, thời gian do máy chủ đo. Lượt quá ngắn dưới 0,5 giây mỗi câu bị từ chối. Không có điểm do người dùng khai trong RPC. Trang tĩnh có sẵn đáp án để tự ôn nên không thể bảo đảm người chơi không tra đáp án.
- RLS được bật cho cả hai bảng mới, không cấp quyền trực tiếp cho khách hoặc tài khoản. RPC xem trước chỉ trả lời mời theo mã. Kết quả chỉ gửi cho người đã hoàn thành. RPC còn lại dùng tài khoản đã xác thực. Biệt danh là thông tin định danh duy nhất hiển thị. Không lưu nội dung bài làm. Một khóa chính ghép chặn lượt trùng. Nộp lại sau khi mất phản hồi chỉ nhận kết quả đã ghi.
- Mã trận được giữ trong URL trả về và trong `sessionStorage` của tab tối đa 30 phút cho lần quay lại sau Google. Link cũ dạng `#thach=v1…` chứa điểm không còn dùng được. Tạo link mới từ lượt tuần đã được máy chủ ghi nhận.
- Để đối chiếu ngoại tuyến, chạy `node scripts/weekly-bank.cjs`, `node scripts/match-bank.cjs` rồi `node --test tests/*.test.cjs`. Các lệnh trên chỉ đọc tệp. Nếu nội dung hoặc thứ tự phương án khác phiên bản đã chốt, web dừng trước khi tính lượt. Khi thay ngân hàng, giữ phiên bản cũ cho các trận đang mở.
