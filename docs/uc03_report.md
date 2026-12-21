3.1.4.3. Đặc tả use case UC03 – Tìm kiếm dịch vụ và xem chi tiết

- Tên use case: UC03 – Tìm kiếm dịch vụ và xem chi tiết.
- Mô tả sơ lược: Khách truy cập tìm kiếm và lọc dịch vụ theo từ khóa, loại dịch vụ hoặc điểm đến, có thể tìm các dịch vụ gần vị trí hiện tại và mở trang chi tiết của một dịch vụ.
- Actor chính: Khách truy cập, Người dùng.
- Actor phụ: Không.
- Tiền điều kiện: Hệ thống đã có ít nhất một dịch vụ đang hoạt động và người dùng truy cập được trang tìm kiếm mà không cần đăng nhập.
- Hậu điều kiện: Người dùng xem được danh sách dịch vụ phù hợp với điều kiện đã chọn hoặc thông tin chi tiết của dịch vụ đã chọn. Không có dữ liệu nào bị thay đổi.

a) Luồng sự kiện chính

| Actor (Khách truy cập / Người dùng) | System (Hệ thống) |
|---|---|
| 1. Mở trang tìm kiếm, nhập từ khóa, chọn loại dịch vụ hoặc điểm đến. | 2. Hiển thị bộ lọc và tiếp nhận điều kiện tìm kiếm. |
| | 3. Giới hạn kích thước trang tối đa 100 phần tử và sắp xếp mặc định theo thời điểm tạo giảm dần. |
| | 4. Truy vấn các dịch vụ đang hoạt động, kết hợp bộ lọc loại dịch vụ, từ khóa và điểm đến khi có. |
| | 5. Với mỗi dịch vụ, bổ sung tên và mã công khai của nhà cung cấp. |
| | 6. Trả về danh sách đã phân trang gồm nội dung, số trang, kích thước trang và tổng số phần tử. |
| 7. Xem danh sách dịch vụ dạng thẻ kèm ảnh, giá, đánh giá và vị trí. | |
| 8. (Tùy chọn) Bật tìm theo vị trí hiện tại, gửi vĩ độ, kinh độ và bán kính. | 9. Kiểm tra tọa độ và bán kính hợp lệ, bán kính từ 1 đến 100 km. |
| | 10. Tính khung bao quanh theo bán kính và truy vấn các dịch vụ đang hoạt động nằm trong khung. |
| | 11. Tính khoảng cách thực tế cho từng dịch vụ, loại bỏ dịch vụ vượt quá bán kính, sắp xếp theo khoảng cách tăng dần và giới hạn 30 kết quả. |
| | 12. Trả về danh sách kèm khoảng cách. |
| 13. Xem danh sách gần bạn trên bản đồ. | |
| 14. Chọn một dịch vụ. | 15. Tìm dịch vụ theo mã số hoặc mã công khai và kiểm tra trạng thái phải là đang hoạt động. |
| | 16. Trả về thông tin chi tiết dịch vụ kèm thông tin nhà cung cấp. |
| 17. Xem trang chi tiết gồm mô tả, tiện ích, ảnh, giá, chính sách hủy và bản đồ, sau đó chọn đặt chỗ hoặc lưu yêu thích. | |

b) Luồng sự kiện thay thế

7.1. Nếu khách chọn dịch vụ nổi bật trên trang chủ, hệ thống trả về tối đa 10 dịch vụ nổi bật đang hoạt động và tiếp tục từ bước 7.
17.1. Nếu khách đã đăng nhập và chọn lưu yêu thích, hệ thống chuyển sang use case UC09 – Lưu hoặc bỏ mục yêu thích.
17.2. Nếu dịch vụ là khách sạn, hệ thống hiển thị thêm danh sách loại phòng và lịch còn trống từng đêm trước khi khách bấm đặt chỗ.

c) Luồng sự kiện ngoại lệ

4.1. Nếu truy vấn cơ sở dữ liệu thất bại, hệ thống thông báo không thể tải danh sách dịch vụ và đề nghị thử lại.
8.1. Nếu thiết bị không cấp quyền truy cập vị trí, hệ thống ẩn chức năng tìm gần bạn và chỉ hiển thị danh sách theo bộ lọc thông thường.
9.1. Nếu tọa độ hoặc bán kính không hợp lệ, hệ thống yêu cầu người dùng nhập lại.
15.1. Nếu không tìm thấy dịch vụ hoặc dịch vụ đã ngừng hoạt động, hệ thống thông báo dịch vụ không khả dụng kèm liên kết quay lại trang tìm kiếm.

d) Sơ đồ activity

![Sơ đồ activity UC03 – Tìm kiếm dịch vụ và xem chi tiết](./uc03_activity.svg)

[Download sơ đồ activity](./uc03_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC03 – Tìm kiếm dịch vụ và xem chi tiết](./uc03_sequence.svg)

[Download sơ đồ sequence](./uc03_sequence.png)
