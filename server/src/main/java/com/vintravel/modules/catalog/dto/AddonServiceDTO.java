package com.vintravel.modules.catalog.dto;

import com.vintravel.modules.catalog.AddonService;

import java.math.BigDecimal;

public record AddonServiceDTO(
    String publicId,
    String name,
    String nameEn,
    String slug,
    String shortDescription,
    String description,
    String icon,
    String imageUrl,
    String category,
    String pricingUnit,
    Long price,
    Long maxPrice,
    Integer durationMinutes,
    Boolean featured,
    Boolean active,
    Integer displayOrder
) {
    public static AddonServiceDTO from(AddonService s) {
        if (s == null) return null;
        return new AddonServiceDTO(
            s.getPublicId(),
            s.getName(),
            s.getNameEn(),
            s.getSlug(),
            s.getShortDescription(),
            s.getDescription(),
            s.getIcon(),
            s.getImageUrl(),
            s.getCategory(),
            s.getPricingUnit(),
            s.getPrice(),
            s.getMaxPrice(),
            s.getDurationMinutes(),
            s.getFeatured(),
            s.getActive(),
            s.getDisplayOrder()
        );
    }

    public BigDecimal getPriceAsBigDecimal() {
        return price == null ? BigDecimal.ZERO : BigDecimal.valueOf(price);
    }
}
