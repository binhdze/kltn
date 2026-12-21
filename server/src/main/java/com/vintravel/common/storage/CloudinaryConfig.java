package com.vintravel.common.storage;

import com.cloudinary.Cloudinary;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Map;

/**
 * Cấu hình Cloudinary client.
 * Đọc credentials từ application.yml hoặc environment variable CLOUDINARY_URL.
 */
@Configuration
@Slf4j
public class CloudinaryConfig {

    @Value("${cloudinary.cloud-name:}")
    private String cloudName;

    @Value("${cloudinary.api-key:}")
    private String apiKey;

    @Value("${cloudinary.api-secret:}")
    private String apiSecret;

    @Value("${cloudinary.enabled:false}")
    private boolean enabled;

    @Bean
    public Cloudinary cloudinary() {
        if (!enabled || cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
            log.warn("[Cloudinary] Credentials chưa đầy đủ (enabled={}) — sẽ dùng local storage.", enabled);
            return null;
        }
        log.info("[Cloudinary] Kết nối tới cloud: {}", cloudName);
        return new Cloudinary(Map.of(
            "cloud_name", cloudName,
            "api_key", apiKey,
            "api_secret", apiSecret,
            "secure", true
        ));
    }
}
