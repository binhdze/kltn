package com.vintravel.modules.notifications.dto;

import com.vintravel.modules.notifications.NotificationEntity;

import java.time.LocalDateTime;

public record NotificationDTO(
    Long id,
    String publicId,
    Long recipientId,
    String recipientRole,
    String type,
    String title,
    String body,
    String link,
    String relatedType,
    String relatedId,
    Boolean read,
    LocalDateTime readAt,
    LocalDateTime createdAt
) {
    public static NotificationDTO from(NotificationEntity n) {
        return new NotificationDTO(
            n.getId(),
            n.getPublicId(),
            n.getRecipientId(),
            n.getRecipientRole() != null ? n.getRecipientRole().name() : null,
            n.getType(),
            n.getTitle(),
            n.getBody(),
            n.getLink(),
            n.getRelatedType(),
            n.getRelatedId(),
            n.getRead(),
            n.getReadAt(),
            n.getCreatedAt()
        );
    }
}
