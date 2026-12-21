package com.vintravel.modules.bookings.payment;

import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.PaymentEntity;
import com.vintravel.modules.bookings.PaymentGatewayService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * MoMoProvider — tích hợp MoMo theo MoMo Payment API v2.
 *
 * Reference: https://developers.momo.vn/v2/
 *
 * Status: stub trong dev/prod khi CHƯA có credentials thật.
 * Khi cấu hình {@code momo.enabled=true} và cung cấp
 * partnerCode/accessKey/secretKey trong env,
 * method createPayment sẽ gọi thật tới MoMo endpoint.
 *
 * Lưu ý: MoMo KHÔNG có "provider success" qua webhook dạng callback đơn giản.
 * Flow MoMo:
 *   1. POST /v2/gateway/api/create  → trả payUrl + qrCodeUrl + deeplink
 *   2. User mở payUrl/deeplink, thanh toán trên MoMo
 *   3. MoMo redirect về returnUrl (frontend) + đồng thời gọi notifyUrl (backend IPN)
 *   4. Backend verify signature + amount → mark PAID
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MoMoProvider implements PaymentProvider {
    private final PaymentGatewayService gatewayService;

    @Override
    public String name() { return "momo"; }

    @Override
    public ProviderCreateResult createPayment(OrderEntity order, PaymentEntity payment) {
        if (!gatewayService.momoEnabled()) {
            throw com.vintravel.common.api.ApiException.serviceUnavailable("MOMO_NOT_CONFIGURED",
                "Cổng MoMo chưa được cấu hình. Vui lòng chọn phương thức khác.");
        }
        PaymentGatewayService.GatewayInit result = gatewayService.createMomo(payment, order);
        return new ProviderCreateResult(
            null, result.checkoutUrl(), null, null, null, null,
            payment.getTransferContent(), result.checkoutUrl(), result.rawResponseJson()
        );
    }
}
