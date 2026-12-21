package com.vintravel.modules.transport;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.catalog.dto.ServiceDTO;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Transport (flight/train/bus) được lưu chung trong bảng `services` với type ∈ {flight,train,bus}.
 * Endpoint này tạo/cập nhật/xóa transport bằng cách write thẳng vào bảng services để
 * Partner có 1 entry-point riêng cho form Transport (FE Transport.jsx gọi /partner/transport/*).
 *
 * Trước đây trả DEPRECATED → gây lỗi cho FE form Transport. Nay hỗ trợ CRUD đầy đủ.
 */
@RestController
@RequiredArgsConstructor
public class PartnerTransportController {

    private final PartnerRepository partnerRepo;
    private final ServiceRepository serviceRepo;
    private final ObjectMapper json;

    private static final List<String> TRANSPORT_TYPES = List.of("flight", "train", "bus");

    private Long currentPartnerId() {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        Partner p = partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"));
        return p.getId();
    }

    private void validateTransportType(String type) {
        if (type == null || !TRANSPORT_TYPES.contains(type.toLowerCase())) {
            throw ApiException.badRequest("INVALID_TYPE",
                "Loại transport phải là flight | train | bus");
        }
    }

    private String safeJson(ObjectMapper mapper, Object v) {
        if (v == null) return null;
        rejectBase64Anywhere(v);
        try { return mapper.writeValueAsString(v); }
        catch (Exception ex) {
            throw ApiException.badRequest("INVALID_JSON", "JSON không hợp lệ");
        }
    }

    private void rejectBase64Anywhere(Object v) {
        if (v instanceof String s) {
            if (s.startsWith("data:")) {
                throw ApiException.badRequest("BASE64_NOT_ALLOWED",
                    "Không chấp nhận ảnh base64. Vui lòng upload ảnh qua /api/files/upload trước.");
            }
        } else if (v instanceof java.util.Collection<?> coll) {
            for (Object item : coll) rejectBase64Anywhere(item);
        }
    }

    /** GET /partner/transport — list các transport của partner đang login */
    @GetMapping("/partner/transport")
    public Map<String, Object> partnerList(
            @RequestParam(required = false) String type) {
        Long pid = currentPartnerId();
        List<ServiceEntity> all = serviceRepo.findAllByPartnerId(pid);
        List<ServiceDTO> items = all.stream()
            .filter(s -> s.getType() != null
                && TRANSPORT_TYPES.contains(s.getType().name()))
            .filter(s -> type == null || type.isBlank()
                || s.getType().name().equalsIgnoreCase(type))
            .map(ServiceDTO::from)
            .toList();
        return Map.of("items", items, "total", items.size());
    }

    /** POST /partner/transport — tạo transport mới (status=pending chờ admin duyệt) */
    @PostMapping("/partner/transport")
    @Transactional
    public ServiceDTO partnerCreate(@RequestBody ServiceEntity body) {
        Long pid = currentPartnerId();
        validateTransportType(body.getType() != null ? body.getType().name() : null);
        body.setPartnerId(pid);
        body.setStatus(ServiceEntity.Status.pending);
        body.setSubmittedAt(java.time.LocalDateTime.now());
        if (body.getPublicId() == null || body.getPublicId().isBlank()) {
            body.setPublicId(UUID.randomUUID().toString());
        }
        if (body.getImagesJson() != null)    body.setImagesJson(safeJson(json, body.getImagesJson()));
        if (body.getAmenitiesJson() != null) body.setAmenitiesJson(safeJson(json, body.getAmenitiesJson()));
        if (body.getIncludesJson() != null)  body.setIncludesJson(safeJson(json, body.getIncludesJson()));
        if (body.getTagsJson() != null)      body.setTagsJson(safeJson(json, body.getTagsJson()));
        if (body.getCarriageTypesJson() != null)
            body.setCarriageTypesJson(safeJson(json, body.getCarriageTypesJson()));
        if (body.getFeatured() == null)     body.setFeatured(false);
        if (body.getRating() == null)        body.setRating(java.math.BigDecimal.ZERO);
        if (body.getReviewCount() == null)   body.setReviewCount(0);
        if (body.getDiscountPercent() == null) body.setDiscountPercent(0);
        if (body.getSeatsAvailable() == null) body.setSeatsAvailable(0);
        return ServiceDTO.from(serviceRepo.save(body));
    }

    /** PUT /partner/transport/{publicId} — cập nhật transport (ghi đè các field transport) */
    @PutMapping("/partner/transport/{publicId}")
    @Transactional
    public ServiceDTO partnerUpdate(@PathVariable String publicId,
                                    @RequestBody ServiceEntity body) {
        Long pid = currentPartnerId();
        ServiceEntity s = serviceRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("TRANSPORT_NOT_FOUND",
                "Không tìm thấy chuyến"));
        if (!s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền sửa chuyến này");
        }
        if (s.getType() == null || !TRANSPORT_TYPES.contains(s.getType().name())) {
            throw ApiException.badRequest("NOT_TRANSPORT", "Không phải dịch vụ transport");
        }
        // Update các field transport
        if (body.getName() != null)            s.setName(body.getName());
        if (body.getType() != null)            s.setType(body.getType());
        if (body.getLocation() != null)        s.setLocation(body.getLocation());
        if (body.getDescription() != null)     s.setDescription(body.getDescription());
        if (body.getShortDescription() != null) s.setShortDescription(body.getShortDescription());
        if (body.getPrice() != null)           s.setPrice(body.getPrice());
        if (body.getOriginalPrice() != null)   s.setOriginalPrice(body.getOriginalPrice());
        if (body.getDiscountPercent() != null) s.setDiscountPercent(body.getDiscountPercent());
        if (body.getDuration() != null)        s.setDuration(body.getDuration());
        if (body.getImagesJson() != null)      s.setImagesJson(safeJson(json, body.getImagesJson()));
        if (body.getAmenitiesJson() != null)   s.setAmenitiesJson(safeJson(json, body.getAmenitiesJson()));
        if (body.getIncludesJson() != null)    s.setIncludesJson(safeJson(json, body.getIncludesJson()));
        if (body.getTagsJson() != null)        s.setTagsJson(safeJson(json, body.getTagsJson()));
        if (body.getOriginCity() != null)      s.setOriginCity(body.getOriginCity());
        if (body.getDestinationCity() != null) s.setDestinationCity(body.getDestinationCity());
        if (body.getAirline() != null)         s.setAirline(body.getAirline());
        if (body.getOperator() != null)        s.setOperator(body.getOperator());
        if (body.getDepartureTime() != null)   s.setDepartureTime(body.getDepartureTime());
        if (body.getArrivalTime() != null)     s.setArrivalTime(body.getArrivalTime());
        if (body.getFlightNumber() != null)    s.setFlightNumber(body.getFlightNumber());
        if (body.getTrainNumber() != null)     s.setTrainNumber(body.getTrainNumber());
        if (body.getBusNumber() != null)       s.setBusNumber(body.getBusNumber());
        if (body.getAircraft() != null)        s.setAircraft(body.getAircraft());
        if (body.getCabinClass() != null)      s.setCabinClass(body.getCabinClass());
        if (body.getCarriageTypesJson() != null) s.setCarriageTypesJson(safeJson(json, body.getCarriageTypesJson()));
        if (body.getBusType() != null)         s.setBusType(body.getBusType());
        if (body.getSeatsAvailable() != null)  s.setSeatsAvailable(body.getSeatsAvailable());
        if (body.getBaggage() != null)         s.setBaggage(body.getBaggage());
        if (body.getOriginStation() != null)   s.setOriginStation(body.getOriginStation());
        if (body.getDestinationStation() != null) s.setDestinationStation(body.getDestinationStation());
        if (body.getFeatured() != null)        s.setFeatured(body.getFeatured());
        // Sau khi sửa → chuyển pending nếu đang rejected
        if (s.getStatus() == ServiceEntity.Status.rejected) {
            s.setStatus(ServiceEntity.Status.pending);
            s.setRejectReason(null);
            s.setSubmittedAt(java.time.LocalDateTime.now());
            s.setApprovedAt(null);
            s.setApprovedBy(null);
        }
        return ServiceDTO.from(serviceRepo.save(s));
    }

    /** DELETE /partner/transport/{publicId} */
    @DeleteMapping("/partner/transport/{publicId}")
    @Transactional
    public Map<String, Boolean> partnerDelete(@PathVariable String publicId) {
        Long pid = currentPartnerId();
        ServiceEntity s = serviceRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("TRANSPORT_NOT_FOUND",
                "Không tìm thấy chuyến"));
        if (!s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền xóa chuyến này");
        }
        if (s.getType() == null || !TRANSPORT_TYPES.contains(s.getType().name())) {
            throw ApiException.badRequest("NOT_TRANSPORT", "Không phải dịch vụ transport");
        }
        serviceRepo.delete(s);
        return Map.of("success", true);
    }
}
