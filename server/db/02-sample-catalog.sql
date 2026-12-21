-- Danh mục mẫu VinTravel cho MySQL 8.
-- Docker Compose nạp file này sau schema.sql khi khởi tạo volume MySQL mới.
-- Có thể nhập lại để bổ sung các mục mẫu còn thiếu trong database hiện có.
-- Dữ liệu gồm khách sạn, loại phòng và tour thuộc đối tác demo.

USE vintravel;
SET NAMES utf8mb4;
START TRANSACTION;

SET @vintravel_sample_partner_id = (
    SELECT partner.id
    FROM partners AS partner
    JOIN users AS account ON account.id = partner.user_id
    WHERE account.email = 'partner@test.com' AND partner.status = 'approved'
    ORDER BY partner.id
    LIMIT 1
);

INSERT INTO services (
    partner_id, public_id, type, name, slug, location, latitude, longitude,
    description, short_description, price, original_price, discount_percent,
    duration, images_json, amenities_json, includes_json, tags_json, featured,
    destination_id, status, approved_at
) VALUES
    (@vintravel_sample_partner_id, '0e9b59a2-02e5-4f0c-a3bf-28a923b44d0a', 'hotel', 'Vinpearl Resort & Spa Nha Trang Bay', 'local-sample-hotel-1', 'Nha Trang, Khánh Hòa', 12.2165, 109.2424, 'Khu nghỉ dưỡng 5 sao với tầm view biển tuyệt đẹp, hồ bơi vô cực và dịch vụ spa cao cấp.', NULL, 2450000, 3200000, 0, NULL, '["/images/catalog/nha-trang-bay.webp"]', '["wifi","pool","spa","restaurant","gym","parking"]', '[]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP),
    (@vintravel_sample_partner_id, 'b4572474-d9eb-4f59-84da-96029e47eb76', 'hotel', 'Vinpearl Landmark 81, Autograph Collection', 'local-sample-hotel-2', 'TP. Hồ Chí Minh', 10.795, 106.7219, 'Khách sạn cao cấp tại Landmark 81, TP. Hồ Chí Minh, phù hợp cho kỳ nghỉ và chuyến công tác.', NULL, 1890000, 2200000, 0, NULL, '["/images/catalog/landmark81.webp"]', '["wifi","pool","restaurant","gym"]', '[]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP),
    (@vintravel_sample_partner_id, '85d51446-e1e3-431f-a5ef-24d8e1129c87', 'hotel', 'Vinpearl Beachfront Nha Trang', 'local-sample-hotel-3', 'Nha Trang, Khánh Hòa', 12.2387, 109.1967, 'Condotel cao cấp với không gian rộng rãi, phù hợp cho gia đình.', NULL, 1650000, 1800000, 0, NULL, '["/images/catalog/beachfront.webp"]', '["wifi","pool","restaurant"]', '[]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP),
    (@vintravel_sample_partner_id, '1e29c427-78b1-4edd-92a6-43a3564117d6', 'hotel', 'Vinpearl Resort & Spa Phú Quốc', 'local-sample-hotel-4', 'Phú Quốc, Kiên Giang', 10.2937, 103.9821, 'Khu nghỉ dưỡng sang trọng tại đảo Phú Quốc với bãi biển riêng.', NULL, 3500000, 4500000, 0, NULL, '["/images/catalog/phu-quoc-resort.webp"]', '["wifi","pool","spa","restaurant","gym","parking","beach"]', '[]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP),
    (@vintravel_sample_partner_id, 'ecb4edca-ccf5-48d7-a9ee-2c82b1aa5ccf', 'hotel', 'Vinpearl Resort & Golf Nam Hội An', 'local-sample-hotel-5', 'Nam Hội An', 15.8805, 108.508, 'Khu nghỉ dưỡng biển tại Nam Hội An với hồ bơi, sân golf, nhà hàng và các tiện ích dành cho gia đình.', NULL, 2800000, 3500000, 0, NULL, '["/images/catalog/nam-hoi-an.webp"]', '["wifi","pool","spa","restaurant","bicycle"]', '[]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP),
    (@vintravel_sample_partner_id, 'd16f0a2f-ebdb-4dfb-9f9a-adffe8703de9', 'tour', 'Tour Nha Trang 3N2Đ - Khám phá vịnh Nha Trang', 'local-sample-tour-1', 'Nha Trang, Khánh Hòa', 12.2388, 109.1967, 'Tour trọn gói khám phá vịnh Nha Trang, đảo Tràm Trá, làng chài.', NULL, 2599000, 2999000, 0, '3 ngày 2 đêm', '["/images/catalog/nha-trang.webp"]', '[]', '["xe đưa đón","khách sạn 3 sao","ăn uống","hướng dẫn viên"]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP),
    (@vintravel_sample_partner_id, '2cf62f27-f836-4a07-81ac-3a818fe9bbb3', 'tour', 'Tour Phú Quốc 4N3Đ - Thiên đường đảo ngọc', 'local-sample-tour-2', 'Phú Quốc, Kiên Giang', 10.2899, 103.984, 'Tour trọn gói khám phá đảo Phú Quốc, vinwonders, safari.', NULL, 4299000, 4999000, 0, '4 ngày 3 đêm', '["/images/catalog/phu-quoc.webp"]', '[]', '["xe đưa đón","khách sạn 4 sao","ăn uống","hướng dẫn viên","vé tham quan"]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP),
    (@vintravel_sample_partner_id, '678fce22-e3af-4bf3-aa9e-003e4a5aab18', 'tour', 'Tour Đà Nẵng - Hội An 2N1Đ', 'local-sample-tour-3', 'Đà Nẵng, Quảng Nam', 16.0544, 108.2022, 'Tour ngắn ngủi khám phá Đà Nẵng và phố cổ Hội An.', NULL, 1899000, 2199000, 0, '2 ngày 1 đêm', '["/images/catalog/da-nang.webp","/images/catalog/hoi-an.webp"]', '[]', '["xe đưa đón","khách sạn 3 sao","ăn uống","hướng dẫn viên"]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP),
    (@vintravel_sample_partner_id, 'abc454f6-5f8f-4286-be00-cbfe8de86c13', 'tour', 'Tour Sapa 3N2Đ - Chinh phục Fansipan', 'local-sample-tour-4', 'Sapa, Lào Cai', 22.3364, 103.8438, 'Tour Sapa khám phá ruộng bậc thang, bản làng, đỉnh Fansipan.', NULL, 3199000, 3899000, 0, '3 ngày 2 đêm', '["/images/catalog/sapa.webp"]', '[]', '["xe đưa đón","khách sạn 4 sao","ăn uống","hướng dẫn viên","vé cáp treo Fansipan"]', '[]', 0, NULL, 'active', CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE id = services.id;

INSERT INTO hotel_rooms (service_id, room_type, bed_type, beds, max_guests, price, available, amenities_json)
SELECT service.id, 'Standard', 'Giường đôi', 1, 2, 2450000, 5, '["wifi","AC"]'
FROM services AS service
WHERE service.public_id = '0e9b59a2-02e5-4f0c-a3bf-28a923b44d0a'
  AND service.type = 'hotel'
  AND service.partner_id = @vintravel_sample_partner_id
  AND NOT EXISTS (
      SELECT 1 FROM hotel_rooms AS existing
      WHERE existing.service_id = service.id AND existing.room_type = 'Standard'
  );

INSERT INTO hotel_rooms (service_id, room_type, bed_type, beds, max_guests, price, available, amenities_json)
SELECT service.id, 'Standard', 'Giường đôi', 1, 2, 1890000, 5, '["wifi","AC"]'
FROM services AS service
WHERE service.public_id = 'b4572474-d9eb-4f59-84da-96029e47eb76'
  AND service.type = 'hotel'
  AND service.partner_id = @vintravel_sample_partner_id
  AND NOT EXISTS (
      SELECT 1 FROM hotel_rooms AS existing
      WHERE existing.service_id = service.id AND existing.room_type = 'Standard'
  );

INSERT INTO hotel_rooms (service_id, room_type, bed_type, beds, max_guests, price, available, amenities_json)
SELECT service.id, 'Standard', 'Giường đôi', 1, 2, 1650000, 5, '["wifi","AC"]'
FROM services AS service
WHERE service.public_id = '85d51446-e1e3-431f-a5ef-24d8e1129c87'
  AND service.type = 'hotel'
  AND service.partner_id = @vintravel_sample_partner_id
  AND NOT EXISTS (
      SELECT 1 FROM hotel_rooms AS existing
      WHERE existing.service_id = service.id AND existing.room_type = 'Standard'
  );

INSERT INTO hotel_rooms (service_id, room_type, bed_type, beds, max_guests, price, available, amenities_json)
SELECT service.id, 'Standard', 'Giường đôi', 1, 2, 3500000, 5, '["wifi","AC"]'
FROM services AS service
WHERE service.public_id = '1e29c427-78b1-4edd-92a6-43a3564117d6'
  AND service.type = 'hotel'
  AND service.partner_id = @vintravel_sample_partner_id
  AND NOT EXISTS (
      SELECT 1 FROM hotel_rooms AS existing
      WHERE existing.service_id = service.id AND existing.room_type = 'Standard'
  );

INSERT INTO hotel_rooms (service_id, room_type, bed_type, beds, max_guests, price, available, amenities_json)
SELECT service.id, 'Standard', 'Giường đôi', 1, 2, 2800000, 5, '["wifi","AC"]'
FROM services AS service
WHERE service.public_id = 'ecb4edca-ccf5-48d7-a9ee-2c82b1aa5ccf'
  AND service.type = 'hotel'
  AND service.partner_id = @vintravel_sample_partner_id
  AND NOT EXISTS (
      SELECT 1 FROM hotel_rooms AS existing
      WHERE existing.service_id = service.id AND existing.room_type = 'Standard'
  );

COMMIT;
