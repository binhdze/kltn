package com.vintravel.modules.partners;

import com.vintravel.common.api.ApiException;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.catalog.dto.ServiceDTO;
import com.vintravel.modules.reviews.ReviewEntity;
import com.vintravel.modules.reviews.ReviewRepository;
import com.vintravel.modules.reviews.dto.ReviewDTO;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Public-facing partner profile endpoints.
 * Served at /providers/{publicId} — public, no auth required.
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/providers")
public class PartnerPublicController {

    private final PartnerRepository partnerRepo;
    private final ServiceRepository serviceRepo;
    private final ReviewRepository reviewRepo;
    private final UserRepository userRepo;

    @GetMapping("/{publicId}")
    public Map<String, Object> getProvider(@PathVariable String publicId) {
        Partner p = partnerRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("PROVIDER_NOT_FOUND", "Không tìm thấy"));
        List<ServiceEntity> services = serviceRepo.findAllByPartnerIdAndStatus(
            p.getId(), ServiceEntity.Status.active);
        List<Long> serviceIds = services.stream().map(ServiceEntity::getId).toList();
        long reviewCount = serviceIds.isEmpty()
            ? 0L
            : reviewRepo.countByServiceIdInAndStatusIn(serviceIds,
                List.of(ReviewEntity.Status.approved, ReviewEntity.Status.hidden));

        Map<String, Object> dto = new HashMap<>();
        dto.put("publicId", p.getPublicId());
        dto.put("companyName", p.getCompanyName());
        dto.put("name", p.getCompanyName());
        dto.put("category", p.getCategory() != null ? p.getCategory().name() : null);
        dto.put("city", p.getCity());
        dto.put("address", p.getAddress());
        dto.put("website", p.getWebsite());
        dto.put("rating", p.getRating());
        dto.put("reviewCount", reviewCount);
        dto.put("totalBookings", p.getTotalBookings());
        dto.put("status", p.getStatus() != null ? p.getStatus().name() : null);
        return dto;
    }

    @GetMapping("/{publicId}/services")
    public List<ServiceDTO> getProviderServices(@PathVariable String publicId) {
        Partner p = partnerRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("PROVIDER_NOT_FOUND", "Không tìm thấy"));
        List<ServiceEntity> svcs = serviceRepo.findAllByPartnerIdAndStatus(
            p.getId(), ServiceEntity.Status.active);
        return svcs.stream().map(ServiceDTO::from).toList();
    }

    @GetMapping("/{publicId}/reviews")
    public List<ReviewDTO> getProviderReviews(@PathVariable String publicId) {
        Partner p = partnerRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("PROVIDER_NOT_FOUND", "Không tìm thấy"));
        List<ServiceEntity> svcs = serviceRepo.findAllByPartnerId(p.getId());
        if (svcs.isEmpty()) return List.of();
        return svcs.stream()
            .flatMap(s -> reviewRepo.findAllByServiceIdAndStatus(
                s.getId(), ReviewEntity.Status.approved).stream())
            .map(r -> {
                User u = userRepo.findById(r.getUserId()).orElse(null);
                ServiceEntity svc = serviceRepo.findById(r.getServiceId()).orElse(null);
                ReviewDTO dto = ReviewDTO.from(r);
                if (u != null) dto = dto.withUser(u.getFullName(), u.getAvatarUrl());
                if (svc != null) {
                    String serviceImage = null;
                    List<String> imgs = ReviewDTO.parseImages(svc.getImagesJson());
                    if (!imgs.isEmpty()) serviceImage = imgs.get(0);
                    dto = dto.withService(svc.getName(),
                        svc.getType() != null ? svc.getType().name() : null,
                        svc.getPublicId(),
                        serviceImage);
                }
                return dto;
            })
            .toList();
    }
}
