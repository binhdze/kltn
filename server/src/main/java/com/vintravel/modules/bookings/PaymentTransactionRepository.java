package com.vintravel.modules.bookings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaymentTransactionRepository extends JpaRepository<PaymentTransactionEntity, Long> {
    List<PaymentTransactionEntity> findAllByPaymentIdOrderByProcessedAtDesc(Long paymentId);
    List<PaymentTransactionEntity> findAllByPaymentId(Long paymentId);
}
