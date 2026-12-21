package com.vintravel.modules.partners;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.mail.EmailService;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.common.storage.FileStorageService;
import com.vintravel.modules.audit.AuditLogService;
import com.vintravel.modules.partners.dto.RegistrationDetailDTO;
import com.vintravel.modules.partners.dto.RegistrationListDTO;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

/**
 * Admin service cho Flow B — đơn đăng ký đối tác đang chờ duyệt.
 *
 * <p>So với bản cũ:
 * <ul>
 *   <li>Approve: tạo User + Partner → đổi status thành <b>approved</b> (giữ row).</li>
 *   <li>Reject: đổi status thành <b>rejected</b> + lưu lý do (giữ row, không xóa).</li>
 *   <li>Cancel: admin xóa đơn pending (cũng xóa file Cloudinary nếu có).</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PartnerRegistrationAdminService {

    private final PartnerRegistrationRepository registrationRepo;
    private final UserRepository userRepo;
    private final PartnerRepository partnerRepo;
    private final AuditLogService auditLog;
    private final EmailService email;
    private final FileStorageService storage;

    // ============================ Query ============================

    /** Danh sách có phân trang + filter theo status. Mặc định sắp xếp mới nhất trước. */
    public Page<RegistrationListDTO> list(String statusFilter, int page, int size) {
        Pageable pageable = PageRequest.of(
            Math.max(0, page),
            Math.min(Math.max(1, size), 200),
            Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Page<PartnerRegistration> result;
        if (statusFilter == null || statusFilter.isBlank() || "all".equalsIgnoreCase(statusFilter)) {
            result = registrationRepo.findAll(pageable);
        } else {
            PartnerRegistration.RegistrationStatus st =
                PartnerRegistration.RegistrationStatus.valueOf(statusFilter.toLowerCase(Locale.ROOT));
            result = registrationRepo.findByStatus(st, pageable);
        }
        return result.map(RegistrationListDTO::from);
    }

    public RegistrationDetailDTO getByPublicId(String publicId) {
        PartnerRegistration r = findRegOrThrow(publicId);
        return RegistrationDetailDTO.from(r);
    }

    /** Số đơn đang chờ duyệt — dùng cho badge admin. */
    public long countPending() {
        return registrationRepo.countByStatus(PartnerRegistration.RegistrationStatus.pending);
    }

    /** Đếm số đơn theo trạng thái bất kỳ (dùng cho dashboard summary). */
    public long countByStatus(PartnerRegistration.RegistrationStatus status) {
        return registrationRepo.countByStatus(status);
    }

    /** Tổng số đơn đăng ký đã nhận (mọi trạng thái). */
    public long countAll() {
        return registrationRepo.count();
    }

    // ============================ Approve ============================

    /**
     * Admin APPROVE:
     * <ol>
     *   <li>Kiểm tra trạng thái phải pending.</li>
     *   <li>Re-check email/phone không trùng với user hiện tại (phòng race).</li>
     *   <li>Tạo User (role=partner, active).</li>
     *   <li>Tạo Partner (status=approved) gắn vào User.</li>
     *   <li>Cập nhật row registration → status=approved, lưu reviewed_at/by.</li>
     *   <li>Audit + gửi email thông báo duyệt.</li>
     * </ol>
     */
    @Transactional
    public Partner approve(String publicId, HttpServletRequest http) {
        PartnerRegistration r = findRegOrThrow(publicId);

        if (r.getStatus() != PartnerRegistration.RegistrationStatus.pending) {
            throw ApiException.conflict("INVALID_STATUS",
                "Đơn đã được xử lý (status=" + r.getStatus() + ")");
        }

        if (userRepo.existsByEmail(r.getAccountEmail())) {
            throw ApiException.conflict("EMAIL_EXISTS",
                "Email đã được đăng ký bởi tài khoản khác");
        }
        if (userRepo.existsByPhone(r.getAccountPhone())) {
            throw ApiException.conflict("PHONE_EXISTS",
                "Số điện thoại đã được đăng ký bởi tài khoản khác");
        }

        // 1) Tạo User
        User u = new User();
        u.setPublicId(UUID.randomUUID().toString());
        u.setFullName(r.getRepresentativeName());
        u.setEmail(r.getAccountEmail());
        u.setPhone(r.getAccountPhone());
        u.setPasswordHash(r.getPasswordHash());
        u.setRole(User.Role.partner);
        u.setStatus(User.Status.active);
        u = userRepo.save(u);

        // 2) Tạo Partner
        Partner p = new Partner();
        p.setPublicId(UUID.randomUUID().toString());
        p.setUserId(u.getId());
        p.setCompanyName(r.getCompanyName());
        p.setTaxCode(r.getTaxCode());
        p.setCategory(r.getCategory());
        p.setAddress(r.getAddress());
        p.setCity(r.getCity());
        p.setWebsite(r.getWebsite());
        p.setBusinessLicenseUrl(r.getBusinessLicenseUrl());
        p.setRepresentativeName(r.getRepresentativeName());
        p.setRepresentativePhone(r.getRepresentativePhone());
        p.setRepresentativeEmail(r.getRepresentativeEmail());
        p.setStatus(Partner.Status.approved);
        p.setApprovedAt(LocalDateTime.now());
        p.setApprovedBy(CurrentUser.id());
        Partner saved = partnerRepo.save(p);

        // 3) Cập nhật row registration → approved (giữ lại làm audit)
        r.setStatus(PartnerRegistration.RegistrationStatus.approved);
        r.setReviewedAt(LocalDateTime.now());
        r.setReviewedBy(CurrentUser.id());
        r.setRejectionReason(null);
        registrationRepo.save(r);

        // 4) Audit
        auditLog.log("partner_registration_approve", "partner_registration", r.getPublicId(),
            "Duyệt đối tác " + saved.getCompanyName()
                + " (tax=" + saved.getTaxCode() + ", partnerId=" + saved.getPublicId() + ")",
            null, http);

        // 5) Gửi email cho người đại diện (nếu có)
        String toEmail = r.getRepresentativeEmail() != null && !r.getRepresentativeEmail().isBlank()
            ? r.getRepresentativeEmail()
            : r.getAccountEmail();
        try {
            email.sendPartnerApproved(toEmail, saved.getCompanyName());
        } catch (Exception ex) {
            log.warn("[PartnerReg/Approve] sendPartnerApproved failed: {}", ex.getMessage());
        }

        return saved;
    }

    // ============================ Reject ============================

    /**
     * Admin REJECT: giữ row + lưu lý do + gửi email cho đối tác.
     * Không xóa row để có audit trail (bản cũ xóa mất lịch sử).
     */
    @Transactional
    public PartnerRegistration reject(String publicId, String reason, HttpServletRequest http) {
        PartnerRegistration r = findRegOrThrow(publicId);

        if (r.getStatus() != PartnerRegistration.RegistrationStatus.pending) {
            throw ApiException.conflict("INVALID_STATUS",
                "Đơn đã được xử lý (status=" + r.getStatus() + ")");
        }

        String finalReason = (reason == null || reason.isBlank())
            ? "Không đáp ứng yêu cầu đăng ký đối tác của VinTravel."
            : reason.trim();

        r.setStatus(PartnerRegistration.RegistrationStatus.rejected);
        r.setRejectionReason(finalReason);
        r.setReviewedAt(LocalDateTime.now());
        r.setReviewedBy(CurrentUser.id());
        PartnerRegistration saved = registrationRepo.save(r);

        auditLog.log("partner_registration_reject", "partner_registration", publicId,
            "Từ chối đối tác: " + finalReason + " (Cty: " + r.getCompanyName() + ")",
            null, http);

        String toEmail = r.getRepresentativeEmail() != null && !r.getRepresentativeEmail().isBlank()
            ? r.getRepresentativeEmail()
            : r.getAccountEmail();
        try {
            email.sendPartnerRejected(toEmail, r.getCompanyName(), finalReason);
        } catch (Exception ex) {
            log.warn("[PartnerReg/Reject] sendPartnerRejected failed: {}", ex.getMessage());
        }

        return saved;
    }

    // ============================ Cancel (admin xóa đơn pending) ============================

    /**
     * Admin xóa đơn pending hoàn toàn — đồng thời xóa file giấy phép trên Cloudinary.
     * Khác với reject (giữ row): cancel dùng khi đơn spam / trùng / test.
     */
    @Transactional
    public void cancel(String publicId, HttpServletRequest http) {
        PartnerRegistration r = findRegOrThrow(publicId);
        if (r.getStatus() != PartnerRegistration.RegistrationStatus.pending) {
            throw ApiException.conflict("INVALID_STATUS",
                "Chỉ xóa được đơn đang chờ duyệt (status=" + r.getStatus() + ")");
        }

        // Xóa file Cloudinary nếu có
        deleteLicenseFile(r);

        auditLog.log("partner_registration_cancel", "partner_registration", publicId,
            "Xóa đơn đăng ký (cancel): " + r.getCompanyName() + " (tax=" + r.getTaxCode() + ")",
            null, http);

        registrationRepo.delete(r);
    }

    /** Hard delete (admin only) — dùng cho row rejected cũ muốn dọn. */
    @Transactional
    public void delete(String publicId, HttpServletRequest http) {
        PartnerRegistration r = findRegOrThrow(publicId);
        deleteLicenseFile(r);
        auditLog.log("partner_registration_delete", "partner_registration", publicId,
            "Hard delete đơn đăng ký: " + r.getCompanyName(), null, http);
        registrationRepo.delete(r);
    }

    // ============================ helpers ============================

    private PartnerRegistration findRegOrThrow(String publicId) {
        return registrationRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound(
                "REGISTRATION_NOT_FOUND", "Không tìm thấy đơn đăng ký"));
    }

    /** Xóa file giấy phép trên Cloudinary (best-effort, lỗi không rollback). */
    private void deleteLicenseFile(PartnerRegistration r) {
        if (r.getBusinessLicenseUrl() == null || r.getBusinessLicenseUrl().isBlank()) return;
        try {
            storage.delete(r.getBusinessLicenseUrl());
        } catch (Exception ex) {
            log.warn("[PartnerReg] Failed to delete license file {}: {}",
                r.getBusinessLicenseUrl(), ex.getMessage());
        }
    }
}
