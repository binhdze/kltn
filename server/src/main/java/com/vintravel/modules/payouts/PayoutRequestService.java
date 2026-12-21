package com.vintravel.modules.payouts;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PayoutRequestService {

    private final PayoutRequestRepository repo;
    private final PartnerRepository partnerRepo;
    private final OrderRepository orderRepo;
    private final WalletService walletService;

    // ==================== Partner ====================

    public List<PayoutRequestEntity> partnerList() {
        return repo.findAllByPartnerIdOrderByCreatedAtDesc(currentPartnerId());
    }

    /**
     * Balance cho Partner — dùng WalletService (ledger-based, KHÔNG trust payout state cũ).
     */
    public BalanceResponse partnerBalance() {
        Long pid = currentPartnerId();
        WalletService.WalletSnapshot s = walletService.snapshot();
        return new BalanceResponse(s.balance(), s.totalDebit(), s.pendingWithdrawal(), 0L, s.lifetimeSettlement());
    }

    /**
     * Tạo withdrawal request.
     * Validate: amount > 0, amount <= available balance.
     * KHÔNG trừ balance ngay — chờ admin approve mới trừ.
     * Status ban đầu = PENDING.
     */
    @Transactional
    public PayoutRequestEntity partnerCreate(PayoutRequestEntity body) {
        Long pid = currentPartnerId();
        if (body.getAmount() == null || body.getAmount() <= 0) {
            throw ApiException.badRequest("INVALID_AMOUNT", "Số tiền rút phải lớn hơn 0");
        }
        WalletService.WalletSnapshot s = walletService.snapshot();
        if (body.getAmount() > s.balance()) {
            throw ApiException.badRequest("INSUFFICIENT_BALANCE",
                "Số dư khả dụng không đủ. Hiện có: " + s.balance() + ", yêu cầu: " + body.getAmount());
        }
        // Guard: existing pending withdrawals must not exceed balance either.
        long pending = repo.findAllByPartnerIdAndStatus(pid, PayoutRequestEntity.Status.pending)
            .stream()
            .mapToLong(p -> p.getAmount() != null ? p.getAmount() : 0L)
            .sum();
        if (pending + body.getAmount() > s.balance()) {
            throw ApiException.badRequest("INSUFFICIENT_AVAILABLE_BALANCE",
                "Tổng yêu cầu rút (đang chờ + mới) vượt số dư. Đang chờ: " + pending
                    + ", yêu cầu mới: " + body.getAmount() + ", số dư: " + s.balance());
        }
        if (body.getPublicId() == null) body.setPublicId(UUID.randomUUID().toString());
        body.setPartnerId(pid);
        body.setStatus(PayoutRequestEntity.Status.pending);
        body.setProcessedAt(null);
        if (body.getMethod() == null) body.setMethod("bank_transfer");

        // Fill partnerName/Email từ Partner entity (FE sẽ không phải tự điền)
        partnerRepo.findById(pid).ifPresent(p -> {
            if (body.getPartnerName() == null) body.setPartnerName(p.getCompanyName());
            // email không có sẵn ở Partner — để null, FE vẫn hiển thị được
        });

        log.info("[Payout] partner={} requested withdraw amount={}", pid, body.getAmount());
        return repo.save(body);
    }

    // ==================== Admin ====================

    public List<PayoutRequestEntity> adminListAll() {
        return repo.findAll();
    }

    public List<PayoutRequestEntity> adminListByStatus(PayoutRequestEntity.Status status) {
        return repo.findAllByStatusOrderByCreatedAtDesc(status);
    }

    /**
     * Admin approve/reject/complete withdrawal.
     *
     * Nếu chuyển sang `approved` HOẶC `completed` → tự động ghi ledger WITHDRAWAL (trừ balance) — idempotent.
     * Nếu chuyển sang `rejected` → KHÔNG trừ balance.
     * Nếu chuyển sang `pending` (rollback) → không tự động refund; admin phải tạo ADJUSTMENT row nếu cần.
     */
    @Transactional
    public PayoutRequestEntity adminUpdate(String publicId, PayoutRequestEntity.Status status,
                                           String adminNote, String transactionId) {
        PayoutRequestEntity r = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("PAYOUT_NOT_FOUND", "Không tìm thấy yêu cầu"));

        PayoutRequestEntity.Status old = r.getStatus();
        r.setStatus(status);
        if (adminNote != null) r.setAdminNote(adminNote);
        if (transactionId != null) r.setTransactionId(transactionId);
        r.setProcessedAt(LocalDateTime.now());
        r.setProcessedBy(CurrentUser.id());
        PayoutRequestEntity saved = repo.save(r);

        // Trigger wallet debit khi status chuyển sang approved/completed (lần đầu)
        if ((status == PayoutRequestEntity.Status.approved || status == PayoutRequestEntity.Status.completed)
            && old != PayoutRequestEntity.Status.approved && old != PayoutRequestEntity.Status.completed) {
            try {
                walletService.applyWithdrawal(saved);
            } catch (ApiException ex) {
                // Không đủ balance → rollback toàn bộ transaction (status cũng revert)
                log.error("[Payout] wallet debit failed for payout={}: {}", saved.getId(), ex.getMessage());
                throw ex;
            }
        }

        log.info("[Payout] admin={} updated payout={} status: {} → {}", CurrentUser.id(), publicId, old, status);
        return saved;
    }

    // ==================== helpers ====================

    private Long currentPartnerId() {
        Long uid = CurrentUser.id();
        return partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"))
            .getId();
    }

    public record BalanceResponse(long availableBalance, long totalWithdrawn,
                                  long pending, long processing, long totalRevenue) {}
}
