package com.vintravel.modules.bookings;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.Instant;

@Entity
@Table(name = "order_checkins")
@Getter @Setter
class OrderCheckIn {
    @Id @Column(name = "order_id")
    private Long orderId;

    @Column(name = "token_digest", length = 64, unique = true)
    private String tokenDigest;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "email_token_digest", length = 64, unique = true)
    private String emailTokenDigest;

    @Column(name = "checked_in_at")
    private Instant checkedInAt;
}
