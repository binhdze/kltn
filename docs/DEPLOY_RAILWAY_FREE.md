# Triển khai VinTravel lên Railway.free (demo/đồ án)

Mục tiêu: có một URL public để hội đồng/customer xem được web + API + MySQL mà không mất phí. Railway Free hiện cho mỗi workspace 5 USD credit/tháng, không cần thẻ; service sẽ **ngủ khi không có traffic** và thức khi có request. Vì vậy đây là bản demo, không phải production 24/7.

## 1. Chuẩn bị GitHub

Dự án hiện chưa có git trong thư mục này. Nếu bạn đã có repo GitHub thì bỏ qua bước tạo repo, chỉ cần đẩy code lên.

Cài Git: https://git-scm.com/download/win (chọn mặc định).

Trong PowerShell tại thư mục dự án:

```powershell
git init
git remote add origin https://github.com/<username>/<repo>.git
git add .
git commit -m "VinTravel deploy railway"
git push -u origin main
```

Thay `<username>/<repo>` bằng repo thật của bạn. Nếu repo đã có sẵn thì chỉ cần commit/push các file cấu hình mới.

Không đẩy file `.env` thật. File `.env.example` thì được.

## 2. Tạo project Railway

1. Vào https://railway.com/ đăng nhập bằng GitHub.
2. New Project → Deploy from GitHub repo → chọn repo vừa push.
3. Chọn **Empty project** để tự thêm từng service.

## 3. Thêm MySQL

1. Trong project → **New** → **Database** → **Add MySQL**.
2. Railway sẽ tự tạo các biến `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE`, `DATABASE_URL`...
3. Đợi database chuyển trạng thái **Running**.
4. Vào tab **Data** của MySQL → copy nội dung `server/db/schema.sql` trong project vào SQL query và chạy. Nếu có file `server/db/02-sample-catalog.sql`, chạy tiếp để có dữ liệu mẫu.

> Lưu ý: Railway MySQL free chỉ có 0.5 GB volume và ngủ khi idle. Đừng upload ảnh lớn vào DB.

## 4. Thêm backend Spring Boot

1. **New** → **GitHub Repo** → chọn cùng repo → **Configure service**.
2. Đặt tên service là `backend`.
3. Vào Settings → Build:
   - Root directory: để trống (**root project**), không phải `server`.
   - Builder: chọn `Dockerfile`. Railway cần root project vì `server/Dockerfile` copy cả `server/` và `public/images/catalog`.
4. Vào tab **Variables**, copy các biến từ `deploy/railway-env.example` và điền giá trị thật:
   - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`: dùng **Reference** tới biến của service MySQL thay vì copy chuỗi cứng. Ví dụ `DB_URL = ${{MySQL.DATABASE_URL}}` (nếu Railway không tự inject thì dùng các biến MYSQLHOST... để tạo URL).
   - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: tạo 2 chuỗi ngẫu nhiên ≥ 32 ký tự.
   - `CORS_ALLOWED_ORIGINS`: để tạm `https://<tên-service-frontend>.up.railway.app`; sẽ sửa lại sau khi có frontend.
   - `GEMINI_API_KEY`: lấy free tại https://aistudio.google.com/app/apikey (có thể để trống nếu chưa cần AI).
   - `CLOUDINARY_*`: tạo tài khoản free tại cloudinary.com; nếu chưa có thì dùng local storage tạm.
   - `PAYMENTS_MOCK_ENABLED=true`, `PAYMENT_DEMO_MODE=true` để demo không cần tài khoản thanh toán thật.
5. **Không bật `SPRING_PROFILES_ACTIVE=prod`** khi chưa có SMTP + S3 thật, nếu không backend sẽ không chạy do `ProductionConfigurationValidator`.

Sau khi deploy xong, vào tab **Settings** → **Networking** → **Generate Domain**. Copy domain backend, ví dụ:

```
https://vintravel-backend.up.railway.app
```

Kiểm tra: mở `https://vintravel-backend.up.railway.app/health`. Phải thấy `{"status":"UP","database":"UP",...}`.

## 5. Thêm frontend React (Static Website)

1. **New** → **GitHub Repo** → chọn cùng repo → **Configure service**.
2. Đặt tên `frontend`.
3. Settings → Build:
   - Root directory: để trống (root project).
   - Builder: **Nixpacks** hoặc chọn **Static** nếu Railway hỗ trợ.
   - Build command: `npm ci && npm run build`
4. Variables:
   - `VITE_API_URL=https://vintravel-backend.up.railway.app/api`
   - `VITE_USE_MOCK=false`
   - Các biến Google login nếu cần; nếu không thì `VITE_GOOGLE_LOGIN_ENABLED=false`.
5. Settings → Networking → Generate Domain. Copy domain frontend.

Sau đó quay lại backend → Variables → sửa `CORS_ALLOWED_ORIGINS` thành domain frontend vừa tạo, rồi **Redeploy** backend.

Mở domain frontend để kiểm tra. Nếu trang trắng, xem Logs của frontend/backend.

## 6. Khắc phục thường gặp

- **Backend báo `Unsafe production configuration`**: đang bật profile `prod` nhưng thiếu SMTP/S3/JWT. Xóa biến `SPRING_PROFILES_ACTIVE` hoặc dùng profile mặc định.
- **Không gọi được API / CORS error**: domain frontend trong `CORS_ALLOWED_ORIGINS` chưa đúng hoặc thiếu `https://`.
- **Trang chậm lần đầu**: Railway free ngủ sau 5–10 phút; request đầu tiên sẽ đánh thức service (~30–60 giây).
- **Hết 5 USD credit**: service dừng đến đầu chu kỳ tiếp theo. Giảm tải bằng cách chỉ chạy khi demo.
- **Ảnh bị mất sau restart**: bật Cloudinary (`CLOUDINARY_ENABLED=true`, `STORAGE_TYPE=cloudinary`) thay vì lưu local.
- **Lỗi schema/SQL**: đảm bảo đã chạy `server/db/schema.sql` trong tab Data của MySQL.

## 7. Chi phí

Railway Free: 0 USD/tháng, 5 USD credit, không cần thẻ. Đủ cho demo nhẹ. Nếu bạn cần chạy 24/7 hoặc nhiều người truy cập, cần nâng cấp Hobby 5 USD/tháng hoặc dùng Oracle Cloud Always Free (khó cấu hình hơn nhưng bền hơn).

Các file cấu hình đã chuẩn bị sẵn trong repo:

- `server/Dockerfile`
- `server/railway.json`
- `server/railway.json`
- `deploy/railway-env.example`
- `deploy/nginx.conf`
