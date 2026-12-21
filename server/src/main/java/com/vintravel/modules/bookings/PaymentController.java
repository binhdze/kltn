package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.common.util.BodyReader;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService service;

    @Value("${payments.mock-enabled:false}")
    private boolean mockEnabled;

    @Value("${payments.demo-mode:false}")
    private boolean demoMode;

    @GetMapping(value = "/demo-qr", produces = "image/png")
    public byte[] demoQr() {
        if (!demoMode) throw ApiException.notFound("PAYMENT_DEMO_DISABLED", "Không tìm thấy mã thanh toán mẫu");
        return OrderCheckInService.qrPng("VINTRAVEL-DEMO-KHONG-CHUYEN-TIEN");
    }

    /**
     * Tạo payment cho order. Idempotent — nếu order đã có payment pending còn hạn
     * thì trả về payment đó (không tạo mới).
     *
     * Body là Map<String, String> (không qua Jackson SNAKE_CASE) nên dùng BodyReader
     * để chấp nhận cả camelCase (orderPublicId) lẫn snake_case (order_public_id).
     */
    @PostMapping("/initiate")
    public PaymentEntity initiate(@RequestBody Map<String, String> body, HttpServletRequest request) {
        String orderPublicId = BodyReader.get(body, "orderPublicId");
        String method = BodyReader.get(body, "method");
        return service.initiate(orderPublicId, method == null ? "qr" : method, clientIp(request));
    }

    /**
     * Retry payment — dùng khi payment trước FAILED/EXPIRED.
     * Tạo payment mới (attempt_no++), KHÔNG tạo order mới.
     */
    @PostMapping("/retry")
    public PaymentEntity retry(@RequestBody Map<String, String> body, HttpServletRequest request) {
        String orderPublicId = BodyReader.get(body, "orderPublicId");
        String method = BodyReader.get(body, "method");
        return service.retry(orderPublicId, method == null ? "qr" : method, clientIp(request));
    }

    /**
     * User cancel payment pending (vd: chọn sai phương thức).
     */
    @PostMapping("/cancel")
    public PaymentEntity cancel(@RequestBody Map<String, String> body) {
        String transactionId = BodyReader.get(body, "transactionId");
        String reason = BodyReader.get(body, "reason");
        return service.cancel(transactionId, reason == null ? "user-cancelled" : reason);
    }

    /**
     * DEV ONLY — đánh dấu payment thành công ngay lập tức (chỉ dùng khi dev/test).
     * Production phải tắt hoặc giới hạn role admin.
     */
    @PostMapping("/mock-success")
    public PaymentEntity mockSuccess(@RequestBody Map<String, String> body) {
        if (!mockEnabled) {
            throw ApiException.badRequest("PAYMENT_MOCK_DISABLED", "Thanh toán giả lập đã bị tắt");
        }
        if (!CurrentUser.isAdmin()) {
            throw ApiException.forbidden("FORBIDDEN", "Chỉ quản trị viên được dùng thanh toán giả lập");
        }
        String transactionId = BodyReader.get(body, "transactionId");
        return service.mockPay(transactionId);
    }

    /**
     * Get payment status by transactionId.
     */
    @GetMapping("/{transactionId}")
    public PaymentEntity status(@PathVariable String transactionId) {
        return service.getByTransaction(transactionId);
    }

    /**
     * List payments by order.
     */
    @GetMapping("/by-order/{orderPublicId}")
    public List<PaymentEntity> byOrder(@PathVariable String orderPublicId) {
        return service.byOrder(orderPublicId);
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
