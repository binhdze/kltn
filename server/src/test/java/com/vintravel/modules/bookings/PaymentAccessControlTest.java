package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.AuthPrincipal;
import com.vintravel.modules.bookings.payment.BankTransferProvider;
import com.vintravel.modules.bookings.payment.MoMoProvider;
import com.vintravel.modules.bookings.payment.PayOSProvider;
import com.vintravel.modules.bookings.payment.VnPayProvider;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.catalog.VoucherRepository;
import com.vintravel.modules.catalog.VoucherService;
import com.vintravel.modules.notifications.NotificationService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentAccessControlTest {
    @Mock PaymentRepository paymentRepo;
    @Mock OrderRepository orderRepo;
    @Mock ServiceRepository serviceRepo;
    @Mock PaymentTransactionRepository txnRepo;
    @Mock PaymentAuditLogRepository auditRepo;
    @Mock VoucherRepository voucherRepo;
    @Mock VoucherService voucherService;
    @Mock MoMoProvider momoProvider;
    @Mock PayOSProvider payosProvider;
    @Mock VnPayProvider vnPayProvider;
    @Mock BankTransferProvider bankTransferProvider;
    @Mock NotificationService notificationService;
    @InjectMocks PaymentService service;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void paymentStatusRejectsAnotherUser() {
        authenticate(11L, "user");
        PaymentEntity payment = payment(7L);
        OrderEntity order = order(22L);
        when(paymentRepo.findByTransactionId("TXN-1")).thenReturn(Optional.of(payment));
        when(orderRepo.findById(7L)).thenReturn(Optional.of(order));

        ApiException exception = assertThrows(ApiException.class, () -> service.status("TXN-1"));
        assertEquals(403, exception.status());
        assertEquals("FORBIDDEN", exception.code());
    }

    @Test
    void paymentStatusAllowsOwnerAndAdmin() {
        PaymentEntity payment = payment(7L);
        OrderEntity order = order(11L);
        when(paymentRepo.findByTransactionId("TXN-1")).thenReturn(Optional.of(payment));
        when(orderRepo.findById(7L)).thenReturn(Optional.of(order));

        authenticate(11L, "user");
        assertSame(payment, service.status("TXN-1"));

        authenticate(99L, "admin");
        assertSame(payment, service.status("TXN-1"));
    }

    private static PaymentEntity payment(Long orderId) {
        PaymentEntity payment = new PaymentEntity();
        payment.setOrderId(orderId);
        payment.setTransactionId("TXN-1");
        return payment;
    }

    private static OrderEntity order(Long userId) {
        OrderEntity order = new OrderEntity();
        order.setUserId(userId);
        return order;
    }

    private static void authenticate(Long userId, String role) {
        AuthPrincipal principal = new AuthPrincipal(userId, "public-user", role);
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(principal, null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))));
    }
}
