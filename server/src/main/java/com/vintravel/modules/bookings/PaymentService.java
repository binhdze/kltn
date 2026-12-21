package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.dto.PaymentDTO;
import com.vintravel.modules.bookings.payment.BankTransferProvider;
import com.vintravel.modules.bookings.payment.MoMoProvider;
import com.vintravel.modules.bookings.payment.PayOSProvider;
import com.vintravel.modules.bookings.payment.PaymentProvider;
import com.vintravel.modules.bookings.payment.ProviderCreateResult;
import com.vintravel.modules.bookings.payment.VnPayProvider;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.catalog.VoucherRepository;
import com.vintravel.modules.catalog.VoucherService;
import com.vintravel.modules.notifications.NotificationEntity;
import com.vintravel.modules.notifications.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final int PAYMENT_TTL_MINUTES = 30;
    private static final String DEFAULT_METHOD = "qr";

    private final PaymentRepository paymentRepo;
    private final OrderRepository orderRepo;
    private final ServiceRepository serviceRepo;
    private final PaymentTransactionRepository txnRepo;
    private final PaymentAuditLogRepository auditRepo;
    private final VoucherRepository voucherRepo;
    private final VoucherService voucherService;
    private final MoMoProvider momoProvider;
    private final PayOSProvider payosProvider;
    private final VnPayProvider vnPayProvider;
    private final BankTransferProvider bankTransferProvider;
    private final NotificationService notificationService;
    private final RefundService refundService;
    private final OrderConfirmationQueue confirmations;

    @Value("${payments.demo-mode:false}")
    private boolean demoMode;

    // ============================================================
    // INITIATE — bắt đầu flow thanh toán
    // ============================================================

    /**
     * Tạo Payment record cho 1 order pending.
     *
     * Flow:
     *   1. Validate order + ownership
     *   2. Không tạo mới nếu order đã có payment pending còn hạn (idempotent retry)
     *   3. Build provider result (MoMo/PayOS/Bank) — provider trả checkoutUrl, qrCode, bankInfo
     *   4. Persist tất cả provider metadata vào PaymentEntity
     *   5. Set expiredAt = now + 30 minutes
     *   6. Audit log ACTION_INITIATE
     */
    @Transactional
    public PaymentEntity initiate(String orderPublicId, String method) {
        return initiate(orderPublicId, method, null);
    }

    @Transactional
    public PaymentEntity initiate(String orderPublicId, String method, String clientIp) {
        Long uid = CurrentUser.id();
        OrderEntity o = orderRepo.findByPublicIdForUpdate(orderPublicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        requireOwnerOrAdmin(o, uid);
        LocalDateTime now = LocalDateTime.now();
        BookingHold.requireOpen(o, now);
        if (o.getPaymentStatus() == OrderEntity.PaymentStatus.paid) {
            throw ApiException.badRequest("ALREADY_PAID", "Đơn đã được thanh toán");
        }

        String m = (method == null || method.isBlank()) ? DEFAULT_METHOD : method.toLowerCase();

        // Idempotent retry: nếu order đã có payment pending còn hạn → reuse
        List<PaymentEntity> existing = paymentRepo.findAllByOrderId(o.getId());
        for (PaymentEntity p : existing) {
            if (p.getStatus() == PaymentEntity.Status.pending
                && p.getExpiredAt() != null
                && p.getExpiredAt().isAfter(LocalDateTime.now())
                && m.equalsIgnoreCase(p.getMethod())
                && demoMode == "demo".equals(p.getProvider())
                && (present(p.getCheckoutUrl()) || present(p.getBankAccount())
                    || (present(p.getQrCodeUrl()) && !p.getQrCodeUrl().startsWith("/payments/")))) {
                log.info("[PaymentService] reuse pending payment txn={} for order={}",
                    p.getTransactionId(), o.getPublicId());
                return p;
            }
        }

        PaymentEntity p = new PaymentEntity();
        p.setOrderId(o.getId());
        p.setOrderPublicId(o.getPublicId());
        p.setOrderCode(o.getOrderCode());
        p.setMethod(m);
        p.setAmount(o.getTotalPrice());
        p.setStatus(PaymentEntity.Status.pending);
        p.setTransactionId("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        p.setAttemptNo(existing.size() + 1);
        LocalDateTime paymentExpiry = now.plusMinutes(PAYMENT_TTL_MINUTES);
        LocalDateTime holdDeadline = BookingHold.deadline(o);
        if (BookingHold.awaitsPayment(o.getStatus(), o.getPaymentStatus())
            && holdDeadline != null && holdDeadline.isBefore(paymentExpiry)) {
            paymentExpiry = holdDeadline;
        }
        p.setExpiredAt(paymentExpiry);

        // Gọi provider thật để lấy checkoutUrl / qr / bank info
        PaymentProvider provider = resolveProvider(m);
        ProviderCreateResult providerResult = demoMode
            ? new ProviderCreateResult("/api/payments/demo-qr", null, null, null, null, null,
                o.getOrderCode(), null, null)
            : callProvider(provider, o, p, clientIp);
        if (providerResult != null) {
            p.setQrCodeUrl(providerResult.qrCodeUrl());
            p.setCheckoutUrl(providerResult.checkoutUrl());
            p.setProvider(demoMode ? "demo" : provider.name());
            p.setBankName(providerResult.bankName());
            p.setBankAccount(providerResult.bankAccount());
            p.setBankHolder(providerResult.bankHolder());
            p.setTransferContent(providerResult.transferContent() != null
                ? providerResult.transferContent()
                : o.getOrderCode());
            p.setRawResponseJson(providerResult.rawResponseJson());
        } else {
            p.setProvider(m);
        }

        if (!present(p.getQrCodeUrl()) && !present(p.getCheckoutUrl()) && !present(p.getBankAccount())) {
            throw ApiException.serviceUnavailable("PAYMENT_DETAILS_UNAVAILABLE",
                "Phương thức này chưa có thông tin thanh toán. Vui lòng chọn phương thức khác.");
        }

        PaymentEntity saved = paymentRepo.save(p);

        // Audit log
        writeAudit(saved.getId(), o.getId(), PaymentAuditLog.ACTION_INITIATE,
            null, saved.getStatus().name(),
            uid != null ? "user:" + uid : "anonymous",
            "method=" + m + " txn=" + saved.getTransactionId());

        return saved;
    }

    private static boolean present(String value) {
        return value != null && !value.isBlank();
    }

    private PaymentProvider resolveProvider(String method) {
        return switch (method) {
            case "momo", "e-wallet", "ewallet", "wallet" -> momoProvider;
            case "vnpay", "card", "credit-card", "credit_card" -> vnPayProvider;
            case "payos" -> payosProvider;
            // 'qr' = manual QR VietQR → dùng BankTransferProvider với config MB Bank mặc định.
            // PayOS sẽ được dùng riêng khi user chọn 'Thẻ quốc tế' (method=payos hoặc card).
            case "qr", "bank", "banking", "bank_manual", "transfer" -> bankTransferProvider;
            default -> {
                log.warn("[PaymentService] unknown method={} fallback to BankTransfer (QR)", method);
                yield bankTransferProvider;
            }
        };
    }

    private ProviderCreateResult callProvider(PaymentProvider provider, OrderEntity order,
                                                PaymentEntity payment, String clientIp) {
        if (provider == null) return null;
        try {
            return provider.createPayment(order, payment, clientIp);
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("[PaymentService] provider createPayment error", ex);
            throw ApiException.serviceUnavailable(
                "PAYMENT_PROVIDER_UNAVAILABLE",
                "Cổng thanh toán đang tạm thời gián đoạn. Vui lòng thử lại hoặc chọn phương thức khác."
            );
        }
    }

    // ============================================================
    // GET STATUS
    // ============================================================

    public PaymentEntity status(String transactionId) {
        PaymentEntity payment = paymentRepo.findByTransactionId(transactionId)
            .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch"));
        OrderEntity order = orderRepo.findById(payment.getOrderId())
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        requireOwnerOrAdmin(order, CurrentUser.id());
        return payment;
    }

    public PaymentEntity getByTransaction(String transactionId) {
        return status(transactionId);
    }

    public List<PaymentEntity> byOrder(String orderPublicId) {
        OrderEntity o = orderRepo.findByPublicId(orderPublicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        requireOwnerOrAdmin(o, CurrentUser.id());
        return paymentRepo.findAllByOrderId(o.getId());
    }

    // ============================================================
    // RETRY — user click "Thanh toán lại"
    // ============================================================

    /**
     * Retry payment cho order đã có payment FAILED/EXPIRED/CANCELLED.
     * Tạo payment mới (attempt_no++) và KHÔNG tạo order mới (giữ nguyên order pending).
     */
    @Transactional
    public PaymentEntity retry(String orderPublicId, String method) {
        return retry(orderPublicId, method, null);
    }

    @Transactional
    public PaymentEntity retry(String orderPublicId, String method, String clientIp) {
        Long uid = CurrentUser.id();
        OrderEntity o = orderRepo.findByPublicId(orderPublicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        requireOwnerOrAdmin(o, uid);
        if (o.getPaymentStatus() == OrderEntity.PaymentStatus.paid) {
            throw ApiException.badRequest("ALREADY_PAID", "Đơn đã được thanh toán");
        }
        // Reuse initiate() — nó đã idempotent cho pending còn hạn
        return initiate(orderPublicId, method, clientIp);
    }

    // ============================================================
    // CANCEL — user hủy payment pending
    // ============================================================

    @Transactional
    public PaymentEntity cancel(String transactionId, String reason) {
        Long uid = CurrentUser.id();
        PaymentEntity p = paymentRepo.findByTransactionIdForUpdate(transactionId)
            .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch"));
        OrderEntity o = orderRepo.findById(p.getOrderId())
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        requireOwnerOrAdmin(o, uid);
        if (p.getStatus() != PaymentEntity.Status.pending) {
            throw ApiException.badRequest("CANNOT_CANCEL", "Chỉ hủy được payment đang chờ");
        }
        String oldStatus = p.getStatus().name();
        p.setStatus(PaymentEntity.Status.failed);
        paymentRepo.save(p);
        writeAudit(p.getId(), p.getOrderId(), PaymentAuditLog.ACTION_CANCEL,
            oldStatus, p.getStatus().name(),
            uid != null ? "user:" + uid : "user",
            reason);
        return p;
    }

    // ============================================================
    // MOCK PAY — DEV ONLY (giữ lại cho môi trường dev)
    // ============================================================

    @Transactional
    public PaymentEntity mockPay(String transactionId) {
        PaymentEntity p = paymentRepo.findByTransactionIdForUpdate(transactionId)
            .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch"));
        if (p.getStatus() == PaymentEntity.Status.success) return p;

        // Coi như webhook từ dev mock provider
        return handleWebhook("mock", transactionId, p.getAmount(),
            "MOCK-" + System.currentTimeMillis(),
            "PAID",
            "{\"mock\":true,\"reason\":\"dev_only\"}",
            null);
    }

    // ============================================================
    // ADMIN VERIFY — BankTransfer manual verify
    // ============================================================

    @Transactional
    public PaymentEntity adminMarkPaid(String transactionId, String adminEmail, String note) {
        PaymentEntity p = paymentRepo.findByTransactionIdForUpdate(transactionId)
            .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch"));
        if (p.getStatus() == PaymentEntity.Status.success) {
            log.info("[PaymentService] adminMarkPaid - already PAID txn={}", transactionId);
            return p;
        }
        String oldStatus = p.getStatus().name();
        p.setStatus(PaymentEntity.Status.success);
        p.setPaidAt(LocalDateTime.now());
        paymentRepo.save(p);
        boolean newlyPaidOrder = markOrderPaid(p.getOrderId());

        // Tăng voucher.used + insert voucher_usage — atomic với payment success (giống webhook)
        // Lưu ý: nếu voucher lỗi (hết lượt / không tồn tại — do data cũ hoặc race) thì KHÔNG rollback
        // payment success. Đơn hàng đã được user thanh toán thật, admin verify là đúng. Chỉ log cảnh báo
        // để admin biết cần xử lý voucher sau.
        OrderEntity o = orderRepo.findById(p.getOrderId()).orElse(null);
        if (newlyPaidOrder && o != null && o.getVoucherId() != null) {
            try {
                voucherService.recordUsage(
                    o.getVoucherId(),
                    o.getUserId(),
                    o.getId(),
                    o.getDiscountAmount());
            } catch (ApiException ex) {
                String code = ex.code() != null ? ex.code() : "";
                if ("VOUCHER_EXHAUSTED".equals(code) || "VOUCHER_NOT_FOUND".equals(code)) {
                    log.warn("[PaymentService/adminMarkPaid] voucher {} on order {} skipped: {} ({}). " +
                        "Payment vẫn SUCCESS, không rollback.",
                        o.getVoucherId(), o.getId(), ex.getMessage(), code);
                } else {
                    log.error("[PaymentService/adminMarkPaid] voucher usage record failed: {}", ex.getMessage());
                    throw ex;
                }
            }
        }

        writeAudit(p.getId(), p.getOrderId(), PaymentAuditLog.ACTION_ADMIN_MANUAL_VERIFY,
            oldStatus, p.getStatus().name(),
            adminEmail != null ? adminEmail : "admin",
            note);

        log.info("[PaymentService] admin={} marked txn={} PAID. Note={}", adminEmail, transactionId, note);
        return p;
    }

    // ============================================================
    // EXPIRE JOB
    // ============================================================

    @Transactional
    public int expirePending() {
        int expired = 0;
        LocalDateTime now = LocalDateTime.now();
        for (String transactionId : paymentRepo.findExpiredTransactions(PaymentEntity.Status.pending, now,
                org.springframework.data.domain.PageRequest.of(0, 150))) {
            PaymentEntity p = paymentRepo.findByTransactionIdForUpdate(transactionId).orElse(null);
            if (p != null && p.getStatus() == PaymentEntity.Status.pending
                && p.getExpiredAt() != null
                && !p.getExpiredAt().isAfter(now)) {
                String oldStatus = p.getStatus().name();
                p.setStatus(PaymentEntity.Status.failed);
                paymentRepo.save(p);
                writeAudit(p.getId(), p.getOrderId(), PaymentAuditLog.ACTION_EXPIRE,
                    oldStatus, p.getStatus().name(),
                    "system",
                    "expired_at=" + p.getExpiredAt());

                expired++;
            }
        }
        return expired;
    }

    // ============================================================
    // WEBHOOK — payment provider callback
    // ============================================================

    /**
     * Xử lý webhook từ payment provider (MoMo, PayOS, ...).
     *
     * Atomicity:
     *   - payment.status = success
     *   - order.payment_status = paid + order.status = confirmed
     *   - voucher.used + 1 + voucher_usage row inserted
     * Tất cả trong 1 @Transactional → rollback nếu 1 step fail.
     */
    @Transactional
    public PaymentEntity handleWebhook(String provider, String transactionId, Long amount,
                                       String providerTxnId, String status, String rawPayload, String signature) {
        PaymentEntity p = paymentRepo.findByTransactionIdForUpdate(transactionId)
            .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "Không tìm thấy giao dịch: " + transactionId));

        // Log raw payload (audit + debug)
        PaymentTransactionEntity txn = new PaymentTransactionEntity();
        txn.setPaymentId(p.getId());
        txn.setProvider(provider);
        txn.setProviderTxnId(providerTxnId);
        txn.setAmount(amount != null ? amount : p.getAmount());
        txn.setStatus(status);
        txn.setRawPayload(rawPayload);
        txn.setSignature(signature);
        txnRepo.save(txn);

        writeAudit(p.getId(), p.getOrderId(), PaymentAuditLog.ACTION_WEBHOOK_RECEIVED,
            p.getStatus().name(), status,
            "provider:" + provider,
            "providerTxn=" + providerTxnId);

        // Idempotent: nếu đã PAID → skip nhưng vẫn trả về (không double-count voucher)
        if (p.getStatus() == PaymentEntity.Status.success) {
            log.info("[PaymentService/webhook] txn={} already PAID, skip", transactionId);
            return p;
        }

        if ("PAID".equalsIgnoreCase(status)) {
            // Tuyệt đối không ghi nhận PAID nếu số tiền provider trả về khác số tiền đơn.
            if (amount != null && !amount.equals(p.getAmount())) {
                log.error("[PaymentService/webhook] amount mismatch txn={} expected={} got={}",
                    transactionId, p.getAmount(), amount);
                throw ApiException.badRequest("PAYMENT_AMOUNT_MISMATCH", "Số tiền thanh toán không khớp với đơn hàng");
            }
            String oldStatus = p.getStatus().name();
            p.setStatus(PaymentEntity.Status.success);
            p.setPaidAt(LocalDateTime.now());
            p.setProviderTxnId(providerTxnId);
            paymentRepo.save(p);

            // Mark order PAID + CONFIRMED
            boolean newlyPaidOrder = markOrderPaid(p.getOrderId());

            // Tăng voucher.used + insert voucher_usage — atomic với payment success
            // Lưu ý: nếu voucher lỗi (hết lượt / không tồn tại — do data cũ hoặc race) thì KHÔNG rollback
            // payment success. Đơn hàng đã được user thanh toán thật. Chỉ log cảnh báo.
            OrderEntity o = orderRepo.findById(p.getOrderId()).orElse(null);
            if (newlyPaidOrder && o != null && o.getVoucherId() != null) {
                try {
                    voucherService.recordUsage(
                        o.getVoucherId(),
                        o.getUserId(),
                        o.getId(),
                        o.getDiscountAmount());
                } catch (ApiException ex) {
                    String code = ex.code() != null ? ex.code() : "";
                    if ("VOUCHER_EXHAUSTED".equals(code) || "VOUCHER_NOT_FOUND".equals(code)) {
                        log.warn("[PaymentService/webhook] voucher {} on order {} skipped: {} ({}). " +
                            "Payment vẫn SUCCESS, không rollback.",
                            o.getVoucherId(), o.getId(), ex.getMessage(), code);
                    } else {
                        log.error("[PaymentService/webhook] voucher usage record failed: {}", ex.getMessage());
                        throw ex;
                    }
                }
            }

            writeAudit(p.getId(), p.getOrderId(), PaymentAuditLog.ACTION_MARK_PAID,
                oldStatus, p.getStatus().name(),
                "provider:" + provider,
                "amount=" + p.getAmount());

            log.info("[PaymentService/webhook] txn={} marked PAID via {}", transactionId, provider);
        } else {
            String oldStatus = p.getStatus().name();
            p.setStatus(PaymentEntity.Status.failed);
            paymentRepo.save(p);

            writeAudit(p.getId(), p.getOrderId(), PaymentAuditLog.ACTION_MARK_FAILED,
                oldStatus, p.getStatus().name(),
                "provider:" + provider,
                "raw=" + status);

            log.info("[PaymentService/webhook] txn={} marked FAILED via {}", transactionId, provider);
        }
        return p;
    }

    // ============================================================
    // HELPERS
    // ============================================================

    private boolean markOrderPaid(Long orderId) {
        OrderEntity o = orderRepo.findByIdForUpdate(orderId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        if (o.getPaymentStatus() == OrderEntity.PaymentStatus.paid || o.getPaymentStatus() == OrderEntity.PaymentStatus.refunded) {
            return false;
        }
        LocalDateTime now = LocalDateTime.now();
        if (BookingHold.hasExpired(o, now)) BookingHoldService.cancelExpired(o, now);
        boolean cancelled = o.getStatus() == OrderEntity.Status.cancelled;
        o.setPaymentStatus(OrderEntity.PaymentStatus.paid);
        o.setPaidAt(now);
        if (o.getStatus() == OrderEntity.Status.pending) {
            o.setStatus(OrderEntity.Status.confirmed);
        }
        orderRepo.save(o);
        if (cancelled) {
            if (o.getTotalPrice() > 0) refundService.requestForPaidCancellation(o, o.getCancelReason());
            return false;
        }
        confirmations.enqueue(o);
        notificationService.create(o.getUserId(), NotificationEntity.RecipientRole.user,
            "payment_success", "Thanh toán thành công " + o.getOrderCode(),
            "Đặt chỗ của bạn đã được thanh toán và xác nhận.",
            "/orders/" + o.getPublicId());
        return true;
    }

    private void requireOwnerOrAdmin(OrderEntity order, Long userId) {
        if (CurrentUser.isAdmin()) return;
        if (userId == null || order.getUserId() == null || !order.getUserId().equals(userId)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền truy cập giao dịch này");
        }
    }

    private void writeAudit(Long paymentId, Long orderId, String action,
                            String oldStatus, String newStatus, String actor, String reason) {
        try {
            PaymentAuditLog log = new PaymentAuditLog();
            log.setPaymentId(paymentId);
            log.setOrderId(orderId);
            log.setAction(action);
            log.setOldStatus(oldStatus);
            log.setNewStatus(newStatus);
            log.setActor(actor);
            log.setReason(reason);
            auditRepo.save(log);
        } catch (Exception e) {
            // Audit log failure KHÔNG được làm fail business logic
            PaymentService.log.warn("[PaymentService] audit write failed: {}", e.getMessage());
        }
    }

    // ============================================================
    // DTO
    // ============================================================

    public PaymentDTO toDto(PaymentEntity p) {
        OrderEntity o = orderRepo.findById(p.getOrderId()).orElse(null);
        String orderPublicId = o != null ? o.getPublicId() : null;
        String orderCode = o != null ? o.getOrderCode() : null;
        List<PaymentDTO.PaymentTransactionDTO> txns = txnRepo.findAllByPaymentId(p.getId()).stream()
            .map(t -> new PaymentDTO.PaymentTransactionDTO(
                t.getId(), t.getProvider(), t.getProviderTxnId(),
                t.getAmount(), t.getStatus(), t.getRawPayload(), t.getProcessedAt()))
            .toList();
        return PaymentDTO.from(p, orderPublicId, orderCode, txns);
    }
}
