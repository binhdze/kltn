package com.vintravel.modules.catalog;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.common.storage.FileStorageService;
import com.vintravel.modules.audit.AuditLogService;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ServiceCatalogService {

    private final ServiceRepository repo;
    private final PartnerRepository partnerRepo;
    private final ObjectMapper json;
    private final AuditLogService auditLog;
    private final ServiceStatusHistoryRepository historyRepo;
    private final FileStorageService fileStorage;
    private final UserRepository userRepo;

    // ==================== Public ====================

    public Page<ServiceEntity> publicSearch(ServiceEntity.ServiceType type,
                                            String keyword,
                                            Long destinationId,
                                            Pageable pageable) {
        return repo.search(ServiceEntity.Status.active, type, keyword, destinationId, pageable);
    }

    public ServiceEntity publicGet(String publicId) {
        ServiceEntity s = resolveService(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (s.getStatus() != ServiceEntity.Status.active) {
            throw ApiException.notFound("SERVICE_NOT_FOUND", "Dịch vụ không khả dụng");
        }
        return s;
    }

    /**
     * Build ServiceDTO có populate sẵn partnerPublicId (cần thiết cho FE link
     * tới /provider/{id} và load provider info ở trang chi tiết dịch vụ).
     */
    public com.vintravel.modules.catalog.dto.ServiceDTO toPublicDto(ServiceEntity e) {
        com.vintravel.modules.catalog.dto.ServiceDTO dto = com.vintravel.modules.catalog.dto.ServiceDTO.from(e);
        if (e.getPartnerId() != null) {
            java.util.Optional<com.vintravel.modules.partners.Partner> opt =
                partnerRepo.findById(e.getPartnerId());
            if (opt.isPresent()) {
                com.vintravel.modules.partners.Partner p = opt.get();
                String name = p.getCompanyName();
                if (name == null || name.isBlank()) name = p.getRepresentativeName();
                // withPartner() trả về DTO mới (immutable record) → phải gán lại.
                dto = dto.withPartner(name, p.getPublicId());
            }
        }
        return dto;
    }

    public java.util.List<ServiceEntity> publicFeatured() {
        return repo.findTop10ByFeaturedTrueAndStatusOrderByCreatedAtDesc(ServiceEntity.Status.active);
    }

    @Transactional(readOnly = true)
    public List<NearbyService> nearby(double lat, double lng, double radiusKm) {
        if (!Double.isFinite(lat) || !Double.isFinite(lng) || !Double.isFinite(radiusKm)
            || Math.abs(lat) > 90 || Math.abs(lng) > 180 || radiusKm < 1 || radiusKm > 100) {
            throw ApiException.badRequest("INVALID_LOCATION", "Tọa độ hoặc bán kính tìm kiếm không hợp lệ.");
        }

        double angularRadius = radiusKm / 6371;
        double latitudeDelta = Math.toDegrees(angularRadius);
        double minLat = Math.max(-90, lat - latitudeDelta);
        double maxLat = Math.min(90, lat + latitudeDelta);
        double minLng = -180;
        double maxLng = 180;
        if (minLat > -90 && maxLat < 90) {
            double longitudeDelta = Math.toDegrees(Math.asin(Math.min(1, Math.sin(angularRadius) / Math.cos(Math.toRadians(lat)))));
            minLng = lng - longitudeDelta;
            maxLng = lng + longitudeDelta;
            if (minLng < -180) minLng += 360;
            if (maxLng > 180) maxLng -= 360;
        }

        return repo.findWithinBounds(ServiceEntity.Status.active,
                BigDecimal.valueOf(minLat), BigDecimal.valueOf(maxLat),
                BigDecimal.valueOf(minLng), BigDecimal.valueOf(maxLng), minLng > maxLng).stream()
            .map(item -> new ServiceDistance(item, distanceKm(lat, lng, item)))
            .filter(result -> result.distanceKm() <= radiusKm)
            .sorted(Comparator.comparingDouble(ServiceDistance::distanceKm)
                .thenComparing(result -> result.service().getId()))
            .limit(30)
            .map(result -> new NearbyService(toPublicDto(result.service()), result.distanceKm()))
            .toList();
    }

    private static double distanceKm(double lat, double lng, ServiceEntity item) {
        double targetLat = item.getLatitude().doubleValue();
        double halfLatDifference = Math.toRadians(targetLat - lat) / 2;
        double halfLngDifference = Math.toRadians(item.getLongitude().doubleValue() - lng) / 2;
        double a = Math.pow(Math.sin(halfLatDifference), 2) + Math.cos(Math.toRadians(lat))
            * Math.cos(Math.toRadians(targetLat)) * Math.pow(Math.sin(halfLngDifference), 2);
        return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
    }

    private record ServiceDistance(ServiceEntity service, double distanceKm) {}

    public record NearbyService(com.vintravel.modules.catalog.dto.ServiceDTO service, double distanceKm) {}

    /** Tìm service theo numeric id (ưu tiên) hoặc publicId. */
    private java.util.Optional<ServiceEntity> resolveService(String idOrPublicId) {
        try {
            Long id = Long.parseLong(idOrPublicId);
            java.util.Optional<ServiceEntity> byId = repo.findById(id);
            if (byId.isPresent()) return byId;
        } catch (NumberFormatException ignore) { /* fall through */ }
        return repo.findByPublicId(idOrPublicId);
    }

    // ==================== Partner ====================

    public Page<ServiceEntity> partnerList(ServiceEntity.ServiceType type,
                                            ServiceEntity.Status status,
                                            String keyword,
                                            Long minPrice,
                                            Long maxPrice,
                                            Pageable pageable) {
        Long pid = currentPartnerId();
        return repo.partnerSearch(pid, type, status, keyword, minPrice, maxPrice, pageable);
    }

    public ServiceEntity partnerGet(String publicId) {
        Long pid = currentPartnerId();
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (!s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền xem dịch vụ này");
        }
        return s;
    }

    @Transactional
    public ServiceEntity partnerCreate(ServiceEntity body, HttpServletRequest http) {
        Long pid = currentPartnerId();
        validateCreate(body);
        body.setPartnerId(pid);
        body.setStatus(ServiceEntity.Status.pending);
        body.setSubmittedAt(LocalDateTime.now());
        if (body.getPublicId() == null) body.setPublicId(UUID.randomUUID().toString());
        normalizeJsonFields(body);
        applyDefaults(body);
        ServiceEntity saved = repo.save(body);
        writeHistory(saved, null, saved.getStatus(), "Tạo mới và chờ duyệt", http);
        auditLog.log("service_create", "service", saved.getPublicId(),
            "Tạo dịch vụ mới: " + saved.getName(), null, http);
        return saved;
    }

    @Transactional
    public ServiceEntity partnerUpdate(String publicId, ServiceEntity body, HttpServletRequest http) {
        Long pid = currentPartnerId();
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (!s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền sửa dịch vụ này");
        }
        ServiceEntity.Status oldStatus = s.getStatus();

        // Capture OLD image URLs trước khi ghi đè để xóa những ảnh bị thay thế trên Cloudinary.
        List<String> oldImages = readImages(s.getImagesJson());

        // Snapshot các field "significant" TRƯỚC khi copy để phát hiện thay đổi.
        // hasSignificantChange() so sánh body mới với bản gốc — phải lấy trước khi merge.
        String prevName = s.getName();
        Long prevPrice = s.getPrice();
        String prevLocation = s.getLocation();
        String prevDescription = s.getDescription();
        ServiceEntity.ServiceType prevType = s.getType();
        String prevFlightNumber = s.getFlightNumber();
        String prevTrainNumber = s.getTrainNumber();
        String prevBusNumber = s.getBusNumber();

        copyUpdatable(s, body);
        normalizeJsonFields(s);

        // Sau khi merge: nếu imagesJson thay đổi → dọn Cloudinary images cũ không còn dùng.
        List<String> newImages = readImages(s.getImagesJson());
        cleanupOrphanCloudinary(oldImages, newImages, "partnerUpdate " + publicId);
        // Nếu sửa thông tin quan trọng khi đang approved → reset về pending để admin duyệt lại
        boolean imagesChanged = body.getImagesJson() != null && !body.getImagesJson().equals(asJson(oldImages));
        if (oldStatus == ServiceEntity.Status.rejected) {
            s.setStatus(ServiceEntity.Status.pending);
            s.setRejectReason(null);
            s.setSubmittedAt(LocalDateTime.now());
            s.setApprovedAt(null);
            s.setApprovedBy(null);
            writeHistory(s, oldStatus, s.getStatus(),
                "Chỉnh sửa sau khi bị từ chối — chờ duyệt lại", http);
        } else if (oldStatus == ServiceEntity.Status.active && hasSignificantChange(body, prevName, prevPrice, prevLocation, prevDescription, prevType, prevFlightNumber, prevTrainNumber, prevBusNumber, imagesChanged)) {
            s.setStatus(ServiceEntity.Status.pending);
            s.setSubmittedAt(LocalDateTime.now());
            s.setApprovedAt(null);
            s.setApprovedBy(null);
            writeHistory(s, oldStatus, s.getStatus(),
                "Chỉnh sửa sau khi đã duyệt — chờ duyệt lại", http);
        } else {
            writeHistory(s, oldStatus, s.getStatus(), "Cập nhật dịch vụ", http);
        }
        return repo.save(s);
    }

    @Transactional
    public ServiceEntity partnerSubmit(String publicId, HttpServletRequest http) {
        Long pid = currentPartnerId();
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (!s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền gửi duyệt dịch vụ này");
        }
        ServiceEntity.Status old = s.getStatus();
        // Submit chỉ áp dụng cho draft/rejected
        if (old != ServiceEntity.Status.draft && old != ServiceEntity.Status.rejected) {
            throw ApiException.badRequest("INVALID_STATE",
                "Chỉ có thể gửi duyệt từ trạng thái DRAFT hoặc REJECTED. Hiện tại: " + old);
        }
        s.setStatus(ServiceEntity.Status.pending);
        s.setSubmittedAt(LocalDateTime.now());
        s.setRejectReason(null);
        s.setApprovedAt(null);
        s.setApprovedBy(null);
        ServiceEntity saved = repo.save(s);
        writeHistory(saved, old, saved.getStatus(), "Gửi duyệt lại", http);
        auditLog.log("service_submit", "service", saved.getPublicId(),
            "Gửi duyệt lại dịch vụ: " + saved.getName(), null, http);
        return saved;
    }

    @Transactional
    public void partnerDelete(String publicId, HttpServletRequest http) {
        Long pid = currentPartnerId();
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (!s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền xóa dịch vụ này");
        }
        String name = s.getName();
        // Dọn ảnh Cloudinary trước khi xóa DB để tránh orphan.
        List<String> images = readImages(s.getImagesJson());
        repo.delete(s);
        cleanupOrphanCloudinary(images, List.of(), "partnerDelete " + publicId);
        auditLog.log("service_delete", "service", publicId,
            "Xóa dịch vụ: " + name, null, http);
    }

    /** Partner tự ẩn dịch vụ đã duyệt của mình (active → inactive). */
    @Transactional
    public ServiceEntity partnerHide(String publicId, HttpServletRequest http) {
        Long pid = currentPartnerId();
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (!s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền ẩn dịch vụ này");
        }
        if (s.getStatus() != ServiceEntity.Status.active) {
            throw ApiException.badRequest("INVALID_STATE",
                "Chỉ có thể ẩn dịch vụ đang hoạt động. Hiện tại: " + s.getStatus());
        }
        ServiceEntity.Status oldStatus = s.getStatus();
        s.setStatus(ServiceEntity.Status.inactive);
        ServiceEntity saved = repo.save(s);
        writeHistory(saved, oldStatus, saved.getStatus(), "Đối tác ẩn dịch vụ", http);
        auditLog.log("service_hide_partner", "service", saved.getPublicId(),
            "Đối tác ẩn dịch vụ: " + saved.getName(), null, http);
        return saved;
    }

    /** Partner mở lại dịch vụ đã ẩn của mình (inactive → active). */
    @Transactional
    public ServiceEntity partnerUnhide(String publicId, HttpServletRequest http) {
        Long pid = currentPartnerId();
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (!s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền mở lại dịch vụ này");
        }
        if (s.getStatus() != ServiceEntity.Status.inactive) {
            throw ApiException.badRequest("INVALID_STATE",
                "Chỉ có thể mở lại dịch vụ đang tạm ẩn. Hiện tại: " + s.getStatus());
        }
        ServiceEntity.Status oldStatus = s.getStatus();
        s.setStatus(ServiceEntity.Status.active);
        ServiceEntity saved = repo.save(s);
        writeHistory(saved, oldStatus, saved.getStatus(), "Đối tác mở lại dịch vụ", http);
        auditLog.log("service_unhide_partner", "service", saved.getPublicId(),
            "Đối tác mở lại dịch vụ: " + saved.getName(), null, http);
        return saved;
    }

    /** Partner xem lịch sử thay đổi trạng thái dịch vụ của mình. */
    public List<ServiceStatusHistory> partnerHistory(String publicId) {
        Long pid = currentPartnerId();
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (s.getPartnerId() == null || !s.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền xem dịch vụ này");
        }
        return getHistory(publicId);
    }

    // ==================== Admin ====================

    public Page<ServiceEntity> adminList(ServiceEntity.ServiceType type,
                                         ServiceEntity.Status status,
                                         Long partnerId,
                                         String keyword,
                                         Long destinationId,
                                         String location,
                                         Long minPrice,
                                         Long maxPrice,
                                         LocalDateTime createdFrom,
                                         LocalDateTime createdTo,
                                         Pageable pageable) {
        return repo.adminSearch(type, status, partnerId, keyword, destinationId,
            location, minPrice, maxPrice, createdFrom, createdTo, pageable);
    }

    public java.util.List<ServiceEntity> adminPendingList() {
        return repo.findAllByStatus(ServiceEntity.Status.pending, org.springframework.data.domain.Pageable.unpaged())
            .getContent();
    }

    @Transactional
    public ServiceEntity adminUpdate(String publicId, ServiceEntity body, HttpServletRequest http) {
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        ServiceEntity.Status oldStatus = s.getStatus();

        // Capture OLD image URLs để dọn Cloudinary nếu admin thay ảnh.
        List<String> oldImages = readImages(s.getImagesJson());

        copyUpdatable(s, body);
        normalizeJsonFields(s);

        List<String> newImages = readImages(s.getImagesJson());
        cleanupOrphanCloudinary(oldImages, newImages, "adminUpdate " + publicId);

        ServiceEntity saved = repo.save(s);
        writeHistory(saved, oldStatus, saved.getStatus(), "Admin cập nhật", http);
        auditLog.log("service_admin_update", "service", saved.getPublicId(),
            "Admin cập nhật dịch vụ: " + saved.getName(), null, http);
        return saved;
    }

    /**
     * Admin tạo dịch vụ trực tiếp (status=active) — thường dùng để seed dữ liệu mẫu
     * cho transport (flight/train/bus) khi chưa có partner nào đăng ký loại này.
     * Validate giống partnerCreate + set partnerId từ partner đầu tiên (nếu body không truyền).
     */
    @Transactional
    public ServiceEntity adminCreate(ServiceEntity body, HttpServletRequest http) {
        validateCreate(body);
        if (body.getPartnerId() == null) {
            // Lấy partner đầu tiên (đã approved) để gán làm chủ sở hữu — cần thiết vì
            // bảng services có FK NOT NULL tới partners.id.
            Partner firstPartner = partnerRepo.findAll().stream()
                .filter(p -> p.getApprovedAt() != null
                    || "approved".equalsIgnoreCase(String.valueOf(p.getStatus())))
                .findFirst()
                .orElseGet(() -> partnerRepo.findAll().stream().findFirst().orElse(null));
            if (firstPartner == null) {
                throw ApiException.badRequest("NO_PARTNER",
                    "Chưa có đối tác nào trong hệ thống. Vui lòng tạo partner trước.");
            }
            body.setPartnerId(firstPartner.getId());
        }
        body.setStatus(ServiceEntity.Status.active);
        body.setApprovedAt(LocalDateTime.now());
        body.setApprovedBy(CurrentUser.id());
        if (body.getSubmittedAt() == null) body.setSubmittedAt(LocalDateTime.now());
        if (body.getPublicId() == null) body.setPublicId(UUID.randomUUID().toString());
        normalizeJsonFields(body);
        applyDefaults(body);
        ServiceEntity saved = repo.save(body);
        writeHistory(saved, null, saved.getStatus(), "Admin tạo dịch vụ (seed)", http);
        auditLog.log("service_admin_create", "service", saved.getPublicId(),
            "Admin tạo dịch vụ: " + saved.getName(), null, http);
        return saved;
    }

    @Transactional
    public ServiceEntity adminApprove(String publicId, HttpServletRequest http) {
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        ServiceEntity.Status oldStatus = s.getStatus();
        s.setStatus(ServiceEntity.Status.active);
        s.setApprovedAt(LocalDateTime.now());
        s.setApprovedBy(CurrentUser.id());
        s.setRejectReason(null);
        ServiceEntity saved = repo.save(s);
        writeHistory(saved, oldStatus, saved.getStatus(), "Duyệt dịch vụ", http);
        auditLog.log("service_approve", "service", saved.getPublicId(),
            "Duyệt dịch vụ: " + saved.getName(), null, http);
        return saved;
    }

    @Transactional
    public ServiceEntity adminReject(String publicId, String reason, HttpServletRequest http) {
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("REASON_REQUIRED", "Vui lòng nhập lý do từ chối");
        }
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        ServiceEntity.Status oldStatus = s.getStatus();
        s.setStatus(ServiceEntity.Status.rejected);
        s.setRejectReason(reason.trim());
        s.setApprovedAt(LocalDateTime.now());
        s.setApprovedBy(CurrentUser.id());
        ServiceEntity saved = repo.save(s);
        writeHistory(saved, oldStatus, saved.getStatus(), "Từ chối: " + reason, http);
        auditLog.log("service_reject", "service", saved.getPublicId(),
            "Từ chối dịch vụ: " + reason, null, http);
        return saved;
    }

    /** Ẩn dịch vụ (status → inactive). Dùng khi admin muốn tạm ẩn 1 dịch vụ đã duyệt. */
    @Transactional
    public ServiceEntity adminHide(String publicId, HttpServletRequest http) {
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        ServiceEntity.Status oldStatus = s.getStatus();
        s.setStatus(ServiceEntity.Status.inactive);
        ServiceEntity saved = repo.save(s);
        writeHistory(saved, oldStatus, saved.getStatus(), "Ẩn dịch vụ", http);
        auditLog.log("service_hide", "service", saved.getPublicId(),
            "Ẩn dịch vụ: " + saved.getName(), null, http);
        return saved;
    }

    /** Mở lại dịch vụ (inactive → active). */
    @Transactional
    public ServiceEntity adminUnhide(String publicId, HttpServletRequest http) {
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        ServiceEntity.Status oldStatus = s.getStatus();
        s.setStatus(ServiceEntity.Status.active);
        s.setApprovedAt(LocalDateTime.now());
        s.setApprovedBy(CurrentUser.id());
        ServiceEntity saved = repo.save(s);
        writeHistory(saved, oldStatus, saved.getStatus(), "Mở lại dịch vụ", http);
        auditLog.log("service_unhide", "service", saved.getPublicId(),
            "Mở lại dịch vụ: " + saved.getName(), null, http);
        return saved;
    }

    /** Toggle featured (true/false) — endpoint tiện cho admin. */
    @Transactional
    public ServiceEntity adminToggleFeatured(String publicId, HttpServletRequest http) {
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        s.setFeatured(!Boolean.TRUE.equals(s.getFeatured()));
        ServiceEntity saved = repo.save(s);
        auditLog.log("service_featured_toggle", "service", saved.getPublicId(),
            "Toggle featured = " + saved.getFeatured(), null, http);
        return saved;
    }

    @Transactional
    public void adminDelete(String publicId, HttpServletRequest http) {
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        String name = s.getName();
        // Dọn Cloudinary images trước khi xóa DB
        List<String> images = readImages(s.getImagesJson());
        repo.delete(s);
        cleanupOrphanCloudinary(images, List.of(), "adminDelete " + publicId);
        auditLog.log("service_admin_delete", "service", publicId,
            "Admin xóa dịch vụ: " + name, null, http);
    }

    public java.util.List<ServiceStatusHistory> getHistory(String publicId) {
        ServiceEntity s = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        return historyRepo.findAllByServiceIdOrderByCreatedAtDesc(s.getId());
    }

    // ==================== helpers ====================

    private Long currentPartnerId() {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        Partner p = partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"));
        return p.getId();
    }

    private void validateCreate(ServiceEntity body) {
        if (body.getName() == null || body.getName().isBlank()) {
            throw ApiException.badRequest("VALIDATION", "Tên dịch vụ là bắt buộc");
        }
        if (body.getType() == null) {
            throw ApiException.badRequest("VALIDATION", "Loại dịch vụ là bắt buộc");
        }
        if (body.getPrice() == null || body.getPrice() <= 0) {
            throw ApiException.badRequest("VALIDATION", "Giá phải lớn hơn 0");
        }
        if (body.getLocation() == null || body.getLocation().isBlank()) {
            throw ApiException.badRequest("VALIDATION", "Địa điểm là bắt buộc");
        }
    }

    private void normalizeJsonFields(ServiceEntity body) {
        if (body.getImagesJson()     != null) body.setImagesJson(asJson(body.getImagesJson()));
        if (body.getAmenitiesJson()  != null) body.setAmenitiesJson(asJson(body.getAmenitiesJson()));
        if (body.getIncludesJson()   != null) body.setIncludesJson(asJson(body.getIncludesJson()));
        if (body.getTagsJson()       != null) body.setTagsJson(asJson(body.getTagsJson()));
    }

    private void applyDefaults(ServiceEntity body) {
        if (body.getFeatured() == null)         body.setFeatured(false);
        if (body.getRating() == null)           body.setRating(java.math.BigDecimal.ZERO);
        if (body.getReviewCount() == null)      body.setReviewCount(0);
        if (body.getDiscountPercent() == null)  body.setDiscountPercent(0);
    }

    /**
     * Kiểm tra xem partner có thay đổi field quan trọng không
     * (name, price, location, description, type, images, transportation fields).
     * Nếu có → reset về pending.
     *
     * So sánh body mới với các snapshot prev* (lưu trước khi copyUpdatable merge vào entity).
     *
     * @param imagesChanged đã so sánh ngoài (oldImages vs newImages).
     */
    private boolean hasSignificantChange(ServiceEntity body,
                                         String prevName, Long prevPrice,
                                         String prevLocation, String prevDescription,
                                         ServiceEntity.ServiceType prevType,
                                         String prevFlightNumber, String prevTrainNumber,
                                         String prevBusNumber, boolean imagesChanged) {
        if (body.getName() != null && !body.getName().equals(prevName)) return true;
        if (body.getPrice() != null && !body.getPrice().equals(prevPrice)) return true;
        if (body.getLocation() != null && !body.getLocation().equals(prevLocation)) return true;
        if (body.getType() != null && body.getType() != prevType) return true;
        if (body.getDescription() != null && !body.getDescription().equals(prevDescription)) return true;
        if (imagesChanged) return true;
        if (body.getFlightNumber() != null && !body.getFlightNumber().equals(prevFlightNumber)) return true;
        if (body.getTrainNumber() != null && !body.getTrainNumber().equals(prevTrainNumber)) return true;
        if (body.getBusNumber() != null && !body.getBusNumber().equals(prevBusNumber)) return true;
        return false;
    }

    private void writeHistory(ServiceEntity s, ServiceEntity.Status oldStatus,
                              ServiceEntity.Status newStatus, String reason,
                              HttpServletRequest http) {
        try {
            ServiceStatusHistory h = new ServiceStatusHistory();
            h.setServiceId(s.getId());
            h.setOldStatus(oldStatus);
            h.setNewStatus(newStatus);
            h.setChangedBy(CurrentUser.id());
            h.setChangedByRole(CurrentUser.role());
            h.setChangedByName(resolveUserName(CurrentUser.id()));
            h.setReason(reason);
            historyRepo.save(h);
        } catch (Exception ex) {
            // history là best-effort, không block flow chính
            log.warn("writeHistory failed for service {}: {}", s.getPublicId(), ex.getMessage());
        }
    }

    private void copyUpdatable(ServiceEntity s, ServiceEntity body) {
        if (body.getName() != null) s.setName(body.getName());
        if (body.getType() != null) s.setType(body.getType());
        if (body.getLocation() != null) s.setLocation(body.getLocation());
        if (body.getLatitude() != null) s.setLatitude(body.getLatitude());
        if (body.getLongitude() != null) s.setLongitude(body.getLongitude());
        if (body.getDescription() != null) s.setDescription(body.getDescription());
        if (body.getShortDescription() != null) s.setShortDescription(body.getShortDescription());
        if (body.getPrice() != null) s.setPrice(body.getPrice());
        if (body.getOriginalPrice() != null) s.setOriginalPrice(body.getOriginalPrice());
        if (body.getDiscountPercent() != null) s.setDiscountPercent(body.getDiscountPercent());
        if (body.getDuration() != null) s.setDuration(body.getDuration());
        if (body.getMaxGuests() != null) s.setMaxGuests(body.getMaxGuests());
        if (body.getPickupInfo() != null) s.setPickupInfo(body.getPickupInfo());
        if (body.getCancellationPolicy() != null) s.setCancellationPolicy(body.getCancellationPolicy());
        if (body.getImagesJson() != null) s.setImagesJson(asJson(body.getImagesJson()));
        if (body.getAmenitiesJson() != null) s.setAmenitiesJson(asJson(body.getAmenitiesJson()));
        if (body.getIncludesJson() != null) s.setIncludesJson(asJson(body.getIncludesJson()));
        if (body.getTagsJson() != null) s.setTagsJson(asJson(body.getTagsJson()));
        if (body.getCategoryExtra() != null) s.setCategoryExtra(body.getCategoryExtra());
        if (body.getOriginCity() != null) s.setOriginCity(body.getOriginCity());
        if (body.getDestinationCity() != null) s.setDestinationCity(body.getDestinationCity());
        if (body.getAirline() != null) s.setAirline(body.getAirline());
        if (body.getOperator() != null) s.setOperator(body.getOperator());
        if (body.getFlightNumber() != null) s.setFlightNumber(body.getFlightNumber());
        if (body.getTrainNumber() != null) s.setTrainNumber(body.getTrainNumber());
        if (body.getBusNumber() != null) s.setBusNumber(body.getBusNumber());
        if (body.getAircraft() != null) s.setAircraft(body.getAircraft());
        if (body.getCabinClass() != null) s.setCabinClass(body.getCabinClass());
        if (body.getBusType() != null) s.setBusType(body.getBusType());
        if (body.getSeatsAvailable() != null) s.setSeatsAvailable(body.getSeatsAvailable());
        if (body.getBaggage() != null) s.setBaggage(body.getBaggage());
        if (body.getOriginStation() != null) s.setOriginStation(body.getOriginStation());
        if (body.getDestinationStation() != null) s.setDestinationStation(body.getDestinationStation());
        if (body.getDepartureTime() != null) s.setDepartureTime(body.getDepartureTime());
        if (body.getArrivalTime() != null) s.setArrivalTime(body.getArrivalTime());
        if (body.getFeatured() != null) s.setFeatured(body.getFeatured());
        if (body.getDestinationId() != null) s.setDestinationId(body.getDestinationId());
    }

    private String asJson(Object v) {
        rejectBase64Anywhere(v);
        try {
            if (v instanceof String s) {
                try { json.readTree(s); return s; }
                catch (Exception ex) { return json.writeValueAsString(s); }
            }
            return json.writeValueAsString(v);
        } catch (JsonProcessingException e) {
            throw ApiException.badRequest("INVALID_JSON", "Dữ liệu JSON không hợp lệ");
        }
    }

    /**
     * Duyệt mọi phần tử chuỗi trong cấu trúc JSON (String/List) và từ chối nếu bắt đầu bằng "data:".
     * Mục đích: bắt buộc FE phải upload ảnh qua /api/files/upload trước khi lưu.
     */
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

    /**
     * Đọc danh sách image URLs từ cột JSON. Trả về list rỗng nếu null/invalid.
     */
    private List<String> readImages(String imagesJson) {
        if (imagesJson == null || imagesJson.isBlank()) return List.of();
        try {
            String[] arr = json.readValue(imagesJson, String[].class);
            return arr == null ? List.of() : List.of(arr);
        } catch (Exception e) {
            log.warn("readImages parse failed: {}", e.getMessage());
            return List.of();
        }
    }

    /**
     * So sánh 2 list ảnh, gọi FileStorageService.delete() cho mọi URL có trong oldImages
     * nhưng KHÔNG còn trong newImages. Best-effort: lỗi xóa 1 ảnh không block flow chính.
     *
     * Khi delete service (newImages = empty) → xóa toàn bộ ảnh Cloudinary cũ.
     *
     * @param oldImages  danh sách URL trước khi update
     * @param newImages  danh sách URL sau khi update
     * @param context    log tag để debug (vd: "partnerUpdate <publicId>")
     */
    private void cleanupOrphanCloudinary(List<String> oldImages, List<String> newImages, String context) {
        if (oldImages == null || oldImages.isEmpty()) return;
        if (fileStorage == null) {
            log.warn("[{}] FileStorageService chưa inject, skip Cloudinary cleanup", context);
            return;
        }
        Set<String> keep = newImages == null ? Set.of() : new HashSet<>(newImages);
        for (String url : oldImages) {
            if (url == null || url.isBlank()) continue;
            if (!keep.contains(url)) {
                try {
                    fileStorage.delete(url);
                    log.info("[{}] Deleted orphan Cloudinary image: {}", context, url);
                } catch (Exception e) {
                    log.warn("[{}] Failed to delete Cloudinary image {}: {}",
                        context, url, e.getMessage());
                }
            }
        }
    }

    /** Lấy tên hiển thị của user — fallback về role nếu không tìm thấy. */
    private String resolveUserName(Long userId) {
        if (userId == null) return null;
        try {
            return userRepo.findById(userId).map(u -> u.getFullName()).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }
}
