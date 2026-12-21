package com.vintravel.modules.catalog;

import com.vintravel.common.api.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DestinationService {

    private final DestinationRepository repo;

    public List<Destination> listActive() {
        return repo.findAllByActiveTrueOrderByDisplayOrderAsc();
    }

    /**
     * Trả về destinations active, sort theo serviceCount giảm dần.
     * FE dùng: id, publicId, name, image, region, serviceCount
     */
    public List<DestinationDTO> listActiveWithCount() {
        List<Destination> all = repo.findAllByActiveTrueOrderByDisplayOrderAsc();
        return all.stream()
            .map(d -> {
                DestinationDTO dto = new DestinationDTO(d);
                dto.setServiceCount(repo.countServicesByLocation(d.getName()));
                return dto;
            })
            .sorted(Comparator.comparing(DestinationDTO::getServiceCount, Comparator.nullsLast(Comparator.reverseOrder())))
            .toList();
    }

    public List<Destination> listAll() {
        return repo.findAll();
    }

    public Destination getByPublicId(String publicId) {
        return repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("DESTINATION_NOT_FOUND", "Không tìm thấy điểm đến"));
    }

    @Transactional
    public Destination create(Destination input) {
        if (input.getSlug() == null || input.getSlug().isBlank()) {
            input.setSlug(slugify(input.getName()));
        }
        if (repo.existsBySlug(input.getSlug())) {
            throw ApiException.conflict("SLUG_EXISTS", "Slug đã tồn tại");
        }
        if (input.getPublicId() == null) {
            input.setPublicId(UUID.randomUUID().toString());
        }
        if (input.getActive() == null) input.setActive(true);
        if (input.getDisplayOrder() == null) input.setDisplayOrder(0);
        return repo.save(input);
    }

    @Transactional
    public Destination update(String publicId, Destination input) {
        Destination d = getByPublicId(publicId);
        if (input.getName() != null) d.setName(input.getName());
        if (input.getSlug() != null && !input.getSlug().equals(d.getSlug())) {
            if (repo.existsBySlug(input.getSlug())) {
                throw ApiException.conflict("SLUG_EXISTS", "Slug đã tồn tại");
            }
            d.setSlug(input.getSlug());
        }
        if (input.getRegion() != null) d.setRegion(input.getRegion());
        if (input.getCountry() != null) d.setCountry(input.getCountry());
        if (input.getImageUrl() != null) d.setImageUrl(input.getImageUrl());
        if (input.getDescription() != null) d.setDescription(input.getDescription());
        if (input.getDisplayOrder() != null) d.setDisplayOrder(input.getDisplayOrder());
        if (input.getActive() != null) d.setActive(input.getActive());
        return repo.save(d);
    }

    @Transactional
    public void delete(String publicId) {
        Destination d = getByPublicId(publicId);
        repo.delete(d);
    }

    private String slugify(String s) {
        if (s == null) return "";
        return s.toLowerCase()
            .replaceAll("[đĐ]", "d")
            .replaceAll("[^a-z0-9\\s-]", "")
            .trim()
            .replaceAll("\\s+", "-");
    }
}
