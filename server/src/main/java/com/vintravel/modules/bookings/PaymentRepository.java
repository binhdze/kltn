package com.vintravel.modules.bookings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import java.time.LocalDateTime;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<PaymentEntity, Long> {
    Optional<PaymentEntity> findByTransactionId(String transactionId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PaymentEntity p where p.transactionId = :transactionId")
    Optional<PaymentEntity> findByTransactionIdForUpdate(@Param("transactionId") String transactionId);
    List<PaymentEntity> findAllByOrderId(Long orderId);
    boolean existsByOrderId(Long orderId);
    @Query("""
        select p.transactionId from PaymentEntity p
        where p.status = :status and p.expiredAt <= :cutoff
          and not exists (select o.id from OrderEntity o where o.id = p.orderId and o.paymentStatus = 'submitted')
        order by p.id
        """)
    List<String> findExpiredTransactions(@Param("status") PaymentEntity.Status status,
        @Param("cutoff") LocalDateTime cutoff, Pageable pageable);
    boolean existsByOrderIdAndStatusInAndIdNot(Long orderId, List<PaymentEntity.Status> statuses, Long id);
}
