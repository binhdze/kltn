3.1.4.7. Đặc tả use case UC07 – Hủy đơn và yêu cầu hoàn tiền

- Tên use case: UC07 – Hủy đơn và yêu cầu hoàn tiền.
- Mô tả sơ lược: Người dùng hủy đơn chưa sử dụng để nhả chỗ cho hệ thống. Với đơn đã thanh toán, người dùng gửi yêu cầu hoàn tiền để quản trị viên xem xét và xử lý.
- Actor chính: Người dùng.
- Actor phụ: Quản trị viên, Đối tác cung cấp dịch vụ, Ví đối tác.
- Tiền điều kiện: Người dùng đã đăng nhập và là chủ đơn. Đơn chưa bị hủy và chưa hoàn tiền.
- Hậu điều kiện: Đơn bị hủy và chỗ được nhả lại. Nếu người dùng gửi yêu cầu hoàn tiền, phiếu hoàn tiền được tạo ở trạng thái chờ và quản trị viên được thông báo để xử lý.

a) Luồng sự kiện chính

1. **[Actor]** Mở danh sách đơn, chọn đơn còn hiệu lực, nhập lý do và bấm hủy đơn.
2. **[System]** Xác thực người dùng là chủ đơn và đơn chưa ở trạng thái đã hủy hay đã hoàn tiền.
3. **[System]** Đặt đơn sang trạng thái đã hủy, ghi lý do và thời điểm hủy.
4. **[System]** Nhả chỗ của đơn, các đêm phòng hoặc số chỗ chuyến đi trở nên khả dụng cho người khác.
5. **[Actor]** Thấy đơn chuyển sang trạng thái đã hủy.
6. **[Actor]** Nếu đơn đã thanh toán, bấm yêu cầu hoàn tiền, nhập lý do, số tiền mong muốn và có thể kèm thông tin tài khoản nhận.
7. **[System]** Kiểm tra đơn thuộc về người dùng, đơn đã thanh toán, chưa có phiếu hoàn tiền đang xử lý, số tiền lớn hơn 0 và không vượt quá tổng tiền đơn.
8. **[System]** Tạo phiếu hoàn tiền ở trạng thái chờ kèm lý do, số tiền, người yêu cầu và thời điểm tạo, rồi thông báo cho quản trị viên.
9. **[Actor]** Theo dõi trạng thái phiếu hoàn tiền trong mục đơn hàng của mình.

b) Luồng sự kiện thay thế

- 3.1. Nếu đơn đã thanh toán và hệ thống bật chế độ hủy tự động hoàn tiền, hệ thống tạo luôn phiếu hoàn tiền chờ duyệt cùng lúc với việc hủy đơn, người dùng chỉ cần theo dõi trạng thái.
- 7.1. Nếu đơn đã có phiếu hoàn tiền ở trạng thái chờ hoặc đã chấp thuận, người dùng không tạo thêm phiếu mới và giao diện hiển thị trạng thái phiếu hiện có.
- 9.1. Nếu quản trị viên xem xét và chấp thuận phiếu, phiếu chuyển sang trạng thái đã chấp thuận, người dùng nhận thông báo đang chờ chuyển tiền.
- 9.2. Nếu quản trị viên đã chuyển tiền và xác nhận hoàn tất, đơn chuyển sang đã hoàn tiền, bút toán hoàn tiền được ghi trên ví đối tác và người dùng nhận thông báo kèm số tiền nhận được.
- 9.3. Nếu quản trị viên từ chối phiếu kèm ghi chú, người dùng nhận thông báo từ chối và lý do, đơn giữ trạng thái đã hủy.

c) Luồng sự kiện ngoại lệ

- 1.1. Nếu đơn đã qua ngày sử dụng dịch vụ, hệ thống vẫn cho hủy nhưng ghi chú đơn không còn trong chính sách hoàn tiền, quản trị viên có thể từ chối hoàn tiền.
- 2.1. Nếu người dùng không phải chủ đơn, hệ thống thông báo không có quyền hủy đơn này.
- 2.2. Nếu đơn đã hủy trước đó, hệ thống thông báo đơn đã ở trạng thái hủy.
- 7.2. Nếu đơn chưa thanh toán, hệ thống thông báo chỉ đơn đã thanh toán mới được yêu cầu hoàn tiền.
- 7.3. Nếu số tiền mong muốn vượt quá tổng tiền đã thanh toán, hệ thống yêu cầu nhập lại số tiền.

d) Sơ đồ activity

![Sơ đồ activity UC07 – Hủy đơn và yêu cầu hoàn tiền](./uc07_activity.svg)

[Download sơ đồ activity](./uc07_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC07 – Hủy đơn và yêu cầu hoàn tiền](./uc07_sequence.svg)

[Download sơ đồ sequence](./uc07_sequence.png)
