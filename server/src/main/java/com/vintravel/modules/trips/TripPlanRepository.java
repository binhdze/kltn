package com.vintravel.modules.trips;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

interface TripPlanRepository extends JpaRepository<TripPlan, Long> {
    List<TripPlan> findTop40ByUserIdOrderByIdDesc(Long userId);
    long countByUserId(Long userId);
    Optional<TripPlan> findByPublicIdAndUserId(String publicId, Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from TripPlan p where p.publicId = :publicId and p.userId = :userId")
    Optional<TripPlan> findOwnedForUpdate(String publicId, Long userId);
}
