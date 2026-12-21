3.1.4.19. Đặc tả use case UC28 – Phản hồi đánh giá dịch vụ

- Tên use case: UC28 – Phản hồi đánh giá dịch vụ.
- Mô tả sơ lược: Đối tác đọc các đánh giá về dịch vụ của mình và gửi phản hồi công khai. Hệ thống lưu phản hồi kèm thời gian, hiển thị cùng đánh giá và thông báo cho người đã đánh giá.
- Actor chính: Đối tác.
- Actor phụ: Người dùng đã đánh giá.
- Tiền điều kiện: Đối tác đã đăng nhập và sở hữu dịch vụ có đánh giá. Đánh giá đã được kiểm duyệt hoặc ở trạng thái cho phép phản hồi.
- Hậu điều kiện: Phản hồi được lưu trong bản ghi đánh giá kèm mã đối tác, nội dung và thời điểm, hiển thị công khai dưới đánh giá tương ứng, đồng thời người dùng nhận thông báo.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang quản lý đánh giá của một dịch vụ do mình sở hữu.
2. **[System]** Xác thực quyền sở hữu dịch vụ và trả danh sách đánh giá kèm điểm, nội dung, trạng thái phản hồi theo thời gian tạo giảm dần.
3. **[Actor]** Chọn một đánh giá, đọc nội dung và nhập phản hồi rồi bấm gửi.
4. **[System]** Kiểm tra đánh giá tồn tại, thuộc dịch vụ của đối tác và nội dung phản hồi không rỗng, không vượt quá độ dài quy định.
5. **[System]** Lưu nội dung phản hồi, mã đối tác và thời điểm phản hồi vào bản ghi đánh giá.
6. **[System]** Gửi thông báo cho người dùng đã đánh giá kèm tên dịch vụ và mã đánh giá.
7. **[System]** Trả đánh giá đã có phản hồi cho giao diện.
8. **[Actor]** Thấy phản hồi hiển thị bên dưới đánh giá trong trang quản lý.

b) Luồng sự kiện thay thế

- 3.1. Nếu đối tác muốn chỉnh sửa phản hồi đã gửi, hệ thống ghi đè nội dung và cập nhật thời điểm phản hồi.
- 2.1. Nếu đối tác lọc theo điểm thấp, hệ thống trả chỉ các đánh giá có điểm từ 1 đến 2 để xử lý trước.
- 6.1. Nếu người đã đánh giá không còn hoạt động hoặc không có thiết bị nhận thông báo, hệ thống vẫn lưu phản hồi và người dùng thấy khi mở lại trang dịch vụ.
- 8.1. Nếu khách truy cập mở trang chi tiết dịch vụ, hệ thống hiển thị đánh giá kèm phản hồi của đối tác.

c) Luồng sự kiện ngoại lệ

- 4.1. Nếu đánh giá không thuộc dịch vụ của đối tác, hệ thống thông báo không có quyền phản hồi.
- 4.2. Nếu nội dung phản hồi để trống hoặc vượt quá độ dài cho phép, hệ thống yêu cầu nhập lại.
- 4.3. Nếu đánh giá đang chờ kiểm duyệt và cấu hình không cho phản hồi khi chưa duyệt, hệ thống thông báo chờ phê duyệt.

d) Sơ đồ activity

![Sơ đồ activity UC28 – Phản hồi đánh giá dịch vụ](./uc28_activity.svg)

[Download sơ đồ activity](./uc28_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC28 – Phản hồi đánh giá dịch vụ](./uc28_sequence.svg)

[Download sơ đồ sequence](./uc28_sequence.png)
