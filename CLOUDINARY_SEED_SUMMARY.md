# VinTravel - Cloudinary Seed Data Summary

## ✅ Đã hoàn thành: 70 dịch vụ + 111 ảnh Cloudinary thật

### Cloudinary structure
- **Cloud name**: `knisavpl`
- **Folder pattern**: `vintravel/services/{type}/{slug}-{n}.jpg`
- **Public IDs** dễ dàng quản lý, sắp xếp theo nhóm + slug

### 7 nhóm dịch vụ (10 mỗi nhóm)
| Nhóm | Số dịch vụ | Số ảnh | Schema columns |
|------|------------|--------|----------------|
| hotel | 10 | 30 (3 ảnh/dịch vụ) | destination_id, max_guests, amenities_json |
| tour | 10 | 20 (2 ảnh/dịch vụ) | duration, includes_json, tags_json |
| activity | 10 | 22 (2-3 ảnh/dịch vụ) | duration, tags_json, category_extra |
| combo | 10 | 10 (1 ảnh/dịch vụ) | includes_json |
| flight | 10 | 10 (1 ảnh/dịch vụ) | origin_city, destination_city, airline, departure_time, arrival_time |
| train | 10 | 10 (1 ảnh/dịch vụ) | origin_city, destination_city, operator, departure_time, arrival_time |
| bus | 10 | 10 (1 ảnh/dịch vụ) | origin_city, destination_city, operator, departure_time, arrival_time |

### Điểm đến phủ sóng
- Nha Trang, Phú Quốc, Đà Nẵng, Hội An, Sapa, Hạ Long, Đà Lạt, Phong Nha, Quy Nhơn, Ninh Bình, Cần Thơ, Huế, Vũng Tàu, Hải Phòng, Quảng Ninh

### Hãng/Đối tác vận chuyển
- **Bay**: VietJet Air (VJ), Vietnam Airlines (VN), Bamboo Airways (BB)
- **Tàu**: Đường sắt Việt Nam (SE1-SE21)
- **Xe khách**: Phương Trang FUTA, Thành Bưởi, Hoàng Long

### Files changed
- `server/db/schema.sql` — Thay thế section SEED DATA: SERVICES (10/nhóm) với ảnh Cloudinary thật
- `.gitignore` — Thêm `scripts/*.cjs` và `cloudinary-manifest.json` để bảo vệ API secret

### Files được tạo (KHÔNG commit)
- `scripts/seed-cloudinary.cjs` — Script upload batch lên Cloudinary
- `scripts/retry-failed-uploads.cjs` — Retry cho URL 404
- `scripts/cleanup-test.cjs` — Dọn dẹp ảnh test
- `scripts/generate-seed-sql.cjs` — Tạo SQL seed từ manifest
- `scripts/cloudinary-manifest.json` — Manifest Cloudinary URLs

### Cách chạy SQL
```bash
# Apply schema vào MySQL (lệnh này sẽ DELETE + INSERT 70 services mới)
mysql -u root -p vintravel_db < server/db/schema.sql

# Hoặc chỉ chạy section SEED SERVICES:
mysql -u root -p vintravel_db -e "$(sed -n '/SEED DATA: SERVICES/,/MIGRATION: thêm cột profile_completed/p' server/db/schema.sql)"
```

### Verify trong browser
- Trang chủ: http://localhost:5173/
- Trang khách sạn: http://localhost:5173/search?type=hotel
- Trang tour: http://localhost:5173/search?type=tour
- ... (tương tự cho activity, combo, flight, train, bus)

### Lưu ý
- Tất cả 70 dịch vụ đều có `status='active'`, `approved_at=NOW()`
- `partner_id` tham chiếu đến partner đã có (`partner@test.com`)
- `featured=true` cho các dịch vụ nổi bật (Vinpearl, VinWonders, Furama, v.v.)
- `rating` và `review_count` realistic cho mỗi dịch vụ
