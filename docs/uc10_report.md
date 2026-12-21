3.1.4.10. Đặc tả use case UC10 – Nhắn tin với đối tác

- Tên use case: UC10 – Nhắn tin với đối tác.
- Mô tả sơ lược: Người dùng mở cuộc hội thoại với đối tác sở hữu dịch vụ hoặc đơn hàng đang quan tâm, gửi tin nhắn và xem lại lịch sử trao đổi của mình.
- Actor chính: Người dùng.
- Actor phụ: Hệ thống thông báo.
- Tiền điều kiện: Người dùng đã đăng nhập. Đối tác sở hữu dịch vụ mà người dùng quan tâm hoặc có đơn hàng liên quan.
- Hậu điều kiện: Tin nhắn được lưu trong cuộc hội thoại, thời điểm hoạt động cuối được làm mới, đối tác nhận thông báo và số tin chưa đọc của đối tác tăng lên.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang chi tiết dịch vụ hoặc đơn hàng và bấm Nhắn tin cho đối tác.
2. **[System]** Xác thực người dùng, tìm đối tác sở hữu dịch vụ và mở hoặc tạo cuộc hội thoại giữa hai bên cho ngữ cảnh đó.
3. **[System]** Trả về mã cuộc hội thoại, thông tin hai bên, tiêu đề dịch vụ và lịch sử tin nhắn gần nhất.
4. **[Actor]** Nhập nội dung tin nhắn và bấm gửi.
5. **[System]** Kiểm tra người gửi là thành viên cuộc hội thoại, nội dung không rỗng và không vượt quá độ dài quy định.
6. **[System]** Lưu tin nhắn kèm nội dung và thời điểm, cập nhật thời điểm hoạt động cuối của cuộc hội thoại.
7. **[System]** Tăng số tin chưa đọc của đối tác và gửi thông báo kèm mã cuộc hội thoại.
8. **[System]** Trả tin nhắn đã lưu và giao diện hiển thị tin nhắn mới trong cuộc hội thoại.
9. **[Actor]** Mở lại cuộc hội thoại để xem danh sách tin nhắn và câu trả lời của đối tác.

b) Luồng sự kiện thay thế

- 1.1. Nếu cuộc hội thoại giữa người dùng và đối tác đã tồn tại cho cùng dịch vụ, hệ thống dùng lại và không tạo thêm cuộc mới.
- 4.1. Nếu người dùng gửi tin nhắn kèm hình ảnh, giao diện tải ảnh lên trước rồi gửi đường dẫn trong nội dung tin nhắn.
- 9.1. Nếu người dùng mở danh sách cuộc hội thoại, hệ thống trả danh sách kèm tin nhắn cuối và số chưa đọc để chọn cuộc cần xem.

c) Luồng sự kiện ngoại lệ

- 2.1. Nếu dịch vụ không tồn tại hoặc đối tác không hợp lệ, hệ thống thông báo không thể liên hệ đối tác.
- 5.1. Nếu người gửi không phải thành viên cuộc hội thoại, hệ thống thông báo không có quyền truy cập cuộc trò chuyện.
- 5.2. Nếu nội dung để trống hoặc vượt quá độ dài cho phép, hệ thống yêu cầu nhập lại.
- 7.1. Nếu dịch vụ thông báo không khả dụng, tin nhắn vẫn được lưu nhưng thông báo bị bỏ qua, đối tác sẽ thấy tin khi mở lại ứng dụng.

d) Sơ đồ activity

![Sơ đồ activity UC10 – Nhắn tin với đối tác](./uc10_activity.svg)

[Download sơ đồ activity](./uc10_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC10 – Nhắn tin với đối tác](./uc10_sequence.svg)

[Download sơ đồ sequence](./uc10_sequence.png)
