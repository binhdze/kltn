package com.vintravel.modules.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Entity
@Table(name = "hotel_room_days", uniqueConstraints = @UniqueConstraint(name = "uq_room_night", columnNames = {"room_id", "night"}))
@Getter @Setter
public class HotelRoomDay {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "room_id", nullable = false)
    private Long roomId;
    @Column(nullable = false)
    private LocalDate night;
    private Integer capacity;
    @Column(name = "nightly_price")
    private Long nightlyPrice;
}
