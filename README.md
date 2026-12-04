# Sổ gia sư

Theo dõi học viên, buổi học và học phí. Chạy trên máy của bạn, dữ liệu không gửi đi đâu.

## Cần có

- **Node.js 22.13 trở lên** (bản LTS tại <https://nodejs.org>). Kiểm tra: `node -v`.
- **Mạng ở lần mở đầu tiên** để tự cài thư viện. Các lần sau không cần mạng.

## Mở app

Trên máy mới, cài Git và Node.js rồi clone bằng URL của repo:

```sh
git clone URL_REPO so-gia-su
cd so-gia-su
npm run open
```

Nếu repo riêng tư, tài khoản dùng để clone cần được cấp quyền truy cập.

**macOS:** nhấp đúp tệp **`Mo So gia su.command`** trong thư mục này.

- Lần đầu macOS có thể chặn: nhấp chuột phải vào tệp → **Mở** → **Mở**.
- Nếu báo không có quyền chạy, mở Terminal trong thư mục này và chạy một lần:
  `chmod +x "Mo So gia su.command"`

**Mọi hệ điều hành:** trong Terminal, tại thư mục này chạy `npm run open`.

Lần đầu app tự cài thư viện và chuẩn bị (vài phút). Khi sẵn sàng, trình duyệt tự mở
`http://127.0.0.1:3000` (nếu cổng bận sẽ dùng 3001, 3002…). App chỉ nhận kết nối từ chính máy này.

- **Đóng:** nhấn `Ctrl+C` trong cửa sổ Terminal hoặc đóng cửa sổ đó.
- **Mở lại:** nhấp đúp tệp `.command` (hoặc `npm run open`) như trên. Nếu app đang chạy,
  lệnh chỉ mở lại trình duyệt. Sau khi cập nhật mã (`git pull`), app tự build lại.

## Dữ liệu và sao lưu

Ở **Lịch dạy**, bấm nút **+** trong ô ngày để điền sẵn ngày bắt đầu và thứ
của buổi đầu tiên. Lịch xuất hiện sau khi lưu. Nếu học viên xin nghỉ hẳn,
mở hồ sơ và chọn **Ngừng học** để đặt ngày ngừng xếp lịch.

Trong **Học phí → Thực tế**, chọn tháng hoặc **Tính theo khoảng ngày** để
tổng kết số buổi và học phí. Bấm **Tin nhắn** ở hàng học viên để sao chép
nội dung gửi phụ huynh.

Mở **Học phí → Dự tính** để chọn tháng và xem tổng nếu dạy đủ theo
lịch. Có thể tính từ lịch đã lưu hoặc nhập thêm lịch thử. Lịch thử dùng để
xem trước. Để lưu lịch chính thức, vào **Học viên**.

Dữ liệu nằm ngoài thư mục mã (macOS: `~/Library/Application Support/tutor-tracker/tutor-tracker.db`).

Trang **Sao lưu** trong app:

- **Tải xuống** tệp `.json` chứa toàn bộ dữ liệu. Nên làm thường xuyên và cất ở nơi khác.
- **Khôi phục**: chọn tệp, app kiểm tra rồi hiện so sánh với dữ liệu hiện tại. Khôi phục
  **thay thế toàn bộ** dữ liệu, nên tải bản hiện tại trước. Nếu có lỗi, dữ liệu cũ giữ nguyên.

Bản clone mở với dữ liệu trống. Để chuyển dữ liệu sang máy mới, tải bản sao lưu ở máy cũ, chuyển tệp riêng, rồi vào **Sao lưu → Khôi phục** trên máy mới.

Dùng tệp dữ liệu khác (ví dụ để thử): đặt biến môi trường `TUTOR_TRACKER_DB_PATH`, ví dụ
`TUTOR_TRACKER_DB_PATH=/tmp/thu.db npm run open`.
