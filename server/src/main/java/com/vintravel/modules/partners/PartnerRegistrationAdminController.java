package com.vintravel.modules.partners;

import com.vintravel.common.api.ApiException;
import com.vintravel.modules.audit.AuditLogService;
import com.vintravel.modules.partners.dto.RegistrationDetailDTO;
import com.vintravel.modules.partners.dto.RegistrationListDTO;
import com.vintravel.modules.partners.dto.RegistrationSummaryDTO;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Admin endpoints cho Flow B — quản lý đơn đăng ký đối tác.
 *
 * <p>URL: <code>/admin/partner-registrations</code>
 * <ul>
 *   <li>GET /                       → danh sách phân trang, có filter theo status</li>
 *   <li>GET /count-pending          → số đơn đang chờ duyệt (badge)</li>
 *   <li>GET /{publicId}             → chi tiết đơn</li>
 *   <li>POST /{publicId}/approve    → duyệt → tạo User+Partner, gửi email</li>
 *   <li>POST /{publicId}/reject     → từ chối + lý do, gửi email</li>
 *   <li>DELETE /{publicId}          → xóa (cancel pending / hard delete rejected)</li>
 * </ul>
 */
@RestController
@RequestMapping("/admin/partner-registrations")
@RequiredArgsConstructor
public class PartnerRegistrationAdminController {

    private final PartnerRegistrationAdminService service;
    private final AuditLogService auditLog;

    @GetMapping
    public Map<String, Object> list(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<RegistrationListDTO> p = service.list(status, page, size);
        return Map.of(
            "items", p.getContent(),
            "total", p.getTotalElements(),
            "page", p.getNumber(),
            "size", p.getSize(),
            "totalPages", p.getTotalPages()
        );
    }

    /** Trả về các số liệu tổng hợp cho dashboard. */
    @GetMapping("/summary")
    public RegistrationSummaryDTO summary() {
        long pending  = service.countByStatus(PartnerRegistration.RegistrationStatus.pending);
        long approved = service.countByStatus(PartnerRegistration.RegistrationStatus.approved);
        long rejected = service.countByStatus(PartnerRegistration.RegistrationStatus.rejected);
        long total    = service.countAll();
        return new RegistrationSummaryDTO(pending, approved, rejected, total);
    }

    @GetMapping("/{publicId}")
    public RegistrationDetailDTO get(@PathVariable String publicId) {
        return service.getByPublicId(publicId);
    }

    @PostMapping("/{publicId}/approve")
    public Map<String, Object> approve(@PathVariable String publicId,
                                       HttpServletRequest http) {
        Partner saved = service.approve(publicId, http);
        return Map.of(
            "success", true,
            "message", "Đã duyệt đối tác, email thông báo đã được gửi.",
            "partnerId", saved.getPublicId(),
            "companyName", saved.getCompanyName()
        );
    }

    @PostMapping("/{publicId}/reject")
    public Map<String, Object> reject(@PathVariable String publicId,
                                      @RequestBody Map<String, String> body,
                                      HttpServletRequest http) {
        String reason = body == null ? null : body.get("reason");
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("REASON_REQUIRED",
                "Vui lòng nhập lý do từ chối (sẽ gửi qua email cho đối tác)");
        }
        var saved = service.reject(publicId, reason, http);
        return Map.of(
            "success", true,
            "message", "Đã từ chối đơn đăng ký, email thông báo đã được gửi.",
            "publicId", saved.getPublicId(),
            "status", saved.getStatus().name()
        );
    }

    @DeleteMapping("/{publicId}")
    public Map<String, Object> delete(@PathVariable String publicId,
                                      HttpServletRequest http) {
        service.cancel(publicId, http);
        return Map.of("success", true, "message", "Đã xóa đơn đăng ký");
    }
}
