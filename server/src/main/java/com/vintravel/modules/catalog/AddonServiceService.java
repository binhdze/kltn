package com.vintravel.modules.catalog;

import com.vintravel.common.api.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AddonServiceService {

    private final AddonServiceRepository repo;

    private static final Pattern NONLATIN = Pattern.compile("[^\\w-]");
    private static final Pattern WHITESPACE = Pattern.compile("[\\s]+");

    // ==================== Public ====================

    public List<AddonService> publicListActive() {
        return repo.findAllByActiveTrueOrderByDisplayOrderAscIdAsc();
    }

    public List<AddonService> publicFeatured() {
        return repo.findTop8ByFeaturedTrueAndActiveTrueOrderByDisplayOrderAscIdAsc();
    }

    public List<AddonService> publicByCategory(String category) {
        if (category == null || category.isBlank()) {
            return publicListActive();
        }
        return repo.findAllByCategoryAndActiveTrueOrderByDisplayOrderAscIdAsc(category);
    }

    public AddonService publicGet(String publicId) {
        return repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("ADDON_SERVICE_NOT_FOUND",
                "Không tìm thấy dịch vụ cộng thêm"));
    }

    // ==================== Admin ====================

    public List<AddonService> adminListAll() {
        return repo.findAllByOrderByDisplayOrderAscIdAsc();
    }

    @Transactional
    public AddonService create(AddonService input) {
        if (input.getName() == null || input.getName().isBlank()) {
            throw ApiException.badRequest("NAME_REQUIRED", "Tên dịch vụ không được trống");
        }
        // Auto-generate slug khi không được cung cấp
        if (input.getSlug() == null || input.getSlug().isBlank()) {
            input.setSlug(slugify(input.getName()));
        } else {
            input.setSlug(input.getSlug().toLowerCase(Locale.ROOT).trim());
        }
        // Loại bỏ slug theo đề xuất trước khi check trùng
        String desired = input.getSlug();
        if (repo.existsBySlug(desired)) {
            throw ApiException.conflict("SLUG_EXISTS", "Slug đã tồn tại: " + desired);
        }
        if (input.getPublicId() == null || input.getPublicId().isBlank()) {
            input.setPublicId(UUID.randomUUID().toString());
        }
        if (input.getFeatured() == null) input.setFeatured(false);
        if (input.getActive() == null) input.setActive(true);
        if (input.getDisplayOrder() == null) input.setDisplayOrder(0);
        if (input.getPricingUnit() == null) input.setPricingUnit("per_booking");
        if (input.getPrice() == null) input.setPrice(0L);
        return repo.save(input);
    }

    @Transactional
    public AddonService update(String publicId, AddonService input) {
        AddonService s = publicGet(publicId);

        if (input.getName() != null) s.setName(input.getName());
        if (input.getNameEn() != null) s.setNameEn(input.getNameEn());
        if (input.getShortDescription() != null) s.setShortDescription(input.getShortDescription());
        if (input.getDescription() != null) s.setDescription(input.getDescription());
        if (input.getIcon() != null) s.setIcon(input.getIcon());
        if (input.getImageUrl() != null) s.setImageUrl(input.getImageUrl());
        if (input.getCategory() != null) s.setCategory(input.getCategory());
        if (input.getPricingUnit() != null) s.setPricingUnit(input.getPricingUnit());
        if (input.getPrice() != null) s.setPrice(input.getPrice());
        if (input.getMaxPrice() != null) s.setMaxPrice(input.getMaxPrice());
        if (input.getDurationMinutes() != null) s.setDurationMinutes(input.getDurationMinutes());
        if (input.getFeatured() != null) s.setFeatured(input.getFeatured());
        if (input.getActive() != null) s.setActive(input.getActive());
        if (input.getDisplayOrder() != null) s.setDisplayOrder(input.getDisplayOrder());

        // Slug update riêng — cần check trùng
        if (input.getSlug() != null && !input.getSlug().equals(s.getSlug())) {
            String newSlug = input.getSlug().toLowerCase(Locale.ROOT).trim();
            if (repo.existsBySlug(newSlug)) {
                throw ApiException.conflict("SLUG_EXISTS", "Slug đã tồn tại: " + newSlug);
            }
            s.setSlug(newSlug);
        }
        return repo.save(s);
    }

    @Transactional
    public void delete(String publicId) {
        AddonService s = publicGet(publicId);
        repo.delete(s);
    }

    /**
     * Slugify "Đưa đón sân bay" → "dua-don-san-bay"
     * Loại bỏ dấu tiếng Việt → an toàn URL.
     */
    public static String slugify(String input) {
        if (input == null) return "";
        String nowhitespace = WHITESPACE.matcher(input).replaceAll("-");
        String normalized = Normalizer.normalize(nowhitespace, Normalizer.Form.NFD);
        String slug = NONLATIN.matcher(normalized).replaceAll("");
        return slug.toLowerCase(Locale.ROOT).replaceAll("-+", "-").replaceAll("^-|-$", "");
    }
}
