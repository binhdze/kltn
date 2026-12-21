package com.vintravel.modules.bookings.payment;

import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.PaymentEntity;
import com.vintravel.modules.bookings.PaymentGatewayService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/** VNPay provider using an HMAC-SHA512 signed checkout URL. */
@Slf4j
@Component
@RequiredArgsConstructor
public class VnPayProvider implements PaymentProvider {
    private final PaymentGatewayService gatewayService;

    @Override
    public String name() { return "vnpay"; }

    @Override
    public ProviderCreateResult createPayment(OrderEntity order, PaymentEntity payment) {
        return createPayment(order, payment, null);
    }

    @Override
    public ProviderCreateResult createPayment(OrderEntity order, PaymentEntity payment, String clientIp) {
        if (!gatewayService.vnpayEnabled()) {
            throw com.vintravel.common.api.ApiException.serviceUnavailable("VNPAY_NOT_CONFIGURED",
                "Cổng VNPay chưa được cấu hình. Vui lòng chọn phương thức khác.");
        }
        PaymentGatewayService.GatewayInit result = gatewayService.createVnpay(payment, order, clientIp);
        return new ProviderCreateResult(
            null, result.checkoutUrl(), null, null, null, null,
            payment.getTransferContent(), result.checkoutUrl(), result.rawResponseJson()
        );
    }
}
