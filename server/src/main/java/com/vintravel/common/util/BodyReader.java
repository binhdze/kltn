package com.vintravel.common.util;

import java.util.Map;

/**
 * Helper đọc Map JSON body, chấp nhận cả camelCase và snake_case key.
 *
 * Backend dùng Jackson SNAKE_CASE strategy, nhưng FE gửi camelCase JSON body
 * (đã được axios interceptor chuyển sang snake_case). Tuy nhiên một số endpoint
 * dùng @RequestBody Map<String, String> nên không qua Jackson deserialization —
 * chúng nhận trực tiếp key FE gửi (đã snake_case sau interceptor).
 *
 * Utility này đọc key, thử cả camelCase lẫn snake_case.
 */
public final class BodyReader {

    private BodyReader() {}

    /** Đọc string value từ map, thử cả camelCase và snake_case. */
    public static String get(Map<String, String> body, String camelKey) {
        if (body == null) return null;
        String snakeKey = camelToSnake(camelKey);
        String v = body.get(camelKey);
        if (v != null && !v.isBlank()) return v;
        v = body.get(snakeKey);
        if (v != null && !v.isBlank()) return v;
        // Thử ngược lại: snake key đang là camelCase
        v = body.get(camelKey);
        if (v != null && !v.isBlank()) return v;
        return null;
    }

    /** Đọc enum value từ map. */
    public static <E extends Enum<E>> E getEnum(Map<String, String> body, String camelKey, Class<E> enumClass) {
        String v = get(body, camelKey);
        if (v == null || v.isBlank()) return null;
        try {
            return Enum.valueOf(enumClass, v.toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static String camelToSnake(String str) {
        return str.replaceAll("([a-z])([A-Z])", "$1_$2").toLowerCase();
    }
}
