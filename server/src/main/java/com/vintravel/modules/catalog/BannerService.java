package com.vintravel.modules.catalog;

import com.vintravel.common.api.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BannerService {

    private final BannerRepository repo;

    public List<Banner> publicList() {
        return repo.findAllByActiveTrueOrderByDisplayOrderAsc();
    }

    public List<Banner> adminList() {
        return repo.findAll();
    }

    public Banner getByPublicId(String id) {
        return repo.findByPublicId(id)
            .orElseThrow(() -> ApiException.notFound("BANNER_NOT_FOUND", "Không tìm thấy banner"));
    }

    @Transactional
    public Banner create(Banner input) {
        if (input.getPublicId() == null) input.setPublicId(UUID.randomUUID().toString());
        if (input.getActive() == null) input.setActive(true);
        if (input.getDisplayOrder() == null) input.setDisplayOrder(0);
        return repo.save(input);
    }

    @Transactional
    public Banner update(String publicId, Banner input) {
        Banner b = getByPublicId(publicId);
        if (input.getImageUrl() != null) b.setImageUrl(input.getImageUrl());
        if (input.getTitle() != null) b.setTitle(input.getTitle());
        if (input.getSubtitle() != null) b.setSubtitle(input.getSubtitle());
        if (input.getLink() != null) b.setLink(input.getLink());
        if (input.getDisplayOrder() != null) b.setDisplayOrder(input.getDisplayOrder());
        if (input.getActive() != null) b.setActive(input.getActive());
        return repo.save(b);
    }

    @Transactional
    public void delete(String publicId) {
        Banner b = getByPublicId(publicId);
        repo.delete(b);
    }
}
