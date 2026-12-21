package com.vintravel.modules.bookings;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * PaymentTransactionEntity — log mỗi lần provider callback về (kể cả duplicate).
 *
 * Lưu raw payload + signature để:
 *   - Audit sau này
 *   - Replay debug nếu cần
 *   - Phát hiện signature giả
 *
 * KHÔNG lưu secret key, không lưu card number, không lưu thông tin nhạy cảm.
 */
@Entity
@Table(name = "payment_transactions",
        indexes = {
            @Index(name = "idx_pmt_txn_payment", columnList = "payment_id"),
            @Index(name = "idx_pmt_txn_provider_txn", columnList = "provider_txn_id")
        })
@Getter @Setter
public class PaymentTransactionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "payment_id", nullable = false)
    private Long paymentId;

    @Column(nullable = false, length = 32)
    private String provider;

    @Column(name = "provider_txn_id", length = 128)
    private String providerTxnId;

    @Column(nullable = false)
    private Long amount;

    @Column(nullable = false, length = 16)
    private String status;

    @Column(name = "raw_payload", columnDefinition = "TEXT")
    private String rawPayload;

    @Column(length = 256)
    private String signature;

    @CreationTimestamp
    @Column(name = "processed_at", updatable = false, nullable = false)
    private LocalDateTime processedAt;
}
