package com.vintravel.modules.guides;

import com.vintravel.modules.guides.dto.GuideDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class GuideController {

    private final GuideService service;
    private final GuideCategoryRepository categoryRepo;

    // ============ Public ============
    @GetMapping("/guides")
    public Map<String, Object> publicList(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        Page<TravelGuide> p = service.publicList(categoryId, q, page, size);
        return pageWithCategory(p);
    }

    @GetMapping("/guides/{publicIdOrSlug}")
    public GuideDTO publicGet(@PathVariable String publicIdOrSlug) {
        TravelGuide g = service.publicGet(publicIdOrSlug);
        return toDto(g);
    }

    @GetMapping("/guide-categories")
    public List<GuideCategory> publicCategories() {
        return service.publicCategories();
    }

    @GetMapping("/popular-tags")
    public List<PopularTag> publicTags() {
        return service.publicTags();
    }

    // ============ Admin ============
    @GetMapping("/admin/guides")
    public Map<String, Object> adminList(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) TravelGuide.Status status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<TravelGuide> p = service.adminList(categoryId, q, status, page, size);
        return pageWithCategory(p);
    }

    @GetMapping("/admin/guides/{publicIdOrSlug}")
    public GuideDTO adminGet(@PathVariable String publicIdOrSlug) {
        return toDto(service.adminGet(publicIdOrSlug));
    }

    @PostMapping("/admin/guides")
    public GuideDTO adminCreate(@RequestBody TravelGuide body) {
        return toDto(service.adminCreate(body));
    }

    @PutMapping("/admin/guides/{publicId}")
    public GuideDTO adminUpdate(@PathVariable String publicId,
                                @RequestBody TravelGuide body) {
        return toDto(service.adminUpdate(publicId, body));
    }

    @DeleteMapping("/admin/guides/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId) {
        service.adminDelete(publicId);
        return Map.of("success", true);
    }

    @GetMapping("/admin/guide-categories")
    public List<GuideCategory> adminCategories() {
        return service.adminCategories();
    }

    @PostMapping("/admin/guide-categories")
    public GuideCategory adminCategoryCreate(@RequestBody GuideCategory body) {
        return service.adminCategoryCreate(body);
    }

    @PutMapping("/admin/guide-categories/{code}")
    public GuideCategory adminCategoryUpdate(@PathVariable String code,
                                             @RequestBody GuideCategory body) {
        return service.adminCategoryUpdate(code, body);
    }

    @DeleteMapping("/admin/guide-categories/{code}")
    public Map<String, Boolean> adminCategoryDelete(@PathVariable String code) {
        service.adminCategoryDelete(code);
        return Map.of("success", true);
    }

    @PutMapping("/admin/popular-tags")
    public List<PopularTag> adminUpdateTags(@RequestBody List<PopularTag> tags) {
        return service.adminUpdateTags(tags);
    }

    // ============ Helpers ============
    private GuideDTO toDto(TravelGuide g) {
        GuideDTO dto = GuideDTO.from(g);
        if (g.getCategoryId() != null) {
            categoryRepo.findById(g.getCategoryId()).ifPresent(c ->
                dto.withCategory(c.getCode(), c.getLabel())
            );
        }
        return dto;
    }

    private Map<String, Object> pageWithCategory(Page<TravelGuide> p) {
        Map<Long, GuideCategory> catMap = new HashMap<>();
        for (GuideCategory c : categoryRepo.findAllByOrderByDisplayOrderAsc()) {
            catMap.put(c.getId(), c);
        }
        List<GuideDTO> items = p.getContent().stream().map(g -> {
            GuideDTO dto = GuideDTO.from(g);
            GuideCategory c = g.getCategoryId() != null ? catMap.get(g.getCategoryId()) : null;
            if (c != null) return dto.withCategory(c.getCode(), c.getLabel());
            return dto;
        }).toList();
        return Map.of(
            "content", items,
            "totalElements", p.getTotalElements(),
            "totalPages", p.getTotalPages(),
            "number", p.getNumber(),
            "size", p.getSize()
        );
    }
}
