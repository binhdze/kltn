package com.vintravel.modules.catalog.dto;

import com.vintravel.modules.catalog.Destination;

import java.time.LocalDateTime;

public record DestinationDTO(
    Long id,
    String publicId,
    String slug,
    String name,
    String region,
    String country,
    String imageUrl,
    String description,
    Integer displayOrder,
    Boolean active,
    Long serviceCount,  // Số chỗ nghỉ (hotel active) — FE dùng cho "X chỗ nghỉ"
    LocalDateTime createdAt
) {
    public static DestinationDTO from(Destination d, long serviceCount) {
        return new DestinationDTO(
            d.getId(),
            d.getPublicId(),
            d.getSlug(),
            d.getName(),
            d.getRegion(),
            d.getCountry(),
            d.getImageUrl(),
            d.getDescription(),
            d.getDisplayOrder(),
            d.getActive(),
            serviceCount,
            d.getCreatedAt()
        );
    }
}
