3.1.4.8. Đặc tả use case UC08 – Đánh giá dịch vụ đã sử dụng

- Tên use case: UC08 – Đánh giá dịch vụ đã sử dụng.
- Mô tả sơ lược: Người dùng đã hoàn tất đơn hàng gửi đánh giá theo thang điểm kèm nhận xét và hình ảnh cho dịch vụ đã dùng. Hệ thống lưu đánh giá, cập nhật điểm trung bình của dịch vụ và cho phép quản trị viên kiểm duyệt.
- Actor chính: Người dùng.
- Actor phụ: Quản trị viên kiểm duyệt, Đối tác nhận thông báo.
- Tiền điều kiện: Người dùng đã đăng nhập, có đơn thuộc dịch vụ cần đánh giá ở trạng thái đã thanh toán hoặc đã hoàn tất và chưa từng đánh giá đơn đó.
- Hậu điều kiện: Đánh giá mới được lưu ở trạng thái chờ duyệt hoặc hoạt động tùy cấu hình, điểm trung bình và số lượt đánh giá của dịch vụ được tính lại, không cho phép đánh giá trùng cùng một đơn.

a) Luồng sự kiện chính

1. **[Actor]** Mở mục đơn hàng, chọn dịch vụ đã sử dụng và bấm viết đánh giá.
2. **[System]** Xác thực người dùng là chủ đơn, kiểm tra đơn đã thanh toán hoặc hoàn tất, dịch vụ tồn tại và đơn chưa có đánh giá.
3. **[System]** Trả về thông tin dịch vụ, mã công khai dịch vụ và trạng thái đủ điều kiện kèm gợi ý các mục đánh giá như vị trí, giá, chất lượng.
4. **[Actor]** Chọn điểm từ 1 đến 5 sao, nhập nhận xét, có thể đính kèm hình ảnh rồi bấm gửi.
5. **[System]** Kiểm tra dữ liệu, điểm từ 1 đến 5, nội dung không vượt quá 2000 ký tự và ảnh không vượt quá 5 tệp với kích thước cho phép.
6. **[System]** Kiểm tra người dùng đã đánh giá dịch vụ này chưa. Nếu đánh giá gắn đơn thì kiểm tra đơn thuộc người dùng và chưa có đánh giá.
7. **[System]** Lưu bản ghi đánh giá kèm điểm, nội dung, ngày tạo và danh sách ảnh đã tải lên.
8. **[System]** Tính lại số lượt và điểm trung bình của dịch vụ, lưu vào dịch vụ để hiển thị công khai.
9. **[System]** Gửi thông báo tới đối tác và trả kết quả đánh giá.
10. **[Actor]** Nhận thông báo gửi thành công và thấy điểm trung bình mới trên trang dịch vụ.

b) Luồng sự kiện thay thế

- 2.1. Nếu người dùng đánh giá từ trang chi tiết dịch vụ thay vì từ đơn hàng, hệ thống vẫn kiểm tra người dùng có đơn hợp lệ với dịch vụ, nếu có thì cho phép đánh giá và gắn mã đơn tương ứng.
- 4.1. Nếu người dùng chỉ chấm điểm mà không nhập nhận xét, hệ thống vẫn chấp nhận đánh giá với nội dung để trống.
- 7.1. Nếu hệ thống bật chế độ kiểm duyệt, đánh giá được lưu ở trạng thái chờ và chỉ hiển thị công khai, chỉ được tính vào điểm trung bình sau khi quản trị viên phê duyệt.

c) Luồng sự kiện ngoại lệ

- 2.2. Nếu người dùng không phải chủ đơn, đơn chưa thanh toán hoặc đã có đánh giá, hệ thống thông báo không đủ điều kiện đánh giá.
- 4.2. Nếu tải ảnh thất bại, hệ thống thông báo không thể tải ảnh và cho phép gửi đánh giá lại không kèm ảnh.
- 5.1. Nếu điểm số ngoài khoảng 1 đến 5, nội dung quá dài hoặc quá nhiều ảnh, hệ thống yêu cầu chỉnh sửa.
- 6.1. Nếu người dùng đã đánh giá cùng dịch vụ hoặc cùng đơn, hệ thống chỉ cho phép xem lại đánh giá cũ, không cho tạo mới.

d) Sơ đồ activity

![Sơ đồ activity UC08 – Đánh giá dịch vụ đã sử dụng](./uc08_activity.svg)

[Download sơ đồ activity](./uc08_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC08 – Đánh giá dịch vụ đã sử dụng](./uc08_sequence.svg)

[Download sơ đồ sequence](./uc08_sequence.png)
