-- =============================================================
-- VinTravel - Vietnamese Demo Data
-- File: server/db/seed_vi_demo.sql
-- Chạy: docker exec -i vintravel-mysql mysql --default-character-set=utf8mb4 -uroot -proot vintravel < server/db/seed_vi_demo.sql
-- Idempotent: dùng INSERT IGNORE hoặc ON DUPLICATE để chạy lại nhiều lần.
-- =============================================================

SET NAMES utf8mb4;

-- =============================================================
-- 1. ĐIỂM ĐẾN - các thành phố du lịch nổi tiếng Việt Nam
-- =============================================================
INSERT IGNORE INTO destinations (public_id, name, slug, region, country, image_url, description, display_order, active) VALUES
(UUID(), N'Hà Nội', 'ha-noi', N'Miền Bắc', N'Việt Nam',
  'https://images.unsplash.com/photo-1509030450996-ae3a7a0f5f0f?w=1200',
  N'Thủ đô Hà Nội - Thành phố ngàn năm văn hiến với Hồ Hoàn Kiếm, Phố Cổ, Văn Miếu - Quốc Tử Giám và ẩm thực đường phố đặc sắc.', 1, TRUE),
(UUID(), N'TP. Hồ Chí Minh', 'ho-chi-minh', N'Miền Nam', N'Việt Nam',
  'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=1200',
  N'Thành phố Hồ Chí Minh - Thành phố năng động, sôi động với Nhà thờ Đức Bà, Bảo tàng Chứng tích Chiến tranh, chợ Bến Thành và Phố đi bộ Nguyễn Huệ.', 2, TRUE),
(UUID(), N'Đà Nẵng', 'da-nang', N'Miền Trung', N'Việt Nam',
  '/images/catalog/da-nang.webp',
  N'Đà Nẵng - Thành phố đáng sống với biển Mỹ Khê, Bà Nà Hills, Ngũ Hành Sơn và cầu Vàng nổi tiếng.', 3, TRUE),
(UUID(), N'Hội An', 'hoi-an', N'Miền Trung', N'Việt Nam',
  '/images/catalog/hoi-an-old-town.webp',
  N'Phố cổ Hội An - Di sản UNESCO với đèn lồng, ẩm thực cao lầu và không khí cổ kính ven sông Thu Bồn.', 4, TRUE),
(UUID(), N'Huế', 'hue', N'Miền Trung', N'Việt Nam',
  'https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=1200',
  N'Cố đô Huế - Kinh đô cuối cùng của chế độ phong kiến Việt Nam với Đại Nội, lăng tẩm và sông Hương thơ mộng.', 5, TRUE),
(UUID(), N'Nha Trang', 'nha-trang', N'Miền Trung', N'Việt Nam',
  '/images/catalog/nha-trang.webp',
  N'Nha Trang - Vịnh biển đẹp nhất Việt Nam với VinWonders, đảo Tràm Trá và các resort cao cấp.', 6, TRUE),
(UUID(), N'Phú Quốc', 'phu-quoc', N'Miền Nam', N'Việt Nam',
  '/images/catalog/phu-quoc.webp',
  N'Đảo Phú Quốc - Đảo ngọc với VinWonders Phú Quốc, Safari, Grand World và các bãi biển hoang sơ.', 7, TRUE),
(UUID(), N'Sapa', 'sapa', N'Miền Bắc', N'Việt Nam',
  '/images/catalog/sapa-terraces.webp',
  N'Sapa - Thị trấn trong mây với ruộng bậc thang, núi Fansipan và các bản làng dân tộc H''Mông, Dao, Tày.', 8, TRUE),
(UUID(), N'Hạ Long', 'ha-long', N'Miền Bắc', N'Việt Nam',
  '/images/catalog/ha-long-panorama.webp',
  N'Vịnh Hạ Long - Di sản thiên nhiên thế giới với hàng nghìn đảo đá vôi và hang động kỳ vĩ.', 10, TRUE),
(UUID(), N'Quy Nhơn', 'quy-nhon', N'Miền Trung', N'Việt Nam',
  'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=1200',
  N'Quy Nhơn - Thành phố biển bình yên với Kỳ Co, Eo Gió, Ghềnh Ráng và ẩm thực đặc sắc miền Trung.', 11, TRUE),
(UUID(), N'Cần Thơ', 'can-tho', N'Miền Nam', N'Việt Nam',
  'https://images.unsplash.com/photo-1528127269322-539801943592?w=1200',
  N'Cần Thơ - Thủ phủ miền Tây với chợ nổi Cái Răng, vườn trái cây và đờn ca tài tử Nam Bộ.', 12, TRUE),
(UUID(), N'Đà Lạt', 'da-lat', N'Miền Trung', N'Việt Nam',
  'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=1200',
  N'Đà Lạt - Thành phố ngàn hoa với khí hậu mát mẻ, hồ Xuân Hương, thác Datanla và các biệt thự cổ.', 13, TRUE);

-- =============================================================
-- 2. BANNERS - banner trang chủ với tiêu đề tiếng Việt
-- =============================================================
INSERT IGNORE INTO banners (public_id, image_url, title, subtitle, link, display_order, active) VALUES
(UUID(), '/images/catalog/ha-long-panorama.webp',
  N'Khám phá Vịnh Hạ Long', N'Du lịch biển đảo tuyệt vời', '/search?type=activity&location=H%E1%BA%A1+Long', 1, TRUE),
(UUID(), '/images/catalog/phu-quoc.webp',
  N'Mùa hè rực rỡ', N'Khám phá tour biển đảo', '/search?type=tour', 2, TRUE),
(UUID(), '/images/catalog/nha-trang.webp',
  N'Tour Nha Trang 2026', N'Đặt ngay hôm nay', '/search?type=tour&location=Nha+Trang', 3, TRUE),
(UUID(), '/images/catalog/phu-quoc.webp',
  N'Biển đảo Việt Nam', N'Kỳ nghỉ hoàn hảo tại Phú Quốc', '/search?type=tour&location=Ph%C3%BA+Qu%E1%BB%91c', 4, TRUE),
(UUID(), '/images/catalog/sapa-terraces.webp',
  N'Sapa mùa lúa chín', N'Trang trải nghiệm Tây Bắc', '/search?type=tour&location=Sapa', 5, TRUE);

-- =============================================================
-- 3. PROMOTIONS - Khuyến mãi flash sale
-- =============================================================
INSERT IGNORE INTO promotions (public_id, title, subtitle, image_url, link, badge, display_order, active) VALUES
(UUID(), N'Mùa hè sôi động', N'Giảm đến 40% tour miền Trung', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
  '/search?type=tour&region=Mi%E1%BB%81n+Trung', N'GIẢM 40%', 1, TRUE),
(UUID(), N'Flash Sale cuối tuần', N'Đặt ngay hôm nay - hết hạn Chủ nhật', 'https://images.unsplash.com/photo-1559128010-7c1ad6e1b6a5?w=800',
  '/search?type=tour', N'FLASH SALE', 2, TRUE),
(UUID(), N'Combo tiết kiệm', N'Khách sạn + Tour giá tốt nhất', 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=800',
  '/search?type=combo', N'COMBO', 3, TRUE),
(UUID(), N'Khách sạn cao cấp', N'Ưu đãi resort 5 sao', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
  '/search?type=hotel', N'LUXURY', 4, TRUE),
(UUID(), N'Hoạt động giải trí', N'VinWonders, Safari, Tour đảo', 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800',
  '/search?type=activity', N'HOT', 5, TRUE);

-- =============================================================
-- 4. ADDON SERVICES - dịch vụ cộng thêm
-- =============================================================
INSERT IGNORE INTO addon_services (public_id, name, name_en, slug, short_description, description, icon, image_url, category, pricing_unit, price, max_price, duration_minutes, featured, active, display_order) VALUES
(UUID(), N'Đưa đón sân bay', N'Airport transfer', 'dua-don-san-bay',
  N'Đưa đón tận nơi, đúng giờ, xe 4-7-16 chỗ',
  N'Dịch vụ đưa đón sân bay Nội Bài/Tân Sơn Nhất/Đà Nẵng với đội xe đời mới, tài xế chuyên nghiệp, hỗ trợ hành lý. Áp dụng cho cả chiều đi và chiều về.',
  N'🚗', 'https://images.unsplash.com/photo-1558981420-c3cf8989ff98?w=800',
  N'transport', 'per_booking', 350000, 600000, 45, TRUE, TRUE, 1),
(UUID(), N'Hướng dẫn viên du lịch', N'Tour guide', 'huong-dan-vien-du-lich',
  N'HDV chuyên nghiệp, am hiểu văn hóa địa phương',
  N'Hướng dẫn viên được đào tạo bài bản, nói tiếng Anh/Trung/Nhật/Hàn, am hiểu lịch sử văn hóa Việt Nam. Phù hợp cho nhóm từ 4 khách trở lên.',
  N'👨', 'https://images.unsplash.com/photo-1568892508529-e53b7b2c5d39?w=800',
  N'guide', 'per_day', 800000, 1500000, 480, TRUE, TRUE, 2),
(UUID(), N'Thuê xe riêng có tài xế', N'Private car with driver', 'thue-xe-rieng',
  N'Xe 4 chỗ/7 chỗ/16 chỗ - tài xế thân thiện',
  N'Dịch vụ thuê xe riêng theo ngày với tài xế am hiểu địa phương. Phù hợp cho gia đình, nhóm bạn hoặc công tác. Bao gồm xăng xe, phí cầu đường.',
  N'🚙', 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800',
  N'transport', 'per_day', 1200000, 2500000, 1440, TRUE, TRUE, 3),
(UUID(), N'Khách sạn 4 sao gần biển', N'4-star beachfront hotel', 'khach-san-4-sao',
  N'Phòng view biển, bao gồm ăn sáng',
  N'Hotel 4 sao view biển, bao gồm buffet sáng, wifi miễn phí, hồ bơi. Tùy theo điểm đến (Nha Trang/Đà Nẵng/Phú Quốc).',
  N'🏨', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
  N'accommodation', 'per_booking', 1500000, 3500000, 1440, FALSE, TRUE, 4),
(UUID(), N'Ve tham quan ưu tiên', N'Priority attraction ticket', 've-tham-quan',
  N'Vào cổng ưu tiên, không xếp hàng',
  N'Vé vào các điểm tham quan nổi tiếng (VinWonders, Sun World, Bà Nà Hills, Vinpearl Safari...) với quyền vào cổng ưu tiên, không cần xếp hàng.',
  N'🎫', 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800',
  N'ticket', 'per_person', 850000, 1500000, 480, FALSE, TRUE, 5),
(UUID(), N'Ăn tối cao cấp', N'Fine dining experience', 'an-toi-cao-cap',
  N'Trải nghiệm ẩm thực 5 sao',
  N'Bữa tối tại nhà hàng cao cấp với set menu 5 món, view đẹp (sông Hương, vịnh Hạ Long, sông Sài Gòn...). Đầu bếp nổi tiếng.',
  N'🍽️', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800',
  N'food', 'per_person', 750000, 2000000, 120, FALSE, TRUE, 6),
(UUID(), N'Bảo hiểm du lịch', N'Travel insurance', 'bao-hiem-du-lich',
  N'Bảo hiểm toàn diện cho chuyến đi',
  N'Bảo hiểm du lịch với mức bồi thường lên đến 500 triệu đồng. Bao gồm: tai nạn, y tế, mất hành lý, hủy chuyến.',
  N'🛡️', 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800',
  N'other', 'per_person', 150000, 350000, NULL, FALSE, TRUE, 7),
(UUID(), N'Sim 4G/5G du lịch', N'Travel SIM card', 'sim-du-lich',
  N'Sim data 4G/5G tốc độ cao',
  N'Sim du lịch data 4G/5G tốc độ cao, miễn phí gọi nội địa. Phát Wifi cho cả nhóm. Gói 7 ngày / 15 ngày / 30 ngày.',
  N'📱', 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800',
  N'other', 'per_booking', 120000, 250000, NULL, FALSE, TRUE, 8);

-- =============================================================
-- 5. UPDATE site_settings - hero slides cho trang chủ
-- =============================================================
INSERT INTO site_settings (section, data_json, updated_by)
VALUES ('hero', JSON_OBJECT(
  'slides', JSON_ARRAY(
    JSON_OBJECT('id', 1, 'image', 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1920&q=80',
      'title', 'Khám phá Vịnh Hạ Long', 'subtitle', 'Du lịch biển đảo tuyệt vời',
      'link', '/search?type=tour&location=H%E1%BA%A1+Long', 'active', true),
    JSON_OBJECT('id', 2, 'image', 'https://images.unsplash.com/photo-1528127269322-539801943592?w=1920&q=80',
      'title', 'Mùa hè rực rỡ', 'subtitle', 'Ưu đãi lên đến 50%',
      'link', '/search?type=tour', 'active', true),
    JSON_OBJECT('id', 3, 'image', 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=1920&q=80',
      'title', 'Tour Nha Trang 2026', 'subtitle', 'Đặt ngay hôm nay',
      'link', '/search?type=tour&location=Nha+Trang', 'active', true),
    JSON_OBJECT('id', 4, 'image', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=80',
      'title', 'Biển đảo Việt Nam', 'subtitle', 'Kỳ nghỉ hoàn hảo',
      'link', '/search?type=tour&location=Ph%C3%BA+Qu%E1%BB%91c', 'active', true)
  )
), 1)
ON DUPLICATE KEY UPDATE data_json = VALUES(data_json);

-- =============================================================
-- 6. GENERAL SITE SETTINGS
-- =============================================================
INSERT INTO site_settings (section, data_json, updated_by)
VALUES ('general', JSON_OBJECT(
  'siteName', 'VinTravel',
  'logoText', 'V',
  'supportEmail', 'support@vintravel.com',
  'hotline', '1900 1234',
  'address', N'Hà Nội, Việt Nam',
  'timezone', 'GMT+7',
  'currency', 'VND',
  'language', 'vi',
  'description', N'Nền tảng đặt tour, khách sạn, vé vui chơi hàng đầu Việt Nam',
  'facebook', 'https://facebook.com/vintravel',
  'youtube', 'https://youtube.com/@vintravel',
  'tiktok', 'https://tiktok.com/@vintravel',
  'zalo', 'https://zalo.me/vintravel'
), 1)
ON DUPLICATE KEY UPDATE data_json = VALUES(data_json);

SELECT '✅ Seed Vietnamese data completed.' AS status;