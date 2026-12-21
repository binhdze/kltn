package com.vintravel.modules.bookings;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "order_confirmation_emails", indexes = @Index(name = "idx_confirmation_email_due", columnList = "next_attempt_at"))
class OrderConfirmationEmail {
    @Id
    @Column(name = "order_id")
    private Long orderId;
    @Column(nullable = false)
    private int attempts;
    private Instant nextAttemptAt;
    private Instant sentAt;
}
