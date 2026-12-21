3.1.4.16. Đặc tả use case UC21 – Quản lý mã giảm giá

- Tên use case: UC21 – Quản lý mã giảm giá.
- Mô tả sơ lược: Quản trị viên tạo, cập nhật, kích hoạt hoặc vô hiệu hóa mã giảm giá. Hệ thống kiểm tra điều kiện áp dụng, giới hạn lượt dùng và ghi nhận lượt sử dụng khi đơn hoàn tất.
- Actor chính: Quản trị viên.
- Actor phụ: Người dùng áp mã, Hệ thống đơn hàng.
- Tiền điều kiện: Quản trị viên đã đăng nhập. Các dịch vụ và điểm đến cần giới hạn đã tồn tại trong cơ sở dữ liệu.
- Hậu điều kiện: Mã giảm giá được lưu với cấu hình giá trị, điều kiện, thời hạn và trạng thái đúng. Lượt dùng chỉ tăng khi đơn được xác nhận thanh toán, không tăng ở bước xem giá.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang quản lý mã giảm giá và bấm tạo mã mới.
2. **[System]** Hiển thị biểu mẫu gồm mã, loại giảm theo phần trăm hoặc số tiền cố định, giá trị, tổng lượt dùng, lượt dùng tối đa mỗi người, đơn tối thiểu, giới hạn giảm, ngày bắt đầu, ngày kết thúc, dịch vụ hoặc điểm đến áp dụng.
3. **[Actor]** Điền thông tin và bấm lưu.
4. **[System]** Kiểm tra quyền quản trị, mã không trùng, giá trị lớn hơn 0, phần trăm không vượt 100, ngày kết thúc sau ngày bắt đầu và số lượt dùng không âm.
5. **[System]** Tạo bản ghi mã với lượt dùng hiện tại bằng 0 và trạng thái hoạt động, rồi trả kết quả cho giao diện.
6. **[Actor]** Thấy mã mới trong danh sách kèm trạng thái hoạt động.
7. **[Actor]** Chọn một mã để chỉnh sửa cấu hình, tạm ngưng hoặc kích hoạt lại.
8. **[System]** Kiểm tra dữ liệu, lưu thay đổi và trả kết quả kèm trạng thái hoạt động hay không.
9. **[Actor]** Xem lại lượt dùng và doanh số của từng mã trong danh sách.

b) Luồng sự kiện thay thế

- 7.1. Nếu quản trị viên kết thúc sớm chiến dịch, hệ thống đánh dấu mã không hoạt động thay vì xóa để giữ lịch sử sử dụng.
- 4.1. Nếu mã giới hạn theo dịch vụ, hệ thống chỉ cho áp mã khi đơn chứa đúng dịch vụ hoặc loại dịch vụ được cấu hình.
- 9.1. Nếu người dùng áp mã và đơn được xác nhận thanh toán, hệ thống khóa bản ghi mã, tăng lượt dùng và lưu lịch sử sử dụng kèm người dùng và mã đơn.
- 9.2. Nếu tổng tiền bằng 0 sau giảm giá, đơn được thanh toán luôn và lượt dùng mã vẫn được ghi nhận ngay lúc tạo đơn.

c) Luồng sự kiện ngoại lệ

- 4.2. Nếu mã đã tồn tại, giá trị không hợp lệ hoặc thời hạn sai, hệ thống yêu cầu chỉnh sửa.
- 9.3. Nếu mã không tồn tại, hết hạn, đã ngưng hoạt động, hết lượt dùng, không đúng điều kiện đơn tối thiểu hoặc người dùng đã vượt giới hạn, hệ thống thông báo mã không hợp lệ.
- 9.4. Nếu mã hết lượt dùng giữa lúc xem giá và lúc đặt hàng, hệ thống yêu cầu cập nhật lại mã hoặc tổng tiền.
- 9.5. Nếu lưu lịch sử sử dụng thất bại, toàn bộ giao dịch tạo đơn bị cuốn ngược để tránh tăng lượt dùng không khớp đơn.

d) Sơ đồ activity

![Sơ đồ activity UC21 – Quản lý mã giảm giá](./uc21_activity.svg)

[Download sơ đồ activity](./uc21_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC21 – Quản lý mã giảm giá](./uc21_sequence.svg)

[Download sơ đồ sequence](./uc21_sequence.png)
