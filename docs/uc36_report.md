3.1.4.20. Đặc tả use case UC36 – Quản lý giá và tồn phòng theo đêm

- Tên use case: UC36 – Quản lý giá và tồn phòng theo đêm.
- Mô tả sơ lược: Đối tác thiết lập riêng giá và sức chứa cho từng đêm của một loại phòng. Hệ thống lưu cấu hình ghi đè và dùng nó khi tính giá, kiểm tra tồn và tạo đơn.
- Actor chính: Đối tác.
- Actor phụ: Hệ thống lịch phòng, Người dùng đặt chỗ.
- Tiền điều kiện: Đối tác đã đăng nhập và sở hữu khách sạn chứa loại phòng. Phòng đã được tạo với giá và sức chứa cơ bản.
- Hậu điều kiện: Mỗi đêm được cấu hình lưu bản ghi riêng gồm ngày, sức chứa ghi đè và giá ghi đè. Khi người dùng kiểm tra tồn hoặc đặt phòng, hệ thống ưu tiên giá và sức chứa theo đêm thay vì giá trị cơ bản của phòng.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang lịch phòng của một loại phòng và chọn khoảng thời gian cần cấu hình.
2. **[System]** Kiểm tra quyền sở hữu, đọc các bản ghi lịch trong khoảng và kết hợp số phòng đã đặt từ các đơn còn hiệu lực.
3. **[System]** Trả từng ngày kèm sức chứa hiện tại, giá hiện tại, sức chứa đã đặt và còn lại.
4. **[Actor]** Chỉnh sửa giá hoặc sức chứa của một hoặc nhiều đêm rồi bấm lưu.
5. **[System]** Kiểm tra quyền, định dạng ngày, giá không âm, sức chứa không âm và không nhỏ hơn số phòng đã đặt trong ngày đó.
6. **[System]** Lưu hoặc cập nhật từng bản ghi lịch theo khóa duy nhất là phòng và ngày, ghi nhận những ngày có giá trị khác với mặc định.
7. **[System]** Trả lịch đã cập nhật cho giao diện.
8. **[Actor]** Thấy màu và số liệu mới trên lịch.

b) Luồng sự kiện thay thế

- 4.1. Nếu đối tác muốn áp một giá cho toàn bộ khoảng thời gian, hệ thống tạo bản ghi cho từng ngày trong khoảng.
- 6.1. Nếu đối tác nhập giá hoặc sức chứa bằng giá trị mặc định của phòng, hệ thống có thể xóa bản ghi ghi đè để quay lại dùng cấu hình cơ bản.
- 2.1. Nếu cấu hình lịch được gọi từ trang xem giá của người dùng, hệ thống chỉ trả ngày từ hôm nay trở đi và ẩn phần đã đặt.
- 8.1. Nếu người dùng kiểm tra tồn hoặc đặt phòng, hệ thống đọc lịch đã lưu, trừ số phòng đã đặt, trả giá từng đêm và chốt giá cuối để bảo đảm giá hiển thị và giá thanh toán nhất quán.

c) Luồng sự kiện ngoại lệ

- 2.2. Nếu đối tác không sở hữu phòng, hệ thống thông báo không có quyền cấu hình.
- 5.1. Nếu ngày sai định dạng, giá hoặc sức chứa âm, hệ thống yêu cầu chỉnh sửa.
- 5.2. Nếu sức chứa mới nhỏ hơn số phòng đã đặt trong ngày đó, hệ thống thông báo không thể giảm dưới mức đã bán.
- 5.3. Nếu khoảng thời gian vượt quá giới hạn cấu hình, ví dụ hơn 365 ngày, hệ thống yêu cầu chọn khoảng ngắn hơn.

d) Sơ đồ activity

![Sơ đồ activity UC36 – Quản lý giá và tồn phòng theo đêm](./uc36_activity.svg)

[Download sơ đồ activity](./uc36_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC36 – Quản lý giá và tồn phòng theo đêm](./uc36_sequence.svg)

[Download sơ đồ sequence](./uc36_sequence.png)
