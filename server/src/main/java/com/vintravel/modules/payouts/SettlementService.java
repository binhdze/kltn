package com.vintravel.modules.payouts;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.notifications.NotificationEntity;
import com.vintravel.modules.notifications.NotificationRepository;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.settings.SiteSetting;
import com.vintravel.modules.settings.SiteSettingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

/**
 * SettlementService — quản lý ví Partner và thanh toán doanh thu khi Order hoàn thành.
 *
 * Quy tắc bất di bất dịch:
 *   1. KHÔNG BAO GIỜ cộng tiền vào ví khi chỉ mới nhận order — chỉ khi admin bấm "Hoàn thành đơn".
 *   2. Cộng tiền PHẢI chạy trong transaction — nếu 1 step fail → rollback toàn bộ (Order COMPLETED + Wallet + Ledger).
 *   3. Settlement chỉ chạy 1 lần/order — dùng existsByOrderIdAndType() để chống duplicate.
 *   4. Platform fee được đọc từ settings section "payment" với key "platformFeePercent",
 *      mặc định 10% nếu không có.
 *   5. partner_receive = order.totalPrice - platform_fee (làm tròn xuống).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SettlementService {

    private static final String SETTINGS_SECTION = "payment";
    private static final String FEE_KEY = "platformFeePercent";
    private static final double DEFAULT_FEE_PERCENT = 10.0;

    private final OrderRepository orderRepo;
    private final PartnerRepository partnerRepo;
    private final PartnerWalletRepository walletRepo;
    private final PartnerWalletTransactionRepository txnRepo;
    private final SiteSettingRepository settingRepo;
    private final NotificationRepository notificationRepo;
    private final ObjectMapper json;

    /**
     * Admin hoàn thành đơn hàng:
     *   1. Set Order.status = COMPLETED (nếu chưa)
     *   2. Tính platform fee & partner_receive
     *   3. Insert WalletTransaction(type=ORDER_SETTLEMENT) với snapshot balance_before/balance_after
     *   4. Update PartnerWallet.balance
     *
     * Idempotent: nếu Order đã COMPLETED → return nguyên trạng (không cộng tiền lần 2).
     * Nếu đã có ledger row ORDER_SETTLEMENT cho orderId này → không tạo thêm.
     */
    @Transactional
    public SettlementResult completeOrder(String orderPublicId) {
        Long adminId = CurrentUser.id();
        String role = CurrentUser.role();
        if (!"admin".equalsIgnoreCase(role)) {
            throw ApiException.forbidden("NOT_ADMIN", "Chỉ admin mới được hoàn thành đơn");
        }
        OrderEntity o = orderRepo.findByPublicIdForUpdate(orderPublicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));

        // Chống duplicate settlement bằng 2 lớp check:
        if (txnRepo.existsByOrderIdAndType(o.getId(), PartnerWalletTransactionEntity.Type.ORDER_SETTLEMENT)) {
            log.info("[Settlement] order={} already settled, skip", orderPublicId);
            return SettlementResult.alreadySettled(o);
        }
        // Đơn phải ở trạng thái hợp lệ để hoàn thành:
        //   - completion_requested (partner yêu cầu, admin duyệt)
        //   - confirmed / upcoming (admin duyệt trực tiếp, không qua bước partner)
        //   - completed (idempotent)
        if (o.getStatus() != OrderEntity.Status.completion_requested
            && o.getStatus() != OrderEntity.Status.confirmed
            && o.getStatus() != OrderEntity.Status.upcoming
            && o.getStatus() != OrderEntity.Status.completed) {
            throw ApiException.badRequest("INVALID_STATE",
                "Đơn ở trạng thái " + o.getStatus() + " không thể hoàn thành. Cần ở trạng thái confirmed/upcoming/completion_requested");
        }
        // Chỉ settle order đã PAID
        if (o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) {
            throw ApiException.badRequest("NOT_PAID",
                "Chỉ đơn đã thanh toán (paymentStatus=paid) mới được hoàn thành");
        }

        Partner partner = partnerRepo.findById(o.getPartnerId())
            .orElseThrow(() -> ApiException.notFound("PARTNER_NOT_FOUND", "Không tìm thấy partner"));
        if (partner.getUserId() == null) {
            throw ApiException.badRequest("PARTNER_NO_USER",
                "Partner chưa liên kết với user account");
        }

        long totalAmount = o.getTotalPrice() != null ? o.getTotalPrice() : 0L;
        if (totalAmount <= 0) {
            throw ApiException.badRequest("INVALID_AMOUNT", "Tổng tiền đơn không hợp lệ");
        }
        double feePercent = readPlatformFeePercent();
        long platformFee = Math.round(totalAmount * feePercent / 100.0);
        long partnerAmount = totalAmount - platformFee;
        if (partnerAmount < 0) partnerAmount = 0;

        // Tạo hoặc lấy ví
        PartnerWalletEntity wallet = walletRepo.findByPartnerId(o.getPartnerId())
            .orElseGet(() -> {
                PartnerWalletEntity w = new PartnerWalletEntity();
                w.setPartnerId(o.getPartnerId());
                w.setBalance(0L);
                return walletRepo.save(w);
            });

        long balanceBefore = wallet.getBalance();
        long balanceAfter = balanceBefore + partnerAmount;

        // 1. Ghi ledger row
        PartnerWalletTransactionEntity ledger = new PartnerWalletTransactionEntity();
        ledger.setWalletId(wallet.getId());
        ledger.setPartnerId(o.getPartnerId());
        ledger.setType(PartnerWalletTransactionEntity.Type.ORDER_SETTLEMENT);
        ledger.setAmount(partnerAmount);
        ledger.setBalanceBefore(balanceBefore);
        ledger.setBalanceAfter(balanceAfter);
        ledger.setOrderId(o.getId());
        ledger.setGrossAmount(totalAmount);
        ledger.setPlatformFee(platformFee);
        ledger.setDescription(String.format(
            "Settlement order %s (gross=%d, fee=%d, net=%d)",
            o.getOrderCode(), totalAmount, platformFee, partnerAmount));
        PartnerWalletTransactionEntity savedLedger = txnRepo.save(ledger);

        // 2. Cập nhật balance
        wallet.setBalance(balanceAfter);
        walletRepo.save(wallet);

        // 3. Set Order = COMPLETED
        o.setStatus(OrderEntity.Status.completed);
        OrderEntity savedOrder = orderRepo.save(o);

        // 4. Thông báo cho Partner
        notifyPartner(partner, "settlement",
            "Đã nhận doanh thu từ đơn " + o.getOrderCode(),
            String.format("Số tiền: %,.0fđ (đơn %s)", (double) partnerAmount, o.getOrderCode()),
            "/partner/payouts");

        log.info("[Settlement] admin={} settled order={} gross={} fee={} partner={} balance: {} → {}",
            adminId, orderPublicId, totalAmount, platformFee, partnerAmount, balanceBefore, balanceAfter);

        return new SettlementResult(savedOrder, savedLedger, totalAmount, platformFee, partnerAmount,
            balanceBefore, balanceAfter);
    }

    /**
     * Đọc platform fee % từ settings section "payment" với fallback về DEFAULT_FEE_PERCENT.
     */
    public double readPlatformFeePercent() {
        try {
            SiteSetting s = settingRepo.findBySection(SETTINGS_SECTION).orElse(null);
            if (s == null || s.getDataJson() == null || s.getDataJson().isBlank()) return DEFAULT_FEE_PERCENT;
            Map<?, ?> data = json.readValue(s.getDataJson(), Map.class);
            Object fee = data.get(FEE_KEY);
            if (fee == null) return DEFAULT_FEE_PERCENT;
            double parsed = Double.parseDouble(fee.toString());
            if (parsed < 0) parsed = 0;
            if (parsed > 100) parsed = 100;
            return parsed;
        } catch (Exception ex) {
            log.warn("[Settlement] readPlatformFeePercent fallback to default: {}", ex.getMessage());
            return DEFAULT_FEE_PERCENT;
        }
    }

    private void notifyPartner(Partner p, String type, String title, String body, String link) {
        NotificationEntity n = new NotificationEntity();
        n.setPublicId(java.util.UUID.randomUUID().toString());
        n.setRecipientId(p.getUserId());
        n.setRecipientRole(NotificationEntity.RecipientRole.partner);
        n.setType(type);
        n.setTitle(title);
        n.setBody(body);
        n.setLink(link);
        n.setRead(false);
        notificationRepo.save(n);
    }

    public record SettlementResult(OrderEntity order,
                                   PartnerWalletTransactionEntity ledger,
                                   long grossAmount,
                                   long platformFee,
                                   long partnerAmount,
                                   long balanceBefore,
                                   long balanceAfter) {
        public static SettlementResult alreadySettled(OrderEntity o) {
            return new SettlementResult(o, null, o.getTotalPrice() != null ? o.getTotalPrice() : 0L,
                0L, 0L, 0L, 0L);
        }
    }
}
