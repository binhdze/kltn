package com.vintravel.modules.bookings;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.common.api.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;

@Service
public class PaymentGatewayService {

    private static final DateTimeFormatter VNPAY_TIME = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");

    private final ObjectMapper objectMapper;

    @Value("${payments.momo.endpoint}") private String momoEndpoint;
    @Value("${payments.momo.partner-code:}") private String momoPartnerCode;
    @Value("${payments.momo.access-key:}") private String momoAccessKey;
    @Value("${payments.momo.secret-key:}") private String momoSecretKey;
    @Value("${payments.momo.redirect-url:}") private String momoRedirectUrl;
    @Value("${payments.momo.ipn-url:}") private String momoIpnUrl;

    @Value("${payments.vnpay.endpoint}") private String vnpayEndpoint;
    @Value("${payments.vnpay.tmn-code:}") private String vnpayTmnCode;
    @Value("${payments.vnpay.hash-secret:}") private String vnpayHashSecret;
    @Value("${payments.vnpay.return-url:}") private String vnpayReturnUrl;

    public PaymentGatewayService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public boolean momoEnabled() {
        return configured(momoPartnerCode, momoAccessKey, momoSecretKey, momoRedirectUrl, momoIpnUrl);
    }

    public boolean vnpayEnabled() {
        return configured(vnpayTmnCode, vnpayHashSecret, vnpayReturnUrl);
    }

    @SuppressWarnings("unchecked")
    public GatewayInit createMomo(PaymentEntity payment, OrderEntity order) {
        if (!momoEnabled()) throw unavailable("MoMo");
        String requestId = payment.getTransactionId();
        String orderInfo = "Thanh toan don " + order.getOrderCode();
        String requestType = "payWithMethod";
        String extraData = "";
        String raw = "accessKey=" + momoAccessKey + "&amount=" + payment.getAmount()
            + "&extraData=" + extraData + "&ipnUrl=" + momoIpnUrl
            + "&orderId=" + payment.getTransactionId() + "&orderInfo=" + orderInfo
            + "&partnerCode=" + momoPartnerCode + "&redirectUrl=" + momoRedirectUrl
            + "&requestId=" + requestId + "&requestType=" + requestType;

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("partnerCode", momoPartnerCode);
        body.put("partnerName", "VinTravel");
        body.put("storeId", "VinTravel");
        body.put("requestType", requestType);
        body.put("ipnUrl", momoIpnUrl);
        body.put("redirectUrl", momoRedirectUrl);
        body.put("orderId", payment.getTransactionId());
        body.put("amount", payment.getAmount());
        body.put("lang", "vi");
        body.put("orderInfo", orderInfo);
        body.put("requestId", requestId);
        body.put("extraData", extraData);
        body.put("signature", hmac("HmacSHA256", momoSecretKey, raw));

        Map<String, Object> response;
        try {
            response = RestClient.create().post().uri(momoEndpoint).body(body).retrieve().body(Map.class);
        } catch (RuntimeException exception) {
            throw new ApiException(502, "MOMO_UNAVAILABLE", "Không kết nối được cổng MoMo");
        }
        if (response == null || number(response.get("resultCode")) != 0 || blank(response.get("payUrl"))) {
            throw new ApiException(502, "MOMO_REJECTED", String.valueOf(response == null ? "MoMo không phản hồi" : response.get("message")));
        }
        return new GatewayInit(String.valueOf(response.get("payUrl")), json(response));
    }

    public GatewayInit createVnpay(PaymentEntity payment, OrderEntity order, String clientIp) {
        if (!vnpayEnabled()) throw unavailable("VNPay");
        LocalDateTime now = LocalDateTime.now(VIETNAM);
        Map<String, String> params = new TreeMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", vnpayTmnCode);
        params.put("vnp_Amount", String.valueOf(payment.getAmount() * 100));
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", payment.getTransactionId());
        params.put("vnp_OrderInfo", "Thanh toan don " + order.getOrderCode());
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", vnpayReturnUrl);
        params.put("vnp_IpAddr", blank(clientIp) ? "127.0.0.1" : clientIp);
        params.put("vnp_CreateDate", now.format(VNPAY_TIME));
        params.put("vnp_ExpireDate", now.plusMinutes(15).format(VNPAY_TIME));
        String query = query(params);
        String secureHash = hmac("HmacSHA512", vnpayHashSecret, query);
        return new GatewayInit(vnpayEndpoint + "?" + query + "&vnp_SecureHash=" + secureHash, json(params));
    }

    public boolean verifyMomo(Map<String, Object> payload) {
        if (!momoEnabled() || !momoPartnerCode.equals(text(payload, "partnerCode"))) return false;
        String raw = "accessKey=" + momoAccessKey + "&amount=" + text(payload, "amount")
            + "&extraData=" + text(payload, "extraData") + "&message=" + text(payload, "message")
            + "&orderId=" + text(payload, "orderId") + "&orderInfo=" + text(payload, "orderInfo")
            + "&orderType=" + text(payload, "orderType") + "&partnerCode=" + text(payload, "partnerCode")
            + "&payType=" + text(payload, "payType") + "&requestId=" + text(payload, "requestId")
            + "&responseTime=" + text(payload, "responseTime") + "&resultCode=" + text(payload, "resultCode")
            + "&transId=" + text(payload, "transId");
        return secureEquals(hmac("HmacSHA256", momoSecretKey, raw), text(payload, "signature"));
    }

    public boolean verifyVnpay(Map<String, String> payload) {
        if (!vnpayEnabled() || !vnpayTmnCode.equals(payload.get("vnp_TmnCode"))) return false;
        Map<String, String> signed = new TreeMap<>(payload);
        String received = signed.remove("vnp_SecureHash");
        signed.remove("vnp_SecureHashType");
        return secureEquals(hmac("HmacSHA512", vnpayHashSecret, query(signed)), received);
    }

    public String json(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            return "{}";
        }
    }

    private static boolean configured(String... values) {
        for (String value : values) if (blank(value)) return false;
        return true;
    }

    private static ApiException unavailable(String provider) {
        return ApiException.badRequest("PAYMENT_GATEWAY_NOT_CONFIGURED", provider + " merchant chưa được cấu hình");
    }

    private static long number(Object value) {
        try { return Long.parseLong(String.valueOf(value)); }
        catch (Exception ignored) { return -1; }
    }

    private static String text(Map<String, Object> payload, String key) {
        Object value = payload.get(key);
        return value == null ? "" : String.valueOf(value);
    }

    private static boolean blank(Object value) {
        return value == null || String.valueOf(value).isBlank();
    }

    static String query(Map<String, String> params) {
        return new TreeMap<>(params).entrySet().stream()
            .filter(entry -> entry.getValue() != null && !entry.getValue().isBlank())
            .map(entry -> encode(entry.getKey()) + "=" + encode(entry.getValue()))
            .reduce((left, right) -> left + "&" + right).orElse("");
    }

    static String hmac(String algorithm, String secret, String data) {
        try {
            Mac mac = Mac.getInstance(algorithm);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), algorithm));
            return java.util.HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Cannot calculate payment signature", exception);
        }
    }

    private static boolean secureEquals(String expected, String received) {
        if (received == null) return false;
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII), received.getBytes(StandardCharsets.US_ASCII));
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    public record GatewayInit(String checkoutUrl, String rawResponseJson) {}
}
