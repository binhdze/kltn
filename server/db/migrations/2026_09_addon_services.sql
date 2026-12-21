-- =============================================================
-- VinTravel - Migration: tạo bảng addon_services (dịch vụ cộng thêm)
-- File: server/db/migrations/2026_09_addon_services.sql
-- =============================================================

CREATE TABLE IF NOT EXISTS addon_services (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id           CHAR(36) NOT NULL UNIQUE,
    name                VARCHAR(200) NOT NULL,
    name_en             VARCHAR(200),
    slug                VARCHAR(220) NOT NULL UNIQUE,
    short_description   VARCHAR(500),
    description         TEXT,
    icon                VARCHAR(20),
    image_url           VARCHAR(500),
    category            VARCHAR(50),
    pricing_unit        VARCHAR(30) DEFAULT 'per_booking',
    price               BIGINT NOT NULL DEFAULT 0,
    max_price           BIGINT,
    duration_minutes    INT,
    featured            BOOLEAN NOT NULL DEFAULT FALSE,
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    display_order       INT DEFAULT 0,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_addon_active (active),
    INDEX idx_addon_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;