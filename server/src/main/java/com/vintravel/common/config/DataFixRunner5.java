package com.vintravel.common.config;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * DataFixRunner5 — Migration tự động các thay đổi schema nhỏ
 * Idempotent: kiểm tra cột đã tồn tại trước khi ALTER.
 *
 *   1. Thêm logo_url VARCHAR(500) cho partners (nếu chưa có).
 *   2. Bổ sung comment cho các cột image để document rõ convention
 *      "toàn bộ ảnh phải upload qua Cloudinary → lưu URL vào DB".
 *
 * Chạy sau các DataFixRunner khác nhưng trước khi app sẵn sàng.
 */
@Slf4j
@Component
@Order(10)
public class DataFixRunner5 implements CommandLineRunner {

    @PersistenceContext
    private EntityManager em;

    @Override
    @Transactional
    public void run(String... args) {
        try {
            // 1. partners.logo_url
            if (!columnExists("partners", "logo_url")) {
                em.createNativeQuery(
                    "ALTER TABLE partners ADD COLUMN logo_url VARCHAR(500) DEFAULT NULL AFTER business_license_url"
                ).executeUpdate();
                log.info("[DataFixRunner5] Đã thêm cột partners.logo_url");
            } else {
                log.info("[DataFixRunner5] partners.logo_url đã tồn tại — bỏ qua");
            }

            // 2. Bổ sung comment cho các cột image — không bắt buộc nhưng giúp maintain
            try {
                em.createNativeQuery(
                    "ALTER TABLE users MODIFY COLUMN avatar_url VARCHAR(500) DEFAULT NULL " +
                    "COMMENT 'Cloudinary URL — tải qua POST /api/files/upload/avatars'"
                ).executeUpdate();
            } catch (Exception e) {
                log.debug("[DataFixRunner5] users.avatar_url comment skipped: {}", e.getMessage());
            }
            try {
                em.createNativeQuery(
                    "ALTER TABLE partners MODIFY COLUMN business_license_url VARCHAR(500) DEFAULT NULL " +
                    "COMMENT 'Cloudinary URL — giấy phép kinh doanh, tải qua POST /api/files/upload/partner-licenses'"
                ).executeUpdate();
            } catch (Exception e) {
                log.debug("[DataFixRunner5] partners.business_license_url comment skipped: {}", e.getMessage());
            }
            try {
                em.createNativeQuery(
                    "ALTER TABLE partners MODIFY COLUMN logo_url VARCHAR(500) DEFAULT NULL " +
                    "COMMENT 'Cloudinary URL — logo/avatar của partner'"
                ).executeUpdate();
            } catch (Exception e) {
                log.debug("[DataFixRunner5] partners.logo_url comment skipped: {}", e.getMessage());
            }

            log.info("[DataFixRunner5] Hoàn tất migration schema.");
        } catch (Exception e) {
            log.warn("[DataFixRunner5] Lỗi (không chặn app): {}", e.getMessage());
        }
    }

    /**
     * Kiểm tra cột đã tồn tại chưa — dùng information_schema.
     * MySQL INFORMATION_SCHEMA có row cho mỗi (table, column).
     */
    private boolean columnExists(String tableName, String columnName) {
        Long count = ((Number) em.createNativeQuery(
            "SELECT COUNT(*) FROM information_schema.columns " +
            "WHERE table_schema = DATABASE() AND table_name = :t AND column_name = :c"
        ).setParameter("t", tableName).setParameter("c", columnName).getSingleResult()).longValue();
        return count > 0;
    }
}
