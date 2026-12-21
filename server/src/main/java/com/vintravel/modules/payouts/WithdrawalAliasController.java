package com.vintravel.modules.payouts;

import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Alias controller for /admin/withdrawals used by frontend (AdminWithdrawals.jsx).
 * Trả về cùng shape FE mong đợi: `{ success, data: { withdrawals, stats } }`.
 *
 * Mỗi row trong `withdrawals` là **Map<String,Object> với keys camelCase**
 * (`partnerName`, `accountNumber`, `bankName`, ...) để đồng bộ với mock data
 * FE đang dùng. Entity được convert qua `toRow()`.
 */
@RestController
@RequestMapping("/admin/withdrawals")
@RequiredArgsConstructor
public class WithdrawalAliasController {

    private final PayoutRequestService payoutService;
    private final PartnerRepository partnerRepo;
    private final UserRepository userRepo;

    @GetMapping
    public Map<String, Object> list(
            @RequestParam(required = false, defaultValue = "all") String status,
            @RequestParam(required = false, defaultValue = "") String search) {

        List<PayoutRequestEntity> all = payoutService.adminListAll();

        // Filter by status
        List<PayoutRequestEntity> filtered = all.stream()
            .filter(r -> "all".equalsIgnoreCase(status)
                || (r.getStatus() != null && r.getStatus().name().equalsIgnoreCase(status)))
            .filter(r -> {
                if (search == null || search.isBlank()) return true;
                String q = search.toLowerCase();
                return (r.getPartnerName() != null && r.getPartnerName().toLowerCase().contains(q))
                    || (r.getBankName() != null && r.getBankName().toLowerCase().contains(q))
                    || (r.getAccountHolder() != null && r.getAccountHolder().toLowerCase().contains(q))
                    || (r.getPublicId() != null && r.getPublicId().toLowerCase().contains(q))
                    || (r.getPartnerEmail() != null && r.getPartnerEmail().toLowerCase().contains(q))
                    || (r.getBankCode() != null && r.getBankCode().toLowerCase().contains(q))
                    || (r.getBankBin() != null && r.getBankBin().contains(q))
                    || (r.getAccountNumber() != null && r.getAccountNumber().contains(q))
                    || String.valueOf(r.getId()).contains(q);
            })
            .sorted(Comparator.comparing(PayoutRequestEntity::getCreatedAt,
                Comparator.nullsLast(Comparator.reverseOrder())))
            .collect(Collectors.toList());

        List<Map<String, Object>> rows = filtered.stream()
            .map(this::toRow)
            .collect(Collectors.toList());

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("total", all.size());
        stats.put("pending", all.stream().filter(r -> r.getStatus() == PayoutRequestEntity.Status.pending).count());
        stats.put("approved", all.stream().filter(r -> r.getStatus() == PayoutRequestEntity.Status.approved).count());
        stats.put("processing", all.stream().filter(r -> r.getStatus() == PayoutRequestEntity.Status.processing).count());
        stats.put("completed", all.stream().filter(r -> r.getStatus() == PayoutRequestEntity.Status.completed).count());
        stats.put("rejected", all.stream().filter(r -> r.getStatus() == PayoutRequestEntity.Status.rejected).count());
        stats.put("pendingAmount", all.stream()
            .filter(r -> r.getStatus() == PayoutRequestEntity.Status.pending)
            .mapToLong(r -> r.getAmount() == null ? 0L : r.getAmount()).sum());
        stats.put("totalAmount", all.stream()
            .mapToLong(r -> r.getAmount() == null ? 0L : r.getAmount()).sum());

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("withdrawals", rows);
        data.put("stats", stats);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("data", data);
        return result;
    }

    @PutMapping("/{publicId}/status")
    public Map<String, Object> updateStatus(@PathVariable String publicId,
                                            @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "pending");
        String adminNote = body.get("adminNote");
        String transactionId = body.get("transactionId");
        PayoutRequestEntity updated = payoutService.adminUpdate(publicId,
            PayoutRequestEntity.Status.valueOf(status), adminNote, transactionId);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("data", toRow(updated));
        return result;
    }

    /**
     * Convert entity sang Map với keys camelCase. Đồng bộ với shape mà FE
     * Withdrawals.jsx mong đợi (`partnerName`, `accountNumber`, `bankName`,
     * `accountHolder`, `amount`, `status`, `transactionId`, `adminNote`,
     * `createdAt`, `processedAt`, ...).
     *
     * Enrich `partnerEmail` nếu rỗng: ưu tiên `representative_email` của
     * Partner, fallback email của User gắn với partner.
     */
    private Map<String, Object> toRow(PayoutRequestEntity r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("publicId", r.getPublicId());
        m.put("partnerId", r.getPartnerId());
        m.put("partnerName", r.getPartnerName());

        String email = r.getPartnerEmail();
        if ((email == null || email.isBlank()) && r.getPartnerId() != null) {
            var partner = partnerRepo.findById(r.getPartnerId()).orElse(null);
            if (partner != null) {
                email = partner.getRepresentativeEmail();
                if ((email == null || email.isBlank()) && partner.getUserId() != null) {
                    email = userRepo.findById(partner.getUserId()).map(u -> u.getEmail()).orElse(null);
                }
            }
        }
        m.put("partnerEmail", email);

        m.put("amount", r.getAmount());
        m.put("method", r.getMethod());
        m.put("bankName", r.getBankName());
        m.put("bankCode", r.getBankCode());
        m.put("bankBin", r.getBankBin());
        m.put("accountNumber", r.getAccountNumber());
        m.put("accountHolder", r.getAccountHolder());
        m.put("note", r.getNote());
        m.put("status", r.getStatus() == null ? null : r.getStatus().name());
        m.put("transactionId", r.getTransactionId());
        m.put("adminNote", r.getAdminNote());
        m.put("processedBy", r.getProcessedBy());
        m.put("processedAt", r.getProcessedAt());
        m.put("createdAt", r.getCreatedAt());
        m.put("updatedAt", r.getUpdatedAt());
        return m;
    }
}
