package com.vintravel.modules.partners;

import com.vintravel.common.storage.FileStorageService;
import com.vintravel.modules.users.PartnerRegisterService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class PartnerController {

    private final PartnerAdminService adminService;
    private final PartnerRepository repo;
    private final PartnerRegisterService registerService;
    private final FileStorageService fileStorage;

    // ============ Public ============
    @PostMapping("/partners/register")
    public Partner publicRegister(@RequestBody PartnerRegisterService.PartnerRegisterRequest body,
                                  HttpServletRequest http) {
        return registerService.register(body, http);
    }

    // ============ Partner self ============
    @GetMapping("/partner/me")
    public Partner me() {
        return adminService.myPartner();
    }

    @PutMapping("/partner/me")
    @PreAuthorize("hasRole('PARTNER')")
    public Partner updateMe(@RequestBody @Valid ProfileUpdate body, HttpServletRequest http) {
        Partner me = adminService.myPartner();
        Partner changes = new Partner();
        changes.setCompanyName(trim(body.companyName()));
        changes.setAddress(trim(body.address()));
        changes.setCity(trim(body.city()));
        changes.setWebsite(trim(body.website()));
        changes.setRepresentativeName(trim(body.representativeName()));
        changes.setRepresentativePhone(trim(body.representativePhone()));
        changes.setRepresentativeEmail(trim(body.representativeEmail()));
        changes.setHotline(trim(body.hotline()));
        changes.setDescription(trim(body.description()));
        return adminService.update(me.getPublicId(), changes, http);
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }

    public record ProfileUpdate(
        @Size(max = 200) @Pattern(regexp = "(?s).*\\S.*") String companyName,
        @Size(max = 500) String address,
        @Size(max = 100) String city,
        @Size(max = 255) @Pattern(regexp = "(?i)(https?://[^\\s]+)?") String website,
        @Size(max = 120) @Pattern(regexp = "(?s).*\\S.*") String representativeName,
        @Size(max = 20) @Pattern(regexp = "[+0-9 .()-]*[0-9][+0-9 .()-]*") String representativePhone,
        @Size(max = 160) @Email String representativeEmail,
        @Size(max = 20) @Pattern(regexp = "([+0-9 .()-]*[0-9][+0-9 .()-]*)?") String hotline,
        @Size(max = 2000) String description
    ) {}

    /**
     * Partner upload logo/avatar của mình.
     * PUT /partner/me/logo   (multipart/form-data, field=file)
     */
    @PutMapping(value = "/partner/me/logo", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('PARTNER')")
    @Transactional
    public Map<String, String> uploadMyLogo(@RequestParam("file") MultipartFile file) {
        Partner me = adminService.myPartner();
        FileStorageService.UploadResult result = fileStorage.upload(file, "partners");
        if (me.getLogoUrl() != null && !me.getLogoUrl().isBlank()) {
            try { fileStorage.delete(me.getLogoUrl()); } catch (Exception ignored) {}
        }
        me.setLogoUrl(result.url());
        repo.save(me);
        return Map.of("url", result.url(), "publicId", result.publicId() == null ? "" : result.publicId());
    }

    // ============ Admin ============
    @GetMapping("/admin/partners")
    public List<Partner> adminList(
            @RequestParam(required = false) Partner.Status status,
            @RequestParam(required = false) Partner.Category category) {
        return adminService.list(status, category);
    }

    @GetMapping("/admin/partners/{publicId}")
    public Partner adminGet(@PathVariable String publicId) {
        return adminService.getByPublicId(publicId);
    }

    @PostMapping("/admin/partners/{publicId}/approve")
    public Partner adminApprove(@PathVariable String publicId,
                                HttpServletRequest http) {
        return adminService.approve(publicId, http);
    }

    @PostMapping("/admin/partners/{publicId}/reject")
    public Partner adminReject(@PathVariable String publicId,
                               @RequestBody Map<String, String> body,
                               HttpServletRequest http) {
        return adminService.reject(publicId, body == null ? null : body.get("reason"), http);
    }

    @PostMapping("/admin/partners/{publicId}/suspend")
    public Partner adminSuspend(@PathVariable String publicId,
                                HttpServletRequest http) {
        return adminService.suspend(publicId, http);
    }

    @PutMapping("/admin/partners/{publicId}")
    public Partner adminUpdate(@PathVariable String publicId,
                               @RequestBody Partner body,
                               HttpServletRequest http) {
        return adminService.update(publicId, body, http);
    }

    @DeleteMapping("/admin/partners/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId,
                                            HttpServletRequest http) {
        adminService.adminDelete(publicId, http);
        return Map.of("success", true);
    }
}
