# VinTravel — Hệ thống đặt Tour / Khách sạn / Vận chuyển / Hoạt động

KLTN cuối kỳ — Backend **Spring Boot 3 + MySQL 8** + Frontend **React + Vite + Redux Toolkit**.

> Hỗ trợ 3 giao diện: **Public** (khách), **Partner** (đối tác), **Admin** (quản trị).

---

## Mục lục

1. [Yêu cầu môi trường](#1-yêu-cầu-môi-trường)
2. [Khởi động Database bằng Docker](#2-khởi-động-database-bằng-docker)
3. [Cấu hình Frontend](#3-cấu-hình-frontend)
4. [Chạy Backend (Spring Boot)](#4-chạy-backend-spring-boot)
5. [Chạy Frontend (React)](#5-chạy-frontend-react)
6. [Truy cập nhanh](#6-truy-cập-nhanh)
7. [Tài khoản seed](#7-tài-khoản-seed)
8. [Quy trình test end-to-end](#8-quy-trình-test-end-to-end)
9. [Các lệnh Docker hay dùng](#9-các-lệnh-docker-hay-dùng)
10. [Xử lý sự cố](#10-xử-lý-sự-cố)
11. [Tài liệu chi tiết](#11-tài-liệu-chi-tiết)

---

## 1. Yêu cầu môi trường

| Tool | Version | Ghi chú |
| --- | --- | --- |
| Docker Desktop | 4.x+ | Bắt buộc cho MySQL container |
| Java JDK | 21+ | Backend Spring Boot |
| Maven | 3.9+ | Hoặc dùng Maven Wrapper / IntelliJ IDEA |
| Node.js | 18+ | Frontend Vite |
| MySQL Client | tuỳ chọn | Nếu muốn xem DB ngoài phpMyAdmin |

Kiểm tra nhanh:

```powershell
docker --version
java -version
mvn -v
node -v
npm -v
```

---

## 2. Khởi động Database bằng Docker

File `docker-compose.yml` ở root đã định nghĩa sẵn 2 service:

| Service | Image | Port | Mô tả |
| --- | --- | --- | --- |
| `mysql` | `mysql:8.0` | `3306` | Database chính, tự import `server/db/schema.sql` khi khởi động lần đầu |
| `phpmyadmin` | `phpmyadmin:latest` | `8081` | Giao diện web quản lý DB (tuỳ chọn, tiện debug) |

### Bước 2.1 — Khởi động MySQL

```powershell
# Ở thư mục root dự án (có chứa docker-compose.yml)
cd 'C:\Users\Binh\Documents\GitHub\KLTN_DAT_BINH'

# Chạy nền (detach mode)
docker compose up -d
```

Lần đầu chạy sẽ tải image MySQL (~140MB) + phpMyAdmin (~200MB) → mất khoảng 2-5 phút tuỳ mạng.

### Bước 2.2 — Đợi MySQL ready

```powershell
# Xem trạng thái (status "healthy" = OK)
docker compose ps

# Hoặc xem log real-time (Ctrl+C để thoát)
docker compose logs -f mysql
```

Khi log hiện dòng `mysqld: ready for connections` → MySQL đã sẵn sàng.

### Bước 2.3 — Kiểm tra schema đã import

```powershell
docker exec vintravel-mysql mysql -uroot -proot -e "USE vintravel; SHOW TABLES; SELECT COUNT(*) AS users_count FROM users;"
```

Kết quả mong đợi: **24 bảng** + **4 users** seed.

### Bước 2.4 — Mở phpMyAdmin (tuỳ chọn)

Truy cập http://localhost:8081

- Server: `host.docker.internal`
- User: `root`
- Password: `root`

> ⚠️ **Lưu ý quan trọng — trùng port 3306:**
>
> Nếu máy bạn đã có **MySQL/MariaDB cài sẵn** (chạy nền Windows) thì cả 2 sẽ cùng chiếm port `3306`.
> Docker MySQL và MySQL local là 2 database **hoàn toàn khác nhau** — dữ liệu đăng ký user sẽ rơi vào DB nào
> tuỳ service nào "thắng" port trước. Nếu mở phpMyAdmin không thấy user vừa đăng ký, làm theo bước dưới.
>
> **Cách A — Trỏ phpMyAdmin sang MySQL local đang chạy:**
> phpMyAdmin có `PMA_ARBITRARY: 1`, khi đăng nhập đổi **Server** thành:
> ```
> host.docker.internal
> ```
> rồi nhập `root` / `root` → sẽ thấy data của MySQL local (nơi Spring Boot đang ghi).
>
> **Cách B — Dừng MySQL local, chỉ dùng Docker MySQL:**
> ```powershell
> net stop MySQL80          # hoặc MySQL57 / MariaDB tuỳ version
> docker compose restart mysql
> ```
> Mở lại http://localhost:8081 với server `mysql` → sẽ thấy đúng data app ghi vào.
>
> Xem chi tiết cách xác định DB nào đang chạy ở [mục 10 — Xử lý sự cố](#10-xử-lý-sự-cố).

---

## 3. Cấu hình Frontend

Tạo file `.env` ở root (đã có sẵn, nếu chưa thì copy từ `.env.example`):

```env
VITE_API_URL=http://localhost:4000/api
VITE_USE_MOCK=false
```

| Biến | Mô tả |
| --- | --- |
| `VITE_API_URL` | Base URL của backend Spring Boot |
| `VITE_USE_MOCK` | `false` = gọi backend thật, `true` = dùng mock localStorage (khi backend chưa sẵn sàng) |

---

## 4. Chạy Backend (Spring Boot)

### Bước 4.1 — Cài dependencies

```powershell
cd 'C:\Users\Binh\Documents\GitHub\KLTN_DAT_BINH\server'

# Nếu đã có Maven cài sẵn:
mvn clean install -DskipTests

# Hoặc dùng Maven Wrapper (nếu có):
# .\mvnw.cmd clean install -DskipTests

# Hoặc mở project trong IntelliJ IDEA → đợi Maven sync → chạy từ IDE
```

### Bước 4.2 — Kiểm tra `application.yml`

Mở `server/src/main/resources/application.yml` — đảm bảo đoạn MySQL đúng với Docker:

```yaml
spring.datasource.url: jdbc:mysql://localhost:3306/vintravel?useSSL=false&serverTimezone=Asia/Ho_Chi_Minh&allowPublicKeyRetrieval=true&characterEncoding=utf8&useUnicode=true
spring.datasource.username: root
spring.datasource.password: root
```

### Bước 4.3 — Chạy server

```powershell
# Cách A: Maven CLI
mvn spring-boot:run

# Cách B: Maven Wrapper (nếu có wrapper jar)
.\mvnw.cmd spring-boot:run

# Cách C: Build JAR rồi chạy
mvn -DskipTests package
java -jar target\vintravel-server-1.0.0.jar
```

### Bước 4.4 — Đợi server ready

Log sẽ hiện dòng:
```
Started VinTravelApplication in X.XXX seconds
Tomcat started on port 4000 (http)
```

Test nhanh:

```powershell
curl http://localhost:4000/api/destinations
curl http://localhost:4000/api/services/featured
```

---

## 5. Chạy Frontend (React)

### Bước 5.1 — Cài dependencies

```powershell
cd 'C:\Users\Binh\Documents\GitHub\KLTN_DAT_BINH'
npm install
```

### Bước 5.2 — Chạy dev server

```powershell
npm run dev
```

Mặc định Vite mở tại http://localhost:5173

### Bước 5.3 — Build production (tuỳ chọn)

```powershell
npm run build      # output vào thư mục dist/
npm run preview    # preview bản build
```

---

## 6. Truy cập nhanh

| Service | URL | Tài khoản |
| --- | --- | --- |
| **Frontend (giao diện chính)** | http://localhost:5173 | Xem bảng bên dưới |
| Backend API | http://localhost:4000/api | — |
| Swagger UI (test API) | http://localhost:4000/api/docs | — |
| OpenAPI JSON | http://localhost:4000/api/openapi | — |
| phpMyAdmin | http://localhost:8081 | `root` / `root` |
| MySQL (CLI/port) | `localhost:3306` | `root` / `root` |

---

## 7. Tài khoản seed

Mật khẩu chung: **`123456`** (BCrypt trong DB)

| Role | Email | Sau khi login → |
| --- | --- | --- |
| 👑 Admin | `admin@test.com` | Redirect `/admin` |
| 👤 User | `user@test.com` | Redirect `/` (trang chủ) |
| 🤝 Partner | `partner@test.com` | Redirect `/partner` |

---

## 8. Quy trình test end-to-end

```
1. Mở http://localhost:5173

2. Đăng nhập admin:
   → admin@test.com / 123456
   → vào /admin, kiểm tra Dashboard

3. Duyệt Partner pending:
   → /admin/partners?status=pending
   → Approve một partner mới (hoặc dùng partner@test.com đã approved sẵn)

4. Đăng xuất, đăng nhập partner@test.com:
   → /partner
   → Tạo một Service mới (status sẽ là "pending")

5. Đăng xuất, đăng nhập lại admin:
   → /admin/services?status=pending
   → Approve dịch vụ vừa tạo

6. Đăng xuất, đăng nhập user@test.com:
   → Tìm kiếm dịch vụ vừa duyệt
   → Đặt đơn → thanh toán mock → xem /orders/me
```

---

## 9. Các lệnh Docker hay dùng

```powershell
# Xem containers đang chạy
docker compose ps

# Xem log
docker compose logs -f                  # tất cả service
docker compose logs -f mysql            # chỉ MySQL
docker compose logs --tail=100 mysql    # 100 dòng cuối

# Dừng (giữ nguyên data)
docker compose stop

# Dừng + xoá containers (giữ nguyên volume data)
docker compose down

# Dừng + xoá containers + XOÁ SẠCH data
docker compose down -v

# Restart 1 service
docker compose restart mysql

# Chạy lại với image mới (sau khi sửa config)
docker compose up -d --force-recreate mysql

# Vào shell trong container MySQL
docker exec -it vintravel-mysql bash

# Backup database
docker exec vintravel-mysql mysqldump -uroot -proot vintravel > backup_$(Get-Date -Format 'yyyyMMdd_HHmm').sql

# Restore database
Get-Content backup_20260831_0200.sql | docker exec -i vintravel-mysql mysql -uroot -proot vintravel
```

---

## 10. Xử lý sự cố

### Lỗi `port 3306 already in use`

MySQL local đang chạy chiếm cổng 3306. Có 2 cách:

**Cách A:** Dừng MySQL local

```powershell
# Nếu dùng MySQL cài local trên Windows:
net stop MySQL80    # hoặc MySQL, MySQL57 tuỳ version

# Hoặc mở services.msc → tìm MySQL → Stop
```

**Cách B:** Đổi port trong `docker-compose.yml`:

```yaml
ports:
  - "3307:3306"   # đổi host port thành 3307
```

→ Nhớ đổi luôn `spring.datasource.url` trong `application.yml`:

```yaml
spring.datasource.url: jdbc:mysql://localhost:3307/vintravel?...
```

### Đăng ký user mới nhưng không thấy trong phpMyAdmin

Triệu chứng: đăng ký thành công trên web, nhưng mở phpMyAdmin http://localhost:8081 (server `mysql`) chỉ thấy 4 user seed cũ.

Nguyên nhân: máy có **2 database cùng port 3306** — MySQL local (Windows service `mysqld.exe`) và Docker MySQL (`vintravel-mysql`). Spring Boot kết nối vào DB nào thì user mới sẽ rơi vào DB đó.

**Cách kiểm tra nhanh DB nào đang được Spring Boot dùng:**

```powershell
netstat -ano | Select-String ":3306"
# → PID là số nhỏ (vài nghìn) thường là mysqld.exe (local)
# → PID là số lớn (>10000) thường là Docker
```

Hoặc xem log Spring Boot lúc khởi động — dòng `HikariPool-1 - Start completed` sẽ liệt kê URL đang kết nối.

**Cách xem đúng DB:**

- Nếu data nằm ở **MySQL local**: mở phpMyAdmin → đổi Server thành `host.docker.internal` → login `root`/`root` → mở database `vintravel` → bảng `users`.
- Nếu data nằm ở **Docker MySQL** (đúng theo docker-compose): http://localhost:8081 server `mysql` → `vintravel` → `users`.

**Cách fix triệt để** (khuyến nghị): tắt MySQL local để tránh xung đột:

```powershell
# Xem service MySQL local đang chạy
Get-Service | Where-Object { $_.Name -match 'MySQL|MariaDB' }
# Stop (lấy tên service từ câu lệnh trên)
net stop MySQL80          # hoặc MariaDB
```

Sau đó restart Docker MySQL: `docker compose restart mysql`. Từ giờ chỉ còn 1 DB duy nhất, phpMyAdmin luôn thấy đúng data.

### Lỗi `Access denied for user 'root'@'...'`

Container MySQL lần đầu khởi động chưa xong việc set password. Đợi thêm 10-30 giây rồi thử lại. Hoặc:

```powershell
docker compose restart mysql
```

### Lỗi `Communications link failure` từ Spring Boot

- Kiểm tra container MySQL đang chạy: `docker compose ps` (status = healthy)
- Đảm bảo `spring.datasource.url` đúng host (`localhost:3306`)
- Đảm bảo đã chờ MySQL ready (~15-30s sau khi `up -d`)

### Frontend không gọi được backend

- Mở DevTools → Network → xem request URL có đúng `http://localhost:4000/api/...`
- Kiểm tra backend log có dòng CORS reject
- Kiểm tra `VITE_API_URL` trong `.env` (sau khi sửa `.env` phải **restart** Vite)

### Quên reset DB sau khi sửa schema

```powershell
docker compose down -v    # XOÁ data
docker compose up -d      # Import lại schema.sql
```

### Schema không tự import lần đầu

MySQL chỉ chạy file trong `/docker-entrypoint-initdb.d` khi **volume data trống**. Nếu đã chạy 1 lần rồi mà schema lỗi:

```powershell
docker compose down -v    # xoá volume
docker compose up -d
```

---

## 11. Ứng dụng mobile (Expo / React Native)

Ứng dụng mobile dùng chung tài khoản, dữ liệu dịch vụ, voucher và đơn đặt chỗ với website.

```powershell
cd mobile
Copy-Item .env.example .env
npm install
npx expo start
```

- Android Emulator: đặt `EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api`.
- Điện thoại thật: thay bằng IP LAN của máy chạy backend, ví dụ `http://192.168.1.167:4000/api`.
- Kiểm tra bản Android production: `npx expo export --platform android`.
- Xem thử trên trình duyệt: `npx expo start --web --port 8082`.

Chi tiết tính năng và cấu hình nằm tại [`mobile/README.md`](./mobile/README.md).

---

## 12. Tài liệu chi tiết

| Tài liệu | Đường dẫn |
| --- | --- |
| Backend API docs (đầy đủ) | [`server/README.md`](./server/README.md) |
| Database schema | [`server/db/schema.sql`](./server/db/schema.sql) |
| Backend config | [`server/src/main/resources/application.yml`](./server/src/main/resources/application.yml) |
| Frontend API services | [`src/services/api.js`](./src/services/api.js) |
| Frontend env | [`.env`](./.env) |
| Mobile app | [`mobile/README.md`](./mobile/README.md) |

---

## License

MIT © 2026 VinTravel Team
