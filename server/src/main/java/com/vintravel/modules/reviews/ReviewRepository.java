package com.vintravel.modules.reviews;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<ReviewEntity, Long> {
    Optional<ReviewEntity> findByPublicId(String publicId);
    List<ReviewEntity> findAllByServiceIdAndStatus(Long serviceId, ReviewEntity.Status status);
    List<ReviewEntity> findAllByServiceIdAndStatusIn(Long serviceId, List<ReviewEntity.Status> statuses);
    List<ReviewEntity> findAllByUserId(Long userId);
    long countByServiceIdInAndStatusIn(List<Long> serviceIds, List<ReviewEntity.Status> statuses);
}
