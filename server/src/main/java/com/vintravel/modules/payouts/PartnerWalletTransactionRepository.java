package com.vintravel.modules.payouts;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PartnerWalletTransactionRepository extends JpaRepository<PartnerWalletTransactionEntity, Long> {
    List<PartnerWalletTransactionEntity> findAllByPartnerIdOrderByCreatedAtDesc(Long partnerId);

    List<PartnerWalletTransactionEntity> findAllByWalletIdOrderByCreatedAtDesc(Long walletId);

    boolean existsByOrderIdAndType(Long orderId, PartnerWalletTransactionEntity.Type type);

    boolean existsByPayoutIdAndType(Long payoutId, PartnerWalletTransactionEntity.Type type);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM PartnerWalletTransactionEntity t " +
        "WHERE t.partnerId = :pid AND t.amount > 0 AND t.type = 'ORDER_SETTLEMENT'")
    long sumSettlementByPartnerId(@Param("pid") Long partnerId);
}
