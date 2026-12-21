package com.vintravel.modules.bookings;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.common.api.ApiException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/**
 * WebhookController — nhận callback từ payment providers.
 *
 * Hiện tại hỗ trợ:
 *   - MoMo: POST /webhooks/payment/momo  (form-urlencoded hoặc JSON)
 *   - PayOS: POST /webhooks/payment/payos (JSON)
 *
 * Tính năng:
 *   - Verify HMAC-SHA256 signature từ provider (bảo mật)
 *   - Idempotent: nếu payment đã PAID → return 200 OK luôn
 *   - Pessimistic lock chống race (đã có sẵn trong PaymentService.handleWebhook)
 *   - Validate amount match với order
 *
 * Bảo mật:
 *   - Endpoint public (permitAll trong SecurityConfig) vì IPN từ provider
 *     không có JWT. Layer bảo mật là HMAC signature.
 *   - Không log secret key / access token.
 */
@Slf4j
@RestController
@RequestMapping("/webhooks/payment")
@RequiredArgsConstructor
public class WebhookController {

    private final PaymentService paymentService;
    private final PaymentGatewayService gatewayService;
    private final ObjectMapper mapper = new ObjectMapper();

    @Value("${payos.checksum-key:}")
    private String payosChecksumKey;

    /**
     * MoMo IPN callback.
     *
     * MoMo gửi JSON với các field:
     *   partnerCode, orderId, requestId, amount, orderInfo,
     *   orderType, transId, resultCode, message, payType,
     *   responseTime, extraData, signature
     *
     * resultCode = 0 → success
     */
    @PostMapping(value = "/momo", consumes = "application/json")
    public Map<String, Object> momoCallback(@RequestBody String rawBody) {
        log.info("[Webhook/MoMo] received payload size={} bytes", rawBody.length());
        try {
            JsonNode body = mapper.readTree(rawBody);

            // ===== Verify signature =====
            String signature = textOrNull(body, "signature");
            @SuppressWarnings("unchecked")
            Map<String, Object> payload = mapper.convertValue(body, Map.class);
            if (!gatewayService.verifyMomo(payload)) {
                log.warn("[Webhook/MoMo] signature verification FAILED");
                throw ApiException.badRequest("INVALID_SIGNATURE", "MoMo signature không hợp lệ");
            }

            String providerTxnId = textOrNull(body, "transId");
            String statusStr = textOrNull(body, "resultCode"); // "0" = success
            Long amount = body.has("amount") ? body.get("amount").asLong() : null;

            String status = "0".equals(statusStr) ? "PAID" : "FAILED";

            // transactionId nội bộ = orderId MoMo (BE đã set orderId = transactionId khi tạo)
            String transactionId = textOrNull(body, "orderId");

            PaymentEntity p = paymentService.handleWebhook(
                    "momo", transactionId, amount, providerTxnId,
                    status, rawBody, signature);

            // MoMo yêu cầu response: { "partnerCode": "...", "requestId": "...", "orderId": "...", "message": "Success", "resultCode": 0 }
            return Map.of(
                    "partnerCode", textOrNull(body, "partnerCode"),
                    "requestId", textOrNull(body, "requestId"),
                    "orderId", textOrNull(body, "orderId"),
                    "message", "Success",
                    "resultCode", 0
            );
        } catch (ApiException ae) {
            log.warn("[Webhook/MoMo] ApiException code={} msg={}", ae.code(), ae.getMessage());
            throw ae;
        } catch (Exception e) {
            log.error("[Webhook/MoMo] Failed to parse/handle payload", e);
            throw ApiException.badRequest("WEBHOOK_INVALID", "Payload không hợp lệ");
        }
    }

    /**
     * VNPay IPN callback. VNPay gửi query string và yêu cầu response RspCode/Message.
     * Chỉ ghi nhận thanh toán sau khi chữ ký, mã merchant và số tiền đều hợp lệ.
     */
    @GetMapping("/vnpay")
    public Map<String, String> vnpayCallback(@RequestParam Map<String, String> payload) {
        if (!gatewayService.verifyVnpay(payload)) {
            log.warn("[Webhook/VNPay] signature verification FAILED");
            return Map.of("RspCode", "97", "Message", "Invalid signature");
        }

        try {
            String transactionId = payload.get("vnp_TxnRef");
            String providerTxnId = payload.get("vnp_TransactionNo");
            Long amount = Long.parseLong(payload.getOrDefault("vnp_Amount", "0")) / 100L;
            boolean paid = "00".equals(payload.get("vnp_ResponseCode"))
                && "00".equals(payload.getOrDefault("vnp_TransactionStatus", "00"));

            paymentService.handleWebhook(
                "vnpay", transactionId, amount, providerTxnId,
                paid ? "PAID" : "FAILED", gatewayService.json(payload), payload.get("vnp_SecureHash"));
            return Map.of("RspCode", "00", "Message", "Confirm Success");
        } catch (ApiException exception) {
            String code = "PAYMENT_AMOUNT_MISMATCH".equals(exception.code()) ? "04" : "01";
            log.warn("[Webhook/VNPay] rejected code={} msg={}", exception.code(), exception.getMessage());
            return Map.of("RspCode", code, "Message", exception.getMessage());
        } catch (Exception exception) {
            log.error("[Webhook/VNPay] invalid payload", exception);
            return Map.of("RspCode", "99", "Message", "Unknown error");
        }
    }

    /**
     * PayOS webhook callback.
     *
     * PayOS gửi JSON:
     *   { "code": "00", "desc": "Success", "data": { orderCode, amount, description, ... }, "signature": "..." }
     *
     * "00" = success.
     */
    @PostMapping(value = "/payos", consumes = "application/json")
    public Map<String, Object> payosCallback(@RequestBody String rawBody) {
        log.info("[Webhook/PayOS] received payload size={} bytes", rawBody.length());
        try {
            JsonNode root = mapper.readTree(rawBody);
            JsonNode data = root.has("data") ? root.get("data") : root;

            String signature = textOrNull(root, "signature");
            if (!verifyPayOSSignature(data, signature)) {
                log.warn("[Webhook/PayOS] signature verification FAILED");
                throw ApiException.badRequest("INVALID_SIGNATURE", "PayOS signature không hợp lệ");
            }

            String code = textOrNull(root, "code"); // "00" = success
            String providerTxnId = textOrNull(data, "reference");
            Long amount = data.has("amount") ? data.get("amount").asLong() : null;
            String status = "00".equals(code) ? "PAID" : "FAILED";

            // PayOS orderCode = our transactionId
            String transactionId = textOrNull(data, "orderCode");

            PaymentEntity p = paymentService.handleWebhook(
                    "payos", transactionId, amount, providerTxnId,
                    status, rawBody, signature);

            return Map.of("code", "00", "desc", "success", "success", true);
        } catch (ApiException ae) {
            log.warn("[Webhook/PayOS] ApiException code={} msg={}", ae.code(), ae.getMessage());
            throw ae;
        } catch (Exception e) {
            log.error("[Webhook/PayOS] Failed to parse/handle payload", e);
            throw ApiException.badRequest("WEBHOOK_INVALID", "Payload không hợp lệ");
        }
    }

    // ====================== Signature helpers ======================

    /**
     * MoMo signature: HMAC-SHA256(rawSignature, secretKey) hex.
     * rawSignature = partnerCode + "&" + accessKey + "&" + requestId + "&" + amount + "&" + orderId + "&" + orderInfo + "&" + orderType + "&" + payUrl + "&" + redirectUrl + "&" + callbackUrl + "&" + requestType + "&" + extraData
     *
     * Với IPN: partnerCode + "&" + accessKey + "&" + requestId + "&" + amount + "&" + orderId + "&" + orderInfo + "&" + orderType + "&" + payUrl + "&" + redirectUrl + "&" + callbackUrl + "&" + extraData
     *
     * Lưu ý: nếu thiếu accessKey (server stub), skip verification và log warning
     * (chỉ dùng trong dev). Production PHẢI có accessKey + secretKey.
     */
    /**
     * PayOS signature: HMAC-SHA256(amount + cancelUrl + description + orderCode + returnUrl, checksumKey) hex.
     */
    private boolean verifyPayOSSignature(JsonNode data, String signature) {
        if (payosChecksumKey == null || payosChecksumKey.isBlank()) {
            log.warn("[Webhook/PayOS] payos.checksum-key not configured — reject callback");
            return false;
        }
        if (signature == null || signature.isBlank()) return false;

        try {
            String amount = data.has("amount") ? data.get("amount").asText() : "";
            String cancelUrl = textOrNull(data, "cancelUrl");
            String description = textOrNull(data, "description");
            String orderCode = textOrNull(data, "orderCode");
            String returnUrl = textOrNull(data, "returnUrl");
            String raw = amount + "&" + cancelUrl + "&" + description + "&" + orderCode + "&" + returnUrl;

            String expected = hmacSha256(raw, payosChecksumKey);
            return constantTimeEquals(expected, signature);
        } catch (Exception e) {
            log.error("[Webhook/PayOS] signature verification error", e);
            return false;
        }
    }

    private String hmacSha256(String data, String key) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder();
        for (byte b : hash) hex.append(String.format("%02x", b));
        return hex.toString();
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        if (a.length() != b.length()) return false;
        int diff = 0;
        for (int i = 0; i < a.length(); i++) {
            diff |= a.charAt(i) ^ b.charAt(i);
        }
        return diff == 0;
    }

    private String textOrNull(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) return "";
        return node.get(field).asText("");
    }
}
