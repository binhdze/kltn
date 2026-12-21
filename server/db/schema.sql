-- ===============================================================
-- VinTravel - Full Database Schema (MySQL 8+)
-- Designed for 3 interfaces: Admin / Partner / Public
-- ===============================================================

DROP DATABASE IF EXISTS vintravel;
CREATE DATABASE vintravel
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE vintravel;

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- 1. USERS  (auth + profile cho cả user / partner / admin)
-- ============================================================
DROP TABLE IF EXISTS users;
CREATE TABLE users (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id           CHAR(36) NOT NULL UNIQUE,
    full_name           VARCHAR(120) NOT NULL,
    email               VARCHAR(160) UNIQUE,
    phone               VARCHAR(20)  UNIQUE,
    password_hash       VARCHAR(255) DEFAULT NULL,
    avatar_url          VARCHAR(500) DEFAULT NULL,
    role                ENUM('user','admin','partner') NOT NULL DEFAULT 'user',
    status              ENUM('active','inactive','banned','pending','new') NOT NULL DEFAULT 'active',
    email_verified_at   DATETIME NULL,
    phone_verified_at   DATETIME NULL,
    last_otp_code       VARCHAR(255) DEFAULT NULL,
    last_otp_expires_at DATETIME NULL,
    google_id           VARCHAR(255) UNIQUE,
    facebook_id         VARCHAR(255) UNIQUE,
    profile_completed   TINYINT(1) NOT NULL DEFAULT 1,
    date_of_birth       DATE NULL,
    address             VARCHAR(500) NULL,
    gender              ENUM('male','female','other') NULL,
    last_login_at       DATETIME NULL,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role),
    INDEX idx_users_status (status)
) ENGINE=InnoDB;

-- ============================================================
-- 2. PARTNERS  (1-1 với user có role=partner)
-- ============================================================
DROP TABLE IF EXISTS partners;
CREATE TABLE partners (
    id                       BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id                CHAR(36) NOT NULL UNIQUE,
    user_id                  BIGINT NOT NULL UNIQUE,
    company_name             VARCHAR(200) NOT NULL,
    tax_code                 VARCHAR(50) UNIQUE,
    category                 ENUM('hotel','tour','activity','transport','restaurant','combo') NOT NULL,
    address                  TEXT,
    city                     VARCHAR(100),
    website                  VARCHAR(255),
    business_license_url     VARCHAR(500),
    representative_name      VARCHAR(120) NOT NULL,
    representative_phone     VARCHAR(20) NOT NULL,
    representative_email     VARCHAR(160),
    rating                   DECIMAL(2,1) DEFAULT 0,
    total_bookings           INT DEFAULT 0,
    total_revenue            BIGINT DEFAULT 0,
    status                   ENUM('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
    reject_reason            TEXT,
    approved_at              DATETIME NULL,
    approved_by              BIGINT NULL,
    created_at               DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at               DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_partners_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_partners_status (status),
    INDEX idx_partners_category (category)
) ENGINE=InnoDB;

-- ============================================================
-- 3. AUTH  (refresh tokens, login audit, email templates)
-- ============================================================
DROP TABLE IF EXISTS refresh_tokens;
CREATE TABLE refresh_tokens (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT NOT NULL,
    token_hash   CHAR(64) NOT NULL UNIQUE,
    user_agent   VARCHAR(500),
    ip_address   VARCHAR(45),
    expires_at   DATETIME NOT NULL,
    revoked_at   DATETIME NULL,
    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_refresh_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_refresh_user (user_id)
) ENGINE=InnoDB;

DROP TABLE IF EXISTS login_audits;
CREATE TABLE login_audits (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT NULL,
    email_or_phone  VARCHAR(160),
    method          VARCHAR(20) NOT NULL,
    success         BOOLEAN NOT NULL,
    failure_reason  VARCHAR(100),
    ip_address      VARCHAR(45),
    user_agent      VARCHAR(500),
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_created (created_at DESC)
) ENGINE=InnoDB;

DROP TABLE IF EXISTS email_templates;
CREATE TABLE email_templates (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(50) NOT NULL UNIQUE,       -- 'order_confirm', 'otp_login', 'refund_done', ...
    name            VARCHAR(120) NOT NULL,
    subject         VARCHAR(255) NOT NULL,
    body            TEXT NOT NULL,                     -- HTML hoặc text với placeholder {{name}}
    variables_json  TEXT,                              -- liệt kê biến: ['name','orderCode']
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- 4. DESTINATIONS  (điểm đến)
-- ============================================================
DROP TABLE IF EXISTS destinations;
CREATE TABLE destinations (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id       CHAR(36) NOT NULL UNIQUE,
    name            VARCHAR(150) NOT NULL,
    slug            VARCHAR(200) NOT NULL UNIQUE,
    region          VARCHAR(100),
    country         VARCHAR(80) DEFAULT 'Việt Nam',
    image_url       VARCHAR(500),
    description     TEXT,
    display_order   INT DEFAULT 0,
    active          BOOLEAN DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_dest_active (active)
) ENGINE=InnoDB;

-- ============================================================
-- 5. SERVICES  (bảng cha cho hotel / tour / activity / combo / transport)
--    Dùng "single-table inheritance" cho đơn giản
-- ============================================================
DROP TABLE IF EXISTS services;
CREATE TABLE services (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id           CHAR(36) NOT NULL UNIQUE,
    partner_id          BIGINT NOT NULL,
    type                ENUM('hotel','tour','activity','combo','flight','train','bus') NOT NULL,
    name                VARCHAR(255) NOT NULL,
    slug                VARCHAR(300) UNIQUE,
    location            VARCHAR(200),
    latitude            DECIMAL(10,7) NULL,
    longitude           DECIMAL(10,7) NULL,
    destination_id      BIGINT NULL,
    description         TEXT,
    short_description   VARCHAR(500),
    price               BIGINT NOT NULL,                -- giá bán hiện tại (VND)
    original_price      BIGINT NULL,                    -- giá gốc (để tính discount)
    discount_percent    INT DEFAULT 0,
    rating              DECIMAL(2,1) DEFAULT 0,
    review_count        INT DEFAULT 0,
    duration            VARCHAR(80),                    -- '3 ngày 2 đêm', '1 ngày', ...
    images_json         TEXT,                           -- mảng URL ảnh (JSON)
    amenities_json      TEXT,                           -- ['wifi','pool', ...]
    includes_json       TEXT,                           -- ['xe đưa đón', ...]
    tags_json           TEXT,                           -- ['Check-in', ...]
    category_extra      VARCHAR(50),                    -- 'theme-park' / 'combo'...
    -- fields riêng cho TRANSPORT
    origin_city         VARCHAR(100),
    destination_city    VARCHAR(100),
    airline             VARCHAR(120),                   -- flight
    operator            VARCHAR(120),                   -- train/bus
    departure_time      TIME,
    arrival_time        TIME,
    -- fields riêng cho HOTEL (số phòng) — dùng bảng rooms bên dưới
    featured            BOOLEAN DEFAULT FALSE,
    status              ENUM('draft','pending','active','inactive','rejected') NOT NULL DEFAULT 'pending',
    reject_reason       TEXT,
    submitted_at        DATETIME NULL,
    approved_at         DATETIME NULL,
    approved_by         BIGINT NULL,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_services_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE,
    CONSTRAINT fk_services_dest    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL,
    INDEX idx_services_type (type),
    INDEX idx_services_status (status),
    INDEX idx_services_featured (featured),
    FULLTEXT INDEX ft_services_search (name, location, short_description)
) ENGINE=InnoDB;

-- ============================================================
-- 6. HOTEL_ROOMS  (chỉ áp dụng khi services.type='hotel')
-- ============================================================
DROP TABLE IF EXISTS hotel_rooms;
CREATE TABLE hotel_rooms (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    service_id      BIGINT NOT NULL,
    room_type       VARCHAR(80) NOT NULL,              -- 'Standard' | 'Deluxe' | 'Suite'
    bed_type        VARCHAR(80),                       -- 'Giường đôi', 'Giường King'
    beds            INT DEFAULT 1,
    max_guests      INT DEFAULT 2,
    price           BIGINT NOT NULL,
    available       INT DEFAULT 0,                     -- tồn kho
    amenities_json  TEXT,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rooms_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
    INDEX idx_rooms_service (service_id)
) ENGINE=InnoDB;

-- ============================================================
-- 7. BANNERS  (slider trang chủ)
-- ============================================================
DROP TABLE IF EXISTS banners;
CREATE TABLE banners (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id       CHAR(36) NOT NULL UNIQUE,
    image_url       VARCHAR(500) NOT NULL,
    title           VARCHAR(255),
    subtitle        VARCHAR(255),
    link            VARCHAR(500),
    display_order   INT DEFAULT 0,
    active          BOOLEAN DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- 8. VOUCHERS  (mã giảm giá)
-- ============================================================
DROP TABLE IF EXISTS vouchers;
CREATE TABLE vouchers (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id           CHAR(36) NOT NULL UNIQUE,
    code                VARCHAR(50) NOT NULL UNIQUE,
    title               VARCHAR(255) NOT NULL,
    description         TEXT,
    discount_type       ENUM('fixed','percentage') NOT NULL,
    discount_value      BIGINT NOT NULL,                -- số tiền hoặc %
    min_order_value     BIGINT DEFAULT 0,
    max_discount        BIGINT NULL,                    -- trần giảm cho percentage
    quantity            INT NOT NULL DEFAULT 0,
    used                INT DEFAULT 0,
    valid_from          DATE NOT NULL,
    valid_to            DATE NOT NULL,
    status              ENUM('active','inactive','expired') NOT NULL DEFAULT 'active',
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_voucher_code (code),
    INDEX idx_voucher_status (status)
) ENGINE=InnoDB;

-- ============================================================
-- 9. ORDERS  (đơn đặt dịch vụ)
-- ============================================================
DROP TABLE IF EXISTS orders;
CREATE TABLE orders (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id           CHAR(36) NOT NULL UNIQUE,
    order_code          VARCHAR(30) NOT NULL UNIQUE,    -- 'ORD-20260802-001'
    user_id             BIGINT NOT NULL,
    partner_id          BIGINT NOT NULL,
    service_id          BIGINT NOT NULL,
    service_type        ENUM('hotel','tour','activity','combo','flight','train','bus') NOT NULL,
    room_id             BIGINT NULL,                    -- chỉ với hotel
    voucher_id          BIGINT NULL,

    -- snapshot thông tin
    service_name        VARCHAR(255) NOT NULL,
    service_image       VARCHAR(500),

    -- khách
    guest_name          VARCHAR(120) NOT NULL,
    guest_email         VARCHAR(160),
    guest_phone         VARCHAR(20),
    guests_count        INT DEFAULT 1,

    -- thời gian sử dụng
    service_date        DATE,                            -- ngày sử dụng (tour/activity/transport)
    check_in            DATE,                            -- ngày nhận phòng (hotel)
    check_out           DATE,                            -- ngày trả phòng (hotel)

    -- giá
    unit_price          BIGINT NOT NULL,
    quantity            INT DEFAULT 1,
    subtotal            BIGINT NOT NULL,
    discount_amount     BIGINT DEFAULT 0,
    total_price         BIGINT NOT NULL,

    -- trạng thái
    status              ENUM('pending','confirmed','upcoming','completed','cancelled') NOT NULL DEFAULT 'pending',
    payment_status      ENUM('pending','paid','refunded','failed','partial') NOT NULL DEFAULT 'pending',
    payment_method      VARCHAR(40),                     -- 'qr' | 'card' | 'e-wallet' | 'banking' | 'cash'
    paid_at             DATETIME NULL,
    cancelled_at        DATETIME NULL,
    cancel_reason       TEXT,

    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_orders_user    FOREIGN KEY (user_id)    REFERENCES users(id)     ON DELETE CASCADE,
    CONSTRAINT fk_orders_partner FOREIGN KEY (partner_id) REFERENCES partners(id)  ON DELETE CASCADE,
    CONSTRAINT fk_orders_service FOREIGN KEY (service_id) REFERENCES services(id)  ON DELETE RESTRICT,
    CONSTRAINT fk_orders_room    FOREIGN KEY (room_id)    REFERENCES hotel_rooms(id) ON DELETE SET NULL,
    CONSTRAINT fk_orders_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers(id)   ON DELETE SET NULL,
    INDEX idx_orders_user (user_id),
    INDEX idx_orders_partner (partner_id),
    INDEX idx_orders_status (status),
    INDEX idx_orders_payment (payment_status),
    INDEX idx_orders_created (created_at DESC)
) ENGINE=InnoDB;

-- ============================================================
-- 10. PAYMENTS  (lịch sử thanh toán 1 order có thể có nhiều lần)
-- ============================================================
DROP TABLE IF EXISTS payments;
CREATE TABLE payments (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id            BIGINT NOT NULL,
    method              VARCHAR(40) NOT NULL,
    amount              BIGINT NOT NULL,
    status              ENUM('pending','success','failed','refunded') NOT NULL DEFAULT 'pending',
    transaction_id      VARCHAR(100) UNIQUE,            -- ID từ cổng thanh toán
    qr_code_url         VARCHAR(500),
    bank_name           VARCHAR(120),
    bank_account        VARCHAR(50),
    bank_holder         VARCHAR(200),
    raw_response_json   TEXT,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_payments_order (order_id),
    INDEX idx_payments_status (status)
) ENGINE=InnoDB;

-- ============================================================
-- 11. REFUNDS  (yêu cầu hoàn tiền)
-- ============================================================
DROP TABLE IF EXISTS refunds;
CREATE TABLE refunds (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id       CHAR(36) NOT NULL UNIQUE,
    order_id        BIGINT NOT NULL,
    user_id         BIGINT NOT NULL,
    amount          BIGINT NOT NULL,
    reason          TEXT,
    status          ENUM('pending','approved','rejected','completed') NOT NULL DEFAULT 'pending',
    admin_note      TEXT,
    processed_by    BIGINT NULL,
    processed_at    DATETIME NULL,
    requested_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_refunds_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_refunds_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    INDEX idx_refunds_status (status),
    INDEX idx_refunds_order (order_id)
) ENGINE=InnoDB;

-- ============================================================
-- 12. REVIEWS  (đánh giá dịch vụ)
-- ============================================================
DROP TABLE IF EXISTS reviews;
CREATE TABLE reviews (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id           CHAR(36) NOT NULL UNIQUE,
    service_id          BIGINT NOT NULL,
    user_id             BIGINT NOT NULL,
    order_id            BIGINT NULL,                    -- chỉ review khi đã booking
    rating              TINYINT NOT NULL,               -- 1..5
    comment             TEXT,
    status              ENUM('approved','hidden','spam') NOT NULL DEFAULT 'approved',
    partner_reply_text  TEXT,
    partner_replied_at  DATETIME NULL,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reviews_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_reviews_order   FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE SET NULL,
    INDEX idx_reviews_service (service_id),
    INDEX idx_reviews_user (user_id),
    INDEX idx_reviews_status (status)
) ENGINE=InnoDB;

-- ============================================================
-- 13. FAVORITES  (user lưu dịch vụ yêu thích)
-- ============================================================
DROP TABLE IF EXISTS favorites;
CREATE TABLE favorites (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    service_id  BIGINT NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fav_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    CONSTRAINT fk_fav_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
    UNIQUE KEY uq_favorite (user_id, service_id)
) ENGINE=InnoDB;

-- ============================================================
-- 14. PAYOUT_REQUESTS  (đối tác yêu cầu rút tiền)
-- ============================================================
DROP TABLE IF EXISTS payout_requests;
CREATE TABLE payout_requests (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id       CHAR(36) NOT NULL UNIQUE,
    partner_id      BIGINT NOT NULL,
    amount          BIGINT NOT NULL,
    method          VARCHAR(40) NOT NULL DEFAULT 'bank_transfer',
    bank_name       VARCHAR(120),
    account_number  VARCHAR(50),
    account_holder  VARCHAR(200),
    note            TEXT,
    status          ENUM('pending','approved','rejected','completed') NOT NULL DEFAULT 'pending',
    transaction_id  VARCHAR(100),
    admin_note      TEXT,
    processed_by    BIGINT NULL,
    processed_at    DATETIME NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payout_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE,
    INDEX idx_payout_partner (partner_id),
    INDEX idx_payout_status (status)
) ENGINE=InnoDB;

-- ============================================================
-- 15. LEADS  (khách hàng tiềm năng cho partner)
-- ============================================================
DROP TABLE IF EXISTS leads;
CREATE TABLE leads (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id       CHAR(36) NOT NULL UNIQUE,
    partner_id      BIGINT NOT NULL,
    name            VARCHAR(120) NOT NULL,
    email           VARCHAR(160),
    phone           VARCHAR(20),
    source          VARCHAR(40),                       -- 'web' | 'phone' | 'zalo' | 'facebook'
    service         VARCHAR(200),                      -- tên dịch vụ quan tâm
    status          ENUM('new','contacted','qualified','lost','won') NOT NULL DEFAULT 'new',
    interactions    INT DEFAULT 0,
    last_contact_at DATETIME NULL,
    notes           TEXT,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_leads_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE,
    INDEX idx_leads_partner (partner_id),
    INDEX idx_leads_status (status)
) ENGINE=InnoDB;

-- ============================================================
-- 16. NOTIFICATIONS  (thông báo cho user/partner/admin)
-- ============================================================
DROP TABLE IF EXISTS notifications;
CREATE TABLE notifications (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id       CHAR(36) NOT NULL UNIQUE,
    recipient_id    BIGINT NOT NULL,                    -- user_id
    recipient_role  ENUM('user','admin','partner') NOT NULL,
    type            VARCHAR(40) NOT NULL,               -- 'new_order' | 'order_paid' | 'new_review' | 'payout_done' | 'system'
    title           VARCHAR(255) NOT NULL,
    body            TEXT,
    link            VARCHAR(500),
    is_read         BOOLEAN DEFAULT FALSE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notif_recipient (recipient_id, is_read),
    INDEX idx_notif_created (created_at DESC)
) ENGINE=InnoDB;

-- ============================================================
-- 17. SUPPORT_TICKETS  (hỗ trợ khách hàng)
-- ============================================================
DROP TABLE IF EXISTS support_tickets;
CREATE TABLE support_tickets (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id       CHAR(36) NOT NULL UNIQUE,
    sender_id       BIGINT NULL,                       -- user_id hoặc partner_id
    sender_type     ENUM('user','partner') NOT NULL,
    sender_email    VARCHAR(160),
    subject         VARCHAR(255) NOT NULL,
    category        VARCHAR(60),                       -- 'booking' | 'payment' | 'refund' | 'account' | 'partner' | 'other'
    priority        ENUM('low','normal','high','urgent') NOT NULL DEFAULT 'normal',
    status          ENUM('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
    assigned_to     BIGINT NULL,                       -- admin_id
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ticket_status (status),
    INDEX idx_ticket_sender (sender_id)
) ENGINE=InnoDB;

DROP TABLE IF EXISTS support_messages;
CREATE TABLE support_messages (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    ticket_id       BIGINT NOT NULL,
    sender_id       BIGINT NULL,
    sender_type     ENUM('user','partner','admin') NOT NULL,
    body            TEXT NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_msg_ticket FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
    INDEX idx_msg_ticket (ticket_id, created_at)
) ENGINE=InnoDB;

-- ============================================================
-- 18. TRAVEL_GUIDES  (cẩm nang du lịch)
-- ============================================================
DROP TABLE IF EXISTS guide_categories;
CREATE TABLE guide_categories (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(50) NOT NULL UNIQUE,
    label           VARCHAR(120) NOT NULL,
    icon            VARCHAR(20),                       -- emoji hoặc code lucide
    color           VARCHAR(80),                       -- tailwind class
    display_order   INT DEFAULT 0,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

DROP TABLE IF EXISTS travel_guides;
CREATE TABLE travel_guides (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id       CHAR(36) NOT NULL UNIQUE,
    slug            VARCHAR(300) NOT NULL UNIQUE,
    title           VARCHAR(255) NOT NULL,
    excerpt         VARCHAR(500),
    category_id     BIGINT NULL,
    tags_json       TEXT,                              -- ['biển','check-in', ...]
    read_time       INT DEFAULT 5,                     -- phút
    hero_image      VARCHAR(500),
    gallery_json    TEXT,                              -- mảng URL
    sections_json   TEXT,                              -- [{ heading, body }]
    author_id       BIGINT NULL,                       -- admin user
    author_name     VARCHAR(120),
    author_avatar   VARCHAR(500),
    featured         BOOLEAN DEFAULT FALSE,
    status          ENUM('draft','published') NOT NULL DEFAULT 'published',
    published_at    DATETIME NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_guide_category FOREIGN KEY (category_id) REFERENCES guide_categories(id) ON DELETE SET NULL,
    CONSTRAINT fk_guide_author   FOREIGN KEY (author_id)   REFERENCES users(id)         ON DELETE SET NULL,
    INDEX idx_guide_status (status),
    INDEX idx_guide_category (category_id)
) ENGINE=InnoDB;

DROP TABLE IF EXISTS popular_tags;
CREATE TABLE popular_tags (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(50) NOT NULL UNIQUE,
    label           VARCHAR(80) NOT NULL,
    display_order   INT DEFAULT 0
) ENGINE=InnoDB;

-- ============================================================
-- 19. AUDIT_LOG  (admin actions)
-- ============================================================
DROP TABLE IF EXISTS audit_logs;
CREATE TABLE audit_logs (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_id        BIGINT NULL,                       -- admin user_id
    actor_name      VARCHAR(120),
    action          VARCHAR(60) NOT NULL,              -- 'refund' | 'user_ban' | 'partner_approve' | ...
    target_type     VARCHAR(40),                       -- 'order' | 'user' | 'partner' | 'service' | 'review'
    target_id       VARCHAR(60),
    detail          TEXT,
    meta_json       TEXT,
    ip_address      VARCHAR(45),
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_actor (actor_id),
    INDEX idx_audit_action (action),
    INDEX idx_audit_created (created_at DESC)
) ENGINE=InnoDB;

-- ============================================================
-- 20. SITE_SETTINGS  (cấu hình chung)
-- ============================================================
DROP TABLE IF EXISTS site_settings;
CREATE TABLE site_settings (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    section         VARCHAR(40) NOT NULL UNIQUE,       -- 'general' | 'hero' | 'notifications' | 'security' | 'payment'
    data_json       LONGTEXT NOT NULL,
    updated_by      BIGINT NULL,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- SEED DATA
-- ============================================================
-- BCrypt hash cho "123456" (cost 10):
--   $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy

INSERT INTO users (public_id, full_name, email, phone, password_hash, role, status, email_verified_at, phone_verified_at)
VALUES
  (UUID(), 'Người dùng Test',  'user@test.com',    '+84901234567', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'user',    'active', NOW(), NOW()),
  (UUID(), 'Quản trị viên',    'admin@test.com',   '+84900000001', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin',   'active', NOW(), NOW()),
  (UUID(), 'Đối tác Test',     'partner@test.com', '+84900000002', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'partner', 'active', NOW(), NOW()),
  (UUID(), 'Nguyễn Văn A',     'nguyenvana@test.com', '+84901111111', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'user', 'active', NOW(), NOW());

INSERT INTO partners (public_id, user_id, company_name, category, address, city, representative_name, representative_phone, rating, total_revenue, status, approved_at)
SELECT UUID(), id, 'Công ty TNHH Du lịch VinTravel', 'tour', '12 Trần Phú', 'Đà Nẵng', 'Đối tác Test', '+84900000002', 4.6, 156000000, 'approved', NOW()
FROM users WHERE email = 'partner@test.com';

INSERT INTO destinations (public_id, name, slug, region, image_url, description, display_order) VALUES
  (UUID(), 'Nha Trang', 'nha-trang', 'Miền Trung', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800', 'Thành phố biển nổi tiếng', 1),
  (UUID(), 'Phú Quốc',  'phu-quoc',  'Miền Nam',   'https://images.unsplash.com/photo-1559128010-7c1ad6e1b6a5?w=800', 'Đảo ngọc thiên đường',     2),
  (UUID(), 'Đà Nẵng',   'da-nang',   'Miền Trung', 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800', 'Thành phố đáng sống',       3),
  (UUID(), 'Sapa',      'sapa',      'Miền Bắc',   'https://images.unsplash.com/photo-1570366583862-f91883984fde?w=800', 'Ruộng bậc thang hùng vĩ', 4),
  (UUID(), 'Hạ Long',   'ha-long',   'Miền Bắc',   'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=800', 'Vịnh biển di sản',         5);

INSERT INTO banners (public_id, image_url, title, subtitle, link, display_order, active) VALUES
  (UUID(), 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1920&q=80', 'Khám phá Vịnh Hạ Long', 'Du lịch biển đảo tuyệt vời', '/search?type=tour&location=Hạ Long', 1, TRUE),
  (UUID(), 'https://images.unsplash.com/photo-1528127269322-539801943592?w=1920&q=80', 'Mùa hè rực rỡ',          'Ưu đãi lên đến 50%',          '/search?type=tour',                2, TRUE),
  (UUID(), 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=1920&q=80', 'Tour Nha Trang 2026',    'Đặt ngay hôm nay',             '/search?type=tour&location=Nha Trang', 3, TRUE);

INSERT INTO vouchers (public_id, code, title, description, discount_type, discount_value, min_order_value, max_discount, quantity, used, valid_from, valid_to, status) VALUES
  (UUID(), 'SUMMER50',  'Giảm 50K cho đơn từ 500K', 'Áp dụng tất cả dịch vụ',     'fixed',      50000,    500000,    50000,   100, 45, '2026-07-01', '2026-08-31', 'active'),
  (UUID(), 'NEWUSER10', 'Giảm 10% cho người mới',   'Chỉ áp dụng cho đăng ký mới', 'percentage', 10,       0,         200000,  500, 123,'2026-01-01', '2026-12-31', 'active'),
  (UUID(), 'VIP20',     'Giảm 20% cho khách VIP',    'Khách hàng VIP',              'percentage', 20,       1000000,   500000,  50,  12, '2026-06-01', '2026-12-31', 'active');

INSERT INTO guide_categories (code, label, icon, color, display_order) VALUES
  ('all',            'Tất cả',     '🧭', 'bg-gray-100 text-gray-700',    0),
  ('kinh-nghiem',    'Kinh nghiệm','💡', 'bg-blue-100 text-blue-700',     1),
  ('diem-den',       'Điểm đến',   '📍', 'bg-green-100 text-green-700',   2),
  ('am-thuc',        'Ẩm thực',    '🍜', 'bg-orange-100 text-orange-700', 3),
  ('lu-hanh',        'Lữ hành',    '🧳', 'bg-purple-100 text-purple-700', 4),
  ('luu-tru',        'Lưu trú',    '🏨', 'bg-pink-100 text-pink-700',     5);

INSERT INTO site_settings (section, data_json) VALUES
  ('general', JSON_OBJECT(
    'siteName','VinTravel','logoText','V',
    'supportEmail','support@vintravel.com','hotline','1900 1234',
    'address','Hà Nội, Việt Nam','timezone','GMT+7',
    'currency','VND','language','vi',
    'description','Nền tảng đặt tour, khách sạn, vé vui chơi hàng đầu Việt Nam',
    'facebook','https://facebook.com/vintravel','youtube','https://youtube.com/@vintravel',
    'tiktok','https://tiktok.com/@vintravel','zalo','https://zalo.me/vintravel'
  )),
  ('payment', JSON_OBJECT(
    'bankName','Vietcombank','bankAccount','0123456789','bankHolder','CÔNG TY TNHH VINTRAVEL',
    'enableQr',TRUE,'enableCard',TRUE,'enableBanking',TRUE,'enableEWallet',TRUE
  )),
  ('notifications', JSON_OBJECT(
    'newOrder',TRUE,'newPartner',TRUE,'newUser',FALSE,
    'systemAlerts',TRUE,'weeklyReport',TRUE,
    'emailChannel',TRUE,'pushChannel',FALSE
  )),
  ('security', JSON_OBJECT(
    'twoFactor',FALSE,'sessionTimeout',60,
    'passwordMinLength',8,'requireStrongPassword',TRUE
  ));

-- ============================================================
-- Tổng kết sơ đồ (comment cho documentation)
-- ============================================================
-- Gồm 20 bảng, phục vụ đủ 3 giao diện:
--
-- [PUBLIC]    HomePage, SearchPage, HotelDetailPage, TourDetailPage,
--             TransportDetailPage, PaymentPage
--   → destinations, services, hotel_rooms, banners, vouchers,
--     reviews, favorites, travel_guides, guide_categories, popular_tags,
--     site_settings.hero, partner (read)
--
-- [PARTNER]   Dashboard, Bookings, BookingDetail, Transport, Leads,
--             Services, Payouts, Reviews
--   → partners, services, hotel_rooms, orders, payments, refunds,
--     reviews, leads, payout_requests, notifications, site_settings.payment
--
-- [ADMIN]     Dashboard, Users, Partners, Orders, OrderDetail, Banners,
--             Vouchers, Reports, Services, Refunds, Withdrawals, Reviews,
--             TravelGuides, Support, AuditLog
--   → toàn bộ bảng, đặc biệt: users, partners, audit_logs, email_templates,
--     login_audits, support_tickets, support_messages, email_templates,
--     site_settings (tất cả section)
-- ============================================================
