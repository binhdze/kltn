package com.vintravel.modules.catalog;

import com.vintravel.modules.catalog.dto.ServiceDTO;
import com.vintravel.modules.catalog.dto.ServiceStatusHistoryDTO;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class ServiceController {

    private final ServiceCatalogService service;

    // ==================== Public ====================

    @GetMapping("/services")
    public Page<ServiceDTO> publicSearch(
            @RequestParam(required = false) ServiceEntity.ServiceType type,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long destinationId,
            @RequestParam(required = false) Long minPrice,
            @RequestParam(required = false) Long maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 100),
            Sort.by(Sort.Direction.DESC, "createdAt"));
        // Public search luôn chỉ lấy status=active (ServiceCatalogService.publicSearch)
        // Nếu FE gửi kèm minPrice/maxPrice thì filter ở DB layer mới — bổ sung sau.
        return service.publicSearch(type, q, destinationId, pageable)
            .map(service::toPublicDto);
    }

    @GetMapping("/services/featured")
    public List<ServiceDTO> publicFeatured() {
        return service.publicFeatured().stream().map(service::toPublicDto).toList();
    }

    @GetMapping("/services/nearby")
    public List<ServiceCatalogService.NearbyService> nearby(
            @RequestParam double latitude, @RequestParam double longitude,
            @RequestParam(defaultValue = "25") double radiusKm) {
        return service.nearby(latitude, longitude, radiusKm);
    }

    @GetMapping("/services/{publicId}")
    public ServiceDTO publicGet(@PathVariable String publicId) {
        return service.toPublicDto(service.publicGet(publicId));
    }

    // ==================== Partner ====================

    @GetMapping("/partner/services")
    public Page<ServiceDTO> partnerList(
            @RequestParam(required = false) ServiceEntity.ServiceType type,
            @RequestParam(required = false) ServiceEntity.Status status,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long minPrice,
            @RequestParam(required = false) Long maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        Sort sort = "asc".equalsIgnoreCase(sortDir)
            ? Sort.by(Sort.Direction.ASC, sortBy)
            : Sort.by(Sort.Direction.DESC, sortBy);
        Pageable pageable = PageRequest.of(page, Math.min(size, 100), sort);
        return service.partnerList(type, status, q, minPrice, maxPrice, pageable).map(ServiceDTO::from);
    }

    @GetMapping("/partner/services/{publicId}")
    public ServiceDTO partnerGet(@PathVariable String publicId) {
        return ServiceDTO.from(service.partnerGet(publicId));
    }

    @PostMapping("/partner/services")
    public ServiceDTO partnerCreate(@RequestBody ServiceEntity body, HttpServletRequest http) {
        return ServiceDTO.from(service.partnerCreate(body, http));
    }

    @PutMapping("/partner/services/{publicId}")
    public ServiceDTO partnerUpdate(@PathVariable String publicId,
                                    @RequestBody ServiceEntity body,
                                    HttpServletRequest http) {
        return ServiceDTO.from(service.partnerUpdate(publicId, body, http));
    }

    @PostMapping("/partner/services/{publicId}/submit")
    public ServiceDTO partnerSubmit(@PathVariable String publicId, HttpServletRequest http) {
        return ServiceDTO.from(service.partnerSubmit(publicId, http));
    }

    @GetMapping("/partner/services/{publicId}/history")
    public List<ServiceStatusHistoryDTO> partnerHistory(@PathVariable String publicId) {
        return service.partnerHistory(publicId).stream().map(ServiceStatusHistoryDTO::from).toList();
    }

    @PostMapping("/partner/services/{publicId}/hide")
    public ServiceDTO partnerHide(@PathVariable String publicId, HttpServletRequest http) {
        return ServiceDTO.from(service.partnerHide(publicId, http));
    }

    @PostMapping("/partner/services/{publicId}/unhide")
    public ServiceDTO partnerUnhide(@PathVariable String publicId, HttpServletRequest http) {
        return ServiceDTO.from(service.partnerUnhide(publicId, http));
    }

    @DeleteMapping("/partner/services/{publicId}")
    public Map<String, Boolean> partnerDelete(@PathVariable String publicId, HttpServletRequest http) {
        service.partnerDelete(publicId, http);
        return Map.of("success", true);
    }

    // ==================== Admin ====================

    @GetMapping("/admin/services")
    public Page<ServiceDTO> adminList(
            @RequestParam(required = false) ServiceEntity.ServiceType type,
            @RequestParam(required = false) ServiceEntity.Status status,
            @RequestParam(required = false) Long partnerId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long destinationId,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) Long minPrice,
            @RequestParam(required = false) Long maxPrice,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime createdFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime createdTo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        Sort sort = "asc".equalsIgnoreCase(sortDir)
            ? Sort.by(Sort.Direction.ASC, sortBy)
            : Sort.by(Sort.Direction.DESC, sortBy);
        Pageable pageable = PageRequest.of(page, Math.min(size, 100), sort);
        return service.adminList(type, status, partnerId, q, destinationId, location,
            minPrice, maxPrice, createdFrom, createdTo, pageable).map(ServiceDTO::from);
    }

    @GetMapping("/admin/services/pending")
    public List<ServiceDTO> adminPending() {
        return service.adminPendingList().stream().map(ServiceDTO::from).toList();
    }

    @GetMapping("/admin/services/{publicId}/history")
    public List<ServiceStatusHistoryDTO> adminHistory(@PathVariable String publicId) {
        return service.getHistory(publicId).stream().map(ServiceStatusHistoryDTO::from).toList();
    }

    @PutMapping("/admin/services/{publicId}")
    public ServiceDTO adminUpdate(@PathVariable String publicId,
                                  @RequestBody ServiceEntity body,
                                  HttpServletRequest http) {
        return ServiceDTO.from(service.adminUpdate(publicId, body, http));
    }

    /**
     * Admin tạo dịch vụ trực tiếp (status=active) — dùng cho seed dữ liệu mẫu transport
     * khi chưa có partner nào đăng ký loại này.
     */
    @PostMapping("/admin/services")
    public ServiceDTO adminCreate(@RequestBody ServiceEntity body, HttpServletRequest http) {
        return ServiceDTO.from(service.adminCreate(body, http));
    }

    @PostMapping("/admin/services/{publicId}/approve")
    public ServiceDTO adminApprove(@PathVariable String publicId, HttpServletRequest http) {
        return ServiceDTO.from(service.adminApprove(publicId, http));
    }

    @PostMapping("/admin/services/{publicId}/reject")
    public ServiceDTO adminReject(@PathVariable String publicId,
                                  @RequestBody(required = false) Map<String, String> body,
                                  HttpServletRequest http) {
        String reason = body == null ? null : body.get("reason");
        return ServiceDTO.from(service.adminReject(publicId, reason, http));
    }

    @PostMapping("/admin/services/{publicId}/hide")
    public ServiceDTO adminHide(@PathVariable String publicId, HttpServletRequest http) {
        return ServiceDTO.from(service.adminHide(publicId, http));
    }

    @PostMapping("/admin/services/{publicId}/unhide")
    public ServiceDTO adminUnhide(@PathVariable String publicId, HttpServletRequest http) {
        return ServiceDTO.from(service.adminUnhide(publicId, http));
    }

    @PostMapping("/admin/services/{publicId}/featured")
    public ServiceDTO adminToggleFeatured(@PathVariable String publicId, HttpServletRequest http) {
        return ServiceDTO.from(service.adminToggleFeatured(publicId, http));
    }

    @DeleteMapping("/admin/services/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId, HttpServletRequest http) {
        service.adminDelete(publicId, http);
        return Map.of("success", true);
    }
}
