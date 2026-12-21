package com.vintravel.modules.payouts;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Bút toán ví Partner — ledger kiểu double-entry (đơn giản hoá).
 *
 * Mỗi lần partner balance thay đổi, PHẢI insert 1 row ở đây.
 * balance_before / balance_after lưu snapshot để audit trail.
 *
 * Idempotency:
 *   - ORDER_SETTLEMENT: enforce unique(order_id) WHERE type='ORDER_SETTLEMENT' để chống cộng 2 lần.
 *   - WITHDRAWAL:       enforce unique(payout_id) WHERE type='WITHDRAWAL' để chống trừ 2 lần.
 *   - REFUND:           unique(order_id) WHERE type='REFUND'.
 *   - ADJUSTMENT:       admin manual, không cần unique constraint.
 */
@Entity
@Table(name = "partner_wallet_transactions", indexes = {
    @Index(name = "idx_pwt_wallet_created", columnList = "wallet_id, created_at"),
    @Index(name = "idx_pwt_order", columnList = "order_id"),
    @Index(name = "idx_pwt_payout", columnList = "payout_id")
})
@Getter @Setter
public class PartnerWalletTransactionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "wallet_id", nullable = false)
    private Long walletId;

    @Column(name = "partner_id", nullable = false)
    private Long partnerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Type type;

    @Column(name = "amount", nullable = false)
    private Long amount; // positive = credit, negative = debit

    @Column(name = "balance_before", nullable = false)
    private Long balanceBefore;

    @Column(name = "balance_after", nullable = false)
    private Long balanceAfter;

    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "payout_id")
    private Long payoutId;

    @Column(name = "description", length = 500)
    private String description;

    /**
     * Tổng tiền đơn hàng trước khi trừ platform fee (chỉ set cho ORDER_SETTLEMENT).
     * Cho phép partner xem breakdown gross/fee/net trong lịch sử ví.
     */
    @Column(name = "gross_amount")
    private Long grossAmount;

    /**
     * Phí sàn trừ trên grossAmount (chỉ set cho ORDER_SETTLEMENT).
     */
    @Column(name = "platform_fee")
    private Long platformFee;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public enum Type { ORDER_SETTLEMENT, WITHDRAWAL, REFUND, ADJUSTMENT }
}
