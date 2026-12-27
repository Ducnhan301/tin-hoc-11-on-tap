# Ôn tập 11 · Mẫu giao diện v2

Mở [so-sanh.html](so-sanh.html) để đặt ba mẫu cạnh nhau. Chọn màn hình, kích thước và chế độ màu, sau đó bấm ảnh để phóng to. **Làm thử** mở đúng mẫu, màn hình và màu đang xem trong tab mới.

| Mẫu | Ý tưởng | Ảnh 360px | Ảnh desktop |
| --- | --- | --- | --- |
| [A · Đường đua](duong-dua.html) | Sách chạy nước rút, huy hiệu từng môn, vạch đích và cúp. | [Chọn môn](screens/duong-dua-mon-hoc-360-light.png) | [Thử thách](screens/duong-dua-tuan-1366-light.png) |
| [B · Sổ tay](so-tay.html) | Trang vở kẻ dòng, giấy ghi chú, lời chữa và điểm khoanh bút đỏ. | [Chọn môn](screens/so-tay-mon-hoc-360-light.png) | [Kết quả](screens/so-tay-ket-qua-1366-light.png) |
| [C · Sân trường pixel](san-truong.html) | Sân trường ngày đêm, linh vật đeo cặp, ô đáp án và bục trao hạng. | [Chọn môn](screens/san-truong-mon-hoc-360-dark.png) | [Thử thách](screens/san-truong-tuan-1366-dark.png) |

## Thử các màn

- Tải toàn bộ nhánh **v2** để giữ nguyên đường dẫn đến dữ liệu, phông chữ và ảnh. Mở tệp trong thư mục này trên trình duyệt có JavaScript và MathML. Không cần cài gói hay đăng nhập.
- Chọn một trong bảy môn để thử bốn câu. Riêng Toán có đủ trắc nghiệm, đúng/sai, trả lời ngắn và tự luận. Có thể dùng phím A–D hoặc 1–4 khi chọn đáp án trắc nghiệm.
- Bấm **Tiếp tục** để xem câu kế tiếp. Làm xong, mở từng câu ở **Kết quả** để xem đã chọn gì, đáp án và lời giải nếu có. Nếu chưa hoàn thành lượt, màn này sẽ có nhãn **Minh họa**.
- **Thử thách** cho xem tuần này và tuần trước, đổi môn, xem bảng hạng, thử bốn câu hoặc xem minh họa so điểm. Tên, điểm, thời gian và hai tuần được cố định để so sánh thiết kế. Chưa sinh đề 20 câu, lưu thứ hạng, tạo liên kết hoặc gửi lời mời.
- Biểu tượng mặt trời hoặc mặt trăng đổi chế độ ngay trong lượt. Tải lại trang sẽ xóa trạng thái làm thử của tab.

## Phạm vi

Các tệp ở đây chỉ phục vụ chọn giao diện. Mẫu đọc câu từ bản dữ liệu có sẵn, mô phỏng điểm theo thang của trang chính và giữ kết quả trong bộ nhớ. Không có yêu cầu đăng nhập hay kết nối cơ sở dữ liệu.

Thư mục [screens](screens) chứa 48 ảnh gốc chụp bằng Chromium ở 360px và 1366px, hai chế độ màu, bốn màn mỗi mẫu. Ảnh điện thoại lấy đủ chiều dài nội dung để thanh điều hướng nằm dưới câu cuối.

Minh họa SVG được vẽ bằng mã riêng cho từng mẫu. Các phông Barlow Condensed, Be Vietnam Pro, Lora và Lexend từ Google Fonts được đóng gói cục bộ cùng giấy phép SIL Open Font License trong [fonts](fonts).
