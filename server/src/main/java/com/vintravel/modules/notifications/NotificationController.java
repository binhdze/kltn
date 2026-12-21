package com.vintravel.modules.notifications;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;
    private final PushNotificationService pushNotificationService;

    @GetMapping("/notifications/me")
    public List<NotificationEntity> mine() {
        return service.mine();
    }

    @GetMapping("/notifications/me/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", service.unreadCount());
    }

    @PostMapping("/notifications/{id}/read")
    public NotificationEntity markRead(@PathVariable Long id) {
        return service.markRead(id);
    }

    @PostMapping("/notifications/read-all")
    public Map<String, Long> markAllRead() {
        return Map.of("updated", service.markAllRead());
    }

    @PostMapping("/notifications/push-token")
    public PushDeviceToken registerPushToken(@RequestBody Map<String, String> body) {
        return pushNotificationService.register(body.get("token"), body.get("platform"), body.get("deviceId"));
    }

    @DeleteMapping("/notifications/push-token")
    public Map<String, Boolean> unregisterPushToken(@RequestBody Map<String, String> body) {
        pushNotificationService.unregister(body.get("token"));
        return Map.of("success", true);
    }
}
