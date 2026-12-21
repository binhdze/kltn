3.1.4.23. Đặc tả use case UC40 – Mở chỉ hướng AR

- Tên use case: UC40 – Mở chỉ hướng AR.
- Mô tả sơ lược: Người dùng mở chế độ chỉ hướng AR tới một điểm đến để xem hướng và khoảng cách theo thời gian thực. Camera và cảm biến hướng của thiết bị được dùng để chỉ mũi tên về phía điểm đến.
- Actor chính: Người dùng.
- Actor phụ: Thiết bị di động cung cấp camera, vị trí và cảm biến.
- Tiền điều kiện: Người dùng đã đăng nhập, đang ở trên một hoạt động lịch trình hoặc dịch vụ có tọa độ và dùng thiết bị di động có camera.
- Hậu điều kiện: Màn hình AR hiển thị hướng, khoảng cách tới điểm đến và trạng thái đã đến nơi khi lại gần. Người dùng có thể đóng màn hình hoặc mở tuyến đường trên bản đồ.

a) Luồng sự kiện chính

1. **[Actor]** Bấm nút chỉ hướng AR tại một hoạt động có tọa độ.
2. **[System]** Kiểm tra thiết bị hỗ trợ AR và mở màn hình chỉ hướng toàn màn hình với tên điểm đến.
3. **[System]** Yêu cầu quyền dùng camera và vị trí nếu chưa có.
4. **[System]** Lấy vị trí hiện tại và hướng camera từ cảm biến, tính khoảng cách tới điểm đến.
5. **[System]** Hiển thị mũi tên xoay theo góc lệch giữa hướng camera và hướng tới điểm đến, kèm khoảng cách và gợi ý xoay trái, xoay phải, phía trước hoặc phía sau.
6. **[Actor]** Di chuyển hoặc xoay điện thoại theo mũi tên chỉ dẫn.
7. **[System]** Cập nhật hướng và khoảng cách liên tục và hiển thị đã đến nơi khi cách điểm đến khoảng 15 mét.
8. **[Actor]** Đóng màn hình khi đã tới nơi hoặc bấm mở tuyến đường trên bản đồ.

b) Luồng sự kiện thay thế

- 2.1. Nếu thiết bị có hỗ trợ AR không gian, người dùng có thể chuyển giữa chế độ AR không gian và chế độ camera kết hợp la bàn.
- 5.1. Nếu chưa xác định được hướng camera, hệ thống hiển thị khoảng cách và nhắc người dùng dựng điện thoại hoặc chờ cảm biến ổn định.
- 5.2. Nếu tín hiệu GPS yếu, hệ thống nhắc người dùng ra nơi thoáng hoặc mở bản đồ.
- 8.1. Nếu người dùng mở bản đồ, hệ thống chuyển tọa độ điểm đến sang ứng dụng bản đồ của thiết bị.

c) Luồng sự kiện ngoại lệ

- 2.2. Nếu thiết bị không hỗ trợ AR, hệ thống ẩn nút AR và hiển thị nút chỉ đường thường.
- 3.1. Nếu người dùng từ chối quyền camera hoặc vị trí, hệ thống hiển thị thông báo và nút mở cài đặt quyền.
- 4.1. Nếu không lấy được vị trí trong thời gian chờ, hệ thống thông báo chưa có vị trí và gợi ý mở bản đồ.
- 4.2. Nếu không mở được camera, hệ thống thông báo và cho phép thử lại hoặc chuyển sang chế độ la bàn.

d) Sơ đồ activity

![Sơ đồ activity UC40 – Mở chỉ hướng AR](./uc40_activity.svg)

[Download sơ đồ activity](./uc40_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC40 – Mở chỉ hướng AR](./uc40_sequence.svg)

[Download sơ đồ sequence](./uc40_sequence.png)
