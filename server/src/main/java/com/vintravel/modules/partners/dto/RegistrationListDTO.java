package com.vintravel.modules.partners.dto;

import com.vintravel.modules.partners.PartnerRegistration;

import java.time.LocalDateTime;

/**
 * DTO danh sách đơn đăng ký đối tác (cho admin).
 */
public record RegistrationListDTO(
    String publicId,
    String status,
    String companyName,
    String category,
    String city,
    String taxCode,
    String representativeName,
    String representativePhone,
    String representativeEmail,
    String accountEmail,
    String accountPhone,
    LocalDateTime createdAt,
    LocalDateTime reviewedAt,
    boolean hasLicense,
    String rejectionReason
) {
    public static RegistrationListDTO from(PartnerRegistration r) {
        return new RegistrationListDTO(
            r.getPublicId(),
            r.getStatus() != null ? r.getStatus().name() : null,
            r.getCompanyName(),
            r.getCategory() != null ? r.getCategory().name() : null,
            r.getCity(),
            r.getTaxCode(),
            r.getRepresentativeName(),
            r.getRepresentativePhone(),
            r.getRepresentativeEmail(),
            r.getAccountEmail(),
            r.getAccountPhone(),
            r.getCreatedAt(),
            r.getReviewedAt(),
            r.getBusinessLicenseUrl() != null && !r.getBusinessLicenseUrl().isBlank(),
            r.getRejectionReason()
        );
    }
}
