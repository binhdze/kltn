package com.vintravel.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Collection;
import java.util.Optional;

@Repository
public interface HotelRoomRepository extends JpaRepository<HotelRoom, Long> {
    List<HotelRoom> findAllByServiceId(Long serviceId);
    List<HotelRoom> findAllByServiceIdIn(Collection<Long> serviceIds);
    void deleteAllByServiceId(Long serviceId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from HotelRoom r where r.id = :id")
    Optional<HotelRoom> findByIdForUpdate(@Param("id") Long id);
}
