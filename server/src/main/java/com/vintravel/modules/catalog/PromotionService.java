package com.vintravel.modules.catalog;

import com.vintravel.common.api.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Promotion entity & service for homepage flash-sale / promotion banners.
 */
@Service
@RequiredArgsConstructor
public class PromotionService {

    private final PromotionRepository repo;

    // ==================== Public ====================

    /** Active promotions for homepage */
    public List<Promotion> publicList() {
        return repo.findAllByActiveTrueOrderByDisplayOrderAsc();
    }

    // ==================== Admin ====================

    public List<Promotion> adminList() {
        return repo.findAll();
    }

    public Promotion getByPublicId(String id) {
        return repo.findByPublicId(id)
            .orElseThrow(() -> ApiException.notFound("PROMO_NOT_FOUND", "Không tìm thấy khuyến mãi"));
    }

    @Transactional
    public Promotion create(Promotion input) {
        if (input.getPublicId() == null) input.setPublicId(UUID.randomUUID().toString());
        if (input.getActive() == null) input.setActive(true);
        if (input.getDisplayOrder() == null) input.setDisplayOrder(0);
        return repo.save(input);
    }

    @Transactional
    public Promotion update(String publicId, Promotion input) {
        Promotion p = getByPublicId(publicId);
        if (input.getTitle() != null)        p.setTitle(input.getTitle());
        if (input.getSubtitle() != null)    p.setSubtitle(input.getSubtitle());
        if (input.getImageUrl() != null)     p.setImageUrl(input.getImageUrl());
        if (input.getLink() != null)         p.setLink(input.getLink());
        if (input.getBadge() != null)       p.setBadge(input.getBadge());
        if (input.getDisplayOrder() != null) p.setDisplayOrder(input.getDisplayOrder());
        if (input.getActive() != null)       p.setActive(input.getActive());
        return repo.save(p);
    }

    @Transactional
    public void delete(String publicId) {
        Promotion p = getByPublicId(publicId);
        repo.delete(p);
    }
}
