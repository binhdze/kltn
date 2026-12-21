3.1.4.6. Đặc tả use case UC06 – Thanh toán và xác nhận giao dịch

- Tên use case: UC06 – Thanh toán và xác nhận giao dịch.
- Mô tả sơ lược: Người dùng thanh toán đơn đang giữ chỗ bằng chuyển khoản QR, MoMo, PayOS hoặc VNPay. Hệ thống tạo giao dịch, đối chiếu kết quả từ cổng thanh toán hoặc người bán rồi đánh dấu đơn đã thanh toán.
- Actor chính: Người dùng.
- Actor phụ: Cổng thanh toán, Quản trị viên xác nhận chuyển khoản, Đối tác nhận thông báo.
- Tiền điều kiện: Đơn đang chờ giữ chỗ, chưa hết 30 phút và chưa ở trạng thái đã thanh toán, đã hủy hoặc đã hoàn tiền.
- Hậu điều kiện: Khi thành công, đơn được đánh dấu đã thanh toán kèm thời điểm và mã giao dịch, người dùng và đối tác nhận thông báo. Khi thất bại hoặc hết hạn, đơn vẫn chờ hoặc bị hủy và chỗ được nhả lại.

a) Luồng sự kiện chính

1. **[Actor]** Ở màn hình thanh toán, chọn phương thức thanh toán.
2. **[System]** Xác thực chủ đơn, kiểm tra đơn còn hiệu lực giữ chỗ và đúng trạng thái cho phép thanh toán.
3. **[System]** Chọn cổng tương ứng. Chuyển khoản thì sinh mã tham chiếu và mã VietQR. MoMo, PayOS, VNPay thì gọi cổng tạo liên kết thanh toán.
4. **[System]** Dùng lại giao dịch chờ nếu đã có cho cùng đơn và phương thức, ngược lại tạo giao dịch mới kèm mã giao dịch của cổng.
5. **[System]** Trả về thông tin thanh toán gồm phương thức, số tiền, mã giao dịch, nội dung chuyển khoản, ngân hàng nhận, chuỗi QR, liên kết thanh toán và thời điểm hết hạn.
6. **[Actor]** Xem mã QR hoặc liên kết và thực hiện giao dịch.
7. **[Actor]** Thanh toán qua ứng dụng ngân hàng hoặc ví, quay lại ứng dụng và bấm kiểm tra trạng thái.
8. **[System]** Trả về trạng thái đơn và giao dịch gần nhất.
9. **[System]** Với cổng điện tử, nhận thông báo kết quả, xác minh chữ ký hoặc mã giao dịch, kiểm tra mã phản hồi thành công rồi tìm giao dịch theo mã.
10. **[System]** Bỏ qua nếu giao dịch đã hoàn tất. Nếu số tiền không khớp thì đánh dấu thất bại và ghi nhật ký.
11. **[System]** Cập nhật giao dịch thành công, đánh dấu đơn đã thanh toán, tăng lượt dùng mã giảm giá nếu có và ghi nhật ký.
12. **[System]** Gửi thông báo cho người dùng và đối tác.
13. **[Actor]** Thấy đơn chuyển sang đã thanh toán và nhận thông báo xác nhận.

b) Luồng sự kiện thay thế

- 1.1. Nếu chọn chuyển khoản ngân hàng, người dùng có thể gửi minh chứng để quản trị viên đối soát.
- 1.2. Nếu quản trị viên xác nhận đã nhận tiền, hệ thống đánh dấu đã thanh toán, ghi nhật ký người xác nhận rồi chuyển tới bước 12.
- 7.1. Nếu thanh toán thất bại và muốn thử lại, hệ thống kiểm tra đơn chưa thanh toán, còn hạn giữ chỗ rồi tạo lại liên kết thanh toán.

c) Luồng sự kiện ngoại lệ

- 1.3. Nếu không phải chủ đơn hoặc chưa đăng nhập, hệ thống từ chối và thông báo không có quyền truy cập đơn.
- 2.1. Nếu đơn hết hạn giữ chỗ, đã hủy hoặc đã thanh toán, hệ thống thông báo đơn không còn khả năng thanh toán và đề nghị đặt lại.
- 3.1. Nếu cổng từ chối tạo giao dịch hoặc không phản hồi, hệ thống báo cổng không khả dụng và đề nghị chọn phương thức khác.
- 9.1. Nếu chữ ký thông báo từ cổng không hợp lệ, hệ thống từ chối xử lý, ghi cảnh báo và giữ nguyên trạng thái đơn.
- 9.2. Nếu cổng báo giao dịch thất bại hoặc đã hủy, hệ thống cập nhật giao dịch thất bại và cho phép thử lại trong thời hạn giữ chỗ.
- 10.1. Nếu số tiền cổng báo không khớp tổng tiền đơn, giao dịch bị đánh dấu thất bại và đơn giữ trạng thái chờ để liên hệ hỗ trợ.

d) Sơ đồ activity

![Sơ đồ activity UC06 – Thanh toán và xác nhận giao dịch](./uc06_activity.svg)

[Download sơ đồ activity](./uc06_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC06 – Thanh toán và xác nhận giao dịch](./uc06_sequence.svg)

[Download sơ đồ sequence](./uc06_sequence.png)
