3.1.4.13. Đặc tả use case UC18 – Xem báo cáo vận hành

- Tên use case: UC18 – Xem báo cáo vận hành.
- Mô tả sơ lược: Quản trị viên và đối tác xem các chỉ số tổng hợp về đơn hàng, doanh thu, tỷ lệ lấp đầy và chuyển đổi theo khoảng thời gian để đánh giá hiệu quả vận hành.
- Actor chính: Quản trị viên, Đối tác.
- Actor phụ: Hệ thống tổng hợp dữ liệu.
- Tiền điều kiện: Người xem đã đăng nhập với vai trò quản trị viên hoặc đối tác. Hệ thống có dữ liệu đơn hàng, dịch vụ và lịch phòng.
- Hậu điều kiện: Người xem nhận bộ chỉ số và chuỗi thời gian theo phạm vi được phép, quản trị viên thấy toàn hệ thống, đối tác chỉ thấy dữ liệu của dịch vụ mình sở hữu.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang tổng quan và chọn khoảng thời gian, 7 ngày, 30 ngày hoặc tùy chọn từ ngày đến ngày.
2. **[System]** Xác thực vai trò và xác định phạm vi dữ liệu, toàn hệ thống đối với quản trị viên, mã đối tác đối với đối tác.
3. **[System]** Tổng hợp số đơn theo trạng thái, doanh thu từ các đơn đã thanh toán hoặc hoàn tất, số người dùng mới và số dịch vụ hoạt động.
4. **[System]** Tính tỷ lệ lấp đầy phòng bằng số đêm đã đặt chia tổng số đêm khả dụng từ lịch phòng, và tỷ lệ chuyển đổi lượt xem thành đơn nếu có dữ liệu theo dõi.
5. **[System]** Dựng chuỗi thời gian theo ngày cho số đơn và doanh thu để vẽ biểu đồ, cùng bảng xếp hạng dịch vụ hoặc đối tác có hiệu suất cao nhất.
6. **[System]** Trả bộ chỉ số tổng hợp, chuỗi thời gian và bảng xếp hạng.
7. **[Actor]** Xem các thẻ chỉ số, biểu đồ đường và bảng dữ liệu theo khoảng thời gian đã chọn.

b) Luồng sự kiện thay thế

- 1.1. Nếu người xem đổi khoảng thời gian, giao diện tải lại toàn bộ thẻ chỉ số và biểu đồ với tham số mới.
- 2.1. Nếu người xem là đối tác, hệ thống chỉ tính đơn và doanh thu của các dịch vụ thuộc đối tác đó và loại bỏ chỉ số của đối tác khác.
- 5.1. Nếu không có dữ liệu trong khoảng thời gian đã chọn, hệ thống vẫn trả bộ chỉ số với giá trị 0 và chuỗi thời gian rỗng để giao diện hiển thị trạng thái không có dữ liệu.

c) Luồng sự kiện ngoại lệ

- 1.2. Nếu khoảng thời gian sai, ngày bắt đầu sau ngày kết thúc hoặc vượt quá giới hạn, hệ thống yêu cầu chọn lại.
- 2.2. Nếu người dùng không có vai trò phù hợp, hệ thống thông báo không có quyền xem báo cáo.
- 3.1. Nếu truy vấn tổng hợp thất bại do lỗi cơ sở dữ liệu, hệ thống thông báo không thể tải báo cáo và giữ khoảng thời gian đã chọn để thử lại.

d) Sơ đồ activity

![Sơ đồ activity UC18 – Xem báo cáo vận hành](./uc18_activity.svg)

[Download sơ đồ activity](./uc18_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC18 – Xem báo cáo vận hành](./uc18_sequence.svg)

[Download sơ đồ sequence](./uc18_sequence.png)
