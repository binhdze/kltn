package com.vintravel.modules.bookings.payment;

import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.PaymentEntity;
import com.vintravel.common.api.ApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * PayOSProvider — tích hợp PayOS (payment gateway cho QR VietQR + card).
 *
 * Reference: https://payos.vn/docs/
 *
 * Status hiện tại: stub — KHÔNG gọi PayOS API thật.
 *
 * Trong dev/prod khi CHƯA enable PayOS (payos.enabled=false), method này sẽ:
 *   - KHÔNG gọi API thật
 *   - Trả về null-safe result để PaymentService không crash
 *   - qrCodeUrl/checkoutUrl = null → FE hiển thị "Đang tải QR..."
 *
 * Đây là flow chính khi PayOS được enable (payos.enabled=true):
 *   1. POST https://api.payos.vn/v2/payment-requests
 *      body: { orderCode, amount, description, returnUrl, cancelUrl, signature }
 *   2. Response: { checkoutUrl, qrCode, paymentLink, ... }
 *   3. FE redirect/checkoutUrl hoặc hiển thị qrCode
 *   4. PayOS gọi webhook về /webhooks/payment/payos
 *   5. BE verify signature → mark PAID
 *
 * Lưu ý: Production PHẢI có clientId, apiKey, checksumKey trong env.
 * KHÔNG được commit secret lên git.
 */
@Slf4j
@Component
public class PayOSProvider implements PaymentProvider {

    @Value("${payos.enabled:false}")
    private boolean payosEnabled;

    @Value("${payos.client-id:}")
    private String clientId;

    @Value("${payos.api-key:}")
    private String apiKey;

    @Value("${payos.checksum-key:}")
    private String checksumKey;

    @Value("${payos.return-url:http://localhost:5173/payment/result}")
    private String returnUrl;

    @Value("${payos.cancel-url:http://localhost:5173/payment/result?status=cancelled}")
    private String cancelUrl;

    @Override
    public String name() { return "payos"; }

    @Override
    public ProviderCreateResult createPayment(OrderEntity order, PaymentEntity payment) {
        if (!payosEnabled || clientId.isBlank()) {
            throw ApiException.serviceUnavailable("PAYOS_NOT_CONFIGURED", "PayOS chưa được cấu hình");
        }
        throw ApiException.serviceUnavailable("PAYOS_NOT_IMPLEMENTED",
            "PayOS chưa được kích hoạt trong phiên bản này. Vui lòng dùng MoMo, VNPay hoặc VietQR.");
    }
}
