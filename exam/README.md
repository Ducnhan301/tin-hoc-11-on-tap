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
- Điểm tính từ đáp án của phiên bản đề lúc tạo link. Mỗi câu trắc nghiệm 0,25 điểm. Đúng 0/1/2/3/4 ý được 0/0,1/0,25/0,5/1 điểm. Câu ngắn Toán 0,5 điểm, các môn khác 0,25. Tổng điểm đạt được chia tổng tối đa, nhân 10 và làm tròn hai chữ số thập phân. Điền một từ tính 0,25 điểm. Bài viết và viết lại câu được giữ để tự đánh giá, không nằm trong tổng điểm tối đa. Không dùng thưởng chuỗi.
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

## Đề riêng từ Word

Trong **Tạo đề kiểm tra**, đăng nhập, chọn **Từ file Word** và tải [mẫu đánh dấu ngay trong câu](de-mau.docx) hoặc [mẫu bảng đáp án cuối đề](de-mau-bang-dap-an.docx). Sau khi đồng ý điều khoản, chọn hoặc kéo một file .docx tối đa 2 MB vào trang. Trình duyệt đọc file bằng bản zip.js 2.30.0 trong vendor/. Tệp gốc và tên tệp không được gửi đi. Bản đang sửa chỉ nằm trong bộ nhớ của trang.

- Có thể dùng một đoạn đầu kiểu **Title** của Word để đặt tên đề. Nếu bỏ qua, nhập tên lúc xem trước. Chọn môn trước khi lưu.
- Gõ **Câu 1.** hoặc dùng danh sách đánh số tự động của Word. Đặt từng câu hỏi, phương án và ý trên dòng riêng. Có thể dùng phím Tab để tách các phương án trên cùng một dòng. Khi đánh số lại, ghi PHẦN I, PHẦN II, PHẦN III ở cả đề và đáp án.
- Đánh dấu đúng một phương án trắc nghiệm bằng dấu * trước chữ cái. Với đúng/sai, ghi [Đ] hoặc [S] cho từng ý. Với câu ngắn, ghi một số nguyên, thập phân hoặc phân số. Có thể thêm một dòng giải thích ở cuối mỗi câu.

```text
Câu 1. Chọn số chẵn.
A. 1
*B. 2
C. 3
D. 5

Câu 2. Xét các khẳng định.
a) [Đ] Số 2 là số chẵn.
b) [S] Số 3 là số chẵn.
c) [Đ] Số 5 là số nguyên tố.
d) [S] Số 1 là số nguyên tố.

Câu 3. Nửa giờ bằng bao nhiêu phút?
Đáp án: 30
Giải thích: Một giờ có 60 phút.
```

### Dùng bảng đáp án

Cuối file, đặt **ĐÁP ÁN** hoặc **BẢNG ĐÁP ÁN** trên một dòng riêng. Có thể dùng bảng ngang với dòng Câu và dòng Đáp án, bảng dọc với cột Câu và cột Đáp án, hoặc các dòng như dưới đây.

```text
ĐÁP ÁN
1A 2C 3.D
61: Đ S Đ S
66: 2,5
```

Nếu mỗi phần bắt đầu lại từ câu 1, lặp tiêu đề phần ngay trên nhóm đáp án tương ứng hoặc thêm cột **Phần** như file mẫu. Mỗi đáp án ghép theo số câu trong phần đó. Khi chưa rõ phần, chọn nơi ghép cho từng dòng. Hãy kiểm tra mọi dòng thừa trước khi xác nhận bỏ. Câu thiếu, trùng hoặc có đáp án mâu thuẫn sẽ được tô đỏ. Chọn đáp án và bấm **Xác nhận đáp án** để sửa. Có thể thay đổi đáp án ở từng câu trong bản xem trước.

### Nghe, đọc và viết

- Đặt tiêu đề phần như **Phần I. Listening**, **Phần II. Reading**, **Phần III. Writing**. Lặp lại các tiêu đề ở cuối đề để ghép đáp án. Dùng **Question 1.** hoặc **Câu 1.**. Với bài sắp xếp, để các câu a–e trước bốn phương án A–D.
- Web không kèm tệp âm thanh. Khi có phần nghe, chọn giữ các câu để phát âm thanh bên ngoài hoặc bỏ chúng khỏi bản lưu. Có thể đổi quyết định cho đến khi lưu.
- Khi xem trước, chọn **Thay đổi** để nhập các từ chấp nhận, mỗi dòng một cách viết. Tối đa 20 cách, mỗi cách tối đa 100 ký tự. Chấm theo từ đầy đủ, bỏ khoảng trắng thừa và không phân biệt hoa thường. Câu có đáp án ghi dự đoán hoặc dự kiến cần được xác nhận riêng. Trong bảng ba cột **Phần, Câu, Đáp án**, có thể ghi **Điền từ 1** trong cột Câu. Dấu * sau đáp án trong bảng được hiểu là chú thích cần xác nhận. Dấu * trước phương án trong đề vẫn dùng để đánh dấu phương án đúng.
- Đặt bài mẫu ở phần đáp án, theo số của câu viết lại hoặc đoạn văn. Nếu bảng chỉ ghi “Bài văn mẫu bên dưới bảng.”, hãy ghi tiêu đề “Bài văn mẫu – Phần V” ngay trước bài viết và dùng đúng số phần. Có thể sửa bài mẫu khi xem trước. Bài mẫu tối đa 8.000 ký tự, phần người làm nhập tối đa 4.000 ký tự. Khi ôn riêng, xem mẫu sau khi nộp. Khi thi qua link, chỉ xem sau khi link đóng. Tự đánh giá có hiệu lực trong lần xem đó. Đề chỉ có tự luận vẫn ôn riêng được. Link có bảng điểm cần ít nhất một câu chấm tự động.

### Xem trước và lưu

Trang báo khi bỏ qua đầu hoặc chân trang. Chỉ số trên, chỉ số dưới và bảng trong câu hỏi được giữ lại. Cuộn ngang bên trong bảng rộng. Bảng có ô gộp trong câu hỏi được tách ô và có thông báo. Tách ô gộp trong bảng đáp án bằng Word trước khi tải lên. Hình ảnh, công thức Word, bảng lồng và trường nhúng sẽ chặn nhập file, kèm vị trí cần sửa.

Chữ trong file được xử lý như văn bản. Khi sửa trong ô nội dung, giữ cặp thẻ `sub`, `sup`, `table`, `tr`, `td`, `th` không thuộc tính. Bản xem trước, phần ôn riêng và link cùng dùng một bộ hiển thị. Đề văn bản thuần đã lưu vẫn hiện như cũ.

Chọn từng số câu để sửa trực tiếp. Mỗi đề tối đa 200 câu. Tên đề tối đa 100 ký tự, mỗi câu hỏi hoặc lời giải tối đa 4.000 ký tự, mỗi ý 1.500 ký tự, đáp số tối đa 64 ký tự.

Trong **Đề của tôi**, chọn **Ôn riêng** để làm thử không giới hạn thời gian và chấm bằng hàm của chế độ kiểm tra. Kết quả chỉ hiển thị trong lần ôn. **Tạo link** dùng lại thời hạn, bảo vệ lượt thi, chấm điểm và thời điểm mở lời giải của chế độ kiểm tra. **Xóa** chỉ xóa bản trong thư viện. Để ngừng nhận bài, cần đóng các link đã tạo. Bài nộp và bản đề gắn với từng link vẫn được giữ.

### Cài đặt và kiểm tra trên dự án thử

1. Sao lưu dự án trước khi thay đổi. Cần cài exam-mode trước và giữ schema quiz_exam ngoài Exposed schemas. Sau khi được duyệt, chủ dự án chạy riêng [upload-exam.sql](../supabase/upload-exam.sql) trong SQL Editor. Không cần cài lại đề có sẵn. Với dự án đã có cả hai hàm tạo link và lưu Word, chỉ cần sao lưu rồi chạy [word-full.sql](../supabase/word-full.sql) để hỗ trợ bài viết và điền một từ. Nếu cài lại từ đầu, dùng thứ tự exam-mode.sql, upload-exam.sql, word-full.sql. Khi máy chủ chưa cập nhật, vẫn dùng được đề cũ. Nếu lưu dạng mới bị từ chối, giữ nguyên tab có bản nháp và thử lưu lại sau khi cập nhật.
2. Bảng word_papers bật RLS, thu hồi quyền truy cập bảng và chỉ cho phép gọi RPC quiz_word_exam với phiên hợp lệ. Máy chủ kiểm tra chủ sở hữu, chặn tài khoản ẩn danh, giới hạn 20 ô lưu mỗi người. Tạo link sẽ chụp bản cố định ngoài danh mục công khai. Người nhận chỉ dùng RPC quiz_exam_link cũ.
3. Dùng hai tài khoản trên hai trình duyệt. A lưu đề mẫu. B không thấy đề riêng và không thể đọc, chấm, tạo link hay xóa bằng mã đề của A. A tạo link, B đăng nhập và nộp. Kiểm tra phản hồi lúc thi không có khóa và lời giải. Đóng link rồi kiểm tra phần xem lại. Xóa bản thư viện và kiểm tra bài đã nộp vẫn còn.
4. Thử lưu đề thứ 21 và lưu đồng thời ở ô cuối. Kiểm tra cả hai tài khoản vẫn sử dụng được đề có sẵn. Tệp SQL và kiểm thử phải nằm ngoài gói Pages.
