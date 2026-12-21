package com.vintravel.modules.bookings;

import com.vintravel.modules.bookings.payment.MoMoProvider;
import com.vintravel.modules.bookings.payment.ProviderCreateResult;
import com.vintravel.modules.bookings.payment.VnPayProvider;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PaymentProviderTest {

    @Test
    void momoUsesSignedGatewayWhenMerchantIsConfigured() {
        PaymentGatewayService gateway = mock(PaymentGatewayService.class);
        OrderEntity order = new OrderEntity();
        PaymentEntity payment = payment("TXN-MOMO");
        when(gateway.momoEnabled()).thenReturn(true);
        when(gateway.createMomo(payment, order))
            .thenReturn(new PaymentGatewayService.GatewayInit("https://momo.test/pay", "{}"));

        ProviderCreateResult result = new MoMoProvider(gateway).createPayment(order, payment);

        assertEquals("https://momo.test/pay", result.checkoutUrl());
        assertEquals("https://momo.test/pay", result.deeplink());
        verify(gateway).createMomo(payment, order);
    }

    @Test
    void momoFailsClearlyWithoutMerchantCredentials() {
        PaymentGatewayService gateway = mock(PaymentGatewayService.class);
        when(gateway.momoEnabled()).thenReturn(false);

        var error = assertThrows(com.vintravel.common.api.ApiException.class, () ->
            new MoMoProvider(gateway).createPayment(new OrderEntity(), payment("TXN-MOMO")));
        assertEquals("MOMO_NOT_CONFIGURED", error.code());
    }

    @Test
    void vnpayPassesClientIpIntoSignedCheckoutUrl() {
        PaymentGatewayService gateway = mock(PaymentGatewayService.class);
        OrderEntity order = new OrderEntity();
        PaymentEntity payment = payment("TXN-VNPAY");
        when(gateway.vnpayEnabled()).thenReturn(true);
        when(gateway.createVnpay(payment, order, "203.0.113.10"))
            .thenReturn(new PaymentGatewayService.GatewayInit("https://vnpay.test/pay", "{}"));

        ProviderCreateResult result = new VnPayProvider(gateway)
            .createPayment(order, payment, "203.0.113.10");

        assertEquals("https://vnpay.test/pay", result.checkoutUrl());
        verify(gateway).createVnpay(payment, order, "203.0.113.10");
    }

    private PaymentEntity payment(String transactionId) {
        PaymentEntity payment = new PaymentEntity();
        payment.setTransactionId(transactionId);
        payment.setAmount(1_000_000L);
        payment.setTransferContent("VINTRAVEL");
        return payment;
    }
}
