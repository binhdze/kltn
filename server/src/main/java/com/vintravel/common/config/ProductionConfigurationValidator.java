package com.vintravel.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@Profile("prod")
public class ProductionConfigurationValidator implements ApplicationRunner {

    @Value("${jwt.access-secret:}") private String accessSecret;
    @Value("${jwt.refresh-secret:}") private String refreshSecret;
    @Value("${cors.allowed-origins:}") private String allowedOrigins;
    @Value("${spring.mail.username:}") private String mailUsername;
    @Value("${spring.mail.password:}") private String mailPassword;
    @Value("${storage.type:local}") private String storageType;
    @Value("${storage.s3.bucket:}") private String s3Bucket;

    @Override
    public void run(ApplicationArguments args) {
        List<String> errors = new ArrayList<>();
        requireSecret(errors, "JWT_ACCESS_SECRET", accessSecret);
        requireSecret(errors, "JWT_REFRESH_SECRET", refreshSecret);
        if (allowedOrigins.isBlank() || allowedOrigins.contains("localhost") || allowedOrigins.contains("127.0.0.1")) {
            errors.add("CORS_ALLOWED_ORIGINS must contain the production frontend domain");
        }
        if (mailUsername.isBlank() || mailPassword.isBlank()) errors.add("SMTP credentials are required");
        if (!"s3".equalsIgnoreCase(storageType) || s3Bucket.isBlank()) errors.add("Production storage must use a configured private S3 bucket");
        if (!errors.isEmpty()) {
            throw new IllegalStateException("Unsafe production configuration: " + String.join("; ", errors));
        }
    }

    private void requireSecret(List<String> errors, String name, String value) {
        if (value == null || value.length() < 32 || value.contains("CHANGE_ME")) {
            errors.add(name + " must be at least 32 characters and must not use the default value");
        }
    }
}
