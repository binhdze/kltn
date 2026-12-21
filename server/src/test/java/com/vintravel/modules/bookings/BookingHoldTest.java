package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import org.junit.jupiter.api.Test;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class BookingHoldTest {
    private final LocalDateTime created = LocalDateTime.of(2026, 12, 12, 9, 30);

    @Test
    void unpaidOrderExpiresAtDeadlineEvenWithoutPaymentTransaction() {
        OrderEntity order = new OrderEntity();
        order.setCreatedAt(created);
        assertFalse(BookingHold.hasExpired(order, created.plusMinutes(29)));
        assertTrue(BookingHold.hasExpired(order, created.plusMinutes(30)));
        assertThrows(ApiException.class, () -> BookingHold.requireOpen(order, created.plusMinutes(30)));
    }

    @Test
    void transfersAwaitingReconciliationKeepTheirReservation() {
        OrderEntity order = new OrderEntity();
        order.setCreatedAt(created);
        order.setPaymentStatus(OrderEntity.PaymentStatus.submitted);
        assertFalse(BookingHold.hasExpired(order, created.plusDays(1)));
        assertNull(BookingHold.expiresAt(order.getStatus(), order.getPaymentStatus(), created));
    }

    @Test
    void cancellationRecordsTheTimeAndStopsPaymentAttempts() {
        OrderEntity order = new OrderEntity();
        order.setCreatedAt(created);
        var deadline = created.plusMinutes(30);
        BookingHoldService.cancelExpired(order, deadline);
        assertEquals(OrderEntity.Status.cancelled, order.getStatus());
        assertEquals(OrderEntity.PaymentStatus.failed, order.getPaymentStatus());
        assertEquals(deadline, order.getCancelledAt());
        assertThrows(ApiException.class, () -> BookingHold.requireOpen(order, deadline));
    }
}
