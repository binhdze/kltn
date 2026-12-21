3.1.4.2. Đặc tả use case UC02 – Đăng nhập

- Tên use case: UC02 – Đăng nhập.
- Mô tả sơ lược: Người dùng hoặc quản trị viên đăng nhập để sử dụng các chức năng phù hợp với vai trò.
- Actor chính: Người dùng (USER), Quản trị viên (ADMIN).
- Actor phụ: Không.
- Tiền điều kiện: Người dùng đã có tài khoản và chưa đăng nhập.
- Hậu điều kiện: Phiên đăng nhập được tạo; người dùng được chuyển đến giao diện phù hợp với vai trò. Nếu đăng nhập thất bại, không có phiên nào được tạo và hệ thống thông báo lý do cho người dùng.

a) Luồng sự kiện chính

USER, ADMIN	System
1. Mở trang đăng nhập.	2. Hiển thị biểu mẫu đăng nhập tương ứng (trang người dùng hoặc trang quản trị).
3. Nhập thư điện tử, mật khẩu và chọn "Đăng nhập".	4. Kiểm tra thông tin đăng nhập, trạng thái tài khoản và quyền ADMIN nếu dùng trang quản trị.
	5. Tạo phiên đăng nhập và trả về thông tin xác thực.
6. Chuyển người dùng đến trang phù hợp với vai trò.

b) Luồng sự kiện thay thế

3.1. Nếu đăng nhập bằng số điện thoại: hệ thống gửi mã OTP gồm 6 chữ số, người dùng nhập mã, hệ thống đối chiếu mã và thời hạn hiệu lực, đánh dấu đã xác minh số điện thoại, kích hoạt tài khoản nếu đang chờ rồi tiếp tục từ bước 5.
3.2. Nếu đăng nhập bằng tài khoản Google: hệ thống xác minh tài khoản Google, tạo mới hoặc cập nhật tài khoản, chuyển tới giao diện hoàn tất hồ sơ nếu thiếu thông tin rồi tiếp tục từ bước 5.
6.1. Nếu phiên đăng nhập hết hạn: hệ thống cấp lại thông tin xác thực khi phiên còn hiệu lực, ngược lại yêu cầu người dùng đăng nhập lại.
6.2. Nếu người dùng chọn đăng xuất: hệ thống kết thúc phiên và quay về trang đăng nhập.

c) Luồng sự kiện ngoại lệ

3.3. Nếu thông tin nhập thiếu hoặc sai định dạng: hệ thống báo lỗi tại trường nhập và không xử lý đăng nhập.
4.1. Nếu thư điện tử hoặc mật khẩu không đúng: hệ thống báo lỗi và quay lại bước 3.
4.2. Nếu tài khoản bị khóa, chưa kích hoạt hoặc không đủ quyền: hệ thống từ chối và quay lại bước 1 hoặc kết thúc.
4.3. Nếu nhập sai mã OTP quá 5 lần: hệ thống thông báo và yêu cầu người dùng gửi mã mới.
4.4. Nếu nhà cung cấp Google không xác minh được danh tính: hệ thống báo lỗi và đề nghị dùng phương thức khác.

d) Sơ đồ activity

![Sơ đồ activity UC02 – Đăng nhập](./uc02_activity.svg)

[Download sơ đồ activity](./uc02_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC02 – Đăng nhập](./uc02_sequence.svg)

[Download sơ đồ sequence](./uc02_sequence.png)
