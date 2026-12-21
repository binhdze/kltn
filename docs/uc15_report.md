3.1.4.12. Đặc tả use case UC15 – Yêu cầu chi trả doanh thu

- Tên use case: UC15 – Yêu cầu chi trả doanh thu.
- Mô tả sơ lược: Đối tác xem số dư ví được cộng từ các đơn đã hoàn tất và gửi yêu cầu rút tiền. Hệ thống ghi nhận yêu cầu, trừ số dư theo bút toán rút tiền khi được duyệt và cập nhật trạng thái chi trả.
- Actor chính: Đối tác.
- Actor phụ: Quản trị viên, Hệ thống ví và bút toán.
- Tiền điều kiện: Đối tác đã đăng nhập và có ví đối tác. Có ít nhất một giao dịch đối soát đơn hoàn tất làm tăng số dư khả dụng.
- Hậu điều kiện: Yêu cầu chi trả được tạo ở trạng thái chờ với số tiền không vượt quá số dư khả dụng. Sau khi duyệt, số dư bị trừ và bút toán rút tiền được ghi vào sổ cái. Yêu cầu chuyển sang trạng thái đã duyệt và sau đó đã chi trả.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang ví, xem số dư khả dụng cùng lịch sử giao dịch.
2. **[System]** Xác thực vai trò đối tác, đọc ví theo mã đối tác và trả số dư khả dụng cùng danh sách giao dịch gần đây.
3. **[Actor]** Nhập số tiền muốn rút, thông tin tài khoản nhận và bấm gửi yêu cầu.
4. **[System]** Kiểm tra số tiền lớn hơn 0, không vượt quá số dư khả dụng và thông tin tài khoản hợp lệ.
5. **[System]** Tạo yêu cầu chi trả ở trạng thái chờ kèm đối tác, số tiền, tài khoản nhận và thời điểm tạo, chưa trừ số dư tại bước này.
6. **[System]** Gửi thông báo cho quản trị viên và trả yêu cầu vừa tạo.
7. **[Actor]** Thấy yêu cầu trong danh sách với trạng thái chờ xử lý.
8. **[System]** Khi quản trị viên duyệt, khóa yêu cầu, kiểm tra yêu cầu còn ở trạng thái chờ và số dư vẫn đủ, sau đó ghi bút toán rút tiền và cập nhật số dư.
9. **[System]** Cập nhật yêu cầu sang trạng thái đã duyệt, ghi người duyệt cùng thời điểm và thông báo cho đối tác.
10. **[System]** Khi quản trị viên đã chuyển tiền và xác nhận, cập nhật yêu cầu sang trạng thái đã chi trả kèm mã giao dịch chuyển tiền nếu có.
11. **[Actor]** Thấy yêu cầu ở trạng thái đã chi trả và số dư ví đã giảm tương ứng.

b) Luồng sự kiện thay thế

- 1.1. Nếu đối tác chưa có ví, hệ thống tự tạo ví với số dư 0 khi truy vấn lần đầu và vẫn trả danh sách giao dịch rỗng.
- 8.1. Nếu quản trị viên từ chối yêu cầu, yêu cầu chuyển sang trạng thái bị từ chối, số dư được giữ nguyên và đối tác nhận thông báo kèm lý do.
- 9.1. Nếu yêu cầu đã được duyệt nhưng chưa chi trả, đối tác thấy trạng thái chờ chuyển tiền trong danh sách yêu cầu.

c) Luồng sự kiện ngoại lệ

- 4.1. Nếu số tiền không hợp lệ hoặc vượt quá số dư, hệ thống thông báo số dư không đủ và yêu cầu nhập lại.
- 4.2. Nếu có yêu cầu khác đang chờ duyệt với tổng số tiền vượt quá số dư, hệ thống từ chối tạo thêm và yêu cầu đợi xử lý yêu cầu trước.
- 8.2. Nếu số dư đã bị giao dịch khác trừ trong lúc duyệt, hệ thống yêu cầu làm mới danh sách trước khi duyệt lại.
- 8.3. Nếu yêu cầu đã được xử lý bởi quản trị viên khác, hệ thống tải lại trạng thái mới nhất.

d) Sơ đồ activity

![Sơ đồ activity UC15 – Yêu cầu chi trả doanh thu](./uc15_activity.svg)

[Download sơ đồ activity](./uc15_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC15 – Yêu cầu chi trả doanh thu](./uc15_sequence.svg)

[Download sơ đồ sequence](./uc15_sequence.png)
