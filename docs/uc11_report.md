3.1.4.11. Đặc tả use case UC11 – Gửi yêu cầu hỗ trợ

- Tên use case: UC11 – Gửi yêu cầu hỗ trợ.
- Mô tả sơ lược: Người dùng hoặc đối tác tạo phiếu hỗ trợ gửi tới đội ngũ quản trị, bổ sung thông tin qua phiếu và theo dõi trạng thái xử lý của mình.
- Actor chính: Người dùng, Đối tác.
- Actor phụ: Hệ thống thông báo.
- Tiền điều kiện: Người gửi đã đăng nhập với vai trò người dùng hoặc đối tác.
- Hậu điều kiện: Phiếu hỗ trợ được tạo ở trạng thái mở kèm người gửi, tiêu đề, nội dung và thời điểm tạo. Quản trị viên nhận thông báo và người gửi theo dõi được trạng thái phiếu cùng phản hồi mới nhất.

a) Luồng sự kiện chính

1. **[Actor]** Mở mục Trợ giúp và chọn Gửi yêu cầu.
2. **[System]** Hiển thị biểu mẫu gồm tiêu đề, nội dung, loại yêu cầu và có thể kèm mã đơn hoặc mã dịch vụ.
3. **[Actor]** Điền thông tin và bấm Gửi.
4. **[System]** Kiểm tra vai trò người gửi, tiêu đề và nội dung không rỗng, độ dài nằm trong giới hạn quy định.
5. **[System]** Tạo phiếu hỗ trợ với mã định danh riêng, trạng thái mở, người tạo và thời điểm tạo.
6. **[System]** Gửi thông báo tới các tài khoản quản trị viên kèm mã phiếu và tiêu đề.
7. **[System]** Trả phiếu vừa tạo và giao diện hiển thị xác nhận cùng mã phiếu để theo dõi.
8. **[Actor]** Mở danh sách phiếu của mình để xem trạng thái và phản hồi gần nhất.
9. **[Actor]** Chọn một phiếu và gửi phản hồi bổ sung.
10. **[System]** Kiểm tra quyền, lưu phản hồi, cập nhật thời điểm phiếu và thông báo cho quản trị viên.
11. **[Actor]** Xem lại phiếu và đọc câu trả lời cùng trạng thái mới do quản trị viên cập nhật.

b) Luồng sự kiện thay thế

- 1.1. Nếu đối tác gửi yêu cầu, danh sách phiếu chỉ giới hạn ở các phiếu do đối tác tạo, nội dung quy trình không đổi.
- 3.1. Nếu người dùng đính kèm mã đơn, hệ thống liên kết phiếu với đơn để quản trị viên tra cứu nhanh mà không cho phép người dùng đọc dữ liệu ngoài phạm vi.
- 9.1. Nếu phiếu đã đóng, người dùng không thể thêm phản hồi và giao diện hiển thị nút mở lại yêu cầu.

c) Luồng sự kiện ngoại lệ

- 4.1. Nếu tiêu đề hoặc nội dung để trống, vượt quá độ dài cho phép hoặc vai trò người gửi không được hỗ trợ, hệ thống yêu cầu chỉnh sửa.
- 6.1. Nếu không có quản trị viên nào hoạt động hoặc dịch vụ thông báo lỗi, phiếu vẫn được lưu nhưng không có thông báo, quản trị viên sẽ thấy phiếu khi mở trang quản lý.
- 10.1. Nếu người dùng cố phản hồi phiếu của người khác, hệ thống thông báo không có quyền truy cập.

d) Sơ đồ activity

![Sơ đồ activity UC11 – Gửi yêu cầu hỗ trợ](./uc11_activity.svg)

[Download sơ đồ activity](./uc11_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC11 – Gửi yêu cầu hỗ trợ](./uc11_sequence.svg)

[Download sơ đồ sequence](./uc11_sequence.png)
