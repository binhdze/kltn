-- ============================================================
-- Partner Registration (Flow B: admin approval queue).
-- ============================================================
-- Mục đích:
--   - Lưu các đơn đăng ký đối tác MỚI trước khi admin duyệt.
--   - Khác với bảng `partners` (đối tác đã được tạo user/active),
--     bảng này là hàng chờ pending/rejected/approved.
--   - File giấy phép lưu URL + public_id + metadata ở bảng riêng
--     `partner_registration_files` (FK public_id).
--   - Audit (admin duyệt/từ chối/xem) thông qua `reviewed_*` và
--     `rejection_reason` để giữ lịch sử thay vì xoá row.

CREATE TABLE IF NOT EXISTS partner_registrations (
    id                       BIGINT       NOT NULL AUTO_INCREMENT,
    public_id                CHAR(36)     NOT NULL,

    -- Thông tin công ty
    company_name             VARCHAR(200) NOT NULL,
    tax_code                 VARCHAR(50)  NULL,
    category                 VARCHAR(16)  NOT NULL,
    address                  TEXT         NULL,
    city                     VARCHAR(100) NULL,
    website                  VARCHAR(255) NULL,

    -- File giấy phép kinh doanh (Cloudinary URL)
    business_license_url     VARCHAR(500) NULL,
    business_license_public_id VARCHAR(255) NULL,

    -- Người đại diện
    representative_name      VARCHAR(120) NOT NULL,
    representative_phone     VARCHAR(20)  NOT NULL,
    representative_email     VARCHAR(160) NULL,

    -- Tài khoản đăng ký (chưa active)
    account_email            VARCHAR(160) NOT NULL,
    account_phone            VARCHAR(20)  NOT NULL,
    password_hash            VARCHAR(255) NULL,

    -- Workflow: pending → approved / rejected / cancelled
    status                   VARCHAR(16)  NOT NULL DEFAULT 'pending',
    rejection_reason         TEXT         NULL,

    -- Audit (admin duyệt/từ chối)
    reviewed_at              DATETIME     NULL,
    reviewed_by              BIGINT       NULL,

    created_at               DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at               DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_partner_reg_public_id (public_id),
    INDEX idx_partner_reg_status (status),
    INDEX idx_partner_reg_category (category),
    INDEX idx_partner_reg_email (account_email),
    INDEX idx_partner_reg_phone (account_phone),
    INDEX idx_partner_reg_tax (tax_code),
    INDEX idx_partner_reg_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
