package com.vintravel.modules.partners.dto;

import com.vintravel.modules.partners.PartnerRegistration;

import java.time.LocalDateTime;

/**
 * DTO chi tiết đơn đăng ký đối tác (chờ admin duyệt).
 *
 * <p>Bao gồm file metadata (URL, publicId, filename, mime, size) để admin xem trước khi duyệt.
 */
public record RegistrationDetailDTO(
    String publicId,
    String status,
    String rejectionReason,
    // Thông tin công ty
    String companyName,
    String taxCode,
    String category,
    String address,
    String city,
    String website,
    // Giấy phép kinh doanh (đầy đủ metadata)
    String businessLicenseUrl,
    String businessLicensePublicId,
    String businessLicenseFilename,
    String businessLicenseMime,
    Long businessLicenseSize,
    // Người đại diện
    String representativeName,
    String representativePhone,
    String representativeEmail,
    // Tài khoản đăng ký (chưa active)
    String email,
    String phone,
    boolean hasPassword,
    // Audit
    LocalDateTime reviewedAt,
    Long reviewedBy,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static RegistrationDetailDTO from(PartnerRegistration r) {
        return new RegistrationDetailDTO(
            r.getPublicId(),
            r.getStatus() != null ? r.getStatus().name() : null,
            r.getRejectionReason(),
            r.getCompanyName(),
            r.getTaxCode(),
            r.getCategory() != null ? r.getCategory().name() : null,
            r.getAddress(),
            r.getCity(),
            r.getWebsite(),
            r.getBusinessLicenseUrl(),
            r.getBusinessLicensePublicId(),
            r.getBusinessLicenseFilename(),
            r.getBusinessLicenseMime(),
            r.getBusinessLicenseSize(),
            r.getRepresentativeName(),
            r.getRepresentativePhone(),
            r.getRepresentativeEmail(),
            r.getAccountEmail(),
            r.getAccountPhone(),
            r.getPasswordHash() != null && !r.getPasswordHash().isBlank(),
            r.getReviewedAt(),
            r.getReviewedBy(),
            r.getCreatedAt(),
            r.getUpdatedAt()
        );
    }
}
