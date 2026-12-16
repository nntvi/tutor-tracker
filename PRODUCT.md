# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Một gia sư tự do, dùng riêng trên máy tính cá nhân. Mở app để xem lịch dạy, xác nhận buổi đã dạy hoặc nghỉ ngay sau buổi học, và cuối tháng tính học phí để gửi cho phụ huynh.

## Product Purpose

Sổ gia sư gom lịch dạy hằng tuần, điểm danh từng buổi và báo cáo học phí vào một nơi, bằng giao diện tiếng Việt. Thành công là gia sư không còn ghi sổ tay hay bảng tính riêng, và cuối tháng có con số học phí chính xác cùng tin nhắn sẵn để gửi phụ huynh.

## Positioning

Ứng dụng chạy cục bộ (local-first): dữ liệu SQLite nằm trên máy gia sư, không tài khoản, không đám mây. Học phí tính theo đơn giá đã lưu của từng buổi, nên đổi giá sau này không làm sai báo cáo cũ.

## Operating Context

- Mở trên trình duyệt qua localhost, khởi chạy bằng tệp `Open Tutor Tracker.bat` hoặc `.command`.
- Quy trình chính: lịch tháng, bấm buổi học để xác nhận Đã dạy hoặc Nghỉ (nghỉ bắt buộc có lý do), báo cáo học phí theo tháng hoặc khoảng ngày, sao chép tin nhắn cho phụ huynh.
- Có dự báo thu nhập từ lịch đã lưu hoặc lịch thử, và sao lưu/khôi phục bằng tệp JSON.

## Capabilities and Constraints

- Quản lý học viên: học phí mỗi buổi, ngày bắt đầu, ngày dừng, lịch theo thứ và giờ.
- Chỉ buổi "Đã dạy" được tính tiền. Buổi quá giờ chờ xác nhận.
- Giao diện tiếng Việt. Stack: Next.js, TypeScript, Tailwind, shadcn/ui, SQLite.
- Có chế độ sáng/tối (theme toggle).

## Brand Commitments

Tên "Sổ gia sư" và giao diện tiếng Việt. Không có logo hay ràng buộc thị giác nào khác; giao diện hiện tại chỉ là tham khảo, được thiết kế lại tự do.

## Evidence on Hand

Chưa có dữ liệu mẫu hay ảnh chụp thật. Cơ sở dữ liệu mới bắt đầu trống; không bịa dữ liệu minh họa.

## Product Principles

1. Làm đúng việc hằng ngày trước: xác nhận buổi dạy phải nhanh, vài cú bấm.
2. Con số tiền phải đáng tin và dễ đối chiếu; không làm trang trí lấn át dữ liệu.
3. Dữ liệu thuộc về gia sư, nằm trên máy của họ.
4. Giọng văn tiếng Việt tự nhiên, gần gũi, không máy móc.

## Accessibility & Inclusion

Chưa có yêu cầu riêng. Giữ độ tương phản đủ và chữ dễ đọc ở cả chế độ sáng và tối.
