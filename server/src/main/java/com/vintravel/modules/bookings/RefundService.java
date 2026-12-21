package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.audit.AuditLogEntity;
import com.vintravel.modules.audit.AuditLogRepository;
import com.vintravel.modules.bookings.dto.RefundDTO;
import com.vintravel.modules.payouts.WalletService;
import com.vintravel.modules.notifications.NotificationEntity;
import com.vintravel.modules.notifications.NotificationService;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class RefundService {

    private final RefundRepository repo;
    private final OrderRepository orderRepo;
    private final UserRepository userRepo;
    private final AuditLogRepository auditRepo;
    private final WalletService walletService;
    private final NotificationService notificationService;
    private final PartnerRepository partnerRepo;

    // ==================== User ====================

    @Transactional
    public RefundEntity request(CreateRefundRequest req) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        OrderEntity o = orderRepo.findByPublicId(req.orderPublicId())
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        boolean admin = CurrentUser.isAdmin();
        if (!admin && !o.getUserId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        if (o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) {
            throw ApiException.badRequest("ORDER_NOT_PAID", "Chỉ có thể yêu cầu hoàn tiền cho đơn đã thanh toán");
        }
        if (!admin && o.getStatus() == OrderEntity.Status.completed) {
            throw ApiException.badRequest("SERVICE_ALREADY_USED", "Dịch vụ đã hoàn thành, vui lòng liên hệ hỗ trợ nếu có khiếu nại");
        }
        String reason = req.reason() == null ? "" : req.reason().trim();
        if (reason.length() < 5 || reason.length() > 1000) {
            throw ApiException.badRequest("INVALID_REASON", "Lý do hoàn tiền phải từ 5 đến 1000 ký tự");
        }
        ensureNoActiveRefund(o.getId());
        long amount = admin && req.amount() != null ? req.amount() : o.getTotalPrice();
        if (amount <= 0 || amount > o.getTotalPrice()) {
            throw ApiException.badRequest("INVALID_REFUND_AMOUNT", "Số tiền hoàn phải lớn hơn 0 và không vượt quá giá trị đơn");
        }
        return createPending(o, o.getUserId(), amount, reason);
    }

    @Transactional
    public RefundEntity requestForPaidCancellation(OrderEntity order, String reason) {
        if (order.getPaymentStatus() != OrderEntity.PaymentStatus.paid) return null;
        ensureNoActiveRefund(order.getId());
        String safeReason = reason == null || reason.isBlank()
            ? "Khách hàng hủy đặt chỗ đã thanh toán"
            : "Khách hàng hủy đặt chỗ: " + reason.trim();
        return createPending(order, order.getUserId(), order.getTotalPrice(), safeReason);
    }

    private RefundEntity createPending(OrderEntity order, Long userId, Long amount, String reason) {
        RefundEntity r = new RefundEntity();
        r.setPublicId(UUID.randomUUID().toString());
        r.setOrderId(order.getId());
        r.setUserId(userId);
        r.setAmount(amount);
        r.setReason(reason);
        r.setStatus(RefundEntity.Status.pending);
        RefundEntity saved = repo.save(r);
        notificationService.create(userId, NotificationEntity.RecipientRole.user,
            "refund_requested", "Đã tiếp nhận yêu cầu hoàn tiền",
            "Yêu cầu hoàn tiền cho đơn " + order.getOrderCode() + " đang chờ xử lý.",
            "/orders/" + order.getPublicId());
        return saved;
    }

    private void ensureNoActiveRefund(Long orderId) {
        if (repo.existsByOrderIdAndStatusIn(orderId, List.of(
                RefundEntity.Status.pending,
                RefundEntity.Status.approved,
                RefundEntity.Status.completed))) {
            throw ApiException.conflict("REFUND_ALREADY_EXISTS", "Đơn hàng đã có yêu cầu hoàn tiền đang xử lý hoặc đã hoàn tất");
        }
    }

    public List<RefundEntity> myRefunds() {
        Long uid = CurrentUser.id();
        return repo.findAllByUserIdOrderByRequestedAtDesc(uid);
    }

    // ==================== Admin ====================

    public List<RefundDTO> adminList() {
        return repo.findAll().stream().map(refund -> {
            RefundDTO dto = RefundDTO.from(refund);
            OrderEntity order = orderRepo.findById(refund.getOrderId()).orElse(null);
            if (order != null) {
                dto = dto.withOrder(order.getPublicId(), order.getOrderCode(), order.getServiceName(),
                    order.getServiceType() != null ? order.getServiceType().name() : null,
                    order.getTotalPrice());
                String partnerName = order.getPartnerId() == null ? null : partnerRepo.findById(order.getPartnerId())
                    .map(p -> p.getCompanyName()).orElse(null);
                dto = dto.withPartner(partnerName);
            }
            User user = userRepo.findById(refund.getUserId()).orElse(null);
            if (user != null) dto = dto.withUser(user.getFullName(), user.getEmail());
            return dto;
        }).toList();
    }

    @Transactional
    public RefundEntity adminUpdate(String publicId, RefundEntity.Status status, String adminNote) {
        RefundEntity r = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("REFUND_NOT_FOUND", "Không tìm thấy yêu cầu"));
        if (r.getStatus() == RefundEntity.Status.completed) {
            throw ApiException.badRequest("REFUND_FINALIZED", "Yêu cầu hoàn tiền đã hoàn tất");
        }
        if (status == RefundEntity.Status.approved && r.getStatus() != RefundEntity.Status.pending) {
            throw ApiException.badRequest("INVALID_REFUND_TRANSITION", "Chỉ yêu cầu đang chờ mới được duyệt");
        }
        if (status == RefundEntity.Status.completed && r.getStatus() != RefundEntity.Status.approved) {
            throw ApiException.badRequest("INVALID_REFUND_TRANSITION", "Phải duyệt yêu cầu trước khi xác nhận hoàn tiền");
        }
        r.setStatus(status);
        r.setAdminNote(adminNote);
        r.setProcessedAt(LocalDateTime.now());
        r.setProcessedBy(CurrentUser.id());

        // Chỉ khi tiền thực sự đã hoàn tất mới cập nhật đơn và sổ cái đối tác.
        if (status == RefundEntity.Status.completed) {
            orderRepo.findById(r.getOrderId()).ifPresent(o -> {
                o.setPaymentStatus(OrderEntity.PaymentStatus.refunded);
                orderRepo.save(o);
                walletService.applyRefund(r, o.getPartnerId());
                notificationService.create(o.getUserId(), NotificationEntity.RecipientRole.user,
                    "refund_completed", "Hoàn tiền đã hoàn tất",
                    "Đơn " + o.getOrderCode() + " đã được xác nhận hoàn tiền.",
                    "/orders/" + o.getPublicId());
            });
        } else if (status == RefundEntity.Status.approved || status == RefundEntity.Status.rejected) {
            orderRepo.findById(r.getOrderId()).ifPresent(o ->
                notificationService.create(o.getUserId(), NotificationEntity.RecipientRole.user,
                    status == RefundEntity.Status.approved ? "refund_approved" : "refund_rejected",
                    status == RefundEntity.Status.approved ? "Yêu cầu hoàn tiền đã được duyệt" : "Yêu cầu hoàn tiền bị từ chối",
                    adminNote == null || adminNote.isBlank() ? "Xem chi tiết đơn hàng để biết thêm thông tin." : adminNote,
                    "/orders/" + o.getPublicId()));
        }

        // Audit log
        AuditLogEntity a = new AuditLogEntity();
        a.setActorId(CurrentUser.id());
        a.setActorName(currentAdminName());
        a.setAction("refund");
        a.setTargetType("refund");
        a.setTargetId(r.getPublicId());
        a.setDetail("Cập nhật refund → " + status + (adminNote != null ? " | " + adminNote : ""));
        auditRepo.save(a);

        return repo.save(r);
    }

    private String currentAdminName() {
        Long uid = CurrentUser.id();
        if (uid == null) return null;
        return userRepo.findById(uid).map(User::getFullName).orElse(null);
    }

    public record CreateRefundRequest(String orderPublicId, Long amount, String reason) {}
}
