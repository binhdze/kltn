3.1.4.9. Đặc tả use case UC09 – Lưu hoặc bỏ mục yêu thích

- Tên use case: UC09 – Lưu hoặc bỏ mục yêu thích.
- Mô tả sơ lược: Người dùng đã đăng nhập thêm một dịch vụ vào danh sách yêu thích hoặc gỡ dịch vụ đó ra. Hệ thống bảo đảm duy nhất theo cặp người dùng và dịch vụ, đồng thời đồng bộ trạng thái cho giao diện.
- Actor chính: Người dùng.
- Actor phụ: Hệ thống danh mục dịch vụ.
- Tiền điều kiện: Người dùng đã đăng nhập và dịch vụ cần thao tác tồn tại, đang hoạt động.
- Hậu điều kiện: Mối quan hệ yêu thích giữa người dùng và dịch vụ được thêm hoặc xóa. Danh sách yêu thích phản ánh đúng thao tác và không có bản ghi trùng.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang chi tiết dịch vụ hoặc danh sách kết quả tìm kiếm và bấm biểu tượng trái tim.
2. **[System]** Xác thực người dùng từ phiên đăng nhập, tìm dịch vụ theo mã công khai và kiểm tra dịch vụ đang hoạt động.
3. **[System]** Với thao tác thêm, kiểm tra cặp người dùng và dịch vụ đã tồn tại chưa. Nếu chưa có thì tạo bản ghi yêu thích mới kèm thời điểm thêm, nếu đã có thì giữ nguyên.
4. **[System]** Với thao tác gỡ, tìm bản ghi theo cặp người dùng và dịch vụ, xóa bản ghi nếu tồn tại.
5. **[System]** Trả về kết quả thao tác kèm trạng thái hiện tại là đã lưu hoặc chưa lưu.
6. **[Actor]** Thấy biểu tượng đổi màu và số lượt yêu thích được cập nhật.
7. **[Actor]** Khi mở trang danh sách yêu thích, xem danh sách dịch vụ đã lưu kèm thông tin tóm tắt và trạng thái hoạt động.

b) Luồng sự kiện thay thế

- 1.1. Nếu người dùng bấm biểu tượng yêu thích từ thẻ dịch vụ trong kết quả tìm kiếm, hệ thống thực hiện cùng thao tác và chỉ cập nhật thẻ đó, không rời khỏi trang tìm kiếm.
- 3.1. Nếu dịch vụ đã có trong danh sách yêu thích và người dùng bấm thêm lần nữa, hệ thống không tạo bản ghi trùng mà vẫn trả trạng thái đã lưu.
- 4.1. Nếu người dùng bấm gỡ khi bản ghi không tồn tại, hệ thống vẫn trả trạng thái chưa lưu để giao diện đồng bộ.

c) Luồng sự kiện ngoại lệ

- 2.1. Nếu người dùng chưa đăng nhập hoặc phiên hết hạn, hệ thống mở trang đăng nhập với địa chỉ quay lại là trang dịch vụ.
- 2.2. Nếu dịch vụ không tồn tại hoặc đã bị ẩn, hệ thống thông báo dịch vụ không khả dụng.
- 3.2. Nếu lưu bản ghi thất bại do lỗi cơ sở dữ liệu, hệ thống thông báo không thể lưu lúc này và giữ nguyên trạng thái biểu tượng.

d) Sơ đồ activity

![Sơ đồ activity UC09 – Lưu hoặc bỏ mục yêu thích](./uc09_activity.svg)

[Download sơ đồ activity](./uc09_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC09 – Lưu hoặc bỏ mục yêu thích](./uc09_sequence.svg)

[Download sơ đồ sequence](./uc09_sequence.png)
