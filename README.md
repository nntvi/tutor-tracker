# Sổ gia sư

Theo dõi học viên, buổi học và học phí. Chạy trên máy của bạn, dữ liệu không gửi đi đâu.

## Cần có

- **Node.js 22.13 trở lên** (bản LTS tại <https://nodejs.org>). Kiểm tra: `node -v`.
- **Mạng ở lần mở đầu tiên** để tự cài thư viện. Các lần sau không cần mạng.

## Mở app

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

Dữ liệu nằm ngoài thư mục mã, đường dẫn hiện ở cuối trang Tổng quan
(macOS: `~/Library/Application Support/tutor-tracker/tutor-tracker.db`).

Trang **Sao lưu** trong app:

- **Tải xuống** tệp `.json` chứa toàn bộ dữ liệu. Nên làm thường xuyên và cất ở nơi khác.
- **Khôi phục**: chọn tệp, app kiểm tra rồi hiện so sánh với dữ liệu hiện tại. Khôi phục
  **thay thế toàn bộ** dữ liệu, nên tải bản hiện tại trước. Nếu có lỗi, dữ liệu cũ giữ nguyên.

Chuyển sang máy mới: tải bản sao lưu ở máy cũ → clone và mở app ở máy mới → Sao lưu → Khôi phục.

Dùng tệp dữ liệu khác (ví dụ để thử): đặt biến môi trường `TUTOR_TRACKER_DB_PATH`, ví dụ
`TUTOR_TRACKER_DB_PATH=/tmp/thu.db npm run open`.
