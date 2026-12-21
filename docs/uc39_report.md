3.1.4.22. Đặc tả use case UC39 – Lập lịch trình theo ngày

- Tên use case: UC39 – Lập lịch trình theo ngày.
- Mô tả sơ lược: Người dùng tạo lịch trình cho chuyến đi, thêm từng hoạt động vào từng ngày, có thể gắn hoạt động với đơn đặt chỗ đã có và xem lại lịch trình theo ngày.
- Actor chính: Người dùng.
- Actor phụ: Hệ thống đơn đặt chỗ.
- Tiền điều kiện: Người dùng đã đăng nhập trong ứng dụng di động.
- Hậu điều kiện: Lịch trình được lưu kèm tên và danh sách hoạt động theo ngày. Mỗi hoạt động có tên, ngày thứ và có thể liên kết với một đơn đặt chỗ còn hiệu lực.

a) Luồng sự kiện chính

1. **[Actor]** Mở mục lịch trình của tôi và nhập tên cho lịch trình mới.
2. **[System]** Kiểm tra tên không rỗng, không vượt quá độ dài cho phép và tạo lịch trình mới gắn với người dùng.
3. **[System]** Trả danh sách lịch trình của người dùng và hiển thị lịch trình vừa tạo.
4. **[Actor]** Mở một lịch trình, nhập ngày thứ từ 1 đến 30, chọn một đơn đặt chỗ chưa hủy hoặc nhập tên hoạt động riêng.
5. **[System]** Kiểm tra ngày thứ hợp lệ và có đơn đặt chỗ hoặc tên hoạt động, sau đó thêm hoạt động vào lịch trình.
6. **[System]** Trả lịch trình đã cập nhật và nhóm các hoạt động theo từng ngày.
7. **[Actor]** Xem danh sách hoạt động theo ngày, mở chi tiết đơn gắn với một hoạt động hoặc xóa một mục.
8. **[System]** Lưu thay đổi xóa mục và trả lịch trình mới nhất.
9. **[Actor]** Có thể đổi tên lịch trình hoặc xóa toàn bộ lịch trình sau khi xác nhận.

b) Luồng sự kiện thay thế

- 1.1. Nếu lịch trình được tạo từ gợi ý của trợ lý AI, hệ thống lưu sẵn các hoạt động gợi ý vào lịch trình để người dùng chỉnh sửa tiếp.
- 4.1. Nếu người dùng chỉ nhập hoạt động riêng mà không gắn đơn, hệ thống lưu hoạt động với tên do người dùng nhập.
- 7.1. Nếu hoạt động có tọa độ, giao diện hiển thị thêm nút chỉ hướng để chuyển sang UC40.

c) Luồng sự kiện ngoại lệ

- 2.1. Nếu tên lịch trình để trống hoặc quá dài, hệ thống không tạo và yêu cầu nhập lại.
- 5.1. Nếu ngày thứ không hợp lệ hoặc vừa không có đơn vừa không có tên hoạt động, hệ thống yêu cầu chỉnh sửa.
- 5.2. Nếu phiên đăng nhập hết hạn hoặc không tải được dữ liệu, hệ thống thông báo lỗi và giữ nguyên lịch trình.
- 8.1. Nếu lưu thay đổi thất bại, hệ thống thông báo không lưu được và giữ dữ liệu cũ trên màn hình.

d) Sơ đồ activity

![Sơ đồ activity UC39 – Lập lịch trình theo ngày](./uc39_activity.svg)

[Download sơ đồ activity](./uc39_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC39 – Lập lịch trình theo ngày](./uc39_sequence.svg)

[Download sơ đồ sequence](./uc39_sequence.png)
