package com.vintravel.modules.payouts;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PayoutRequestRepository extends JpaRepository<PayoutRequestEntity, Long> {
    Optional<PayoutRequestEntity> findByPublicId(String publicId);
    List<PayoutRequestEntity> findAllByPartnerIdOrderByCreatedAtDesc(Long partnerId);
    List<PayoutRequestEntity> findAllByStatusOrderByCreatedAtDesc(PayoutRequestEntity.Status status);
    List<PayoutRequestEntity> findAllByPartnerIdAndStatus(Long partnerId, PayoutRequestEntity.Status status);
}
