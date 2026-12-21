package com.vintravel.modules.partners.dto;

import com.vintravel.modules.partners.Partner;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO chi tiết partner dành cho Admin.
 * - Loại bỏ các trường rỗng/vô nghĩa với partner mới (rating=0, revenue=0, bookings=0)
 * - Thêm link xem trực tiếp giấy phép kinh doanh
 */
@Builder
public record AdminPartnerDetailDTO(
    // === Thông tin công ty ===
    String publicId,
    String companyName,
    String taxCode,
    String category,
    String address,
    String city,
    String website,

    // === Giấy phép kinh doanh ===
    String businessLicenseUrl,
    String businessLicenseFileUrl,

    // === Người đại diện ===
    String representativeName,
    String representativePhone,
    String representativeEmail,

    // === Thông tin tài khoản liên kết ===
    String email,
    String phone,
    String accountStatus,

    // === Thông tin hoạt động ===
    BigDecimal rating,
    Integer totalBookings,
    Long totalRevenue,
    Integer servicesCount,

    // === Trạng thái xét duyệt ===
    String status,
    String rejectReason,
    LocalDateTime approvedAt,
    Long approvedBy,

    // === Timeline ===
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static AdminPartnerDetailDTO from(Partner p) {
        return buildFrom(p, 0);
    }

    public static AdminPartnerDetailDTO from(Partner p, int servicesCount) {
        return buildFrom(p, servicesCount);
    }

    private static AdminPartnerDetailDTO buildFrom(Partner p, int servicesCount) {
        return AdminPartnerDetailDTO.builder()
            .publicId(p.getPublicId())
            .companyName(p.getCompanyName())
            .taxCode(p.getTaxCode())
            .category(p.getCategory().name())
            .address(p.getAddress())
            .city(p.getCity())
            .website(p.getWebsite())
            .businessLicenseUrl(p.getBusinessLicenseUrl())
            .businessLicenseFileUrl(p.getBusinessLicenseUrl())
            .representativeName(p.getRepresentativeName())
            .representativePhone(p.getRepresentativePhone())
            .representativeEmail(p.getRepresentativeEmail())
            .rating(hasActivity(p) ? p.getRating() : null)
            .totalBookings(hasActivity(p) ? p.getTotalBookings() : null)
            .totalRevenue(hasActivity(p) ? p.getTotalRevenue() : null)
            .servicesCount(servicesCount)
            .status(p.getStatus().name())
            .rejectReason(p.getStatus() == Partner.Status.rejected ? p.getRejectReason() : null)
            .approvedAt(p.getApprovedAt())
            .approvedBy(p.getApprovedBy())
            .createdAt(p.getCreatedAt())
            .updatedAt(p.getUpdatedAt())
            .build();
    }

    private static boolean hasActivity(Partner p) {
        return (p.getRating() != null && p.getRating().compareTo(BigDecimal.ZERO) > 0)
            || (p.getTotalBookings() != null && p.getTotalBookings() > 0);
    }
}
