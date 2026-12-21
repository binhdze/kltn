package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

public final class BookingHold {
    public static final int MINUTES = 30;

    private BookingHold() {}

    public static boolean awaitsPayment(OrderEntity.Status status, OrderEntity.PaymentStatus paymentStatus) {
        return status == OrderEntity.Status.pending
            && (paymentStatus == OrderEntity.PaymentStatus.pending || paymentStatus == OrderEntity.PaymentStatus.failed);
    }

    public static LocalDateTime deadline(OrderEntity order) {
        return order.getCreatedAt() == null ? null : order.getCreatedAt().plusMinutes(MINUTES);
    }

    public static Instant expiresAt(OrderEntity.Status status, OrderEntity.PaymentStatus paymentStatus, LocalDateTime createdAt) {
        return awaitsPayment(status, paymentStatus) && createdAt != null
            ? createdAt.plusMinutes(MINUTES).atZone(ZoneId.systemDefault()).toInstant() : null;
    }

    static boolean hasExpired(OrderEntity order, LocalDateTime now) {
        LocalDateTime end = deadline(order);
        return awaitsPayment(order.getStatus(), order.getPaymentStatus()) && end != null && !end.isAfter(now);
    }

    static void requireOpen(OrderEntity order, LocalDateTime now) {
        if (order.getStatus() == OrderEntity.Status.cancelled || hasExpired(order, now)) {
            throw ApiException.badRequest("BOOKING_HOLD_EXPIRED", "Đơn đã hủy hoặc hết thời gian giữ chỗ. Vui lòng đặt lại.");
        }
    }
}
