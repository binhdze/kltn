package com.vintravel.modules.bookings;

import org.junit.jupiter.api.Test;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PaymentGatewayServiceTest {

    @Test
    void hmacSha256MatchesKnownVector() {
        assertEquals(
            "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
            PaymentGatewayService.hmac(
                "HmacSHA256", "key", "The quick brown fox jumps over the lazy dog"));
    }

    @Test
    void querySortsAndEncodesParametersForVnpaySignature() {
        Map<String, String> params = new LinkedHashMap<>();
        params.put("vnp_TxnRef", "TXN 123");
        params.put("vnp_Amount", "1000000");
        params.put("vnp_OrderInfo", "Thanh toan don 5");

        assertEquals(
            "vnp_Amount=1000000&vnp_OrderInfo=Thanh+toan+don+5&vnp_TxnRef=TXN+123",
            PaymentGatewayService.query(params));
    }
}
