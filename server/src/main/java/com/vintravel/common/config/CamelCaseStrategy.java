package com.vintravel.common.config;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;

/**
 * Naming strategy cho phép cả camelCase lẫn snake_case đều map vào field Java.
 *
 * <p>Khi deserialize: trả về camelCase (Java name) → match được JSON key camelCase.
 * Nếu JSON key snake_case, @JsonAlias trên field sẽ giúp Jackson match.</p>
 *
 * <p>Áp dụng riêng cho các DTO profile cần nhận camelCase input thông qua
 * {@code @JsonNaming} annotation trên DTO.</p>
 */
public class CamelCaseStrategy extends PropertyNamingStrategies.NamingBase {

    private static final long serialVersionUID = 1L;

    public static final CamelCaseStrategy INSTANCE = new CamelCaseStrategy();

    @Override
    public String translate(String input) {
        // Trả về Java name gốc → input key camelCase mapping trực tiếp vào field camelCase.
        return input;
    }
}
