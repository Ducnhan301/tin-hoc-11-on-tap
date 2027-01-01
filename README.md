# Ôn tập 11 · Đường đua

Web có 9 môn, 27 đề học kỳ 1 và hai cách chơi cùng bạn bè. Mở `index.html` để ôn dưới dạng khách. Dùng một máy chủ tĩnh trên localhost hoặc HTTPS để đăng nhập và chơi cùng nhau.

- **Ôn theo đề** — chọn môn, đề, phần ôn và tốc độ chuyển câu. Khi sai hoặc hết giờ, xem đáp án rồi bấm **Tiếp tục**. Màn kết quả cho phép mở lại từng câu hoặc lọc câu sai.
- **[Thử thách tuần](weekly/README.md)** — mỗi môn có chung 20 câu, đổi lúc 0 giờ thứ Hai ở Việt Nam. Bảng hạng lấy lượt tốt nhất.
- **[Thách đấu](matches/README.md)** — chọn đề, làm bài và gửi link có hạn 7 ngày. Mỗi tài khoản chơi một lượt mỗi trận. Xem lại kết quả trong **Trận của tôi**.
- **[Tạo đề kiểm tra](exam/README.md)** — tạo link có giới hạn thời gian và số người, theo dõi bài nộp và mở đáp án khi đóng link. Cần cài riêng SQL và URL chuyển hướng đăng nhập.
- **[Đóng góp đề](supabase/CONTRIBUTE.md)** — gửi tệp Word gốc qua từng môn, theo dõi trạng thái và duyệt riêng.

## Cài đặt

Đọc [hướng dẫn Supabase, SQL và Redirect URLs](matches/README.md) trước khi mở thách đấu. Tính năng trực tuyến cần kết nối mạng. Chạy `python3 -m http.server 8000 --bind 127.0.0.1` từ thư mục này để thử tại [localhost](http://localhost:8000/).

[GitHub Pages](https://ducnhan301.github.io/tin-hoc-11-on-tap/) lấy bản phát hành từ `main`. Workflow chỉ tải lên thư mục `_site` chứa web và tài nguyên sử dụng. Nếu thêm tệp tĩnh ngoài danh sách, cập nhật bước đóng gói trong [deploy-pages.yml](.github/workflows/deploy-pages.yml).

Hỏi Acrux cần cập nhật riêng. Xem [hướng dẫn sao lưu, ghép Worker và triển khai](worker/README.md). [quiz-quota.sql](worker/quiz-quota.sql) chỉ dành cho Cloudflare D1, không dùng trên Supabase.

Khi trả lời sai, tiêu điểm chuyển tới **Tiếp tục** để có thể nhấn Enter. Khi tải lại hoặc đóng tab giữa bài, trình duyệt có thể hiển thị cảnh báo tiêu chuẩn sau lần tương tác đầu tiên. Trên điện thoại, hệ điều hành có thể đóng ứng dụng mà không báo trước. Bài đang làm chưa được tự động lưu.

### Cài đặt và nâng cấp Supabase

**Sao lưu cơ sở dữ liệu, kiểm tra khả năng khôi phục và thử trên bản sao trước khi chạy SQL.** Mở đúng dự án trong SQL Editor. Giữ `quiz_private` và `quiz_duels` ngoài danh sách Exposed schemas.

- **Dự án đã cài đủ bốn tệp ở `b485244`**, kể cả đã vá riêng môn Sinh, chỉ cần chạy toàn bộ [supabase/fix-audit.sql](supabase/fix-audit.sql) một lần. Tệp cập nhật các hàm V1 và khóa ngoại trong một giao dịch. Chọn lúc ít người dùng vì thay ràng buộc cần khóa bảng. Nếu có lỗi, dừng và kiểm tra phiên bản, tên ràng buộc và các tùy chỉnh của dự án. Không áp dụng bản vá V1 lên ngân hàng mới hơn.
- **Dự án mới** chạy lần lượt từng tệp dưới đây. Bộ đề Sinh đã nằm trong các tệp cài đặt. Không cần tạo SQL bằng JavaScript hay chạy thêm bản vá.

1. [schema.sql](supabase/schema.sql) tạo hồ sơ, lượt ôn và quyền truy cập.
2. [fix-leaderboard.sql](supabase/fix-leaderboard.sql) cài bộ lọc điểm và bảng hạng. Chạy lại tệp này sau mỗi lần cài lại `schema.sql`.
3. [weekly.sql](supabase/weekly.sql) cài ngân hàng và thử thách tuần.
4. [matches.sql](supabase/matches.sql) cài thách đấu theo đề và theo tuần. `CREATE TABLE IF NOT EXISTS` không thay thế khóa ngoại của bảng cũ.

**Chuỗi ngày học.** Cần bộ cài trên và [exam-mode.sql](supabase/exam-mode.sql). Sau khi sao lưu, chạy toàn bộ [day-streak.sql](supabase/day-streak.sql) trong SQL Editor. Khi thành công, chạy tiếp [day-streak-restore.sql](supabase/day-streak-restore.sql) để bật khôi phục. Nếu cài lại hàm bảng hạng thường, tuần hoặc link kiểm tra, chạy lại cả hai tệp theo đúng thứ tự này. Nếu giao dịch báo định nghĩa hàm không khớp, đối chiếu hàm đang dùng với bản trong kho trước khi tiếp tục.

- Trang chủ mở ở **Thử thách tuần**. Vuốt sang trái, kéo chuột hoặc chọn **Chuỗi ngày** để xem. Bấm hình để phát lại hiệu ứng, bấm loa để bật hoặc tắt âm thanh trên thiết bị.
- Nếu bỏ lỡ hôm qua, có thể khôi phục chuỗi trong hôm nay, tối đa 3 lượt mỗi tháng theo giờ Việt Nam. Ngày được bù nối chuỗi nhưng không tăng số ngày học. Khi chưa đăng nhập hoặc chưa cài SQL, trang không hiện số ngày cá nhân.
- Đăng nhập và nộp 3 câu khác mã trong ngày theo giờ Việt Nam. Câu sai, tự đánh giá và câu từ đề ngẫu nhiên đều tính. Đúng/sai gồm 4 ý chỉ tính một câu. Câu tự hết giờ, câu khôi phục đã nộp, thi tuần, thách đấu và kiểm tra qua link không tính.
- Cần vé ôn hợp lệ của tài khoản và kết nối với máy chủ khi nộp. Việc đồng bộ bù điểm không ghi bù chuỗi. Bắt đầu từ khi cài tính năng, không suy ra ngày học từ lịch sử các bài trước.
- Trong **Cài đặt**, chọn **Ẩn chuỗi của tôi** để bỏ huy hiệu ở cả ba bảng hạng. Kỷ lục và hoạt động 7 ngày gần nhất chỉ hiện cho chủ tài khoản. Chuỗi không tham gia tính điểm hoặc phân hạng.
- Trên bản thử, dùng hai tài khoản để kiểm tra. Mở hai tab cùng tài khoản, nộp cùng một mã câu và hai câu khác. Làm mới ba bảng hạng từ tài khoản thứ hai trước và sau khi bật ẩn. Khi ẩn, dữ liệu của dòng đó phải không có trường `dayStreak`. Kiểm tra chuỗi và kỷ lục trên trang chủ vẫn giữ nguyên.

**Chi tiết lượt ôn.** Với dự án đã có bộ lọc điểm, sao lưu rồi chạy riêng [history-detail.sql](supabase/history-detail.sql) trong SQL Editor. Khi cài mới, chạy tệp này sau bốn bước trên. Tệp bổ sung cột `quiz_attempts.answers` tối đa 64 KiB, giữ nguyên các lượt cũ và quyền đọc riêng từng tài khoản. Có thể chạy lại. Không cần cài lại các tệp khác cho tính năng này.

Mở **Hồ sơ → Lịch sử của tôi** rồi chọn một lượt. Chỉ khi mở mới tải lựa chọn và thứ tự câu. Nội dung, đáp án chuẩn và lời giải lấy từ đúng phiên bản đề trên web. Khi sửa đề, luôn đổi `updatedAt` và giữ mã câu ổn định. Mỗi lượt ngẫu nhiên ghi phiên bản các đề đã dùng. Ghi chú tự luận chỉ dùng trên thiết bị. Lượt cũ, lượt quá giới hạn dung lượng và lượt đồng bộ trước khi có cột mới vẫn có điểm nhưng không có chi tiết. Hàng đợi mất mạng dùng bộ nhớ của tab như trước, hãy giữ tab đến khi đồng bộ xong.

**Sổ câu sai.** Sao lưu rồi chạy riêng [review-notebook.sql](supabase/review-notebook.sql) trong Supabase SQL Editor sau khi đã có `history-detail.sql` và `quiz_private.practice_bank(text)`. Giữ `quiz_private` ngoài các schema công khai. Lần đầu tạo bảng, SQL dùng `quiz_attempts.answers` để nhập câu từng làm sai có mã nguồn khớp kho đề, hẹn ngày sau lần sai gần nhất. Lượt cũ thiếu chi tiết được bỏ qua. Chạy lại tệp không nhập lần nữa.

- Khi đã đăng nhập, mỗi lần nộp sai trong ôn thường, kể cả ngẫu nhiên, hết giờ, đúng/sai thiếu một ý hoặc tự luận “Cần ôn lại”, sẽ hẹn lại vào ngày hôm sau theo giờ Việt Nam. Mỗi tài khoản chỉ có một dòng cho một cặp mã đề và mã câu. Ngoài mã chủ tài khoản và hai mã này, sổ chỉ lưu bậc và ngày hẹn.
- Bấm **Ôn hôm nay** trên trang chủ để làm tối đa 10 câu đến hạn, ưu tiên hạn cũ. Bỏ qua câu không còn trong đề. Chỉ lượt trong sổ mới tăng bậc. Đúng lần một hẹn 3 ngày, đúng lần hai hẹn 7 ngày, đúng lần ba ra khỏi sổ. Sai ở bất kỳ bậc nào đều hẹn lại ngày mai. Hạn mới tính từ ngày máy chủ nhận kết quả.
- Sổ không ghi lượt vào lịch sử, bảng hạng, chuỗi ngày hoặc bản tự lưu. Không lấy câu từ link kiểm tra, đề Word riêng, thi tuần hay thách đấu. Khi chưa cài SQL, khách hoặc không có câu đến hạn, nút được ẩn. Nếu mất mạng giữa lượt, giữ tab và tài khoản hiện tại để thử gửi lại khi có mạng. Đóng tab trước khi đồng bộ có thể mất thay đổi chưa gửi.
- Sau khi cài, thử trên bản sao với hai tài khoản. Tài khoản A trả lời sai, B không được thấy câu của A. Mở hai tab A với cùng một câu đến hạn, ôn đúng cả hai rồi kiểm tra chỉ một lần được cập nhật. `node --test tests/review-notebook.test.cjs` dùng ngày và RPC giả, không kết nối Supabase.

**Lịch sử HK1.** Chủ đề 4 có 50 câu gồm 32 câu trắc nghiệm và 18 câu đúng/sai. Ôn ngẫu nhiên trộn đủ 91 câu của bốn chủ đề. Thách đấu Chủ đề 4 gồm 50 câu chấm tự động. Ngân hàng tuần thêm 50 câu từ ngày 04/01/2027, giữ lịch cũ của tuần đã mở. Link thách đấu có bộ câu đã chốt vẫn dùng phiên bản lúc tạo. Ôn ngẫu nhiên Toán thêm một câu tự luận, tổng 23 câu.

**Điểm ôn tập.** Sau khi đã cài đủ bốn tệp, máy chủ chấm lại lượt mới theo thứ tự câu, dùng cùng hàm chấm với thách đấu và tính giờ từ lúc cấp mã lượt. Tự luận lấy trạng thái do học sinh tự đánh giá. Lượt mới thiếu mã giờ hoặc thiếu lựa chọn từ phiên bản cũ chỉ lưu vào lịch sử riêng. Các lượt có trước nâng cấp vẫn qua bộ lọc điểm như cũ. Không coi đây là giám sát thi vì khóa chấm có trong dữ liệu web công khai. Biệt danh là duy nhất sau khi bỏ khoảng trắng hai đầu và chuyển thành chữ thường. Nếu đã có tên trùng, giao dịch nâng cấp dừng để chủ dự án xử lý, không tự đổi tên.

**Phiên đăng nhập.** Hồ sơ, lịch sử, bảng hạng, thi tuần và các thao tác trận yêu cầu JWT có `is_anonymous=false`. Bản vá từ chối phiên ẩn danh của Supabase và phiên người dùng thiếu thuộc tính này. Kiểm tra với tài khoản Google trên bản sao trước khi phát hành. Khách chưa đăng nhập vẫn ôn cục bộ và xem được lời mời công khai, không thấy điểm của người khác.

**Đồng bộ bù.** Mỗi tài khoản có tối đa 20 lượt ôn mới trong 60 giây trượt. Máy chủ khóa theo tài khoản và dùng giờ máy chủ. Gửi lại cùng mã lượt với `ON CONFLICT DO NOTHING` không tiêu thêm lượt. Hàng đợi trong tab đồng bộ lần lượt khi có mạng. Nếu nhận `PT429 / quiz_attempt_limit`, hãy giữ tab mở. Web tự thử lại sau 61 giây với các mã cũ. Giới hạn tạo trận và thi tuần vẫn độc lập.

Trên bản sao, kiểm tra bằng hai tài khoản riêng. Thử đồng bộ vài lượt ngoại tuyến, gửi lại cùng mã, rồi kiểm tra lượt mới thứ 21 trong một phút bị từ chối và tài khoản thứ hai vẫn ghi được. Xác nhận phiên ẩn danh không thể đọc/ghi hồ sơ, lượt ôn hay gọi các chức năng thi và xếp hạng.

**Kiểm tra môn Sinh** trong SQL Editor với quyền quản trị sau khi có đủ bốn tệp. Truy vấn chỉ đọc, dùng hai lượt giả trong bộ nhớ. Kết quả mỗi dòng cần có 104 câu và ba cột kiểm tra đều là `true`. Nếu thiếu hàm, kiểm tra thứ tự cài đặt trên.

```sql
with bank as (
  select quiz_private.weekly_bank_v1('sinh-hoc') as weekly,
         quiz_duels.bank_v1('sinh-hoc-hk1-01') as duel,
         quiz_duels.bank_v1('weekly/sinh-hoc') as shared
)
select exam_id, coalesce(jsonb_array_length(weekly), 0) as so_cau,
       quiz_private.valid_attempt(jsonb_populate_record(null::public.quiz_attempts,
         jsonb_build_object('subject','Sinh học','exam_id',exam_id,'semester',1,
           'section','all','score',0,'correct_count',0,'total_count',104,'duration_seconds',52)
       )) is true as on_tap,
       (duel->>'subject' = 'sinh-hoc' and duel->'keys' = weekly) is true as thach_dau,
       (shared->>'subject' = 'sinh-hoc' and shared->>'version' = duel->>'version') is true as chia_se_tuan
from bank cross join (values ('sinh-hoc-hk1-01'), ('sinh-hoc-hk1-01-random')) as exams(exam_id);
```

**Khi xóa tài khoản trong Auth**, hồ sơ, các lượt ôn, lượt tuần và lượt tham gia thách đấu của chính tài khoản đó bị xóa theo. Bản vá không tự xóa tài khoản hoặc lượt nào. Nếu người bị xóa từng tạo trận, mã chủ trận và tham chiếu đến lượt tuần bị xóa được đặt về `NULL`. Lời mời đóng, bộ câu và điểm của những người khác vẫn còn. Người đã nộp xem lại ở **Trận của tôi**. Người đã vào trận vẫn có thể nộp từ tab đang làm trong hạn ban đầu. Trận không còn người chơi được giữ trong bảng riêng và không nhận người mới.

## Kiểm tra ngoại tuyến

Dùng Node.js 22 trở lên. Các lệnh đối chiếu tệp và chạy mô phỏng tại máy, không kết nối cơ sở dữ liệu hoặc nhà cung cấp AI.

```sh
node scripts/csp.cjs
node scripts/practice-bank.cjs
node scripts/weekly-bank.cjs
node scripts/match-bank.cjs
node --test tests/*.test.cjs
```

Sau khi sửa script nội tuyến, chạy node scripts/csp.cjs --write. Khi thay đề, chạy node scripts/practice-bank.cjs --write để tạo lại phần khóa ôn rồi đối chiếu cả bộ tuần và thách đấu trước khi cập nhật SQL.

Phông Barlow Condensed có [giấy phép SIL OFL](weekly/barlowcondensed-OFL.txt).
