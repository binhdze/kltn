package com.vintravel.modules.bookings.dto;

import com.vintravel.modules.bookings.RefundEntity;
import lombok.Builder;

/**
 * DTO Refund chuẩn cho FE.
 * - orderPublicId, orderCode, serviceName, serviceType, partnerName → lấy từ orders JOIN
 * - userName, userEmail → lấy từ users JOIN
 * - originalAmount = order.totalPrice (snapshot tại thời điểm refund)
 */
@Builder
public record RefundDTO(
    Long id,
    String publicId,
    Long orderId,
    String orderPublicId,
    String orderCode,
    Long userId,
    String userName,
    String userEmail,
    String serviceName,
    String serviceType,
    String partnerName,
    Long amount,
    Long originalAmount,      // = order.totalPrice
    String reason,
    String status,
    String adminNote,
    Long processedBy,
    String processedByName,
    java.time.LocalDateTime processedAt,
    java.time.LocalDateTime requestedAt
) {
    public static RefundDTO from(RefundEntity r) {
        return RefundDTO.builder()
            .id(r.getId())
            .publicId(r.getPublicId())
            .orderId(r.getOrderId())
            .userId(r.getUserId())
            .amount(r.getAmount())
            .reason(r.getReason())
            .status(r.getStatus() != null ? r.getStatus().name() : null)
            .adminNote(r.getAdminNote())
            .processedBy(r.getProcessedBy())
            .processedAt(r.getProcessedAt())
            .requestedAt(r.getRequestedAt())
            .build();
    }

    public RefundDTO withOrder(String orderPublicId, String orderCode, String serviceName,
                               String serviceType, Long originalAmount) {
        return RefundDTO.builder()
            .id(this.id).publicId(this.publicId)
            .orderId(this.orderId).orderPublicId(orderPublicId).orderCode(orderCode)
            .userId(this.userId).userName(this.userName).userEmail(this.userEmail)
            .serviceName(serviceName).serviceType(serviceType)
            .partnerName(this.partnerName)
            .amount(this.amount).originalAmount(originalAmount)
            .reason(this.reason).status(this.status).adminNote(this.adminNote)
            .processedBy(this.processedBy).processedByName(this.processedByName)
            .processedAt(this.processedAt).requestedAt(this.requestedAt)
            .build();
    }

    public RefundDTO withUser(String name, String email) {
        return RefundDTO.builder()
            .id(this.id).publicId(this.publicId)
            .orderId(this.orderId).orderPublicId(this.orderPublicId).orderCode(this.orderCode)
            .userId(this.userId).userName(name).userEmail(email)
            .serviceName(this.serviceName).serviceType(this.serviceType)
            .partnerName(this.partnerName)
            .amount(this.amount).originalAmount(this.originalAmount)
            .reason(this.reason).status(this.status).adminNote(this.adminNote)
            .processedBy(this.processedBy).processedByName(this.processedByName)
            .processedAt(this.processedAt).requestedAt(this.requestedAt)
            .build();
    }

    public RefundDTO withPartner(String partnerName) {
        return RefundDTO.builder()
            .id(this.id).publicId(this.publicId)
            .orderId(this.orderId).orderPublicId(this.orderPublicId).orderCode(this.orderCode)
            .userId(this.userId).userName(this.userName).userEmail(this.userEmail)
            .serviceName(this.serviceName).serviceType(this.serviceType)
            .partnerName(partnerName)
            .amount(this.amount).originalAmount(this.originalAmount)
            .reason(this.reason).status(this.status).adminNote(this.adminNote)
            .processedBy(this.processedBy).processedByName(this.processedByName)
            .processedAt(this.processedAt).requestedAt(this.requestedAt)
            .build();
    }
}
