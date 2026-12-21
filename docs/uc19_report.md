3.1.4.14. Đặc tả use case UC19 – Quản lý tài khoản

- Tên use case: UC19 – Quản lý tài khoản.
- Mô tả sơ lược: Quản trị viên tra cứu danh sách tài khoản, xem chi tiết, thay đổi vai trò, khóa hoặc mở khóa tài khoản và thu hồi phiên đăng nhập khi cần.
- Actor chính: Quản trị viên.
- Actor phụ: Người dùng, Đối tác, Hệ thống xác thực.
- Tiền điều kiện: Quản trị viên đã đăng nhập hợp lệ với vai trò quản trị. Hệ thống có dữ liệu tài khoản người dùng và đối tác.
- Hậu điều kiện: Vai trò hoặc trạng thái tài khoản được cập nhật trong cơ sở dữ liệu. Khi khóa tài khoản, các phiên làm mới bị thu hồi và yêu cầu tiếp theo của tài khoản đó bị từ chối. Mọi thay đổi đều được ghi nhật ký kèm mã quản trị viên.

a) Luồng sự kiện chính

1. **[Actor]** Mở trang quản lý tài khoản và nhập bộ lọc theo vai trò, trạng thái hoặc từ khóa.
2. **[System]** Xác thực vai trò quản trị, truy vấn tài khoản theo bộ lọc và trả danh sách kèm trạng thái hoạt động, vai trò và phân trang.
3. **[Actor]** Chọn một tài khoản để xem chi tiết.
4. **[System]** Trả thông tin hồ sơ, vai trò, trạng thái và thời điểm đăng nhập gần nhất của tài khoản.
5. **[Actor]** Chọn đổi vai trò hoặc khóa, mở khóa tài khoản.
6. **[System]** Kiểm tra quyền quản trị, không cho tự khóa chính tài khoản của mình và không cho nâng quyền vượt phạm vi cho phép.
7. **[System]** Cập nhật vai trò hoặc trạng thái, và nếu khóa tài khoản thì thu hồi mọi phiên làm mới của tài khoản đó.
8. **[System]** Ghi nhật ký thay đổi kèm mã quản trị viên và thời điểm, rồi trả kết quả.
9. **[Actor]** Thấy danh sách được cập nhật với trạng thái mới.

b) Luồng sự kiện thay thế

- 5.1. Nếu quản trị viên chỉ đổi vai trò từ người dùng sang đối tác, hệ thống giữ nguyên trạng thái hoạt động nhưng yêu cầu người dùng đăng nhập lại để phiên mới phản ánh vai trò mới.
- 5.2. Nếu tài khoản đã bị khóa từ trước và quản trị viên mở khóa, hệ thống chỉ tạo phiên làm mới mới khi người dùng đăng nhập thành công.
- 2.1. Nếu người dùng tự đổi hồ sơ hoặc mật khẩu, hệ thống xử lý ở luồng riêng của người dùng, không thay đổi danh sách quản trị.

c) Luồng sự kiện ngoại lệ

- 2.2. Nếu người dùng không có vai trò quản trị, hệ thống thông báo không có quyền truy cập.
- 6.1. Nếu quản trị viên cố khóa chính tài khoản của mình hoặc nâng quyền vượt quá phạm vi cho phép, hệ thống từ chối thao tác.
- 7.1. Nếu tài khoản đã bị thay đổi bởi quản trị viên khác, hệ thống báo xung đột và tải lại trạng thái mới nhất.
- 3.1. Nếu tài khoản không tồn tại, hệ thống thông báo không tìm thấy tài khoản và quay lại danh sách.

d) Sơ đồ activity

![Sơ đồ activity UC19 – Quản lý tài khoản](./uc19_activity.svg)

[Download sơ đồ activity](./uc19_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC19 – Quản lý tài khoản](./uc19_sequence.svg)

[Download sơ đồ sequence](./uc19_sequence.png)
