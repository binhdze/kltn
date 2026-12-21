package com.vintravel.common.security;

import lombok.extern.slf4j.Slf4j;

import java.time.LocalDateTime;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

/**
 * Rate-limit đơn giản dựa trên in-memory sliding window.
 * Phù hợp với Single-instance app: không cần Redis.
 *
 * Cơ chế:
 *  - Mỗi (key) lưu 1 Deque timestamp của các lần gọi gần đây.
 *  - Khi check(): bỏ các entry quá hạn, đếm còn lại → quyết định allow.
 *  - Mỗi 10 phét tự dọn key rỗng để tránh memory leak.
 *
 * ⚠️ Trong môi trường đa-instance, nên chuyển sang Redis bucket4j.
 */
@Slf4j
public final class RateLimiter {

    private static final ConcurrentHashMap<String, Deque<LocalDateTime>> EVENTS = new ConcurrentHashMap<>();
    private static volatile long lastCleanupAt = System.currentTimeMillis();
    private static final long CLEANUP_INTERVAL_MS = 10 * 60 * 1000L; // 10 phút

    private RateLimiter() {}

    /**
     * Kiểm tra và ghi nhận 1 lần gọi.
     *
     * @param key         định danh client (vd: "register_otp:user@example.com")
     * @param maxRequests số lần cho phép tối đa
     * @param windowSec   khoảng thời gian (giây)
     * @return true nếu còn dưới ngưỡng, false nếu vượt
     */
    public static synchronized boolean tryAcquire(String key, int maxRequests, int windowSec) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowStart = now.minusSeconds(windowSec);

        Deque<LocalDateTime> deque = EVENTS.computeIfAbsent(key, k -> new ConcurrentLinkedDeque<>());

        // Bỏ các entry quá hạn (pollFirst khi peek < windowStart).
        while (!deque.isEmpty() && deque.peekFirst().isBefore(windowStart)) {
            deque.pollFirst();
        }

        if (deque.size() >= maxRequests) {
            log.warn("[RateLimit] blocked key={} size={} max={} window={}s", key, deque.size(), maxRequests, windowSec);
            return false;
        }

        deque.addLast(now);

        // Dọn định kỳ: loại key rỗng / đã hết hạn.
        cleanupIfDue(now);
        return true;
    }

    /** Xoá toàn bộ counter (dùng cho admin reset). */
    public static void reset() {
        EVENTS.clear();
    }

    /** Xoá 1 key. */
    public static void reset(String key) {
        EVENTS.remove(key);
    }

    /** Trả về số lần còn lại trong window (cho response rate-limit). */
    public static synchronized int remaining(String key, int maxRequests, int windowSec) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowStart = now.minusSeconds(windowSec);
        Deque<LocalDateTime> deque = EVENTS.get(key);
        if (deque == null) return maxRequests;
        long count = deque.stream().filter(t -> !t.isBefore(windowStart)).count();
        return (int) Math.max(0, maxRequests - count);
    }

    private static void cleanupIfDue(LocalDateTime _now) {
        long nowMs = System.currentTimeMillis();
        if (nowMs - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
        lastCleanupAt = nowMs;
        // Xoá các key có Deque rỗng (ConcurrentLinkedDeque.isEmpty)
        EVENTS.entrySet().removeIf(e -> e.getValue().isEmpty());
    }
}
