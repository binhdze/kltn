package com.vintravel.modules.users;

import com.vintravel.common.api.ApiException;
import com.vintravel.modules.audit.AuditLogService;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PartnerRegisterService {

    private final UserRepository userRepo;
    private final PartnerRepository partnerRepo;
    private final PasswordEncoder encoder;
    private final AuditLogService auditLog;

    @Transactional
    public Partner register(PartnerRegisterRequest req, HttpServletRequest http) {
        if (req.email() == null || req.email().isBlank() || req.phone() == null || req.phone().isBlank()) {
            throw ApiException.badRequest("INVALID_CREDENTIALS", "Cần email và SĐT");
        }
        if (userRepo.existsByEmail(req.email().toLowerCase())) {
            throw ApiException.conflict("EMAIL_EXISTS", "Email đã tồn tại");
        }
        if (userRepo.existsByPhone(req.phone())) {
            throw ApiException.conflict("PHONE_EXISTS", "SĐT đã tồn tại");
        }

        User u = new User();
        u.setPublicId(UUID.randomUUID().toString());
        u.setFullName(req.representativeName());
        u.setEmail(req.email().toLowerCase());
        u.setPhone(req.phone());
        u.setPasswordHash(req.password() != null ? encoder.encode(req.password()) : null);
        u.setRole(User.Role.partner);
        u.setStatus(User.Status.active);
        u = userRepo.save(u);

        Partner p = new Partner();
        p.setPublicId(UUID.randomUUID().toString());
        p.setUserId(u.getId());
        p.setCompanyName(req.companyName());
        p.setTaxCode(req.taxCode());
        p.setCategory(req.category());
        p.setAddress(req.address());
        p.setCity(req.city());
        p.setWebsite(req.website());
        p.setBusinessLicenseUrl(req.businessLicenseUrl());
        p.setRepresentativeName(req.representativeName());
        p.setRepresentativePhone(req.representativePhone());
        p.setRepresentativeEmail(req.representativeEmail());
        p.setStatus(Partner.Status.pending);
        Partner saved = partnerRepo.save(p);

        auditLog.log("partner_register", "partner", saved.getPublicId(),
            "Đối tác mới đăng ký: " + saved.getCompanyName(), null, http);

        return saved;
    }

    public record PartnerRegisterRequest(
        String companyName, String taxCode, Partner.Category category,
        String address, String city, String website, String businessLicenseUrl,
        String representativeName, String representativePhone, String representativeEmail,
        String email, String phone, String password
    ) {}
}
