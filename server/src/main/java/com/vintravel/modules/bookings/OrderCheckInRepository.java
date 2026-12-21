package com.vintravel.modules.bookings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.Optional;

interface OrderCheckInRepository extends JpaRepository<OrderCheckIn, Long> {
    @Query("select c.orderId from OrderCheckIn c where c.tokenDigest = :digest")
    Optional<Long> findOrderIdByDigest(String digest);

    @Query("select c.orderId from OrderCheckIn c where c.emailTokenDigest = :digest")
    Optional<Long> findOrderIdByEmailDigest(String digest);
}
