package com.vintravel.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface VoucherUsageRepository extends JpaRepository<VoucherUsage, Long> {

    boolean existsByVoucherIdAndOrderId(Long voucherId, Long orderId);

    /** Đếm số lần user đã dùng voucher (dùng cho usage_limit_per_user). */
    @Query("SELECT COUNT(vu) FROM VoucherUsage vu WHERE vu.voucherId = :voucherId AND vu.userId = :userId")
    long countByVoucherIdAndUserId(@Param("voucherId") Long voucherId,
                                   @Param("userId") Long userId);
}
