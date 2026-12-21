3.1.4.5. Đặc tả use case UC05 – Đặt phòng và kiểm tra tồn chỗ

- Tên use case: UC05 – Đặt phòng và kiểm tra tồn chỗ.
- Mô tả sơ lược: Người dùng chọn phòng và khoảng ngày lưu trú, hệ thống kiểm tra tồn từng đêm, tính lại giá và tạo đơn chờ giữ chỗ trong 30 phút.
- Actor chính: Người dùng.
- Actor phụ: Đối tác cung cấp dịch vụ, Hệ thống lịch phòng, Hệ thống giữ chỗ tự động.
- Tiền điều kiện: Người dùng đã đăng nhập. Dịch vụ đang hoạt động, phòng thuộc đúng dịch vụ và khoảng ngày hợp lệ, không ở quá khứ.
- Hậu điều kiện: Nếu hợp lệ, đơn được tạo ở trạng thái chờ với số đêm, đơn giá, tạm tính, giảm giá và tổng tiền do máy chủ tính lại, đối tác và quản trị viên nhận thông báo, tồn phòng bị giữ 30 phút. Nếu không hợp lệ thì không tạo đơn và không giữ chỗ.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang chi tiết khách sạn, chọn loại phòng, nhập ngày nhận, ngày trả, số phòng và số khách.
2. **[System]** Kiểm tra dịch vụ đang hoạt động, phòng tồn tại và thuộc đúng dịch vụ.
3. **[System]** Kiểm tra khoảng ngày từ 1 đến 180 đêm, đọc ghi đè từng đêm và các đơn đang giữ chỗ.
4. **[System]** Với mỗi đêm, tính sức chứa, số phòng đã đặt, số phòng còn lại và giá của đêm đó.
5. **[System]** Trả về lịch từng đêm gồm ngày, sức chứa, đã đặt, còn lại và giá.
6. **[Actor]** Xem lịch trống và giá từng đêm.
7. **[Actor]** Bấm tiếp tục để xem trước thanh toán.
8. **[System]** Tính lại giá, kiểm tra ngày, sức chứa và mã giảm giá nếu có, chưa ghi nhận lượt dùng mã.
9. **[System]** Trả về đơn giá, tạm tính, số tiền giảm và tổng tiền.
10. **[Actor]** Nhập thông tin khách và bấm đặt phòng.
11. **[System]** Yêu cầu đã đăng nhập, khóa dịch vụ và phòng, kiểm tra tồn, ngày, sức chứa như một thao tác nguyên tử.
12. **[System]** Tính lại tạm tính từng đêm, áp mã giảm giá lần cuối và so khớp tổng tiền với giá giao diện dự kiến.
13. **[System]** Tạo đơn chờ thanh toán, gửi thông báo cho đối tác và quản trị viên, sau đó chuyển người dùng sang màn hình thanh toán.

b) Luồng sự kiện thay thế

- 2.1. Nếu dịch vụ là chuyến bay, tàu hoặc xe, hệ thống kiểm tra số chỗ còn lại theo ngày khởi hành và tính giá vé theo hạng ghế, số người lớn và trẻ em.
- 8.1. Nếu thanh toán giỏ hàng nhiều dịch vụ, hệ thống tính giá từng mục, cộng tạm tính và áp mã giảm giá một lần trên tổng.
- 13.1. Nếu tổng tiền bằng 0 do mã giảm giá phủ toàn bộ, đơn được tạo với trạng thái đã thanh toán và ghi nhận lượt dùng voucher ngay.

c) Luồng sự kiện ngoại lệ

- 2.2. Nếu dịch vụ không tồn tại hoặc không hoạt động, hoặc phòng không thuộc dịch vụ, hệ thống báo dịch vụ không khả dụng.
- 3.1. Nếu thiếu ngày, ngày trả không sau ngày nhận hoặc vượt quá 180 đêm, hệ thống báo lỗi khoảng ngày.
- 10.1. Nếu chưa đăng nhập hoặc phiên hết hạn, hệ thống chuyển tới trang đăng nhập.
- 10.2. Nếu số lượng vượt 100 suất hoặc số khách vượt 1000, hệ thống yêu cầu giảm số lượng.
- 11.1. Nếu số khách vượt sức chứa của phòng nhân số phòng, hệ thống yêu cầu giảm khách hoặc tăng phòng.
- 12.1. Nếu một đêm không còn đủ phòng, hệ thống báo ngày thiếu phòng và số phòng còn lại, đề nghị đổi ngày.
- 12.2. Nếu tổng tiền đã thay đổi so với giá hiển thị, hệ thống buộc người dùng xem lại giá mới.
- 13.2. Nếu quá 30 phút chưa thanh toán, đơn hết hạn giữ chỗ, chỗ được nhả lại và người dùng phải đặt lại.

d) Sơ đồ activity

![Sơ đồ activity UC05 – Đặt phòng và kiểm tra tồn chỗ](./uc05_activity.svg)

[Download sơ đồ activity](./uc05_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC05 – Đặt phòng và kiểm tra tồn chỗ](./uc05_sequence.svg)

[Download sơ đồ sequence](./uc05_sequence.png)
