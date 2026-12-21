package com.vintravel.modules.payouts;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PartnerWalletRepository extends JpaRepository<PartnerWalletEntity, Long> {
    Optional<PartnerWalletEntity> findByPartnerId(Long partnerId);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM PartnerWalletTransactionEntity t " +
        "WHERE t.partnerId = :pid AND t.type = :type")
    long sumAmountByPartnerIdAndType(@Param("pid") Long partnerId,
                                     @Param("type") PartnerWalletTransactionEntity.Type type);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM PartnerWalletTransactionEntity t " +
        "WHERE t.partnerId = :pid AND t.type IN :types")
    long sumAmountByPartnerIdAndTypes(@Param("pid") Long partnerId,
                                      @Param("types") List<PartnerWalletTransactionEntity.Type> types);

    @Query("SELECT COALESCE(SUM(CASE WHEN t.amount > 0 THEN t.amount ELSE 0 END), 0) " +
        "FROM PartnerWalletTransactionEntity t WHERE t.partnerId = :pid")
    long sumCredits(@Param("pid") Long partnerId);

    @Query("SELECT COALESCE(SUM(CASE WHEN t.amount < 0 THEN -t.amount ELSE 0 END), 0) " +
        "FROM PartnerWalletTransactionEntity t WHERE t.partnerId = :pid")
    long sumDebits(@Param("pid") Long partnerId);
}
