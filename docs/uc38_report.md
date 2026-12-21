3.1.4.21. Đặc tả use case UC38 – Xác minh check-in bằng QR

- Tên use case: UC38 – Xác minh check-in bằng QR.
- Mô tả sơ lược: Người dùng mở mã QR check-in có thời hạn cho đơn đã thanh toán. Đối tác quét mã, hệ thống kiểm tra chữ ký, thời hạn, trạng thái đơn và ngày lưu trú trước khi xác nhận khách đã đến.
- Actor chính: Đối tác.
- Actor phụ: Người dùng, Hệ thống tạo và xác minh mã QR.
- Tiền điều kiện: Người dùng có đơn đã thanh toán và đã tạo mã QR còn hiệu lực. Đối tác sở hữu dịch vụ tương ứng và thiết bị có quyền dùng máy ảnh để quét mã.
- Hậu điều kiện: Mã check-in là token có thời hạn 10 phút và chỉ dùng được một lần. Sau khi quét hợp lệ, đơn được ghi nhận đã check-in kèm thời điểm và người xác minh.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang quét mã, cấp quyền máy ảnh và quét mã QR do khách hiển thị.
2. **[System]** Trích token từ mã và gửi kèm mã dịch vụ của đối tác.
3. **[System]** Giải mã token, đối chiếu chữ ký bảo mật, kiểm tra thời hạn chưa quá 10 phút và token chưa từng được dùng.
4. **[System]** Tìm đơn theo mã trong token, kiểm tra đơn thuộc dịch vụ của đối tác, trạng thái đã thanh toán và ngày hiện tại nằm trong khoảng lưu trú hoặc gần ngày nhận.
5. **[System]** Đánh dấu token đã dùng, cập nhật trạng thái check-in của đơn kèm thời điểm và mã đối tác xác minh.
6. **[System]** Trả thông tin khách và kết quả xác minh thành công.
7. **[Actor]** Thấy thông tin khách hợp lệ và thông báo check-in thành công, khách thấy trạng thái đơn được cập nhật.

b) Luồng sự kiện thay thế

- 1.1. Nếu thiết bị không quét được mã, đối tác nhập thủ công token hoặc dùng mã xác nhận email do khách cung cấp có chữ ký riêng.
- 4.1. Nếu ngày hiện tại sớm hơn ngày nhận, hệ thống vẫn xác thực token nhưng thông báo khách đến trước giờ nhận phòng và yêu cầu đối tác xác nhận lại.
- 3.1. Nếu khách tạo mã QR mới trước khi mã cũ hết hạn, hệ thống vô hiệu mã cũ bằng cách ghi nhận mã mới trong bộ nhớ đệm.

c) Luồng sự kiện ngoại lệ

- 3.2. Nếu chữ ký không khớp, token bị chỉnh sửa hoặc sai định dạng, hệ thống thông báo mã không hợp lệ.
- 3.3. Nếu token quá 10 phút hoặc đã được quét trước đó, hệ thống yêu cầu khách mở lại mã mới.
- 4.2. Nếu đơn không thuộc dịch vụ của đối tác hoặc đã hủy, đã hoàn tiền, hệ thống từ chối check-in.
- 1.2. Nếu ứng dụng không được cấp quyền máy ảnh, hệ thống yêu cầu cấp quyền và chuyển sang nhập mã thủ công.

d) Sơ đồ activity

![Sơ đồ activity UC38 – Xác minh check-in bằng QR](./uc38_activity.svg)

[Download sơ đồ activity](./uc38_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC38 – Xác minh check-in bằng QR](./uc38_sequence.svg)

[Download sơ đồ sequence](./uc38_sequence.png)
