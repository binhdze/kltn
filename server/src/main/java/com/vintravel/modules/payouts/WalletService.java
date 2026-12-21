package com.vintravel.modules.payouts;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.RefundEntity;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * WalletService — ví Partner.
 *
 * Read paths: balance + ledger (cho FE PartnerDashboard).
 * Write paths: tạo withdrawal (KHÔNG trừ balance ngay — chờ admin approve),
 *              approve withdrawal (trừ balance + ghi ledger WITHDRAWAL, idempotent),
 *              reject withdrawal (không trừ).
 *
 * Lưu ý:
 *   - balance trong PartnerWalletEntity LUÔN = sum(amount) của ledger row cho partner đó.
 *   - Khi admin approve payout, INSERT ledger row amount=(-withdrawalAmount) và UPDATE wallet.balance.
 *   - Idempotency: existsByPayoutIdAndType() trước khi insert ledger.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WalletService {

    private final PartnerRepository partnerRepo;
    private final PartnerWalletRepository walletRepo;
    private final PartnerWalletTransactionRepository txnRepo;
    private final PayoutRequestRepository payoutRepo;

    private Long currentPartnerId() {
        Long uid = CurrentUser.id();
        return partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"))
            .getId();
    }

    /**
     * Áp dụng refund vào ví Partner — INSERT ledger REFUND với amount=-value, deduct wallet balance.
     *
     * Idempotent: nếu orderId đã có ledger REFUND → return ledger cũ (không trừ 2 lần).
     * Chỉ debit khi status transition approved/completed (KHÔNG debit khi chỉ pending).
     */
    @Transactional
    public PartnerWalletTransactionEntity applyRefund(RefundEntity refund, Long partnerId) {
        if (refund.getStatus() != RefundEntity.Status.approved
            && refund.getStatus() != RefundEntity.Status.completed) {
            throw ApiException.badRequest("INVALID_STATE",
                "Refund chưa được approve thì không thể ghi ledger");
        }

        if (refund.getOrderId() == null) {
            throw ApiException.badRequest("INVALID_REFUND", "Refund không gắn với order");
        }

        if (txnRepo.existsByOrderIdAndType(refund.getOrderId(), PartnerWalletTransactionEntity.Type.REFUND)) {
            log.info("[WalletService] refund for order={} already applied, skip", refund.getOrderId());
            return txnRepo.findAllByPartnerIdOrderByCreatedAtDesc(partnerId).stream()
                .filter(t -> refund.getOrderId().equals(t.getOrderId())
                    && t.getType() == PartnerWalletTransactionEntity.Type.REFUND)
                .findFirst().orElseThrow();
        }

        PartnerWalletEntity wallet = getOrCreateWallet(partnerId);
        long debit = refund.getAmount() != null ? refund.getAmount() : 0L;
        if (debit <= 0) {
            throw ApiException.badRequest("INVALID_AMOUNT", "Số tiền hoàn không hợp lệ");
        }

        long balanceBefore = wallet.getBalance();
        long balanceAfter = balanceBefore - debit;
        // Ví có thể âm trong trường hợp admin refund trước khi settlement chưa chạy.
        // Không chặn — admin chịu trách nhiệm, số âm sẽ tự cân khi ORDER_SETTLEMENT chạy.

        PartnerWalletTransactionEntity ledger = new PartnerWalletTransactionEntity();
        ledger.setWalletId(wallet.getId());
        ledger.setPartnerId(partnerId);
        ledger.setType(PartnerWalletTransactionEntity.Type.REFUND);
        ledger.setAmount(-debit);
        ledger.setBalanceBefore(balanceBefore);
        ledger.setBalanceAfter(balanceAfter);
        ledger.setOrderId(refund.getOrderId());
        ledger.setDescription("Hoàn tiền refund #" + refund.getPublicId()
            + (refund.getReason() != null ? " — " + refund.getReason() : ""));
        PartnerWalletTransactionEntity saved = txnRepo.save(ledger);

        wallet.setBalance(balanceAfter);
        walletRepo.save(wallet);

        log.info("[WalletService] refund order={} debit={} balance: {} → {}",
            refund.getOrderId(), debit, balanceBefore, balanceAfter);

        return saved;
    }

    public PartnerWalletEntity getOrCreateWallet(Long partnerId) {
        return walletRepo.findByPartnerId(partnerId)
            .orElseGet(() -> {
                PartnerWalletEntity w = new PartnerWalletEntity();
                w.setPartnerId(partnerId);
                w.setBalance(0L);
                return walletRepo.save(w);
            });
    }

    public WalletSnapshot snapshot() {
        Long pid = currentPartnerId();
        PartnerWalletEntity wallet = getOrCreateWallet(pid);

        long totalCredit = walletRepo.sumCredits(pid);
        long totalDebit = walletRepo.sumDebits(pid);
        long lifetimeSettlement = txnRepo.sumSettlementByPartnerId(pid);

        // pending withdrawal = sum amount của payout pending + approved (chưa completed)
        List<PayoutRequestEntity> all = payoutRepo.findAllByPartnerIdOrderByCreatedAtDesc(pid);
        long pendingWithdrawal = all.stream()
            .filter(r -> r.getStatus() == PayoutRequestEntity.Status.pending
                      || r.getStatus() == PayoutRequestEntity.Status.approved)
            .mapToLong(PayoutRequestEntity::getAmount).sum();

        return new WalletSnapshot(
            wallet.getId(),
            pid,
            wallet.getBalance(),
            pendingWithdrawal,
            lifetimeSettlement,
            totalCredit,
            totalDebit
        );
    }

    public List<PartnerWalletTransactionEntity> myLedger() {
        Long pid = currentPartnerId();
        PartnerWalletEntity w = getOrCreateWallet(pid);
        return txnRepo.findAllByWalletIdOrderByCreatedAtDesc(w.getId());
    }

    public List<PartnerWalletTransactionEntity> ledgerByPartner(Long partnerId) {
        PartnerWalletEntity w = getOrCreateWallet(partnerId);
        return txnRepo.findAllByWalletIdOrderByCreatedAtDesc(w.getId());
    }

    /**
     * Admin approve withdrawal → INSERT ledger WITHDRAWAL với amount=-value, UPDATE wallet.balance.
     *
     * Idempotent: nếu payoutId đã có ledger WITHDRAWAL → return ledger cũ (không trừ 2 lần).
     * Chỉ debit khi status transition approved/completed (KHÔNG debit khi chỉ pending).
     */
    @Transactional
    public PartnerWalletTransactionEntity applyWithdrawal(PayoutRequestEntity payout) {
        if (payout.getStatus() != PayoutRequestEntity.Status.approved
            && payout.getStatus() != PayoutRequestEntity.Status.completed) {
            throw ApiException.badRequest("INVALID_STATE",
                "Payout chưa được approve thì không thể ghi ledger");
        }

        if (txnRepo.existsByPayoutIdAndType(payout.getId(), PartnerWalletTransactionEntity.Type.WITHDRAWAL)) {
            log.info("[WalletService] payout={} already debited, skip", payout.getId());
            return txnRepo.findAll().stream()
                .filter(t -> payout.getId().equals(t.getPayoutId())
                    && t.getType() == PartnerWalletTransactionEntity.Type.WITHDRAWAL)
                .findFirst().orElseThrow();
        }

        PartnerWalletEntity wallet = getOrCreateWallet(payout.getPartnerId());
        long debit = payout.getAmount() != null ? payout.getAmount() : 0L;
        if (debit <= 0) {
            throw ApiException.badRequest("INVALID_AMOUNT", "Số tiền rút không hợp lệ");
        }
        if (wallet.getBalance() < debit) {
            throw ApiException.badRequest("INSUFFICIENT_BALANCE",
                "Số dư ví không đủ để hoàn tất rút tiền");
        }

        long balanceBefore = wallet.getBalance();
        long balanceAfter = balanceBefore - debit;

        PartnerWalletTransactionEntity ledger = new PartnerWalletTransactionEntity();
        ledger.setWalletId(wallet.getId());
        ledger.setPartnerId(payout.getPartnerId());
        ledger.setType(PartnerWalletTransactionEntity.Type.WITHDRAWAL);
        ledger.setAmount(-debit);
        ledger.setBalanceBefore(balanceBefore);
        ledger.setBalanceAfter(balanceAfter);
        ledger.setPayoutId(payout.getId());
        ledger.setDescription("Rút tiền #" + payout.getPublicId() + " — " + (payout.getNote() != null ? payout.getNote() : ""));
        PartnerWalletTransactionEntity saved = txnRepo.save(ledger);

        wallet.setBalance(balanceAfter);
        walletRepo.save(wallet);

        log.info("[WalletService] withdrawal payout={} debit={} balance: {} → {}",
            payout.getId(), debit, balanceBefore, balanceAfter);

        return saved;
    }

    public record WalletSnapshot(
        Long walletId,
        Long partnerId,
        long balance,
        long pendingWithdrawal,
        long lifetimeSettlement,
        long totalCredit,
        long totalDebit
    ) {}
}
