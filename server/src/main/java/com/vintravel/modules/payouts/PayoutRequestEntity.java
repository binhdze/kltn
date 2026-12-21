package com.vintravel.modules.payouts;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "payout_requests")
@Getter @Setter
public class PayoutRequestEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, length = 36)
    private String publicId;

    @Column(name = "partner_id", nullable = false)
    private Long partnerId;

    @Column(name = "partner_name", length = 200)
    private String partnerName;

    @Column(name = "partner_email", length = 200)
    private String partnerEmail;

    @Column(nullable = false)
    private Long amount;

    @Column(nullable = false, length = 40)
    private String method = "bank_transfer";

    @Column(name = "bank_name", length = 120)
    private String bankName;

    @Column(name = "bank_code", length = 16)
    private String bankCode;

    @Column(name = "bank_bin", length = 8)
    private String bankBin;

    @Column(name = "account_number", length = 50)
    private String accountNumber;

    @Column(name = "account_holder", length = 200)
    private String accountHolder;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.pending;

    @Column(name = "transaction_id", length = 100)
    private String transactionId;

    @Column(name = "admin_note", columnDefinition = "TEXT")
    private String adminNote;

    @Column(name = "processed_by")
    private Long processedBy;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum Status { pending, approved, processing, completed, rejected }
}
