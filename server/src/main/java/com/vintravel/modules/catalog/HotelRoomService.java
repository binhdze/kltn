package com.vintravel.modules.catalog;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class HotelRoomService {

    private final HotelRoomRepository repo;
    private final ServiceRepository serviceRepo;
    private final PartnerRepository partnerRepo;

    public List<HotelRoom> listByService(Long serviceId) {
        return repo.findAllByServiceId(serviceId);
    }

    /**
     * Partner-side list: serviceId có thể là numeric id HOẶC publicId (UUID).
     * Đỡ phải ép FE giữ numeric id khi gọi.
     */
    public List<HotelRoom> listByPartnerService(String serviceIdOrPublicId) {
        ServiceEntity svc = resolveService(serviceIdOrPublicId);
        return repo.findAllByServiceId(svc.getId());
    }

    public List<HotelRoom> listByServicePublic(String servicePublicId) {
        ServiceEntity svc = resolveService(servicePublicId);
        return repo.findAllByServiceId(svc.getId());
    }

    @Transactional
    public HotelRoom create(String serviceIdOrPublicId, HotelRoom room) {
        Long pid = currentPartnerId();
        ServiceEntity svc = resolveService(serviceIdOrPublicId);
        if (!svc.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        if (svc.getType() != ServiceEntity.ServiceType.hotel) {
            throw ApiException.badRequest("NOT_HOTEL", "Chỉ áp dụng cho khách sạn");
        }
        // Từ chối base64 inline
        for (java.util.List<String> arr : new java.util.List[]{room.getImages(), room.getAmenities()}) {
            if (arr != null) {
                for (String s : arr) {
                    if (s != null && s.startsWith("data:")) {
                        throw ApiException.badRequest("BASE64_NOT_ALLOWED",
                            "Vui lòng upload ảnh qua /api/files/upload/rooms rồi gửi URL Cloudinary");
                    }
                }
            }
        }
        room.setServiceId(svc.getId());
        return repo.save(room);
    }

    @Transactional
    public HotelRoom update(Long roomId, HotelRoom body) {
        Long pid = currentPartnerId();
        HotelRoom r = repo.findByIdForUpdate(roomId)
            .orElseThrow(() -> ApiException.notFound("ROOM_NOT_FOUND", "Không tìm thấy phòng"));
        ServiceEntity svc = serviceRepo.findById(r.getServiceId())
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (!svc.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        if (body.getRoomType() != null) r.setRoomType(body.getRoomType());
        if (body.getBedType() != null) r.setBedType(body.getBedType());
        if (body.getBeds() != null) r.setBeds(body.getBeds());
        if (body.getMaxGuests() != null) r.setMaxGuests(body.getMaxGuests());
        if (body.getPrice() != null) r.setPrice(body.getPrice());
        if (body.getAvailable() != null) r.setAvailable(body.getAvailable());
        if (body.getSizeM2() != null) r.setSizeM2(body.getSizeM2());
        if (body.getImages() != null && !body.getImages().isEmpty()) r.setImages(body.getImages());
        if (body.getAmenities() != null) r.setAmenities(body.getAmenities());
        return repo.save(r);
    }

    @Transactional
    public void delete(Long roomId) {
        Long pid = currentPartnerId();
        HotelRoom r = repo.findById(roomId)
            .orElseThrow(() -> ApiException.notFound("ROOM_NOT_FOUND", "Không tìm thấy phòng"));
        ServiceEntity svc = serviceRepo.findById(r.getServiceId())
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (!svc.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        repo.delete(r);
    }

    private Long currentPartnerId() {
        Long uid = CurrentUser.id();
        Partner p = partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"));
        return p.getId();
    }

    /** Tìm service theo publicId (UUID) hoặc numeric id. */
    private ServiceEntity resolveService(String idOrPublicId) {
        // Thử numeric trước (cheap)
        try {
            Long id = Long.parseLong(idOrPublicId);
            return serviceRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        } catch (NumberFormatException ignore) {
            // Fallback: tìm theo publicId
            return serviceRepo.findByPublicId(idOrPublicId)
                .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        }
    }
}
