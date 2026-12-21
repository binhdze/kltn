package com.vintravel.modules.partners;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.mail.EmailService;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.audit.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PartnerAdminService {

    private final PartnerRepository repo;
    private final AuditLogService auditLog;
    private final EmailService email;

    public List<Partner> list(Partner.Status status, Partner.Category category) {
        return repo.findAll().stream()
            .filter(p -> status == null || p.getStatus() == status)
            .filter(p -> category == null || p.getCategory() == category)
            .toList();
    }

    public Partner getByPublicId(String publicId) {
        return repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("PARTNER_NOT_FOUND", "Không tìm thấy"));
    }

    public Partner myPartner() {
        Long uid = CurrentUser.id();
        return repo.findByUserId(uid)
            .orElseThrow(() -> ApiException.notFound("PARTNER_NOT_FOUND", "Chưa đăng ký đối tác"));
    }

    @Transactional
    public Partner approve(String publicId, HttpServletRequest http) {
        Partner p = getByPublicId(publicId);
        p.setStatus(Partner.Status.approved);
        p.setApprovedAt(LocalDateTime.now());
        p.setApprovedBy(CurrentUser.id());
        // Reset reject_reason khi đổi sang approved — tránh lộ lý do cũ ra UI/log
        p.setRejectReason(null);
        Partner saved = repo.save(p);
        auditLog.log("partner_approve", "partner", saved.getPublicId(),
            "Duyệt đối tác " + saved.getCompanyName(), null, http);

        // Gửi mail thông báo cho người đại diện (best-effort, fail log warning).
        try {
            email.sendPartnerApproved(saved.getRepresentativeEmail(), saved.getCompanyName());
        } catch (Exception ex) {
            log.warn("sendPartnerApproved failed for partner={}: {}", saved.getPublicId(), ex.getMessage());
        }
        return saved;
    }

    @Transactional
    public Partner reject(String publicId, String reason, HttpServletRequest http) {
        Partner p = getByPublicId(publicId);
        p.setStatus(Partner.Status.rejected);
        p.setApprovedAt(LocalDateTime.now());
        p.setApprovedBy(CurrentUser.id());
        p.setRejectReason(reason);
        Partner saved = repo.save(p);
        auditLog.log("partner_reject", "partner", saved.getPublicId(),
            "Từ chối đối tác: " + reason, null, http);

        try {
            email.sendPartnerRejected(saved.getRepresentativeEmail(), saved.getCompanyName(), reason);
        } catch (Exception ex) {
            log.warn("sendPartnerRejected failed for partner={}: {}", saved.getPublicId(), ex.getMessage());
        }
        return saved;
    }

    @Transactional
    public Partner suspend(String publicId, HttpServletRequest http) {
        Partner p = getByPublicId(publicId);
        p.setStatus(Partner.Status.suspended);
        Partner saved = repo.save(p);
        auditLog.log("partner_suspend", "partner", saved.getPublicId(),
            "Tạm khóa đối tác", null, http);
        return saved;
    }

    @Transactional
    public Partner update(String publicId, Partner body, HttpServletRequest http) {
        Partner p = getByPublicId(publicId);
        if (body.getCompanyName() != null) p.setCompanyName(body.getCompanyName());
        if (body.getAddress() != null) p.setAddress(body.getAddress());
        if (body.getCity() != null) p.setCity(body.getCity());
        if (body.getWebsite() != null) p.setWebsite(body.getWebsite());
        if (body.getRepresentativeName() != null) p.setRepresentativeName(body.getRepresentativeName());
        if (body.getRepresentativePhone() != null) p.setRepresentativePhone(body.getRepresentativePhone());
        if (body.getRepresentativeEmail() != null) p.setRepresentativeEmail(body.getRepresentativeEmail());
        if (body.getHotline() != null) p.setHotline(body.getHotline());
        if (body.getDescription() != null) p.setDescription(body.getDescription());
        Partner saved = repo.save(p);
        auditLog.log("partner_update", "partner", saved.getPublicId(),
            "Cập nhật thông tin đối tác", null, http);
        return saved;
    }

    @Transactional
    public void adminDelete(String publicId, HttpServletRequest http) {
        Partner p = getByPublicId(publicId);
        repo.delete(p);
        auditLog.log("partner_delete", "partner", p.getPublicId(),
            "Xóa đối tác", null, http);
    }
}
