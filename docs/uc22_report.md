3.1.4.17. Đặc tả use case UC22 – Quản lý banner khuyến mãi

- Tên use case: UC22 – Quản lý banner khuyến mãi.
- Mô tả sơ lược: Quản trị viên tạo, cập nhật, sắp xếp thứ tự, bật hoặc tắt banner khuyến mãi hiển thị trên trang chủ để người dùng thấy nội dung đúng thời gian và vị trí cấu hình.
- Actor chính: Quản trị viên.
- Actor phụ: Khách truy cập, Người dùng.
- Tiền điều kiện: Quản trị viên đã đăng nhập. Ảnh banner đã được tải lên hoặc có đường dẫn hợp lệ.
- Hậu điều kiện: Banner được lưu với tiêu đề, đường dẫn ảnh, liên kết đích, vị trí hiển thị, thứ tự và trạng thái. Chỉ banner đang hoạt động và còn trong thời hạn mới được trả cho giao diện công khai.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang quản lý banner và bấm tạo banner.
2. **[System]** Hiển thị biểu mẫu gồm tiêu đề, mô tả, ảnh, liên kết đích, vị trí hiển thị, thứ tự, ngày bắt đầu, ngày kết thúc và trạng thái.
3. **[Actor]** Điền thông tin, tải ảnh lên rồi bấm lưu.
4. **[System]** Kiểm tra quyền quản trị, tiêu đề không rỗng, ảnh hoặc liên kết hợp lệ, thời hạn đúng và thứ tự không âm.
5. **[System]** Tạo bản ghi banner với trạng thái theo lựa chọn và trả kết quả.
6. **[Actor]** Thấy banner mới trong danh sách quản lý.
7. **[Actor]** Kéo thả hoặc nhập thứ tự để sắp xếp banner.
8. **[System]** Cập nhật thứ tự của từng banner trong một giao dịch và trả danh sách đã sắp xếp.
9. **[Actor]** Tạm tắt hoặc bật lại banner.
10. **[System]** Cập nhật trạng thái hoạt động của banner.

b) Luồng sự kiện thay thế

- 3.1. Nếu quản trị viên chỉ đổi ảnh hoặc văn bản mà không đổi thời hạn, hệ thống cập nhật tại chỗ banner đó.
- 9.1. Nếu khách truy cập mở trang chủ, hệ thống trả các banner đang hoạt động, đúng vị trí, còn trong thời hạn, sắp theo thứ tự tăng dần và giới hạn theo số lượng cấu hình.
- 9.2. Nếu giao diện yêu cầu banner cho vị trí khác như trang tìm kiếm, hệ thống lọc theo đúng vị trí đã cấu hình.
- 9.3. Nếu không có banner nào thỏa điều kiện, hệ thống trả danh sách rỗng và giao diện ẩn khu vực banner.

c) Luồng sự kiện ngoại lệ

- 4.1. Nếu tiêu đề để trống, ảnh không tải được, thời hạn sai hoặc thứ tự không hợp lệ, hệ thống yêu cầu chỉnh sửa.
- 8.1. Nếu danh sách sắp xếp chứa mã banner không tồn tại, hệ thống báo lỗi và giao diện tải lại danh sách.
- 8.2. Nếu có thao tác sắp xếp khác diễn ra đồng thời, hệ thống báo xung đột và giao diện tải lại thứ tự mới nhất.
- 9.4. Nếu truy vấn banner công khai thất bại, giao diện bỏ qua banner và vẫn hiển thị nội dung chính của trang chủ.

d) Sơ đồ activity

![Sơ đồ activity UC22 – Quản lý banner khuyến mãi](./uc22_activity.svg)

[Download sơ đồ activity](./uc22_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC22 – Quản lý banner khuyến mãi](./uc22_sequence.svg)

[Download sơ đồ sequence](./uc22_sequence.png)
