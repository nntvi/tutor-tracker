# Sổ gia sư

Web app tiếng Việt chạy local bằng Next.js, TypeScript, shadcn/ui và SQLite. Tệp SQLite nằm ngoài repo.

- [x] **1. Khởi tạo app.** Dựng app ngay tại thư mục hiện tại, giữ tệp có sẵn, kiểm tra build và mở trang tiếng Việt trên localhost.
- [x] **2. Quản lý học viên.** Thêm và sửa học viên, học phí mỗi buổi, ngày bắt đầu và lịch theo thứ/giờ. Kiểm tra dữ liệu sau khi dừng rồi chạy lại app.
- [x] **3. Quản lý buổi học.** Sinh buổi từ lịch tuần, chạy lại vẫn không trùng. Kiểm tra lịch hôm nay, nhắc khi app đang chạy và giữ buổi quá giờ chờ xác nhận. Xác nhận “Đã dạy” hoặc “Nghỉ”, với lý do bắt buộc khi nghỉ.
- [x] **4. Tính tiền.** Kiểm tra tổng đầu tháng đến hôm nay và tổng theo tháng của từng học viên. Chỉ tính buổi “Đã dạy”, giữ đơn giá từng buổi khi đổi học phí và không tính hai lần khi xác nhận lặp.
- [x] **5. Mở app và sao lưu.** Viết hướng dẫn ngắn và cách mở đơn giản trên máy mới sau khi clone. Kiểm tra sao lưu, thay đổi dữ liệu thử, khôi phục và đối chiếu dữ liệu đã lưu.

## Tiếp tục phiên

Claude Code 2.1.331 đã qua phép thử chỉ đọc. Việc 1 đã qua build, HTTP localhost và npm audit production trên Node 22.22.3.

Mỗi lần chỉ giao một việc, đợi CLI kết thúc, xem diff, chạy kiểm tra và gửi lỗi cụ thể nếu cần sửa.

- Việc 2: Đã kiểm tra build không tạo DB, thêm/sửa qua HTTP, từ chối ngày sai, giữ ID lịch và đọc lại sau khi khởi động lại.

- Việc 3: Đã kiểm tra nâng DB v1 đồng thời từ 8 tiến trình, sinh buổi không trùng, giữ buổi ngày cũ, từ chối xác nhận sớm và nghỉ thiếu lý do, và lời nhắc thực tế trên tab đang mở.

- Việc 4: Chrome đối chiếu tháng này và tháng trước; buổi nghỉ/chờ bị loại, buổi cũ giữ giá, buổi mới dùng giá mới và xác nhận lặp không tăng tổng.

- Việc 5: Đã mở từ Git clone sạch bằng tệp .command trên macOS, kiểm tra mở lại và cổng/DB riêng; Chrome tải và khôi phục JSON khớp từng bảng; lỗi ghi cưỡng bức đã rollback.
