package com.vintravel.modules.chat;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "conversations")
@Getter @Setter
public class ConversationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, columnDefinition = "CHAR(36)")
    private String publicId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "partner_id", nullable = false)
    private Long partnerId;

    @Column(name = "booking_id")
    private Long bookingId;

    @Column(name = "service_id")
    private Long serviceId;

    @Column(length = 255)
    private String subject;

    @Column(name = "last_message_at")
    private LocalDateTime lastMessageAt;

    @Column(name = "user_unread", nullable = false)
    private Integer userUnread = 0;

    @Column(name = "partner_unread", nullable = false)
    private Integer partnerUnread = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.open;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum Status { open, archived, closed }
}
