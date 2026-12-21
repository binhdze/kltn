3.1.4.15. Đặc tả use case UC20 – Quản lý đơn và xác nhận chuyển khoản

- Tên use case: UC20 – Quản lý đơn và xác nhận chuyển khoản.
- Mô tả sơ lược: Quản trị viên tra cứu đơn hàng, xem chi tiết thanh toán và đối soát các giao dịch chuyển khoản do người dùng gửi minh chứng, từ đó xác nhận đã thu tiền hoặc từ chối.
- Actor chính: Quản trị viên.
- Actor phụ: Người dùng gửi minh chứng chuyển khoản, Đối tác.
- Tiền điều kiện: Quản trị viên đã đăng nhập. Có đơn hàng ở trạng thái chờ thanh toán hoặc giao dịch chuyển khoản đã được nộp minh chứng.
- Hậu điều kiện: Đơn được cập nhật trạng thái phù hợp, giao dịch chuyển khoản được đối soát và mọi thao tác xác nhận đều có nhật ký kèm mã quản trị viên.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang quản lý đơn, lọc theo trạng thái, phương thức thanh toán, khoảng ngày hoặc từ khóa.
2. **[System]** Xác thực vai trò quản trị, truy vấn đơn theo bộ lọc và trả danh sách kèm tổng số và trạng thái thanh toán.
3. **[Actor]** Chọn một đơn để xem chi tiết gồm khách hàng, dịch vụ, số đêm, tổng tiền, trạng thái và lịch sử thanh toán.
4. **[System]** Trả thông tin đơn kèm các giao dịch liên quan.
5. **[Actor]** Mở danh sách giao dịch chuyển khoản chờ đối soát.
6. **[System]** Trả các giao dịch đã nộp minh chứng kèm mã đơn, số tiền, ngân hàng, mã tham chiếu và đường dẫn ảnh minh chứng.
7. **[Actor]** Mở ảnh minh chứng, đối chiếu nội dung chuyển khoản, số tài khoản nhận, số tiền và mã đơn với dữ liệu hệ thống.
8. **[Actor]** Nếu khớp, bấm xác nhận đã thanh toán.
9. **[System]** Kiểm tra quyền, kiểm tra giao dịch còn chờ, cập nhật giao dịch thành công và chuyển đơn sang trạng thái đã thanh toán.
10. **[System]** Ghi nhật ký thanh toán kèm mã quản trị viên, hành động xác nhận và thời điểm.
11. **[System]** Tăng lượt dùng mã giảm giá nếu đơn có mã, thông báo cho người dùng và đối tác, rồi trả kết quả.
12. **[Actor]** Thấy danh sách được cập nhật và thông báo xác nhận thành công.

b) Luồng sự kiện thay thế

- 7.1. Nếu minh chứng không khớp, quản trị viên bấm từ chối kèm lý do, hệ thống cập nhật giao dịch thất bại, ghi nhật ký và thông báo người dùng nộp lại.
- 3.1. Nếu quản trị viên đánh dấu đã thanh toán khi không có minh chứng, hệ thống vẫn cho phép nhưng bắt buộc nhập ghi chú và ghi vào nhật ký.
- 1.1. Nếu đơn cần hủy do gian lận hoặc hết hạn thanh toán, quản trị viên dùng thao tác hủy đơn, hệ thống cập nhật trạng thái và nhả chỗ.

c) Luồng sự kiện ngoại lệ

- 2.1. Nếu người dùng không có vai trò quản trị, hệ thống thông báo không có quyền truy cập.
- 9.1. Nếu đơn đã thanh toán, đã hủy hoặc đã hoàn tiền, hệ thống thông báo giao dịch không thể xác nhận lại.
- 9.2. Nếu giao dịch đã được quản trị viên khác xác nhận, hệ thống tải lại trạng thái mới nhất.
- 7.2. Nếu ảnh minh chứng không tải được, quản trị viên vẫn xem được mã tham chiếu và số tiền để đối chiếu với sao kê ngân hàng.

d) Sơ đồ activity

![Sơ đồ activity UC20 – Quản lý đơn và xác nhận chuyển khoản](./uc20_activity.svg)

[Download sơ đồ activity](./uc20_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC20 – Quản lý đơn và xác nhận chuyển khoản](./uc20_sequence.svg)

[Download sơ đồ sequence](./uc20_sequence.png)
