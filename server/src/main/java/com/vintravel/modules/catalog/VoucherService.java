package com.vintravel.modules.catalog;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.catalog.dto.ApplyVoucherRequest;
import com.vintravel.modules.catalog.dto.VoucherValidationResponse;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class VoucherService {

    private final VoucherRepository repo;
    private final VoucherUsageRepository usageRepo;
    private final UserRepository userRepo;

    // ==================== Admin ====================

    public List<Voucher> adminList() {
        return repo.findAll();
    }

    public Voucher getByPublicId(String publicId) {
        return repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Không tìm thấy voucher"));
    }

    public Voucher getByCode(String code) {
        Voucher v = repo.findByCode(code.toUpperCase())
            .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Không tìm thấy voucher"));
        if (v.getStatus() != Voucher.Status.active) {
            throw ApiException.badRequest("VOUCHER_INACTIVE", "Voucher không còn hoạt động");
        }
        if (v.getUsed() >= v.getQuantity()) {
            throw ApiException.badRequest("VOUCHER_EXHAUSTED", "Voucher đã hết lượt");
        }
        return v;
    }

    @Transactional
    public Voucher create(Voucher input) {
        if (input.getCode() == null || input.getCode().isBlank()) {
            throw ApiException.badRequest("INVALID_CODE", "Mã voucher không được rỗng");
        }
        String code = input.getCode().trim().toUpperCase();
        if (repo.existsByCode(code)) {
            throw ApiException.conflict("CODE_EXISTS", "Mã voucher '" + code + "' đã tồn tại");
        }
        input.setCode(code);
        if (input.getPublicId() == null) input.setPublicId(UUID.randomUUID().toString());
        if (input.getStatus() == null) input.setStatus(Voucher.Status.active);
        if (input.getUsed() == null) input.setUsed(0);
        if (input.getMinOrderValue() == null) input.setMinOrderValue(0L);
        if (input.getDiscountType() == null) input.setDiscountType(Voucher.DiscountType.percentage);
        if (input.getDiscountValue() == null) input.setDiscountValue(0L);
        try {
            // flush() để bắt DB-level unique constraint ngay trong transaction
            // (existsByCode có thể miss do race-condition giữa 2 request đồng thời).
            Voucher saved = repo.saveAndFlush(input);
            return saved;
        } catch (DataIntegrityViolationException ex) {
            String root = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : ex.getMessage();
            log.warn("[Voucher create] DB unique violation for code={}: {}", code, root);
            if (root != null && root.toLowerCase().contains("code")) {
                throw ApiException.conflict("CODE_EXISTS", "Mã voucher '" + code + "' đã tồn tại");
            }
            if (root != null && root.toLowerCase().contains("public_id")) {
                throw ApiException.conflict("PUBLIC_ID_CONFLICT", "Lỗi tạo mã định danh, vui lòng thử lại");
            }
            throw ApiException.conflict("CONFLICT", "Dữ liệu bị trùng lặp hoặc vi phạm ràng buộc");
        }
    }

    @Transactional
    public Voucher update(String publicId, Voucher input) {
        Voucher v = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Không tìm thấy voucher"));
        if (input.getTitle() != null) v.setTitle(input.getTitle());
        if (input.getDescription() != null) v.setDescription(input.getDescription());
        if (input.getDiscountType() != null) v.setDiscountType(input.getDiscountType());
        if (input.getDiscountValue() != null) v.setDiscountValue(input.getDiscountValue());
        if (input.getMinOrderValue() != null) v.setMinOrderValue(input.getMinOrderValue());
        if (input.getMaxDiscount() != null) v.setMaxDiscount(input.getMaxDiscount());
        if (input.getQuantity() != null) {
            if (input.getQuantity() < v.getUsed()) {
                throw ApiException.badRequest("QUANTITY_BELOW_USED",
                    "Số lượng mới (" + input.getQuantity() + ") nhỏ hơn số đã dùng (" + v.getUsed() + "). " +
                    "Hãy tăng lên ít nhất " + v.getUsed() + ".");
            }
            v.setQuantity(input.getQuantity());
        }
        if (input.getValidFrom() != null) v.setValidFrom(input.getValidFrom());
        if (input.getValidTo() != null) v.setValidTo(input.getValidTo());
        if (input.getStatus() != null) v.setStatus(input.getStatus());
        return repo.save(v);
    }

    @Transactional
    public void delete(String publicId) {
        Voucher v = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Không tìm thấy voucher"));
        repo.delete(v);
    }

    @Transactional
    public Voucher toggleStatus(String publicId, Voucher.Status newStatus) {
        Voucher v = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Không tìm thấy voucher"));
        v.setStatus(newStatus);
        return repo.save(v);
    }

    /**
     * Audit detail: trả danh sách usages kèm thông tin user + order + thời gian dùng.
     */
    public List<Map<String, Object>> getUsageByVoucher(String publicId) {
        Voucher v = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Không tìm thấy voucher"));
        List<VoucherUsage> usages = usageRepo.findAll().stream()
            .filter(u -> u.getVoucherId().equals(v.getId()))
            .sorted((a, b) -> {
                if (a.getUsedAt() == null && b.getUsedAt() == null) return 0;
                if (a.getUsedAt() == null) return 1;
                if (b.getUsedAt() == null) return -1;
                return b.getUsedAt().compareTo(a.getUsedAt());
            })
            .toList();
        // Load user info map
        Map<Long, User> userMap = new HashMap<>();
        if (!usages.isEmpty()) {
            List<Long> userIds = usages.stream().map(VoucherUsage::getUserId).distinct().toList();
            userRepo.findAllById(userIds).forEach(u -> userMap.put(u.getId(), u));
        }
        return usages.stream().map(u -> {
            Map<String, Object> row = new LinkedHashMap<>();
            User user = userMap.get(u.getUserId());
            row.put("id", u.getId());
            row.put("userId", u.getUserId());
            row.put("userName", user != null ? user.getFullName() : "N/A");
            row.put("userEmail", user != null ? user.getEmail() : null);
            row.put("orderId", u.getOrderId());
            row.put("discountAmount", u.getDiscountAmount());
            row.put("usedAt", u.getUsedAt());
            return row;
        }).toList();
    }

    // ==================== Public — Apply / Validate ====================

    /**
     * List tất cả voucher đang active cho user (FE render danh sách "Mã giảm giá hiện có").
     * KHÔNG trả các voucher inactive/expired/exhausted.
     */
    public List<Voucher> publicListActive() {
        LocalDate today = LocalDate.now();
        return repo.findAllByStatus(Voucher.Status.active).stream()
            .filter(v -> !today.isBefore(v.getValidFrom()))
            .filter(v -> !today.isAfter(v.getValidTo()))
            .filter(v -> v.getUsed() < v.getQuantity())
            .toList();
    }

    /**
     * Validate & preview — KHÔNG tăng used_count, KHÔNG lưu usage row.
     * Đây là "preview" mà FE gọi khi user bấm "Áp dụng".
     *
     * Logic: validate đầy đủ điều kiện → tính discount → trả response.
     *
     * Input subtotal là FE-submitted (đã được OrderService safeguard), nhưng ở
     * đây ta chấp nhận vì voucher check chỉ so với minOrderValue. Số tiền cuối
     * cùng sẽ được OrderService.create() tính lại từ DB price khi tạo order.
     */
    public VoucherValidationResponse apply(ApplyVoucherRequest req) {
        if (req == null || req.code() == null || req.code().isBlank()) {
            throw ApiException.badRequest("MISSING_CODE", "Vui lòng nhập mã giảm giá");
        }
        String code = req.code().trim().toUpperCase();
        Voucher v = repo.findByCode(code)
            .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Mã giảm giá không tồn tại"));

        LocalDate today = LocalDate.now();

        // ============= Validate =============
        if (v.getStatus() != Voucher.Status.active) {
            return VoucherValidationResponse.invalid(code, "VOUCHER_INACTIVE",
                "Mã giảm giá không còn hoạt động", v, 0L, 0L);
        }
        if (today.isBefore(v.getValidFrom())) {
            return VoucherValidationResponse.invalid(code, "NOT_STARTED",
                "Mã giảm giá chưa đến thời gian áp dụng", v, 0L, 0L);
        }
        if (today.isAfter(v.getValidTo())) {
            return VoucherValidationResponse.invalid(code, "EXPIRED",
                "Mã giảm giá đã hết hạn", v, 0L, 0L);
        }
        if (v.getUsed() >= v.getQuantity()) {
            return VoucherValidationResponse.invalid(code, "USAGE_LIMIT_REACHED",
                "Mã giảm giá đã hết lượt sử dụng", v, 0L, 0L);
        }

        // ============= Per-user usage limit (nếu user đăng nhập) =============
        Long uid = CurrentUser.id();
        long userUsedCount = uid != null ? usageRepo.countByVoucherIdAndUserId(v.getId(), uid) : 0L;
        if (userUsedCount >= v.getQuantity()) {
            // quantity cũng được dùng như cap-per-user nếu không có field riêng.
            // (Voucher entity không có usageLimitPerUser — dùng quantity làm fallback.)
            return VoucherValidationResponse.invalid(code, "USER_LIMIT_REACHED",
                "Bạn đã sử dụng mã giảm giá này tối đa số lần cho phép", v, 0L, 0L);
        }

        // ============= Subtotal / Min order =============
        long subtotal = req.subtotal() != null ? Math.max(0L, req.subtotal()) : 0L;
        if (subtotal < (v.getMinOrderValue() != null ? v.getMinOrderValue() : 0L)) {
            return VoucherValidationResponse.invalid(code, "MIN_ORDER_NOT_MET",
                "Đơn hàng chưa đạt giá trị tối thiểu", v, subtotal, subtotal);
        }

        // ============= Calculate discount =============
        long discountAmount = calculateDiscount(v, subtotal);

        // Đảm bảo finalAmount >= 0
        long finalAmount = Math.max(0L, subtotal - discountAmount);

        return VoucherValidationResponse.valid(code, v, discountAmount, subtotal, finalAmount);
    }

    /**
     * Tính discount theo discount_type — pure function.
     * Được dùng cả ở OrderService.create() lẫn ở đây để đảm bảo rule giống nhau.
     */
    public static long calculateDiscount(Voucher v, long subtotal) {
        if (v == null || subtotal <= 0) return 0L;
        long discount;
        if (v.getDiscountType() == Voucher.DiscountType.fixed) {
            discount = v.getDiscountValue() != null ? v.getDiscountValue() : 0L;
        } else {
            // percentage
            long percent = v.getDiscountValue() != null ? v.getDiscountValue() : 0L;
            discount = subtotal * percent / 100L;
            if (v.getMaxDiscount() != null && discount > v.getMaxDiscount()) {
                discount = v.getMaxDiscount();
            }
        }
        // Không cho tổng tiền âm
        if (discount > subtotal) discount = subtotal;
        if (discount < 0) discount = 0;
        return discount;
    }

    // ==================== Internal — Voucher usage tracking ====================

    /**
     * Được gọi từ PaymentService khi payment SUCCESS.
     * Idempotent: nếu đã có usage cho (voucherId, orderId) thì không tăng nữa.
     *
     * Race-safe: dùng @Transactional + kiểm tra quantity trước khi increment.
     */
    @Transactional
    public void recordUsage(Long voucherId, Long userId, Long orderId, Long discountAmount) {
        if (voucherId == null) return;
        // Khóa voucher trước khi kiểm tra/sửa used để các webhook đồng thời không
        // thể vượt quá số lượng phát hành hoặc ghi usage trùng.
        Voucher v = repo.findByIdForUpdate(voucherId)
            .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Voucher không tồn tại"));
        boolean exists = orderId != null && usageRepo.existsByVoucherIdAndOrderId(voucherId, orderId);
        if (exists) {
            return;
        }
        int used = v.getUsed() != null ? v.getUsed() : 0;
        int quantity = v.getQuantity() != null ? v.getQuantity() : 0;
        if (used >= quantity) {
            // Voucher đã hết lượt — KHÔNG throw 409 nữa vì sẽ rollback payment thật của user.
            // Data cũ / race condition có thể khiến voucher vượt limit. Log warning để admin biết.
            log.warn("[VoucherService] recordUsage skipped — voucher {} (code={}) used={} >= qty={}. " +
                "Order {} vẫn được coi là đã áp dụng voucher, không rollback payment.",
                voucherId, v.getCode(), v.getUsed(), v.getQuantity(), orderId);
            return;
        }
        v.setUsed(used + 1);
        repo.save(v);

        VoucherUsage usage = new VoucherUsage();
        usage.setVoucherId(voucherId);
        usage.setUserId(userId != null ? userId : 0L);
        usage.setOrderId(orderId);
        usage.setDiscountAmount(discountAmount != null ? discountAmount : 0L);
        usageRepo.save(usage);
    }
}
