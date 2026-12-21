3.1.4.18. Đặc tả use case UC26 – Quản lý loại phòng và sức chứa

- Tên use case: UC26 – Quản lý loại phòng và sức chứa.
- Mô tả sơ lược: Đối tác khai báo các loại phòng của khách sạn, sức chứa mặc định, tiện ích và hình ảnh. Hệ thống dùng dữ liệu này làm cơ sở tính tồn phòng và giá cho từng đêm.
- Actor chính: Đối tác.
- Actor phụ: Quản trị viên kiểm duyệt, Hệ thống lịch phòng.
- Tiền điều kiện: Đối tác đã đăng nhập và sở hữu khách sạn cần quản lý. Khách sạn tồn tại trong danh mục.
- Hậu điều kiện: Loại phòng được tạo hoặc cập nhật với sức chứa và giá cơ bản đúng. Các truy vấn tồn phòng và đặt chỗ sau đó dùng sức chứa mới làm mức mặc định cho những đêm không có cấu hình ghi đè.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang quản lý khách sạn, chọn khách sạn và bấm thêm loại phòng.
2. **[System]** Hiển thị biểu mẫu gồm tên loại phòng, mô tả, sức chứa tối đa mỗi phòng, số giường, giá cơ bản mỗi đêm, tiện ích và ảnh.
3. **[Actor]** Điền thông tin và bấm lưu.
4. **[System]** Xác thực vai trò đối tác và quyền sở hữu khách sạn, kiểm tra tên phòng không rỗng, sức chứa lớn hơn 0, giá không âm và tiện ích hợp lệ.
5. **[System]** Tạo bản ghi loại phòng với mã định danh và mã công khai riêng, giá cơ bản và sức chứa mặc định.
6. **[System]** Trả loại phòng vừa tạo cho giao diện.
7. **[Actor]** Thấy loại phòng mới trong danh sách cùng sức chứa và giá mỗi đêm.
8. **[Actor]** Chọn một loại phòng để chỉnh sửa tên, mô tả, sức chứa, tiện ích hoặc ảnh rồi bấm lưu.
9. **[System]** Kiểm tra quyền và dữ liệu, lưu thay đổi, trả loại phòng cập nhật.
10. **[System]** Nếu có đơn đang giữ chỗ hoặc lịch đã được đặt, giữ lại số đã đặt và chỉ dùng sức chứa mới cho các ngày chưa có đơn, đồng thời cảnh báo nếu sức chứa mới nhỏ hơn số đã đặt.
11. **[Actor]** Tạm ngưng hoặc xóa loại phòng nếu không có đơn liên quan.
12. **[System]** Kiểm tra không có đơn còn hiệu lực và ngưng hiển thị loại phòng đó trên trang chi tiết.

b) Luồng sự kiện thay thế

- 3.1. Nếu đối tác cần tạo nhiều loại phòng cùng lúc, hệ thống lưu từng bản ghi trong cùng giao dịch.
- 8.1. Nếu chỉ đổi ảnh, hệ thống tải ảnh mới lên rồi cập nhật danh sách đường dẫn.
- 10.1. Nếu sức chứa được đặt riêng cho một số đêm trong lịch phòng, giá trị ghi đè đó được ưu tiên hơn sức chứa mặc định của loại phòng.
- 12.1. Nếu khách truy cập mở chi tiết khách sạn, hệ thống trả danh sách loại phòng kèm sức chứa và giá cơ bản mới nhất.

c) Luồng sự kiện ngoại lệ

- 4.1. Nếu đối tác không sở hữu khách sạn, hệ thống thông báo không có quyền quản lý.
- 4.2. Nếu sức chứa không lớn hơn 0, giá âm hoặc dữ liệu thiếu, hệ thống yêu cầu nhập lại.
- 9.1. Nếu khách sạn đang bị khóa hoặc chờ duyệt, thao tác chỉnh sửa bị từ chối cho đến khi dịch vụ hoạt động trở lại.
- 12.2. Nếu loại phòng đã có đơn còn hiệu lực hoặc đang giữ chỗ, hệ thống thông báo không thể xóa và đề nghị chỉ ngưng hiển thị.

d) Sơ đồ activity

![Sơ đồ activity UC26 – Quản lý loại phòng và sức chứa](./uc26_activity.svg)

[Download sơ đồ activity](./uc26_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC26 – Quản lý loại phòng và sức chứa](./uc26_sequence.svg)

[Download sơ đồ sequence](./uc26_sequence.png)
