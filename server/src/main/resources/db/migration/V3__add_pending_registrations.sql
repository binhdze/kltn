-- Pending email registrations.
-- Chỉ tạo row trong `users` SAU khi OTP verify thành công.
-- Cleanup tự động bằng scheduled job (>= 24h sau khi OTP hết hạn).

CREATE TABLE IF NOT EXISTS pending_registrations (
    id                  BIGINT       NOT NULL AUTO_INCREMENT,
    email               VARCHAR(255) NOT NULL,
    password_hash       VARCHAR(255) NOT NULL,
    otp_hash            VARCHAR(255) NOT NULL,
    otp_expires_at      DATETIME     NOT NULL,
    -- Optional profile snapshot (filled in at verify step or null if pending).
    full_name           VARCHAR(255) NULL,
    phone               VARCHAR(32)  NULL,
    gender              VARCHAR(16)  NULL,
    date_of_birth       DATE         NULL,
    address             VARCHAR(500) NULL,
    ip_address          VARCHAR(64)  NULL,
    user_agent          VARCHAR(512) NULL,
    attempts            INT          NOT NULL DEFAULT 0,
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_pending_email (email),
    INDEX idx_pending_otp_expires (otp_expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
