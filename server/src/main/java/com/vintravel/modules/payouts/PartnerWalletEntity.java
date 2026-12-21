package com.vintravel.modules.payouts;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Ví của Partner — mỗi partner có đúng 1 ví.
 *
 * balance: cached running balance — LUÔN = sum của WalletTransaction.amount (khi type=Settlement/Refund)
 *                                       trừ sum của WalletTransaction.amount (khi type=Withdrawal/Adjustment âm).
 *
 * Atomicity: mọi mutation phải qua SettlementService / PayoutRequestService
 * trong cùng 1 @Transactional với việc insert WalletTransaction.
 */
@Entity
@Table(name = "partner_wallets", uniqueConstraints = {
    @UniqueConstraint(name = "uk_partner_wallets_partner", columnNames = "partner_id")
})
@Getter @Setter
public class PartnerWalletEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "partner_id", nullable = false)
    private Long partnerId;

    @Column(name = "balance", nullable = false)
    private Long balance = 0L;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
