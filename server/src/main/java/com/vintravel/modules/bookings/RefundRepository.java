package com.vintravel.modules.bookings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RefundRepository extends JpaRepository<RefundEntity, Long> {
    Optional<RefundEntity> findByPublicId(String publicId);
    List<RefundEntity> findAllByOrderId(Long orderId);
    List<RefundEntity> findAllByUserIdOrderByRequestedAtDesc(Long userId);
    boolean existsByOrderIdAndStatusIn(Long orderId, List<RefundEntity.Status> statuses);
}
