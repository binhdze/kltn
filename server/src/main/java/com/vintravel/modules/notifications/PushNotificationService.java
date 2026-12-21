package com.vintravel.modules.notifications;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PushNotificationService {
    private static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

    private final PushDeviceTokenRepository repository;

    @Value("${push-notifications.enabled:false}")
    private boolean enabled;

    @Transactional
    public PushDeviceToken register(String token, String platform, String deviceId) {
        Long userId = CurrentUser.id();
        if (userId == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        if (token == null || !token.startsWith("ExponentPushToken[") || token.length() > 255) {
            throw ApiException.badRequest("INVALID_PUSH_TOKEN", "Expo push token không hợp lệ");
        }

        PushDeviceToken entity = repository.findByToken(token).orElseGet(PushDeviceToken::new);
        entity.setUserId(userId);
        entity.setToken(token);
        entity.setPlatform(platform == null ? "unknown" : platform.substring(0, Math.min(platform.length(), 20)));
        entity.setDeviceId(deviceId == null ? null : deviceId.substring(0, Math.min(deviceId.length(), 160)));
        entity.setActive(true);
        return repository.save(entity);
    }

    @Transactional
    public void unregister(String token) {
        Long userId = CurrentUser.id();
        repository.findByToken(token).ifPresent(entity -> {
            if (!entity.getUserId().equals(userId)) {
                throw ApiException.forbidden("FORBIDDEN", "Không có quyền xóa thiết bị này");
            }
            entity.setActive(false);
            repository.save(entity);
        });
    }

    @Async
    public void send(Long userId, String title, String body, String link) {
        if (!enabled || userId == null) return;
        for (PushDeviceToken device : repository.findAllByUserIdAndActiveTrue(userId)) {
            try {
                Map<String, Object> payload = new LinkedHashMap<>();
                payload.put("to", device.getToken());
                payload.put("sound", "default");
                payload.put("title", title);
                payload.put("body", body == null ? "" : body);
                payload.put("data", Map.of("link", link == null ? "" : link));
                RestClient.create().post()
                    .uri(EXPO_PUSH_URL)
                    .header("Accept", "application/json")
                    .header("Content-Type", "application/json")
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();
            } catch (Exception exception) {
                log.warn("[Push] Không gửi được tới user={} device={}: {}",
                    userId, device.getId(), exception.getMessage());
            }
        }
    }
}
