# Khởi động DB
docker compose up -d mysql

# Đợi MySQL healthy (khoảng 15-30s lần đầu vì phải import schema.sql)
docker compose ps

# Kiểm tra log import
docker compose logs mysql | Select-String -Pattern "ready for connections|schema" | Select-Object -Last 20

# Mở phpMyAdmin: http://localhost:8081  (user: root / pass: root)

# Chạy backend Spring Boot
cd server
mvn spring-boot:run
# hoặc
.\mvnw.cmd spring-boot:run

# Test API
curl http://localhost:4000/api/destinations