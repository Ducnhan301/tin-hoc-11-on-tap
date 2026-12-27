# Ôn tập 11 · Đường đua

Bản `v2` có 7 môn, 23 đề học kỳ 1 và hai cách chơi cùng bạn bè. Mở `index.html` để ôn dưới dạng khách. Dùng một máy chủ tĩnh trên localhost hoặc HTTPS để đăng nhập và chơi cùng nhau.

- **Ôn theo đề** — chọn môn, đề, phần ôn và tốc độ chuyển câu. Khi sai hoặc hết giờ, xem đáp án rồi bấm **Tiếp tục**. Màn kết quả cho phép mở lại từng câu hoặc lọc câu sai.
- **[Thử thách tuần](weekly/README.md)** — mỗi môn có chung 20 câu, đổi lúc 0 giờ thứ Hai ở Việt Nam. Bảng hạng lấy lượt tốt nhất.
- **[Thách đấu](matches/README.md)** — chọn đề, làm bài và gửi link có hạn 7 ngày. Mỗi tài khoản chơi một lượt mỗi trận. Xem lại kết quả trong **Trận của tôi**.

## Cài đặt

Đọc [hướng dẫn Supabase, SQL và Redirect URLs](matches/README.md) trước khi mở thách đấu. Tính năng trực tuyến cần kết nối mạng. Chạy `python3 -m http.server 8000 --bind 127.0.0.1` từ thư mục này để thử tại [localhost](http://localhost:8000/).

[GitHub Pages](https://ducnhan301.github.io/tin-hoc-11-on-tap/) lấy bản phát hành từ `main`. Bản trên nhánh `v2` có thể khác.

## Kiểm tra ngoại tuyến

Dùng Node.js 22 trở lên. Các lệnh chỉ đối chiếu tệp, không kết nối cơ sở dữ liệu.

```sh
node scripts/weekly-bank.cjs
node scripts/match-bank.cjs
node --test tests/*.test.cjs
```

Phông Barlow Condensed có [giấy phép SIL OFL](weekly/barlowcondensed-OFL.txt).
