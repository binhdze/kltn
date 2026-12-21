package com.vintravel.modules.bookings;

import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.catalog.VoucherRepository;
import com.vintravel.modules.catalog.VoucherService;
import com.vintravel.modules.bookings.payment.BankTransferProvider;
import com.vintravel.modules.bookings.payment.MoMoProvider;
import com.vintravel.modules.bookings.payment.PayOSProvider;
import com.vintravel.modules.bookings.payment.VnPayProvider;
import com.vintravel.modules.notifications.NotificationService;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class PaymentExpiryReconciliationTest {
    @Test
    void successfulCallbackAfterHoldExpiryRequestsRefundWithoutReopeningOrder() {
        PaymentRepository payments = mock(PaymentRepository.class);
        OrderRepository orders = mock(OrderRepository.class);
        var refunds = mock(RefundService.class);
        var notifications = mock(NotificationService.class);
        var service = new PaymentService(payments, orders, mock(ServiceRepository.class),
            mock(PaymentTransactionRepository.class), mock(PaymentAuditLogRepository.class), mock(VoucherRepository.class),
            mock(VoucherService.class), mock(MoMoProvider.class), mock(PayOSProvider.class), mock(VnPayProvider.class),
            mock(BankTransferProvider.class), notifications, refunds, mock(OrderConfirmationQueue.class));

        PaymentEntity payment = new PaymentEntity();
        payment.setTransactionId("test-transaction");
        payment.setOrderId(4L);
        payment.setAmount(100_000L);
        payment.setStatus(PaymentEntity.Status.pending);
        OrderEntity order = new OrderEntity();
        order.setId(4L);
        order.setCreatedAt(LocalDateTime.now().minusMinutes(40));
        order.setTotalPrice(100_000L);
        when(payments.findByTransactionIdForUpdate("test-transaction")).thenReturn(Optional.of(payment));
        when(orders.findByIdForUpdate(4L)).thenReturn(Optional.of(order));

        service.handleWebhook("test", "test-transaction", 100_000L, "provider-receipt", "PAID", null, null);
        service.handleWebhook("test", "test-transaction", 100_000L, "provider-receipt", "PAID", null, null);

        assertEquals(OrderEntity.Status.cancelled, order.getStatus());
        assertEquals(OrderEntity.PaymentStatus.paid, order.getPaymentStatus());
        assertEquals(PaymentEntity.Status.success, payment.getStatus());
        verify(refunds, times(1)).requestForPaidCancellation(order, BookingHoldService.EXPIRED_REASON);
        verifyNoInteractions(notifications);
    }
}
