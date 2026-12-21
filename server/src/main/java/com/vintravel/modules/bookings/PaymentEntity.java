package com.vintravel.modules.bookings;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
@Getter @Setter
public class PaymentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", nullable = false)
    private Long orderId;

    @Column(name = "order_public_id", length = 40)
    private String orderPublicId;

    @Column(name = "order_code", length = 40)
    private String orderCode;

    @Column(nullable = false, length = 40)
    private String method;

    @Column(length = 40)
    private String provider;

    @Column(name = "provider_txn_id", length = 100)
    private String providerTxnId;

    @Column(nullable = false)
    private Long amount;

    @Column(length = 10)
    private String currency = "VND";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.pending;

    @Column(name = "transaction_id", unique = true, length = 100)
    private String transactionId;

    @Column(name = "qr_code_url", length = 500)
    private String qrCodeUrl;

    @Column(name = "checkout_url", length = 500)
    private String checkoutUrl;

    @Column(name = "bank_name", length = 120)
    private String bankName;

    @Column(name = "bank_account", length = 50)
    private String bankAccount;

    @Column(name = "bank_holder", length = 200)
    private String bankHolder;

    @Column(name = "transfer_content", length = 200)
    private String transferContent;

    @Column(name = "attempt_no")
    private Integer attemptNo = 1;

    @Column(name = "expired_at")
    private LocalDateTime expiredAt;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "raw_response_json", columnDefinition = "TEXT")
    @JsonIgnore
    private String rawResponseJson;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum Status { pending, success, failed, refunded }
}
