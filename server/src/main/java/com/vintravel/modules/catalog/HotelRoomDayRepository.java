package com.vintravel.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface HotelRoomDayRepository extends JpaRepository<HotelRoomDay, Long> {
    List<HotelRoomDay> findAllByRoomIdAndNightGreaterThanEqualAndNightLessThan(Long roomId, LocalDate from, LocalDate to);
    List<HotelRoomDay> findAllByRoomIdInAndNightGreaterThanEqualAndNightLessThan(List<Long> roomIds, LocalDate from, LocalDate to);
    void deleteAllByRoomId(Long roomId);
}
