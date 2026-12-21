# VinTravel Mobile

Ứng dụng Expo React Native dùng chung backend Spring Boot của VinTravel.

## Chức năng

- Trang chủ đồng bộ website: banner, mã ưu đãi, điểm đến, tour, khách sạn, hoạt động, phương tiện và cẩm nang.
- Tìm kiếm theo loại dịch vụ, tuyến điểm đi/đến, giá, đánh giá, khoảng cách GPS và cách sắp xếp.
- Đăng nhập JWT; token được lưu bằng SecureStore trên iOS/Android và tự làm mới khi hết hạn.
- Xem thư viện ảnh, tiện ích, lịch trình, phòng còn trống; kiểm tra checkout và tạo đơn đặt chỗ.
- Thanh toán VietQR, MoMo/VNPay merchant, theo dõi/hủy đơn, đánh giá đơn hoàn thành và xem lịch sử đánh giá.
- Lịch phòng 90 ngày làm mờ ngày hết phòng và chặn khoảng lưu trú không còn đủ số lượng.
- Yêu thích, thông báo đẩy, hồ sơ, hỗ trợ và chat user–partner đồng bộ với website.
- Cẩm nang có danh sách và trang đọc chi tiết ngay trong ứng dụng.
- Smart Travel Assistant hiểu điểm đến, ngân sách, loại dịch vụ và số ngày; tạo lịch trình từ dữ liệu dịch vụ thật và mở trực tiếp màn hình đặt chỗ.
- Chạy Android, iOS và web preview.

## Cấu hình API

Sao chép .env.example thành .env.

- Android Emulator: http://10.0.2.2:4000/api
- iOS Simulator/web: http://localhost:4000/api
- Máy thật: dùng IPv4 LAN của máy chạy backend, ví dụ http://192.168.1.10:4000/api

Backend phải cho phép CORS từ Expo và lắng nghe trên 0.0.0.0 khi chạy bằng máy thật.

## Chạy

npm install
npx expo start

Sau đó nhấn a để mở Android Emulator, w để mở web hoặc quét QR bằng Expo Go.

## Chỉ hướng AR khi ra ngoài

- Mở chi tiết một dịch vụ và bấm **Chỉ hướng bằng AR** để lưu điểm đến gần nhất. Trong **Khám phá**, mục **Mở lại điểm đến AR** đọc tọa độ từ bộ nhớ điện thoại. Camera, GPS và la bàn tính mũi tên trên thiết bị ngay cả khi API mất kết nối.
- Để kiểm tra, mở AR một lần, tắt Wi-Fi, bật 4G/5G rồi quay về **Khám phá → Mở lại điểm đến AR**. Cấp quyền camera và vị trí chính xác để xem hướng. Mũi tên thể hiện hướng và khoảng cách theo đường chim bay.
- Để tải lại cả ứng dụng và tìm dịch vụ mới từ ngoài mạng LAN, dùng bản cài iOS/Android và đặt `EXPO_PUBLIC_API_URL=https://<backend>/api`. Nếu dùng Expo Go, `npx expo start --tunnel` cung cấp kết nối tới Metro. Backend vẫn cần địa chỉ HTTPS mà điện thoại truy cập được qua 4G/5G.

## Thanh toán khi demo local

Đặt `PAYMENT_DEMO_MODE=true` ở môi trường backend tại máy demo, sau đó khởi động lại. Chọn phương thức để hiện QR minh họa, số tiền và mã đơn. Bấm **Báo thanh toán mẫu** nếu muốn trình diễn bước quản trị duyệt. Ở môi trường thật, cấu hình tài khoản nhận chuyển khoản hoặc thông tin merchant MoMo/VNPay tương ứng.

## Kiểm tra bundle

npx expo export --platform android --output-dir dist-test

## Build phát hành Android/iOS

1. Cài EAS CLI và đăng nhập: `npm i -g eas-cli`, `eas login`.
2. Gắn project EAS: `eas init`, sau đó chép project ID vào `app.json`/`.env`.
3. Khai báo `EXPO_PUBLIC_API_URL` là backend HTTPS thật trong EAS Environment Variables.
4. Build thử nội bộ: `eas build --profile preview --platform android`.
5. Build store: `eas build --profile production --platform all`.
6. Gửi store: `eas submit --profile production --platform android|ios`.

Apple App Store vẫn yêu cầu Apple Developer account, certificate và APNs; Google Play
yêu cầu Play Console account và service account. Các credential này không được commit Git.
