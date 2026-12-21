package com.vintravel.modules.reviews;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.reviews.dto.ReviewDTO;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository repo;
    private final ServiceRepository serviceRepo;
    private final OrderRepository orderRepo;
    private final PartnerRepository partnerRepo;
    private final UserRepository userRepo;

    // ==================== Public ====================

    public List<ReviewDTO> byService(String servicePublicId) {
        ServiceEntity svc = serviceRepo.findByPublicId(servicePublicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        return repo.findAllByServiceIdAndStatus(svc.getId(), ReviewEntity.Status.approved)
            .stream()
            .map(this::toDto)
            .collect(Collectors.toList());
    }

    public List<ReviewDTO> myReviews() {
        Long uid = CurrentUser.id();
        if (uid == null) {
            throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        }
        return repo.findAllByUserId(uid).stream()
            .map(this::toDto)
            .collect(Collectors.toList());
    }

    public Optional<ReviewDTO> findByOrderPublicId(String orderPublicId) {
        OrderEntity order = orderRepo.findByPublicId(orderPublicId).orElse(null);
        if (order == null) {
            return Optional.empty();
        }
        return repo.findAllByUserId(order.getUserId()).stream()
            .filter(r -> order.getId().equals(r.getOrderId()))
            .findFirst()
            .map(this::toDto);
    }

    // ==================== User ====================

    @Transactional
    public ReviewDTO create(CreateReviewRequest req) {
        Long uid = CurrentUser.id();
        if (uid == null) {
            throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        }
        ServiceEntity svc = serviceRepo.findByPublicId(req.servicePublicId())
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        ReviewEntity r = new ReviewEntity();
        r.setPublicId(UUID.randomUUID().toString());
        r.setServiceId(svc.getId());
        r.setUserId(uid);
        // orderPublicId optional — nếu truyền sẽ link vào order
        if (req.orderPublicId() != null && !req.orderPublicId().isBlank()) {
            OrderEntity order = orderRepo.findByPublicId(req.orderPublicId())
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn đặt"));
            if (!order.getUserId().equals(uid)) {
                throw ApiException.forbidden("FORBIDDEN", "Bạn không sở hữu đơn đặt này");
            }
            r.setOrderId(order.getId());
        } else {
            r.setOrderId(null);
        }
        r.setRating(req.rating());
        r.setComment(req.comment());
        r.setStatus(ReviewEntity.Status.approved);
        ReviewEntity saved = repo.save(r);
        recalculateServiceRating(svc);
        return toDto(saved);
    }

    @Transactional
    public ReviewDTO userUpdate(String publicId, UpdateReviewRequest body) {
        Long uid = CurrentUser.id();
        if (uid == null) {
            throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        }
        ReviewEntity r = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("REVIEW_NOT_FOUND", "Không tìm thấy đánh giá"));
        if (!r.getUserId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền chỉnh sửa đánh giá này");
        }
        if (body.rating() != null) r.setRating(body.rating());
        if (body.comment() != null) r.setComment(body.comment());
        ReviewEntity saved = repo.save(r);
        serviceRepo.findById(r.getServiceId()).ifPresent(this::recalculateServiceRating);
        return toDto(saved);
    }

    @Transactional
    public void userDelete(String publicId) {
        Long uid = CurrentUser.id();
        if (uid == null) {
            throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        }
        ReviewEntity r = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("REVIEW_NOT_FOUND", "Không tìm thấy đánh giá"));
        if (!r.getUserId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền xoá đánh giá này");
        }
        Long serviceId = r.getServiceId();
        repo.delete(r);
        serviceRepo.findById(serviceId).ifPresent(this::recalculateServiceRating);
    }

    // ==================== Admin ====================

    public List<ReviewDTO> adminList() {
        return repo.findAll().stream()
            .map(this::toDto)
            .collect(Collectors.toList());
    }

    @Transactional
    public ReviewDTO adminSetStatus(String publicId, ReviewEntity.Status status) {
        ReviewEntity r = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("REVIEW_NOT_FOUND", "Không tìm thấy đánh giá"));
        r.setStatus(status);
        ReviewEntity saved = repo.save(r);
        serviceRepo.findById(r.getServiceId()).ifPresent(this::recalculateServiceRating);
        return toDto(saved);
    }

    @Transactional
    public void adminDelete(String publicId) {
        ReviewEntity r = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("REVIEW_NOT_FOUND", "Không tìm thấy đánh giá"));
        Long serviceId = r.getServiceId();
        repo.delete(r);
        serviceRepo.findById(serviceId).ifPresent(this::recalculateServiceRating);
    }

    // ==================== Partner ====================

    public List<ReviewDTO> partnerList() {
        Long pid = currentPartnerId();
        List<ServiceEntity> services = serviceRepo.findAllByPartnerId(pid);
        if (services.isEmpty()) return List.of();
        return services.stream()
            .flatMap(s -> repo.findAllByServiceIdAndStatusIn(s.getId(),
                    List.of(ReviewEntity.Status.approved, ReviewEntity.Status.hidden)).stream())
            .map(this::toDto)
            .collect(Collectors.toList());
    }

    @Transactional
    public ReviewDTO partnerReply(String publicId, String replyText) {
        Long pid = currentPartnerId();
        ReviewEntity r = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("REVIEW_NOT_FOUND", "Không tìm thấy đánh giá"));
        if (!isOwnedByPartner(r.getServiceId(), pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        r.setPartnerReplyText(replyText);
        r.setPartnerRepliedAt(LocalDateTime.now());
        return toDto(repo.save(r));
    }

    @Transactional
    public ReviewDTO partnerDeleteReply(String publicId) {
        Long pid = currentPartnerId();
        ReviewEntity r = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("REVIEW_NOT_FOUND", "Không tìm thấy đánh giá"));
        if (!isOwnedByPartner(r.getServiceId(), pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        r.setPartnerReplyText(null);
        r.setPartnerRepliedAt(null);
        return toDto(repo.save(r));
    }

    // ==================== helpers ====================

    /**
     * Map ReviewEntity → ReviewDTO, đồng thời fetch userName/avatar, serviceName/type
     * để FE hiển thị trực tiếp mà không cần gọi thêm API.
     */
    private ReviewDTO toDto(ReviewEntity r) {
        ReviewDTO base = ReviewDTO.from(r);
        String userName = null;
        String userAvatar = null;
        if (r.getUserId() != null) {
            User u = userRepo.findById(r.getUserId()).orElse(null);
            if (u != null) {
                userName = u.getFullName();
                userAvatar = u.getAvatarUrl();
            }
        }
        base = base.withUser(userName, userAvatar);
        ServiceEntity svc = serviceRepo.findById(r.getServiceId()).orElse(null);
        if (svc != null) {
            // Lấy ảnh đầu tiên trong imagesJson (nếu có) làm thumbnail
            String serviceImage = null;
            List<String> imgs = ReviewDTO.parseImages(svc.getImagesJson());
            if (!imgs.isEmpty()) {
                serviceImage = imgs.get(0);
            }
            base = base.withService(svc.getName(),
                svc.getType() != null ? svc.getType().name() : null,
                svc.getPublicId(),
                serviceImage);
        }
        // base is reassigned above, so it is not effectively final and cannot be
        // captured directly in the lambda. Use AtomicReference so we can swap in
        // a new immutable DTO returned by withOrder(...) without mutating the old one.
        AtomicReference<ReviewDTO> ref = new AtomicReference<>(base);
        if (r.getOrderId() != null) {
            orderRepo.findById(r.getOrderId())
                .ifPresent(o -> ref.set(ref.get().withOrder(o.getPublicId())));
        }
        return ref.get();
    }

    private void recalculateServiceRating(ServiceEntity svc) {
        List<ReviewEntity> all = repo.findAllByServiceIdAndStatus(svc.getId(), ReviewEntity.Status.approved);
        if (all.isEmpty()) {
            svc.setRating(BigDecimal.ZERO);
            svc.setReviewCount(0);
        } else {
            double avg = all.stream().mapToInt(rv -> rv.getRating().intValue()).average().orElse(0);
            svc.setRating(BigDecimal.valueOf(avg).setScale(1, RoundingMode.HALF_UP));
            svc.setReviewCount(all.size());
        }
        serviceRepo.save(svc);
    }

    private Long currentPartnerId() {
        Long uid = CurrentUser.id();
        return partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"))
            .getId();
    }

    private boolean isOwnedByPartner(Long serviceId, Long pid) {
        return serviceRepo.findById(serviceId)
            .map(s -> s.getPartnerId().equals(pid))
            .orElse(false);
    }

    public record CreateReviewRequest(
        String servicePublicId,
        String orderPublicId,
        Byte rating,
        String comment
    ) {}

    public record UpdateReviewRequest(
        Byte rating,
        String comment
    ) {}
}