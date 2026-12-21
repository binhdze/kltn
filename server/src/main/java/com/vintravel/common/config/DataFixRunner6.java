package com.vintravel.common.config;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Chạy các ALTER TABLE cần thiết cho hệ thống chat/support.
 * Idempotent — chỉ thực hiện nếu cột chưa tồn tại.
 *
 * Lý do cần: SupportMessage mới thêm field public_id nhưng DB cũ
 * đã có table support_messages không có cột này. Backend phụ thuộc
 * public_id (UNIQUE, NOT NULL), nên phải migrate trước khi query.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataFixRunner6 {

    private final JdbcTemplate jdbc;

    @PostConstruct
    public void migrate() {
        try {
            // 1. support_messages.public_id
            Integer colExists = jdbc.queryForObject(
                "SELECT COUNT(*) FROM information_schema.COLUMNS " +
                "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'support_messages' AND COLUMN_NAME = 'public_id'",
                Integer.class);
            if (colExists == null || colExists == 0) {
                log.info("[DataFixRunner6] Adding support_messages.public_id column");
                jdbc.execute("ALTER TABLE support_messages ADD COLUMN public_id CHAR(36) NULL AFTER id");
                jdbc.execute("UPDATE support_messages SET public_id = UUID() WHERE public_id IS NULL OR public_id = ''");
                jdbc.execute("ALTER TABLE support_messages MODIFY COLUMN public_id CHAR(36) NOT NULL");
                // Bỏ UNIQUE nếu đã có (tránh duplicate key error)
                Integer idxCount = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM information_schema.STATISTICS " +
                    "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'support_messages' AND INDEX_NAME = 'uq_msg_public_id'",
                    Integer.class);
                if (idxCount == null || idxCount == 0) {
                    try {
                        jdbc.execute("ALTER TABLE support_messages ADD UNIQUE KEY uq_msg_public_id (public_id)");
                    } catch (Exception e) {
                        log.warn("[DataFixRunner6] Cannot add UNIQUE (may have dups): {}", e.getMessage());
                    }
                }
                log.info("[DataFixRunner6] support_messages.public_id migration done");
            } else {
                log.info("[DataFixRunner6] support_messages.public_id already exists, skipping");
            }
        } catch (Exception e) {
            log.warn("[DataFixRunner6] migration error (will continue): {}", e.getMessage());
        }
    }
}
