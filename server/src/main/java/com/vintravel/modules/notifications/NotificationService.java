package com.vintravel.modules.notifications;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository repo;
    private final PushNotificationService pushNotificationService;

    public List<NotificationEntity> mine() {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        return repo.findTop50ByRecipientIdOrderByCreatedAtDesc(uid);
    }

    public long unreadCount() {
        Long uid = CurrentUser.id();
        if (uid == null) return 0;
        return repo.countByRecipientIdAndReadFalse(uid);
    }

    @Transactional
    public NotificationEntity markRead(Long id) {
        Long uid = CurrentUser.id();
        NotificationEntity n = repo.findById(id)
            .orElseThrow(() -> ApiException.notFound("NOTIFICATION_NOT_FOUND", "Không tìm thấy"));
        if (!n.getRecipientId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        n.setRead(true);
        return repo.save(n);
    }

    @Transactional
    public long markAllRead() {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        List<NotificationEntity> notifications = repo.findAllByRecipientId(uid);
        long changed = 0;
        for (NotificationEntity notification : notifications) {
            if (!Boolean.TRUE.equals(notification.getRead())) {
                notification.setRead(true);
                changed++;
            }
        }
        repo.saveAll(notifications);
        return changed;
    }

    @Transactional
    public NotificationEntity create(Long recipientId,
                                     NotificationEntity.RecipientRole role,
                                     String type, String title, String body, String link) {
        NotificationEntity n = new NotificationEntity();
        n.setPublicId(UUID.randomUUID().toString());
        n.setRecipientId(recipientId);
        n.setRecipientRole(role);
        n.setType(type);
        n.setTitle(title);
        n.setBody(body);
        n.setLink(link);
        n.setRead(false);
        NotificationEntity saved = repo.save(n);
        pushNotificationService.send(recipientId, title, body, link);
        return saved;
    }
}
