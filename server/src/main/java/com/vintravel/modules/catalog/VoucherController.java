package com.vintravel.modules.catalog;

import com.vintravel.modules.catalog.dto.ApplyVoucherRequest;
import com.vintravel.modules.catalog.dto.VoucherValidationResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class VoucherController {

    private final VoucherService service;

    /**
     * Public list các voucher đang active — KHÔNG hiển thị voucher hết hạn/hết lượt.
     * Dùng cho FE render "Mã giảm giá hiện có" ở Checkout.
     */
    @GetMapping("/vouchers")
    public List<Voucher> publicListActive() {
        return service.publicListActive();
    }

    /**
     * Public lookup voucher by code.
     */
    @GetMapping("/vouchers/check")
    public Voucher publicCheck(@RequestParam String code) {
        return service.getByCode(code);
    }

    /**
     * Validate + Preview mã giảm giá. KHÔNG tăng used_count, KHÔNG lưu usage row.
     *
     * POST /vouchers/apply
     * body: { code, servicePublicId?, subtotal, quantity? }
     *
     * Response: VoucherValidationResponse (valid + discount + finalAmount)
     */
    @PostMapping("/vouchers/apply")
    public VoucherValidationResponse apply(@RequestBody ApplyVoucherRequest req) {
        return service.apply(req);
    }

    /**
     * Validate-only (alias) — same as apply.
     */
    @PostMapping("/vouchers/validate")
    public VoucherValidationResponse validate(@RequestBody ApplyVoucherRequest req) {
        return service.apply(req);
    }

    // ==================== Admin ====================

    @GetMapping("/admin/vouchers")
    public List<Voucher> adminList() {
        return service.adminList();
    }

    @GetMapping("/admin/vouchers/{publicId}")
    public Voucher adminGet(@PathVariable String publicId) {
        return service.getByPublicId(publicId);
    }

    @PostMapping("/admin/vouchers")
    public Voucher adminCreate(@RequestBody Voucher body) {
        return service.create(body);
    }

    @PutMapping("/admin/vouchers/{publicId}")
    public Voucher adminUpdate(@PathVariable String publicId, @RequestBody Voucher body) {
        return service.update(publicId, body);
    }

    @DeleteMapping("/admin/vouchers/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId) {
        service.delete(publicId);
        return Map.of("success", true);
    }

    /**
     * Toggle status nhanh — set voucher sang active/inactive/expired.
     * POST /admin/vouchers/{publicId}/status body: { status }
     */
    @PostMapping("/admin/vouchers/{publicId}/status")
    public Voucher adminToggleStatus(@PathVariable String publicId, @RequestBody Map<String, String> body) {
        String status = body != null ? body.get("status") : null;
        if (status == null || status.isBlank()) {
            throw com.vintravel.common.api.ApiException.badRequest("MISSING_STATUS", "Thiếu trường status");
        }
        Voucher.Status newStatus;
        try {
            newStatus = Voucher.Status.valueOf(status);
        } catch (IllegalArgumentException ex) {
            throw com.vintravel.common.api.ApiException.badRequest("INVALID_STATUS", "Status không hợp lệ: " + status);
        }
        return service.toggleStatus(publicId, newStatus);
    }

    /**
     * Audit: lịch sử sử dụng voucher (user, order, discountAmount, usedAt).
     */
    @GetMapping("/admin/vouchers/{publicId}/usage")
    public List<Map<String, Object>> adminUsage(@PathVariable String publicId) {
        return service.getUsageByVoucher(publicId);
    }
}
