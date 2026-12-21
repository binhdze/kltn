package com.vintravel.modules.catalog;

import com.vintravel.modules.catalog.dto.AddonServiceDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * AddonServiceController:
 *   - Public:
 *       GET  /addon-services                       — list active
 *       GET  /addon-services/featured              — top 8 nổi bật
 *       GET  /addon-services/category/{category}   — lọc theo nhóm
 *       GET  /addon-services/{publicId}            — chi tiết
 *   - Admin:
 *       GET    /admin/addon-services               — all (kể cả inactive)
 *       POST   /admin/addon-services               — create
 *       PUT    /admin/addon-services/{publicId}    — update
 *       DELETE /admin/addon-services/{publicId}    — delete
 *
 * Tuân thủ convention response { success, data, code, message } của hệ thống —
 * tuy nhiên Service Controller khác các Controller khác (Destination/Banner)
 * ở chỗ trả thẳng entity/DTO. Ở đây cũng trả thẳng DTO cho đồng nhất hệ thống.
 */
@RestController
@RequiredArgsConstructor
public class AddonServiceController {

    private final AddonServiceService service;

    // ============ Public ============

    @GetMapping("/addon-services")
    public List<AddonServiceDTO> publicList(
            @RequestParam(required = false) String category) {
        List<AddonService> list = (category == null || category.isBlank())
            ? service.publicListActive()
            : service.publicByCategory(category);
        return list.stream().map(AddonServiceDTO::from).toList();
    }

    @GetMapping("/addon-services/featured")
    public List<AddonServiceDTO> publicFeatured() {
        return service.publicFeatured().stream().map(AddonServiceDTO::from).toList();
    }

    @GetMapping("/addon-services/{publicId}")
    public AddonServiceDTO publicGet(@PathVariable String publicId) {
        return AddonServiceDTO.from(service.publicGet(publicId));
    }

    // ============ Admin ============

    @GetMapping("/admin/addon-services")
    public List<AddonServiceDTO> adminList() {
        return service.adminListAll().stream().map(AddonServiceDTO::from).toList();
    }

    @PostMapping("/admin/addon-services")
    public AddonServiceDTO adminCreate(@RequestBody AddonService body) {
        return AddonServiceDTO.from(service.create(body));
    }

    @PutMapping("/admin/addon-services/{publicId}")
    public AddonServiceDTO adminUpdate(@PathVariable String publicId,
                                       @RequestBody AddonService body) {
        return AddonServiceDTO.from(service.update(publicId, body));
    }

    @DeleteMapping("/admin/addon-services/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId) {
        service.delete(publicId);
        return Map.of("success", true);
    }
}
