# VinTravel Server (Spring Boot 3 + MySQL)

Backend cho dự án VinTravel — hệ thống đặt tour / khách sạn / vận chuyển / hoạt động / combo.
Hỗ trợ đồng thời 3 giao diện: **Public** (khách), **Partner** (đối tác), **Admin** (quản trị).

---

## Mục lục

1. [Yêu cầu môi trường](#1-yêu-cầu-môi-trường)
2. [Khởi tạo database](#2-khởi-tạo-database)
   - [2a. Docker Compose (khuyến nghị)](#2a-docker-compose-khuyến-nghị)
   - [2b. Docker run nhanh](#2b-docker-run-nhanh)
   - [2c. MySQL local đã cài sẵn](#2c-mysql-local-đã-cài-sẵn)
3. [Cấu hình](#3-cấu-hình)
4. [Chạy server](#4-chạy-server)
5. [Cấu trúc thư mục](#5-cấu-trúc-thư-mục)
6. [Database Schema](#6-database-schema-20-bảng)
7. [Tài khoản seed](#7-tài-khoản-seed)
8. [Luồng xác thực](#8-luồng-xác-thực-jwt--otp)
9. [Tổng quan API](#9-tổng-quan-api)
10. [API theo module](#10-api-theo-module)
11. [Vai trò & quyền](#11-vai-trò--quyền)
12. [Dữ liệu mẫu để test](#12-dữ-liệu-mẫu-để-test)
13. [Luồng nghiệp vụ mẫu](#13-luồng-nghiệp-vụ-mẫu)
14. [Lưu ý production](#14-lưu-ý-production)

---

## 1. Yêu cầu môi trường

| Tool | Version |
| ---- | ------- |
| Java | 21+ |
| Maven | 3.9+ (hoặc Maven Wrapper / IntelliJ) |
| MySQL | 8+ (dùng Docker — xem mục 2) |
| Docker | 4.x+ (khuyến nghị cho MySQL + phpMyAdmin) |
| Node (frontend) | 18+ |

> 👉 Xem hướng dẫn end-to-end từ A→Z (Docker + Backend + Frontend) tại **[README.md ở root](../README.md)**.

---

## 2. Khởi tạo database

### 2a. Docker Compose (khuyến nghị)

Đứng ở **thư mục root dự án** (nơi chứa `docker-compose.yml`):

```powershell
# Khởi động MySQL + phpMyAdmin
docker compose up -d

# Xem trạng thái (đợi STATUS = "healthy")
docker compose ps

# Xem log MySQL
docker compose logs -f mysql
```

`docker-compose.yml` sẽ:

- Pull `mysql:8.0` + `phpmyadmin:latest`
- Mount `server/db/schema.sql` vào `/docker-entrypoint-initdb.d/` → **tự động import schema + seed data lần đầu**
- Mount volume `vintravel_mysql_data` để data không mất khi restart
- Expose MySQL ở `localhost:3306` (user: `root` / pass: `root`)
- Expose phpMyAdmin ở http://localhost:8081

**Lệnh quản lý:**

```powershell
docker compose stop                # dừng (giữ data)
docker compose down                # dừng + xoá container (giữ data volume)
docker compose down -v             # dừng + xoá container + XOÁ SẠCH data
docker compose restart mysql       # restart chỉ MySQL
docker compose up -d --force-recreate mysql  # restart với config mới

# Backup
docker exec vintravel-mysql mysqldump -uroot -proot vintravel > backup.sql

# Restore
Get-Content backup.sql | docker exec -i vintravel-mysql mysql -uroot -proot vintravel
```

> File `server/db/schema.sql` chỉ chạy khi volume **trống** (lần đầu). Nếu đã chạy 1 lần mà muốn reset: `docker compose down -v` rồi `up -d`.

### 2b. Docker run nhanh

Nếu không muốn dùng `docker-compose.yml`, chạy 1 container đơn lẻ:

```bash
docker run --name vintravel-mysql \
  -e MYSQL_ROOT_PASSWORD=root \
  -e MYSQL_DATABASE=vintravel \
  -p 3306:3306 -d mysql:8
```

Sau đó import schema thủ công:

```bash
# Đợi ~15s để MySQL ready, rồi:
docker exec -i vintravel-mysql mysql -uroot -proot < server/db/schema.sql
```

### 2c. MySQL local đã cài sẵn

```bash
mysql -u root -p < db/schema.sql
```

---

> File `db/schema.sql` sẽ xóa DB `vintravel` (nếu có) rồi tạo lại kèm 24 bảng + seed data.
> Khi chạy lần đầu, **BẬT** `spring.jpa.hibernate.ddl-auto=update` để Hibernate tự map các cột nullable còn thiếu từ JPA entity. Sau khi ổn định hãy đổi sang `validate`.

---

## 3. Cấu hình

Mở `src/main/resources/application.yml` và chỉnh các biến:

```yaml
# Database
spring.datasource.url: jdbc:mysql://localhost:3306/vintravel?useSSL=false&serverTimezone=Asia/Ho_Chi_Minh&...
spring.datasource.username: root
spring.datasource.password: root

# JWT — đỔI trước khi lên production
jwt.access-secret:    CHANGE_ME_access_secret_min_32_chars_long
jwt.refresh-secret:   CHANGE_ME_refresh_secret_min_32_chars_long
jwt.access-expires:   900      # 15 phút (giây)
jwt.refresh-expires:  604800   # 7 ngày

# OTP — TTL tính theo giây
otp.ttl-seconds: 300

# CORS — danh sách origin FE được phép
cors.allowed-origins: http://localhost:5173
```

Có thể override qua biến môi trường khi deploy:

```bash
export SPRING_DATASOURCE_PASSWORD='mat-khau-that'
export JWT_ACCESS_SECRET='chuoi-ngau-nhien-32-ky-tu'
export CORS_ALLOWED_ORIGINS='https://vintravel.vn'
mvn spring-boot:run
```

---

## 4. Chạy server

```bash
cd server

# Cách 1: Maven Wrapper (đã kèm wrapper)
./mvnw spring-boot:run

# Cách 2: Maven cài sẵn
mvn spring-boot:run

# Cách 3: build JAR rồi chạy
mvn -DskipTests package
java -jar target/vintravel-server-1.0.0.jar

# Cách 4: Docker (sau khi MySQL container đã chạy)
docker build -t vintravel-server -f server/Dockerfile .
docker run --rm -p 4000:4000 \
  --network kltn_dat_binh_default \
  -e SPRING_DATASOURCE_URL="jdbc:mysql://vintravel-mysql:3306/vintravel?useSSL=false&serverTimezone=Asia/Ho_Chi_Minh&allowPublicKeyRetrieval=true&characterEncoding=utf8&useUnicode=true" \
  -e SPRING_DATASOURCE_PASSWORD=root \
  vintravel-server
```

Server lắng nghe tại: **http://localhost:4000/api**

| Endpoint | Mô tả |
| -------- | ----- |
| http://localhost:4000/api/docs | Swagger UI |
| http://localhost:4000/api/openapi | OpenAPI JSON spec |

---

## 5. Cấu trúc thư mục

```
server/src/main/java/com/vintravel/
├── VinTravelApplication.java        # @SpringBootApplication
├── common/                          # Hạ tầng dùng chung
│   ├── api/        (ApiError, ApiException, GlobalExceptionHandler)
│   ├── config/     (SecurityConfig — phân quyền admin/partner/user)
│   └── security/   (JwtService, JwtAuthFilter, AuthPrincipal, CurrentUser)
└── modules/
    ├── auth/              # đăng nhập, OTP, refresh, login-audit
    ├── users/             # User entity + admin CRUD + PartnerRegisterService
    ├── partners/          # Partner + admin duyệt + public register
    ├── catalog/           # Destination, ServiceEntity, HotelRoom, Banner, Voucher
    ├── bookings/          # Order, Payment, Refund
    ├── reviews/           # Review + Partner reply + rating auto-recalc
    ├── favorites/         # Favorite
    ├── notifications/     # Notification (cho user/partner/admin)
    ├── leads/             # CRM Lead cho partner
    ├── payouts/           # PayoutRequest (rút tiền)
    ├── audit/             # AuditLog
    ├── emailtemplates/    # EmailTemplate
    ├── guides/            # TravelGuide, GuideCategory, PopularTag
    ├── support/           # SupportTicket, SupportMessage
    ├── settings/          # SiteSetting (JSON blob theo section)
    └── admin/             # AdminDashboardService (thống kê tổng quan)
```

---

## 6. Database Schema (20 bảng)

Xem đầy đủ tại `db/schema.sql`. Phân nhóm:

| Nhóm | Bảng |
| ---- | ---- |
| **Auth/Identity** | `users`, `refresh_tokens`, `login_audits`, `email_templates` |
| **Catalog (public)** | `destinations`, `services`, `hotel_rooms`, `banners`, `vouchers`, `travel_guides`, `guide_categories`, `popular_tags`, `site_settings` |
| **Booking** | `orders`, `payments`, `refunds` |
| **Engagement** | `reviews`, `favorites`, `notifications` |
| **Partner** | `partners`, `leads`, `payout_requests` |
| **Admin/Support** | `audit_logs`, `support_tickets`, `support_messages` |

### Lưu ý về kiểu dữ liệu

- Mọi bảng nghiệp vụ có **`public_id`** (UUID) để không lộ ID nội bộ ra client.
- `price`, `total_price`, `amount` dùng **BIGINT** (VNĐ) thay vì DECIMAL để tránh lỗi làm tròn.
- `rating` dùng **DECIMAL(2,1)** (0.0 → 5.0).
- `images_json` / `amenities_json` / `tags_json` / `sections_json` lưu **chuỗi JSON** (ứng dụng tự `ObjectMapper` parse).
- `status`, `role`, `type` dùng **ENUM**.

---

## 7. Tài khoản seed

Mật khẩu mặc định: **`123456`** (BCrypt trong DB).

| Role | Email | Phone |
| ---- | ---- | ---- |
| user | `user@test.com` | `+84901234567` |
| admin | `admin@test.com` | `+84900000001` |
| partner | `partner@test.com` | `+84900000002` |

---

## 8. Luồng xác thực (JWT + OTP)

### 8.1 Đăng nhập email/phone + password

```http
POST /api/auth/login
Content-Type: application/json

{ "identifier": "admin@test.com", "password": "123456" }
```

Response:

```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "eyJhbGciOi...",
  "expiresIn": 900,
  "refreshExpiresIn": 604800,
  "user": {
    "publicId": "8a2...-...",
    "fullName": "Admin Demo",
    "email": "admin@test.com",
    "phone": "+84900000001",
    "avatarUrl": null,
    "role": "admin"
  }
}
```

### 8.2 Gọi API có bảo vệ

```http
GET /api/admin/users
Authorization: Bearer eyJhbGciOi...
```

### 8.3 Refresh access token

```http
POST /api/auth/refresh
Content-Type: application/json

{ "refreshToken": "eyJhbGciOi..." }
```

### 8.4 OTP (SĐT)

```http
POST /api/auth/otp/request       { "phone": "+84901234567" }
POST /api/auth/otp/login         { "phone": "+84901234567", "otp": "123456" }
```

> Trong môi trường dev, OTP sẽ in ra console server (`[DEV OTP] phone=... code=123456`).
> Production cần tích hợp Twilio / Viettel SMS / ESMS.

### 8.5 Quên/đổi mật khẩu

```http
POST /api/auth/password/forgot   { "identifier": "user@test.com" }
POST /api/auth/password/reset    { "identifier": "...", "otp": "...", "newPassword": "..." }
POST /api/auth/password/change   (Bearer)  { "currentPassword": "...", "newPassword": "..." }
```

### 8.6 Đăng xuất

```http
POST /api/auth/logout            { "refreshToken": "eyJhbGciOi..." }
```

Server sẽ đánh dấu `revoked_at` của refresh token trong bảng `refresh_tokens` → token không dùng lại được.

### 8.7 Đăng ký đối tác (Partner)

```http
POST /api/partners/register
Content-Type: application/json

{
  "companyName": "Cty ABC",
  "taxCode": "0312345678",
  "category": "hotel",
  "address": "...",
  "city": "Đà Lạt",
  "website": "https://abc.vn",
  "businessLicenseUrl": "https://...",
  "representativeName": "Nguyễn Văn A",
  "representativePhone": "+84912345678",
  "representativeEmail": "rep@abc.vn",
  "email": "abc@partner.vn",
  "phone": "+84912345678",
  "password": "123456"
}
```

> Server tự tạo `User` (role=`partner`) + `Partner` (status=`pending`). Admin duyệt qua `/api/admin/partners/{publicId}/approve`.

---

## 9. Tổng quan API

Base URL: `http://localhost:4000/api`

Tất cả response trả về cùng format lỗi:

```json
{ "code": "INVALID_CREDENTIALS", "message": "Email/SĐT hoặc mật khẩu không đúng" }
```

| HTTP | Code | Nghĩa |
| ---- | ---- | ----- |
| 400 | `VALIDATION_ERROR` / `INVALID_*` | Body không hợp lệ |
| 401 | `UNAUTHENTICATED` / `INVALID_TOKEN` | Thiếu/hết hạn Bearer |
| 403 | `FORBIDDEN` / `ACCOUNT_DISABLED` | Không đủ quyền |
| 404 | `*_NOT_FOUND` | Không tìm thấy |
| 409 | `*_EXISTS` / `SLUG_EXISTS` | Xung đột unique |

---

## 10. API theo module

Dấu 🔓 = public, 🔐 = cần Bearer, 👑 = admin, 🤝 = partner, 👤 = user.

### Auth
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| POST | `/auth/register` | 🔓 | Đăng ký |
| POST | `/auth/login` | 🔓 | Đăng nhập email/phone + password |
| POST | `/auth/otp/request` | 🔓 | Yêu cầu OTP |
| POST | `/auth/otp/login` | 🔓 | Đăng nhập OTP |
| POST | `/auth/password/forgot` | 🔓 | Gửi OTP reset |
| POST | `/auth/password/reset` | 🔓 | Reset bằng OTP |
| POST | `/auth/password/change` | 🔐 | Đổi mật khẩu |
| POST | `/auth/refresh` | 🔓 | Làm mới access |
| POST | `/auth/logout` | 🔓 | Thu hồi refresh |
| GET | `/auth/me` | 🔐 | Thông tin user hiện tại |

### Destinations (điểm đến)
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/destinations` | 🔓 | Danh sách active |
| GET | `/destinations/{publicId}` | 🔓 | Chi tiết |
| GET | `/admin/destinations` | 👑 | Tất cả |
| POST/PUT/DELETE | `/admin/destinations[/...]` | 👑 | CRUD |

### Services (Hotel / Tour / Activity / Combo / Flight / Train / Bus)
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/services?type=hotel&q=da+lat&destinationId=1&page=0&size=20` | 🔓 | Tìm kiếm + phân trang |
| GET | `/services/featured` | 🔓 | 10 nổi bật |
| GET | `/services/{publicId}` | 🔓 | Chi tiết |
| GET | `/partner/services` | 🤝 | Dịch vụ của tôi |
| POST | `/partner/services` | 🤝 | Tạo (status=`pending`) |
| PUT/DELETE | `/partner/services/{publicId}` | 🤝 | Sửa/Xóa |
| GET | `/admin/services?status=pending` | 👑 | Lọc theo status |
| GET | `/admin/services/pending` | 👑 | Danh sách chờ duyệt |
| POST | `/admin/services/{publicId}/approve` | 👑 | Duyệt |
| POST | `/admin/services/{publicId}/reject` | 👑 | Từ chối (body: `{reason}`) |
| PUT/DELETE | `/admin/services/{publicId}` | 👑 | Sửa/Xóa |

### Hotel Rooms (chỉ dành cho khách sạn)
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/services/{publicId}/rooms` | 🔓 | Phòng của khách sạn |
| GET | `/partner/services/{serviceId}/rooms` | 🤝 | Danh sách |
| POST | `/partner/services/{serviceId}/rooms` | 🤝 | Tạo |
| PUT/DELETE | `/partner/rooms/{roomId}` | 🤝 | Sửa/Xóa |

### Banners
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/banners` | 🔓 | Banner đang active |
| GET/POST/PUT/DELETE | `/admin/banners[...]` | 👑 | CRUD |

### Vouchers
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/vouchers/check?code=SUMMER25` | 🔓 | Kiểm tra còn dùng được |
| GET/POST/PUT/DELETE | `/admin/vouchers[...]` | 👑 | CRUD |

### Orders (đặt dịch vụ)
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| POST | `/orders` | 👤 | Tạo đơn |
| GET | `/orders/me` | 👤 | Đơn của tôi |
| GET | `/orders/{publicId}` | 👤/🤝 | Chi tiết (chủ đơn hoặc đối tác) |
| POST | `/orders/{publicId}/cancel` | 👤 | Hủy (body: `{reason}`) |
| GET | `/partner/orders` | 🤝 | Đơn của đối tác |
| POST | `/partner/orders/{publicId}/confirm` | 🤝 | Xác nhận |
| POST | `/partner/orders/{publicId}/complete` | 🤝 | Hoàn tất |
| GET | `/admin/orders` | 👑 | Tất cả |
| PUT/DELETE | `/admin/orders/{publicId}` | 👑 | Sửa/Xóa |

Body tạo đơn:

```json
{
  "servicePublicId": "uuid-cua-service",
  "roomId": 12,
  "voucherCode": "SUMMER25",
  "guestsCount": 2,
  "quantity": 1,
  "serviceDate": "2026-09-15",
  "checkIn":  "2026-09-15",
  "checkOut": "2026-09-17",
  "guestName": "Nguyen Van A",
  "guestEmail": "a@mail.com",
  "guestPhone": "+84912345678",
  "paymentMethod": "qr"
}
```

> Nếu `roomId` được truyền thì giá phòng sẽ thay cho giá dịch vụ. Voucher chỉ áp được khi còn lượt, còn hạn và đạt `minOrderValue`. Trạng thái khởi tạo: `pending` + `paymentStatus=pending`. Sau khi `/payments/mock-success` thì đơn → `confirmed` + `paid`.

### Payments
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| POST | `/payments/initiate` | 👤 | Sinh transactionId + QR |
| POST | `/payments/mock-success` | 👤 | Đánh dấu đã thanh toán (dev) |
| GET | `/payments/{transactionId}` | 👤 | Trạng thái |
| GET | `/payments/by-order/{orderPublicId}` | 👤 | Lịch sử theo đơn |

Body initiate:

```json
{ "orderPublicId": "uuid", "method": "qr" }
```

> `method`: `qr` (sinh QR placeholder), `bank_transfer`, `vnpay`, `momo` (sau khi tích hợp cổng thanh toán thật).

### Refunds
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| POST | `/refunds` | 👤 | Yêu cầu hoàn tiền |
| GET | `/refunds/me` | 👤 | Lịch sử của tôi |
| GET | `/admin/refunds` | 👑 | Tất cả |
| PUT | `/admin/refunds/{publicId}` | 👑 | body `{status, adminNote}` (status ∈ pending/approved/rejected/completed). Approve/completed sẽ cascade `order.payment_status = refunded`. |

### Reviews
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/services/{publicId}/reviews` | 🔓 | Review đã duyệt |
| POST | `/reviews` | 👤 | Tạo (tự động cộng dồn rating) |
| GET | `/admin/reviews` | 👑 | Tất cả |
| PUT | `/admin/reviews/{publicId}/status` | 👑 | body `{status}` |
| DELETE | `/admin/reviews/{publicId}` | 👑 | Xóa |
| GET | `/partner/reviews` | 🤝 | Review về dịch vụ của tôi |
| POST | `/partner/reviews/{publicId}/reply` | 🤝 | body `{reply}` |
| DELETE | `/partner/reviews/{publicId}/reply` | 🤝 | Xóa reply |

### Favorites
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/favorites/me` | 👤 | Service đã lưu |
| POST | `/favorites/{servicePublicId}` | 👤 | Thêm |
| DELETE | `/favorites/{servicePublicId}` | 👤 | Bỏ |

### Notifications
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/notifications/me` | 👤 | 50 thông báo mới nhất |
| GET | `/notifications/me/unread-count` | 👤 | Đếm chưa đọc |
| POST | `/notifications/{id}/read` | 👤 | Đánh dấu đã đọc |

> Hiện tại notification tự sinh khi có đơn mới (`OrderService.notifyPartner`).

### Partners
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| POST | `/partners/register` | 🔓 | Đăng ký đối tác |
| GET | `/partner/me` | 🤝 | Hồ sơ đối tác hiện tại |
| PUT | `/partner/me` | 🤝 | Cập nhật |
| GET | `/admin/partners?status=pending` | 👑 | Lọc theo status/category |
| GET | `/admin/partners/{publicId}` | 👑 | Chi tiết |
| POST | `/admin/partners/{publicId}/approve` | 👑 | Duyệt |
| POST | `/admin/partners/{publicId}/reject` | 👑 | body `{reason}` |
| POST | `/admin/partners/{publicId}/suspend` | 👑 | Tạm khóa |
| PUT | `/admin/partners/{publicId}` | 👑 | Sửa |
| DELETE | `/admin/partners/{publicId}` | 👑 | Xóa |

### Leads (CRM đối tác)
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/partner/leads` | 🤝 | Lead của tôi |
| POST | `/partner/leads` | 🤝 | Tạo |
| PUT | `/partner/leads/{publicId}` | 🤝 | Sửa |
| POST | `/partner/leads/{publicId}/notes` | 🤝 | body `{text}` — ghi chú + tăng interactions |
| DELETE | `/partner/leads/{publicId}` | 🤝 | Xóa |
| GET | `/admin/leads` | 👑 | Tất cả |

### Payouts (rút tiền)
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/partner/payouts` | 🤝 | Danh sách yêu cầu |
| GET | `/partner/payouts/balance` | 🤝 | `{availableBalance, totalWithdrawn, pending, processing, totalRevenue}` |
| POST | `/partner/payouts` | 🤝 | Tạo yêu cầu rút |
| GET | `/admin/payouts?status=pending` | 👑 | Lọc theo status |
| PUT | `/admin/payouts/{publicId}` | 👑 | body `{status, adminNote, transactionId}` |

### Users (admin)
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/admin/users?role=user&status=active&q=binh` | 👑 | Lọc + tìm kiếm |
| GET | `/admin/users/{publicId}` | 👑 | Chi tiết |
| POST | `/admin/users` | 👑 | Tạo |
| PUT | `/admin/users/{publicId}` | 👑 | Sửa |
| POST | `/admin/users/{publicId}/status` | 👑 | body `{status}` |
| DELETE | `/admin/users/{publicId}` | 👑 | Xóa |

### Audit logs
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/admin/audit-logs?action=refund&actorId=1&page=0&size=50` | 👑 | Có phân trang |
| GET | `/admin/audit-logs/{id}` | 👑 | Chi tiết |

### Email templates
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/admin/email-templates` | 👑 | Danh sách |
| GET | `/admin/email-templates/{code}` | 👑 | Theo code |
| POST | `/admin/email-templates` | 👑 | Tạo / upsert theo code |
| DELETE | `/admin/email-templates/{code}` | 👑 | Xóa |

### Travel guides
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/guides?categoryId=1&q=da+lat&page=0&size=12` | 🔓 | Phân trang |
| GET | `/guides/{slug}` | 🔓 | Theo slug hoặc publicId |
| GET | `/guide-categories` | 🔓 | Danh mục |
| GET | `/popular-tags` | 🔓 | Tag phổ biến |
| GET/POST/PUT/DELETE | `/admin/guides[...]` | 👑 | CRUD |
| GET/POST/PUT/DELETE | `/admin/guide-categories[...]` | 👑 | CRUD |
| PUT | `/admin/popular-tags` | 👑 | Body: mảng tag mới (replace-all) |

### Support tickets
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| POST | `/support/tickets` | 🔓 | Tạo ticket (kèm message đầu) |
| GET | `/support/tickets/me` | 👤 | Ticket của tôi |
| GET | `/support/tickets/{publicId}` | 👤 | Chi tiết |
| POST | `/support/tickets/{publicId}/reply` | 👤 | body `{body}` |
| GET | `/admin/support/tickets` | 👑 | Tất cả |
| POST | `/admin/support/tickets/{publicId}/reply` | 👑 | body `{body}` |
| PUT | `/admin/support/tickets/{publicId}/status` | 👑 | body `{status}` |

### Site settings (cấu hình hiển thị FE)
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/settings` | 🔓 | Chỉ trả `general`, `hero`, `payment` |
| GET | `/admin/settings` | 👑 | Toàn bộ section |
| GET | `/admin/settings/{section}` | 👑 | Một section |
| PUT | `/admin/settings` | 👑 | Body: `{section1: {...}, section2: {...}}` |

### Dashboard
| Method | Path | Auth | Mô tả |
| ------ | ---- | ---- | ----- |
| GET | `/admin/dashboard?period=month` | 👑 | Thống kê users/partners/orders/revenue/services |
| GET | `/partner/dashboard` | 🤝 | Dùng tạm dashboard admin (TODO: viết riêng cho partner) |

---

## 11. Vai trò & quyền

`SecurityConfig` đang cấu hình:

| Pattern | Yêu cầu |
| ------- | ------- |
| `/auth/**` | public |
| `GET /destinations`, `/services`, `/banners`, `/guides`, `/settings` … | public |
| `POST /partners/register`, `POST /support/tickets` | public |
| `/admin/**` | `ROLE_ADMIN` |
| `/partner/**` | `ROLE_PARTNER` hoặc `ROLE_ADMIN` |
| Còn lại | đã đăng nhập (bất kỳ role nào) |

JWT claim `role` được set khi login (`user` | `admin` | `partner`).
Spring Security sẽ tự map thành `ROLE_USER`, `ROLE_ADMIN`, `ROLE_PARTNER`.
Có thể dùng annotation `@PreAuthorize("hasRole('ADMIN')")` trên controller nếu muốn giới hạn chi tiết hơn.

---

## 12. Dữ liệu mẫu để test

Sau khi import `db/schema.sql`, server có sẵn:

- **users**: 1 admin (`admin@test.com`), 1 user (`user@test.com`), 1 partner user (`partner@test.com`)
- **partners**: 1 partner (`VinTravel Demo`) đang `approved`
- **destinations**: Hà Nội, Hồ Chí Minh, Đà Nạ̃t, Phú Quốc, Nha Trang, Đà Nẵng
- **services**: 6 dịch vụ (khách sạn + tour) đang `active`, 1 dịch vụ đang `pending` để test duyệt
- **hotel_rooms**: 2 phòng cho khách sạn Vinpearl
- **banners**: 3 banner
- **vouchers**: `WELCOME10` (-10% đơn từ 500k), `SUMMER25` (-25% đơn từ 1tr, max 500k)
- **guides**: 3 bài viết (kinh nghiệm du lịch), 6 danh mục, 10 tag
- **popular_tags**: 8 tag
- **site_settings**: `general`, `hero`, `payment`

Đăng nhập nhanh để test:

```bash
# Admin
curl -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"admin@test.com","password":"123456"}'

# User
curl -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"user@test.com","password":"123456"}'

# Partner
curl -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"partner@test.com","password":"123456"}'
```

---

## 13. Luồng nghiệp vụ mẫu

### 13.1 Khách đặt tour

```
[user@test.com] POST /orders → order.pending, paymentStatus=pending
              ↓
[user]        POST /payments/initiate {orderPublicId, method:"qr"}
              ↓
[user]        POST /payments/mock-success {transactionId} → order.confirmed, paymentStatus=paid
              ↓
[partner]     POST /partner/orders/{id}/confirm (optional)
              ↓
[partner]     POST /partner/orders/{id}/complete → order.completed
```

### 13.2 Hủy + hoàn tiền

```
[user]        POST /orders/{id}/cancel {reason}
              ↓
[user]        POST /refunds {orderPublicId, reason}
              ↓
[admin]       PUT /admin/refunds/{refundId} {status:"approved"}
              → cascade order.paymentStatus=refunded
```

### 13.3 Đối tác tạo dịch vụ mới

```
[partner]     POST /partner/services {...} → status="pending"
              ↓
[admin]       GET  /admin/services?status=pending
[admin]       POST /admin/services/{id}/approve (hoặc /reject {reason})
              → status="active" → public có thể thấy qua GET /services
```

### 13.4 Đăng ký + duyệt đối tác mới

```
[guest]       POST /partners/register {...} → partner.status="pending"
              ↓
[admin]       GET  /admin/partners?status=pending
[admin]       POST /admin/partners/{id}/approve
              → partner.status="approved", approved_at, approved_by
              → user.role="partner" đã set sẵn khi đăng ký, có thể login ngay
```

### 13.5 Đánh giá dịch vụ

```
[user]        POST /reviews {servicePublicId, rating, comment}
              → service.rating/reviewCount tự động cập nhật
[partner]     POST /partner/reviews/{id}/reply {reply}
```

---

## 14. Lưu ý production

1. **Đổi JWT secret** — dùng `openssl rand -base64 48` để sinh chuỗi mới, set qua biến môi trường.
2. **Đổi `spring.jpa.hibernate.ddl-auto`** thành `validate` sau khi schema ổn định.
3. **Tích hợp SMS gateway** thật cho OTP (Twilio, ESMS, Viettel SMS). Hiện tại OTP chỉ in ra log.
4. **Tích hợp cổng thanh toán** thật (VNPay, MoMo, ZaloPay). Hiện `/payments/mock-success` chỉ đánh dấu đã trả tiền.
5. **Bật HTTPS** + set `cookie.secure=true` nếu frontend dùng cookie thay Bearer.
6. **CORS**: thay `http://localhost:5173` bằng domain frontend thật (không dùng `*`).
7. **Logging**: chuyển `logging.level.com.vintravel` sang `INFO`, bật rotating file appender.
8. **Rate limiting**: dùng Spring Cloud Gateway hoặc Bucket4j trước các endpoint `/auth/**` để chống brute-force OTP.
9. **Backup DB** + bật slow query log.
11. **Phân quyền chi tiết hơn** bằng `@PreAuthorize("hasRole('PARTNER') and #userId == authentication.principal.userId")` ở các endpoint cần ràng buộc tài nguyên theo chủ sở hữu (đã làm trong các service nhưng có thể thắt chặt thêm).

---

## Phụ lục — Cấu trúc JSON quan trọng

### `services.images_json`
Mảng URL, ví dụ:

```json
["https://cdn.vintravel.vn/hotel/1.jpg", "https://cdn.vintravel.vn/hotel/2.jpg"]
```

Khi đẩy lên từ FE, controller sẽ tự wrap lại nếu gửi string đơn.

### `services.tags_json`
```json
["biển", "resort", "5 sao"]
```

### `travel_guides.sections_json`
```json
[
  { "type": "text", "content": "Đà Lạt mùa này rất đẹp..." },
  { "type": "image", "url": "https://...", "caption": "Hồ Xuân Hương" },
  { "type": "tip",   "title": "Mẹo", "content": "Mang áo ấm..." }
]
```

### `site_settings.{section}.data_json`
```json
{
  "general": { "siteName": "VinTravel", "hotline": "1900-6868", "email": "support@vintravel.vn" },
  "hero":    { "title": "Khám phá Việt Nam", "subtitle": "Hơn 10,000 dịch vụ", "background": "..." },
  "payment": { "methods": ["qr","bank_transfer","vnpay","momo"] }
}
```

---

## License
MIT © 2026 VinTravel Team