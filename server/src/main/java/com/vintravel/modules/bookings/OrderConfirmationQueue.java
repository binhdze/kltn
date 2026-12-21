package com.vintravel.modules.bookings;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Component
@RequiredArgsConstructor
class OrderConfirmationQueue {
    private final JdbcTemplate jdbc;

    void enqueue(OrderEntity order) {
        if (!OrderCheckInService.bookingConfirmed(order)) return;
        jdbc.update("""
            INSERT INTO order_confirmation_emails (order_id, attempts, next_attempt_at)
            VALUES (?, 0, ?) ON DUPLICATE KEY UPDATE order_id = order_id
            """, order.getId(), Timestamp.from(Instant.now()));
    }

    List<Long> due() {
        return jdbc.queryForList("""
            SELECT order_id FROM order_confirmation_emails
            WHERE sent_at IS NULL AND next_attempt_at <= ?
            ORDER BY next_attempt_at LIMIT 20
            """, Long.class, Timestamp.from(Instant.now()));
    }

    boolean claim(Long id) {
        Instant now = Instant.now();
        return jdbc.update("""
            UPDATE order_confirmation_emails SET attempts = attempts + 1, next_attempt_at = ?
            WHERE order_id = ? AND sent_at IS NULL AND next_attempt_at <= ?
            """, Timestamp.from(now.plus(Duration.ofMinutes(5))), id, Timestamp.from(now)) == 1;
    }

    void delivered(Long id) {
        jdbc.update("UPDATE order_confirmation_emails SET sent_at = ?, next_attempt_at = NULL WHERE order_id = ?",
            Timestamp.from(Instant.now()), id);
    }

    void stop(Long id) {
        jdbc.update("UPDATE order_confirmation_emails SET next_attempt_at = NULL WHERE order_id = ?", id);
    }

    void retry(Long id) {
        Integer attempts = jdbc.query("SELECT attempts FROM order_confirmation_emails WHERE order_id = ?",
            rs -> rs.next() ? rs.getInt(1) : null, id);
        if (attempts == null) return;
        long delay = Math.min(60, 1L << Math.min(attempts - 1, 6));
        jdbc.update("""
            UPDATE order_confirmation_emails SET next_attempt_at = ?
            WHERE order_id = ? AND sent_at IS NULL
            """, Timestamp.from(Instant.now().plus(Duration.ofMinutes(delay))), id);
    }
}
