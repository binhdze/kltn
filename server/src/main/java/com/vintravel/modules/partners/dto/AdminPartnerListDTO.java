package com.vintravel.modules.partners.dto;

import com.vintravel.modules.partners.Partner;

import java.time.LocalDateTime;

public record AdminPartnerListDTO(
    String publicId,
    String companyName,
    String name,                  // alias cho companyName (FE cũ dùng `name`)
    String category,
    String city,
    String address,
    String representativeName,
    String representativePhone,
    String representativeEmail,
    String status,
    Integer servicesCount,
    LocalDateTime createdAt,
    boolean hasLicense
) {
    public static AdminPartnerListDTO from(Partner p) {
        return from(p, 0);
    }

    public static AdminPartnerListDTO from(Partner p, int servicesCount) {
        return new AdminPartnerListDTO(
            p.getPublicId(),
            p.getCompanyName(),
            p.getCompanyName(),                 // alias
            p.getCategory().name(),
            p.getCity(),
            p.getAddress(),
            p.getRepresentativeName(),
            p.getRepresentativePhone(),
            p.getRepresentativeEmail(),
            p.getStatus().name(),
            servicesCount,
            p.getCreatedAt(),
            p.getBusinessLicenseUrl() != null && !p.getBusinessLicenseUrl().isBlank()
        );
    }
}
