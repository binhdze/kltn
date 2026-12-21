package com.vintravel.modules.notifications;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<NotificationEntity, Long> {
    List<NotificationEntity> findTop50ByRecipientIdOrderByCreatedAtDesc(Long recipientId);
    List<NotificationEntity> findAllByRecipientId(Long recipientId);
    long countByRecipientIdAndReadFalse(Long recipientId);
}
