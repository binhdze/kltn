package com.vintravel.modules.trips;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "trip_plans")
@Getter @Setter
class TripPlan {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "public_id", nullable = false, unique = true, length = 36)
    private String publicId;
    @Column(name = "user_id", nullable = false)
    private Long userId;
    @Column(nullable = false, length = 120)
    private String title;

    @ElementCollection
    @CollectionTable(name = "trip_plan_stops", joinColumns = @JoinColumn(name = "plan_id"))
    @OrderColumn(name = "stop_order")
    private List<Stop> stops = new ArrayList<>();

    @Embeddable
    @Getter @Setter
    static class Stop {
        @Column(name = "stop_key", nullable = false, length = 36)
        private String key;
        @Column(name = "day_number", nullable = false)
        private int dayNumber;
        @Column(nullable = false, length = 650)
        private String title;
        @Column(name = "service_public_id", length = 36)
        private String servicePublicId;
        @Column(name = "order_public_id", length = 36)
        private String orderPublicId;
    }
}
