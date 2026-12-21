package com.vintravel.common.util;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * Helper parse JSON column (TEXT) trong DB sang List/Map mà không bao giờ throw exception.
 * Các entity backend lưu imagesJson/amenitiesJson/tagsJson... dưới dạng TEXT (JSON string).
 * Frontend React expect mảng/object — Mapper sẽ parse an toàn, fallback rỗng nếu lỗi.
 */
public final class JsonHelper {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final TypeReference<List<String>> LIST_OF_STRING = new TypeReference<>() {};
    private static final TypeReference<Map<String, Object>> MAP_OF_OBJ = new TypeReference<>() {};

    private JsonHelper() {}

    /** Parse JSON string → List<String>. Trả rỗng nếu null/lỗi. */
    public static List<String> toStringList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            // Chấp nhận cả dạng mảng JSON lẫn dạng string thuần
            if (json.trim().startsWith("[")) {
                return MAPPER.readValue(json, LIST_OF_STRING);
            }
            // String thuần → wrap vào list
            return List.of(MAPPER.readValue(json, String.class));
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    /** Parse JSON string → Map<String,Object>. Trả rỗng nếu null/lỗi. */
    public static Map<String, Object> toMap(String json) {
        if (json == null || json.isBlank()) return Collections.emptyMap();
        try {
            return MAPPER.readValue(json, MAP_OF_OBJ);
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }

    /** Serialize an toàn — trả null nếu lỗi. */
    public static String toJson(Object obj) {
        if (obj == null) return null;
        try {
            return MAPPER.writeValueAsString(obj);
        } catch (Exception e) {
            return null;
        }
    }
}
