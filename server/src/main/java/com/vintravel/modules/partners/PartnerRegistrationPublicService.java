package com.vintravel.modules.partners;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.mail.EmailService;
import com.vintravel.common.storage.FileStorageService;
import com.vintravel.modules.audit.AuditLogService;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Locale;
import java.util.UUID;

/**
 * Flow B: Public Partner Registration Service.
 *
 * <p>Cho phép người dùng ngoài (chưa có tài khoản) gửi đơn đăng ký đối tác:
 * <ol>
 *   <li>Upload giấy phép kinh doanh lên Cloudinary (hoặc local nếu chưa bật Cloudinary).</li>
 *   <li>Validate các trường + duplicate (email/phone/tax đã tồn tại chưa).</li>
 *   <li>Hash password và lưu row pending.</li>
 *   <li>Ghi audit log + trả publicId cho FE redirect sang "chờ duyệt".</li>
 * </ol>
 *
 * <p>Việc tạo {@link User} + {@link Partner} chỉ xảy ra ở {@link PartnerRegistrationAdminService#approve}.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PartnerRegistrationPublicService {

    private final PartnerRegistrationRepository registrationRepo;
    private final UserRepository userRepo;
    private final PartnerRepository partnerRepo;
    private final FileStorageService storage;
    private final PasswordEncoder encoder;
    private final AuditLogService auditLog;
    private final EmailService email;

    /**
     * Tạo đơn đăng ký đối tác mới (multipart/form-data).
     *
     * @param req  payload fields (company info, representative, account)
     * @param file giấy phép kinh doanh (PDF / JPG / PNG) — bắt buộc
     * @param http để ghi audit IP
     * @return PartnerRegistration đã lưu (FE redirect tới "đang chờ duyệt")
     */
    @Transactional
    public PartnerRegistration submit(RegistrationSubmissionRequest req,
                                      MultipartFile file,
                                      HttpServletRequest http) {
        validate(req);

        // Validate file giấy phép — FileStorageService cũng đã validate
        // (size, content-type, magic-byte, extension) nhưng cần check null trước.
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("FILE_REQUIRED", "Vui lòng đính kèm giấy phép kinh doanh");
        }

        // 1) Check duplicate với users hiện có
        String emailLower = req.email().trim().toLowerCase(Locale.ROOT);
        if (userRepo.existsByEmail(emailLower)) {
            throw ApiException.conflict("EMAIL_EXISTS", "Email đã được đăng ký bởi tài khoản khác");
        }
        if (userRepo.existsByPhone(req.phone())) {
            throw ApiException.conflict("PHONE_EXISTS", "Số điện thoại đã được đăng ký bởi tài khoản khác");
        }
        // Tax code unique trên bảng partners
        if (req.taxCode() != null && !req.taxCode().isBlank()
                && partnerRepo.existsByTaxCode(req.taxCode())) {
            throw ApiException.conflict("TAX_CODE_EXISTS",
                "Mã số thuế đã được đăng ký bởi đối tác khác");
        }

        // 2) Check trùng đơn pending
        registrationRepo.findFirstByAccountEmailAndStatus(
                emailLower, PartnerRegistration.RegistrationStatus.pending)
            .ifPresent(r -> {
                throw ApiException.conflict("REGISTRATION_PENDING",
                    "Bạn đã có đơn đăng ký đang chờ duyệt. Vui lòng chờ admin phản hồi.");
            });
        registrationRepo.findFirstByAccountPhoneAndStatus(
                req.phone(), PartnerRegistration.RegistrationStatus.pending)
            .ifPresent(r -> {
                throw ApiException.conflict("REGISTRATION_PENDING",
                    "Số điện thoại này đang có đơn đăng ký chờ duyệt.");
            });
        if (req.taxCode() != null && !req.taxCode().isBlank()) {
            registrationRepo.findFirstByTaxCodeAndStatus(
                    req.taxCode(), PartnerRegistration.RegistrationStatus.pending)
                .ifPresent(r -> {
                    throw ApiException.conflict("REGISTRATION_PENDING",
                        "Mã số thuế này đang có đơn đăng ký chờ duyệt.");
                });
        }

        // 3) Upload file giấy phép — Cloudinary nếu có creds, local nếu không
        FileStorageService.UploadResult upload;
        try {
            upload = storage.upload(file, "partner-licenses");
        } catch (Exception ex) {
            log.error("[PartnerReg/Submit] Upload failed: {}", ex.getMessage());
            throw ex;
        }

        // 4) Build entity
        PartnerRegistration r = new PartnerRegistration();
        r.setPublicId(UUID.randomUUID().toString());
        r.setCompanyName(req.companyName().trim());
        r.setTaxCode(req.taxCode() == null || req.taxCode().isBlank() ? null : req.taxCode().trim());
        r.setCategory(req.category());
        r.setAddress(req.address() == null ? null : req.address().trim());
        r.setCity(req.city() == null ? null : req.city().trim());
        r.setWebsite(req.website() == null || req.website().isBlank() ? null : req.website().trim());

        r.setBusinessLicenseUrl(upload.url());
        r.setBusinessLicensePublicId(upload.publicId());
        r.setBusinessLicenseFilename(upload.originalName());
        r.setBusinessLicenseMime(file.getContentType());
        r.setBusinessLicenseSize(file.getSize());

        r.setRepresentativeName(req.representativeName().trim());
        r.setRepresentativePhone(req.representativePhone());
        r.setRepresentativeEmail(req.representativeEmail() == null || req.representativeEmail().isBlank()
            ? null : req.representativeEmail().trim().toLowerCase(Locale.ROOT));

        r.setAccountEmail(emailLower);
        r.setAccountPhone(req.phone());
        r.setPasswordHash(encoder.encode(req.password()));
        r.setStatus(PartnerRegistration.RegistrationStatus.pending);

        PartnerRegistration saved = registrationRepo.save(r);

        // 5) Audit
        auditLog.log("partner_registration_submit", "partner_registration", saved.getPublicId(),
            "Đơn đăng ký đối tác mới: " + saved.getCompanyName()
                + " (mst=" + saved.getTaxCode() + ", email=" + saved.getAccountEmail() + ")",
            null, http);

        log.info("[PartnerReg/Submit] New registration publicId={} company={} category={}",
            saved.getPublicId(), saved.getCompanyName(), saved.getCategory());

        // 6) Gửi email thông báo — tất cả là best-effort (@Async), không throw
        //    - Email xác nhận cho đối tác (kèm publicId để tra cứu)
        String confirmEmail = saved.getRepresentativeEmail() != null && !saved.getRepresentativeEmail().isBlank()
            ? saved.getRepresentativeEmail()
            : saved.getAccountEmail();
        try {
            email.sendPartnerRegistrationReceived(confirmEmail, saved.getCompanyName(), saved.getPublicId());
        } catch (Exception ex) {
            log.warn("[PartnerReg/Submit] sendPartnerRegistrationReceived failed: {}", ex.getMessage());
        }
        //    - Email nội bộ cho admin team
        try {
            email.notifyAdminNewPartnerRegistration(
                saved.getCompanyName(),
                saved.getTaxCode(),
                saved.getRepresentativeName(),
                saved.getRepresentativePhone(),
                saved.getRepresentativeEmail(),
                saved.getAccountEmail(),
                saved.getPublicId()
            );
        } catch (Exception ex) {
            log.warn("[PartnerReg/Submit] notifyAdminNewPartnerRegistration failed: {}", ex.getMessage());
        }

        return saved;
    }

    /**
     * Lấy trạng thái đơn đăng ký qua publicId (chỉ trả status, không lộ info nhạy cảm).
     * Dùng cho FE polling sau khi submit, hoặc tra cứu bằng mã đơn.
     */
    public RegistrationStatusDTO getStatus(String publicId) {
        PartnerRegistration r = registrationRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound(
                "REGISTRATION_NOT_FOUND", "Không tìm thấy đơn đăng ký"));
        return new RegistrationStatusDTO(
            r.getPublicId(),
            r.getCompanyName(),
            r.getStatus().name(),
            r.getRejectionReason(),
            r.getCreatedAt()
        );
    }

    // ======================== helpers ========================

    private void validate(RegistrationSubmissionRequest req) {
        if (req == null) {
            throw ApiException.badRequest("INVALID_REQUEST", "Thiếu payload");
        }
        requireText(req.companyName(), "companyName", 2, 200);
        if (req.taxCode() != null && !req.taxCode().isBlank()) {
            requirePattern(req.taxCode(), "taxCode", "^(\\d{10}|\\d{13})$",
                "Mã số thuế phải gồm 10 hoặc 13 chữ số");
        }
        if (req.category() == null) {
            throw ApiException.badRequest("INVALID_CATEGORY", "Vui lòng chọn loại hình kinh doanh");
        }
        if (req.address() == null || req.address().trim().length() < 10) {
            throw ApiException.badRequest("INVALID_ADDRESS", "Vui lòng nhập đầy đủ địa chỉ");
        }
        if (req.city() == null || req.city().trim().isEmpty()) {
            throw ApiException.badRequest("INVALID_CITY", "Vui lòng nhập tỉnh/thành phố");
        }
        if (req.website() != null && !req.website().isBlank()) {
            requirePattern(req.website(), "website", "^https?://.+\\..+",
                "Website phải bắt đầu bằng http:// hoặc https://");
        }
        requireText(req.representativeName(), "representativeName", 2, 120);
        requirePhone(req.representativePhone(), "representativePhone");
        if (req.representativeEmail() != null && !req.representativeEmail().isBlank()) {
            requirePattern(req.representativeEmail().toLowerCase(Locale.ROOT),
                "representativeEmail", "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
                "Email người đại diện không hợp lệ");
        }
        requireText(req.email(), "email", 5, 160);
        requireEmail(req.email());
        requirePhone(req.phone(), "phone");
        requireText(req.password(), "password", 8, 64);
        // Không validate trùng lặp ở đây — chuyển xuống duplicate check sau để
        // trả 409 riêng cho từng loại.
    }

    private void requireText(String v, String field, int min, int max) {
        if (v == null || v.trim().length() < min || v.length() > max) {
            throw ApiException.badRequest("INVALID_" + field.toUpperCase(Locale.ROOT),
                field + " phải có độ dài " + min + "–" + max + " ký tự");
        }
    }

    private void requirePhone(String v, String field) {
        if (v == null || v.isBlank()) {
            throw ApiException.badRequest("INVALID_" + field.toUpperCase(Locale.ROOT),
                field + " không được để trống");
        }
        String n = v.replaceAll("[\\s.\\-]", "");
        if (!n.matches("^(0|\\+84)(3[2-9]|5[6-9]|7[0-9]|8[1-9]|9[0-9])[0-9]{7}$")) {
            throw ApiException.badRequest("INVALID_" + field.toUpperCase(Locale.ROOT),
                field + " không đúng định dạng VN");
        }
    }

    private void requireEmail(String v) {
        if (v == null || !v.toLowerCase(Locale.ROOT).matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw ApiException.badRequest("INVALID_EMAIL", "Email không hợp lệ");
        }
    }

    private void requirePattern(String v, String field, String regex, String msg) {
        if (v == null || !v.matches(regex)) {
            throw ApiException.badRequest("INVALID_" + field.toUpperCase(Locale.ROOT), msg);
        }
    }

    // ======================== DTOs ========================

    public record RegistrationSubmissionRequest(
        String companyName,
        String taxCode,
        Partner.Category category,
        String address,
        String city,
        String website,
        String representativeName,
        String representativePhone,
        String representativeEmail,
        String email,
        String phone,
        String password
    ) {}

    public record RegistrationStatusDTO(
        String publicId,
        String companyName,
        String status,
        String rejectionReason,
        java.time.LocalDateTime createdAt
    ) {}
}
