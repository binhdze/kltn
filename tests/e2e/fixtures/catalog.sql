-- Test data for the isolated MySQL database used by Playwright in GitHub Actions.
SET NAMES utf8mb4;

SET @partner_id = (
    SELECT p.id FROM partners p JOIN users u ON u.id = p.user_id WHERE u.email = 'partner@test.com'
);
SET @user_id = (SELECT id FROM users WHERE email = 'user@test.com');

INSERT INTO services (
    public_id, partner_id, type, name, slug, location, price, original_price, images_json,
    origin_city, destination_city, airline, operator, departure_time, arrival_time, status, featured, seats_available
) VALUES
    (UUID(), @partner_id, 'hotel', 'Vinpearl QA Nha Trang', 'ci-hotel-vinpearl', 'Nha Trang', 1600000, 1900000, JSON_ARRAY('/images/catalog/beachfront.webp'), NULL, NULL, NULL, NULL, NULL, NULL, 'active', TRUE, NULL),
    (UUID(), @partner_id, 'hotel', 'Khách sạn QA Nha Trang', 'ci-hotel-nha-trang', 'Nha Trang', 1100000, NULL, JSON_ARRAY('/images/catalog/nha-trang-bay.webp'), NULL, NULL, NULL, NULL, NULL, NULL, 'active', TRUE, NULL),
    (UUID(), @partner_id, 'tour', 'Tour QA Hội An', 'ci-tour-hoi-an', 'Hội An', 650000, NULL, JSON_ARRAY('/images/catalog/hoi-an.webp'), NULL, NULL, NULL, NULL, NULL, NULL, 'active', TRUE, NULL),
    (UUID(), @partner_id, 'activity', 'Hoạt động QA Nha Trang', 'ci-activity-nha-trang', 'Nha Trang', 480000, NULL, JSON_ARRAY('/images/catalog/vinwonders-nha-trang.webp'), NULL, NULL, NULL, NULL, NULL, NULL, 'active', TRUE, NULL),
    (UUID(), @partner_id, 'flight', 'Vietnam Airlines QA Hà Nội – Đà Nẵng', 'ci-flight-han-dad', 'Hà Nội – Đà Nẵng', 1490000, 1890000, JSON_ARRAY('/images/catalog/vietnam-airlines.webp'), 'Hà Nội', 'Đà Nẵng', 'Vietnam Airlines', NULL, '08:30:00', '09:50:00', 'active', TRUE, 64),
    (UUID(), @partner_id, 'train', 'Tàu QA Hà Nội – Đà Nẵng', 'ci-train-han-dad', 'Hà Nội – Đà Nẵng', 420000, 550000, JSON_ARRAY('/images/catalog/vietnam-railways.webp'), 'Hà Nội', 'Đà Nẵng', NULL, 'Đường sắt Việt Nam', '07:00:00', '20:00:00', 'active', TRUE, 64)
ON DUPLICATE KEY UPDATE status = VALUES(status);

INSERT INTO hotel_rooms (service_id, room_type, bed_type, max_guests, price, available)
SELECT s.id, 'Standard', 'Giường đôi', 3, s.price, 10 FROM services s
WHERE s.slug IN ('ci-hotel-vinpearl', 'ci-hotel-nha-trang')
  AND NOT EXISTS (SELECT 1 FROM hotel_rooms r WHERE r.service_id = s.id AND r.room_type = 'Standard');

INSERT INTO orders (
    public_id, order_code, user_id, partner_id, service_id, service_type, service_name, guest_name,
    guest_email, guests_count, check_in, check_out, unit_price, quantity, subtotal, total_price, status, payment_status, paid_at
)
SELECT UUID(), 'VT-CI-REVIEW', @user_id, @partner_id, s.id, 'hotel', s.name, 'Khách Test',
       'user@test.com', 1, CURRENT_DATE - INTERVAL 5 DAY, CURRENT_DATE - INTERVAL 4 DAY,
       s.price, 1, s.price, s.price, 'completed', 'paid', CURRENT_TIMESTAMP - INTERVAL 5 DAY
FROM services s WHERE s.slug = 'ci-hotel-vinpearl'
ON DUPLICATE KEY UPDATE status = VALUES(status);

UPDATE services SET carriage_types_json = JSON_ARRAY('Ghế ngồi mềm', 'Giường nằm VIP')
WHERE slug = 'ci-train-han-dad';
