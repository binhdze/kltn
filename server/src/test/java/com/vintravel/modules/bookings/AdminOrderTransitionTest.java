package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminOrderTransitionTest {
    @Mock OrderRepository orders;
    @Mock PaymentRepository payments;
    @Mock OrderConfirmationQueue confirmations;
    @Mock RefundService refunds;
    @Mock OrderCheckInRepository checkIns;
    @InjectMocks OrderService service;

    @Test
    void administrativeOrderEditCannotMarkPaymentPaidOrReopenCancelledOrder() {
        OrderEntity existing = new OrderEntity();
        existing.setStatus(OrderEntity.Status.cancelled);
        when(orders.findByPublicIdForUpdate("order")).thenReturn(Optional.of(existing));
        OrderEntity edit = new OrderEntity();
        edit.setPaymentStatus(OrderEntity.PaymentStatus.paid);
        assertThatThrownBy(() -> service.adminUpdate("order", edit)).isInstanceOfSatisfying(ApiException.class,
            error -> assertThat(error.code()).isEqualTo("USE_PAYMENT_VERIFICATION"));
        edit.setPaymentStatus(null);
        edit.setStatus(OrderEntity.Status.confirmed);
        assertThatThrownBy(() -> service.adminUpdate("order", edit)).isInstanceOfSatisfying(ApiException.class,
            error -> assertThat(error.code()).isEqualTo("INVALID_ORDER_TRANSITION"));
        verify(orders, never()).save(any());
    }

    @Test
    void administrativeCancellationCannotCancelAUsedBooking() {
        OrderEntity existing = new OrderEntity();
        existing.setId(4L);
        existing.setStatus(OrderEntity.Status.confirmed);
        when(orders.findByPublicIdForUpdate("order")).thenReturn(Optional.of(existing));
        OrderCheckIn pass = new OrderCheckIn();
        pass.setCheckedInAt(java.time.Instant.now());
        when(checkIns.findById(4L)).thenReturn(Optional.of(pass));
        OrderEntity edit = new OrderEntity();
        edit.setStatus(OrderEntity.Status.cancelled);
        assertThatThrownBy(() -> service.adminUpdate("order", edit)).isInstanceOfSatisfying(ApiException.class,
            error -> assertThat(error.code()).isEqualTo("CANNOT_CANCEL_AFTER_CHECKIN"));
        verify(orders, never()).save(any());
    }
}
