# Chạy VinTravel trên máy

Cần Docker Desktop, JDK 21, Maven và Node.js 22.12 trở lên. Mở terminal trong thư mục VinTravel đã giải nén.

1. Mở Docker Desktop, sau đó chạy `docker compose up -d mysql`. Lần khởi tạo database, MySQL nạp `server/db/schema.sql` và `server/db/02-sample-catalog.sql`.
2. Terminal backend. Chạy `cd server` rồi `mvn spring-boot:run`. API chạy ở `http://localhost:4000/api`.
3. Terminal web. Từ thư mục VinTravel, chạy `npm ci` rồi `npm run dev`. Mở `http://localhost:5173`.
4. Terminal mobile. Chạy `cd mobile`, `npm ci` rồi `npm start`. Nhấn `w` để mở bản web preview hoặc quét QR bằng Expo Go trên điện thoại cùng mạng. Nếu cần, đặt `EXPO_PUBLIC_API_URL` trong `mobile/.env` theo địa chỉ IP máy chạy backend. Xem `mobile/README.md` để build tính năng AR native.

Tài khoản demo có sẵn gồm `user@test.com`, `partner@test.com` và `admin@test.com`, cùng mật khẩu `123456`.

Cấu hình trong gói dùng cho chạy local, với thanh toán demo và mã OTP trong log Spring Boot. Tích hợp Gemini, SMTP và cổng thanh toán thật dùng các biến trong `.env.example`.

Nếu máy đã có database VinTravel, có thể import riêng `server/db/02-sample-catalog.sql` vào database có sẵn. Script dữ liệu mẫu giữ lại các bản ghi đã tồn tại.
