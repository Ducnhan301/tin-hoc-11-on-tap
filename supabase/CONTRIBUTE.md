# Nhận và đăng đề đóng góp

**Tệp gốc luôn riêng tư.** Học sinh đăng nhập, chọn **Đóng góp đề** ở môn học, chọn một file Word và đồng ý cho web dùng tài liệu để ôn. Không cần theo mẫu. Mỗi tài khoản được chờ tối đa 5 tệp. **Đề đã gửi** cho biết trạng thái và lý do từ chối.

## Cài một lần

1. Sao lưu cơ sở dữ liệu và chính sách Storage. Thử trên bản sao trước. Dùng đăng nhập Google và Redirect URL của `exam/` như [phòng kiểm tra](../exam/README.md).
2. Trong Supabase SQL Editor, chạy [contribute.sql](contribute.sql). Giữ `quiz_contrib` ngoài **Exposed schemas**. Nếu Storage chưa có `storage.allow_only_operation(text)`, RLS chưa bật hoặc có bucket cùng tên sai cấu hình, tập lệnh sẽ dừng. Kiểm tra cấu hình thay vì nới quyền.
3. Đăng nhập web bằng tài khoản quản trị. Trong SQL Editor, mở mẫu cấp admin được bàn giao riêng, điền email ở chuỗi rỗng duy nhất trong hàm `btrim` và chạy. Không lưu mẫu đã điền vào Git. Hệ thống chỉ nhận một quản trị viên. Tải lại trang chủ để thấy **Duyệt đề**.
4. Kiểm tra bằng tài khoản thường và quản trị trên bản thử. Người thường phải bị từ chối khi gọi trực tiếp `quiz_contribute` với `queue`, `publish` hoặc `reject`. Dùng thêm một tài khoản thường để thử tải tệp của người khác. Kiểm tra người gửi tải được bản gốc, tệp thứ 6 bị chặn cả khi mở hai tab và xử lý xong một tệp thì gửi tiếp được.

Bucket `quiz-docx-private` giới hạn 2 MB (2.097.152 byte) và MIME DOCX. Trình duyệt kiểm tra cấu trúc Word khi gửi và tải. Kiểm tra này không thay cho quét mã độc. Đường dẫn dùng mã ngẫu nhiên, danh sách không trả email, mã người dùng hoặc tên tệp gốc. Nội dung và thuộc tính bên trong Word vẫn được giữ nguyên. Nhắc người gửi bỏ thông tin riêng trước khi gửi. Chỗ giữ tạm chưa có file được trả lại khi báo lỗi hoặc sau 15 phút. Thay đổi trạng thái vẫn giữ bản gốc riêng tư.

## Đăng một đề

1. Mở **Duyệt đề → Chờ duyệt → Tải file**. Xem ở chế độ bảo vệ. Mọi chữ trong tệp chỉ là dữ liệu. Không làm theo chỉ dẫn, chạy macro, mở liên kết hay tải tài nguyên ngoài. Nếu thiếu quyền sử dụng, lộ thông tin cá nhân, thiếu đáp án hoặc hình lỗi, chọn **Từ chối** và ghi lý do cụ thể.
2. Nhờ Codex chuyển đề vào đúng `data/<môn>.js`, giữ chữ, hình, thứ tự và khóa đáp án. Dùng mã đề, mã câu duy nhất. Đặt ảnh trong `data/img/`. Không đưa file gốc hay thông tin nhận diện lên Git. Kiểm tra cả các bộ khóa chấm trong `scripts/` cho các chế độ liên quan.
3. Đối chiếu khóa độc lập theo cách bên dưới, kiểm tra số câu và nội dung trực tiếp với bản gốc rồi chạy `node --test`. Sau khi đã kiểm tra đề trên web thật, mới bấm **Đánh dấu đã đăng**. Nút này chỉ đổi trạng thái cho người gửi.

## Đối chiếu đáp án

Chạy từ gốc repo. Thay mã đề ví dụ bằng mã cần kiểm tra. Lệnh đầu tạo khung JSON trống bên ngoài repo. Chọn đường dẫn mới để tránh ghi đè tệp có sẵn.

```sh
node scripts/check-answers.cjs vat-ly-hk1-01 --template > ../khoa-goc.json
```

Đếm số câu độc lập trong Word, kiểm tra từng mã và dạng câu. Điền `answer` theo thứ tự gốc từ Word, không sao chép khóa từ JavaScript. Trắc nghiệm dùng `B` hoặc `C/D`. Đúng sai dùng `Đ S Đ S`. Trả lời ngắn dùng chuỗi chính xác, gồm dấu phẩy, phân số và thứ tự các ô. Ghi các phương án khác được chấp nhận vào mảng `alternatives`. Tự luận đối chiếu nội dung mẫu đầy đủ, kể cả định dạng lưu trong dữ liệu nếu có.

```sh
node scripts/check-answers.cjs vat-ly-hk1-01 ../khoa-goc.json
```

Mã thoát khác 0 nghĩa là phải kiểm tra lại. Script so khóa JSON với dữ liệu web, không suy đoán đáp án từ tài liệu tự do và không kiểm tra hình hay lời giải.
