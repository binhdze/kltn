package com.vintravel.common.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Chặn backend khởi động ở profile prod khi vẫn dùng secret/mật khẩu mẫu.
 * Fail-fast an toàn hơn việc chạy một hệ thống có thể ký JWT bằng khóa mặc định.
 */
@Component
@Profile("prod")
public class ProductionReadinessValidator {

    @Value("${jwt.access-secret:}") private String accessSecret;
    @Value("${jwt.refresh-secret:}") private String refreshSecret;
    @Value("${spring.datasource.password:}") private String databasePassword;
    @Value("${cors.allowed-origins:}") private String allowedOrigins;
    @Value("${payments.demo-mode:false}") private boolean paymentDemoMode;
    @Value("${payments.mock-enabled:false}") private boolean paymentMockEnabled;
    @Value("${spring.mail.username:}") private String mailUsername;
    @Value("${spring.mail.password:}") private String mailPassword;

    @PostConstruct
    void validate() {
        List<String> errors = new ArrayList<>();
        if (paymentDemoMode) errors.add("PAYMENT_DEMO_MODE must be false in production");
        requireSecret("JWT_ACCESS_SECRET", accessSecret, errors);
        requireSecret("JWT_REFRESH_SECRET", refreshSecret, errors);
        if (accessSecret != null && accessSecret.equals(refreshSecret)) {
            errors.add("JWT access/refresh secret phải khác nhau");
        }
        if (blank(databasePassword) || "root".equalsIgnoreCase(databasePassword)
            || databasePassword.toLowerCase().contains("change-this")) {
            errors.add("DB_PASSWORD production không được trống hoặc dùng mật khẩu mẫu");
        }
        String cors = allowedOrigins == null ? "" : allowedOrigins.toLowerCase();
        if (cors.isBlank() || cors.contains("*") || cors.contains("localhost") || cors.contains("127.0.0.1")) {
            errors.add("CORS_ALLOWED_ORIGINS production phải là danh sách HTTPS thực, không dùng wildcard/localhost");
        }
        if (paymentMockEnabled) errors.add("PAYMENTS_MOCK_ENABLED phải là false ở production");
        if (blank(mailUsername) || blank(mailPassword)) {
            errors.add("SMTP production chưa được cấu hình; OTP đăng ký sẽ không hoạt động");
        }
        if (!errors.isEmpty()) {
            throw new IllegalStateException("Cấu hình production không an toàn: " + String.join("; ", errors));
        }
    }

    private static void requireSecret(String name, String value, List<String> errors) {
        String normalized = value == null ? "" : value.trim().toLowerCase();
        if (normalized.length() < 32 || normalized.contains("change_me")
            || normalized.contains("replace-with") || normalized.contains("example")) {
            errors.add(name + " phải là secret ngẫu nhiên tối thiểu 32 ký tự");
        }
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }
}
