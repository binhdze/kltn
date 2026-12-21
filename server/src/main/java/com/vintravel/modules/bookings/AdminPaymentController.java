package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.dto.PaymentDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * AdminPaymentController — endpoints cho admin xử lý payment.
 *
 * Đặc biệt:
 *   - /admin/payments/verify: admin manual mark PAID cho BankTransfer
 *     (khi user CK manual mà không có webhook tự động)
 *   - /admin/payments: list tất cả payment (cho admin dashboard)
 *   - /admin/payments/{id}/audit: xem lịch sử audit
 */
@Slf4j
@RestController
@RequestMapping("/admin/payments")
@RequiredArgsConstructor
public class AdminPaymentController {

    private final PaymentService paymentService;
    private final PaymentRepository paymentRepo;
    private final PaymentAuditLogRepository auditRepo;
    private final PaymentTransactionRepository txnRepo;

    /**
     * Admin manual verify — BankTransfer flow không có webhook tự động.
     *
     * Admin xác nhận user đã chuyển khoản (qua sao kê ngân hàng / app banking).
     * Endpoint này trigger mark PAID — cần admin role.
     */
    @PostMapping("/verify")
    public PaymentDTO verify(@RequestBody Map<String, String> body) {
        if (!"admin".equalsIgnoreCase(CurrentUser.role())) {
            throw ApiException.forbidden("NOT_ADMIN", "Chỉ admin mới có quyền verify");
        }
        String transactionId = body.get("transaction_id");
        String note = body.get("note");
        Long adminId = CurrentUser.id();
        String adminEmail = "admin:" + adminId;

        if (transactionId == null || transactionId.isBlank()) {
            throw ApiException.badRequest("MISSING_TRANSACTION_ID", "Thiếu transaction_id");
        }

        PaymentEntity p = paymentService.adminMarkPaid(transactionId, adminEmail, note);
        log.info("[Admin/Payment] admin={} verified txn={}", adminEmail, transactionId);
        return paymentService.toDto(p);
    }

    /** List payments (paged manual) */
    @GetMapping
    public List<PaymentDTO> list() {
        if (!"admin".equalsIgnoreCase(CurrentUser.role())) {
            throw ApiException.forbidden("NOT_ADMIN", "Chỉ admin");
        }
        return paymentRepo.findAll().stream()
                .map(paymentService::toDto)
                .toList();
    }

    /** Xem audit log của 1 payment */
    @GetMapping("/{paymentId}/audit")
    public List<PaymentAuditLog> auditLog(@PathVariable Long paymentId) {
        if (!"admin".equalsIgnoreCase(CurrentUser.role())) {
            throw ApiException.forbidden("NOT_ADMIN", "Chỉ admin");
        }
        return auditRepo.findAllByPaymentIdOrderByCreatedAtDesc(paymentId);
    }

    /** Xem transaction history của 1 payment (các lần webhook) */
    @GetMapping("/{paymentId}/transactions")
    public List<PaymentTransactionEntity> transactions(@PathVariable Long paymentId) {
        if (!"admin".equalsIgnoreCase(CurrentUser.role())) {
            throw ApiException.forbidden("NOT_ADMIN", "Chỉ admin");
        }
        return txnRepo.findAllByPaymentIdOrderByProcessedAtDesc(paymentId);
    }
}
