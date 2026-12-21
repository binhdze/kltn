package com.vintravel.modules.bookings.dto;

import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.BookingHold;
import com.fasterxml.jackson.annotation.JsonGetter;
import lombok.Builder;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * DTO Order chuẩn cho FE — bổ sung userName, userEmail, partnerName, serviceType (String),
 * roomType (nếu là hotel), currency.
 */
@Builder
public record OrderDTO(
    Long id,
    String publicId,
    String orderCode,
    Long userId,
    String userName,
    String userEmail,
    String userPhone,
    String userAvatar,

    Long partnerId,
    String partnerName,

    Long serviceId,
    String servicePublicId,
    String serviceName,
    String serviceImage,
    String serviceType,

    Long roomId,
    String roomType,
    String cabinClass,

    Long voucherId,
    String voucherCode,

    String guestName,
    String guestEmail,
    String guestPhone,
    String guestAddress,
    Integer guestsCount,
    Integer adultsCount,
    Integer childrenCount,
    Integer nights,

    LocalDate serviceDate,
    LocalDate checkIn,
    LocalDate checkOut,

    Long unitPrice,
    Integer quantity,
    Long subtotal,
    Long discountAmount,
    Long totalPrice,
    String currency,

    String status,
    String paymentStatus,
    String paymentMethod,

    LocalDateTime paidAt,
    LocalDateTime cancelledAt,
    String cancelReason,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    @JsonGetter("hold_expires_at")
    public java.time.Instant holdExpiresAt() {
        return "pending".equals(status) && ("pending".equals(paymentStatus) || "failed".equals(paymentStatus))
            ? BookingHold.expiresAt(OrderEntity.Status.pending, OrderEntity.PaymentStatus.pending, createdAt) : null;
    }

    public static OrderDTO from(OrderEntity o) {
        return OrderDTO.builder()
            .id(o.getId())
            .publicId(o.getPublicId())
            .orderCode(o.getOrderCode())
            .userId(o.getUserId())
            .guestName(o.getGuestName())
            .guestEmail(o.getGuestEmail())
            .guestPhone(o.getGuestPhone())
            .guestAddress(o.getGuestAddress())
            .guestsCount(o.getGuestsCount())
            .adultsCount(o.getAdultsCount())
            .childrenCount(o.getChildrenCount())
            .nights(o.getNights())
            .partnerId(o.getPartnerId())
            .serviceId(o.getServiceId())
            .serviceName(o.getServiceName())
            .serviceImage(o.getServiceImage())
            .serviceType(o.getServiceType() != null ? o.getServiceType().name() : null)
            .roomId(o.getRoomId())
            .roomType(o.getRoomTypeName())
            .cabinClass(o.getCabinClass())
            .voucherId(o.getVoucherId())
            .serviceDate(o.getServiceDate())
            .checkIn(o.getCheckIn())
            .checkOut(o.getCheckOut())
            .unitPrice(o.getUnitPrice())
            .quantity(o.getQuantity())
            .subtotal(o.getSubtotal())
            .discountAmount(o.getDiscountAmount())
            .totalPrice(o.getTotalPrice())
            .currency("VND")
            .status(o.getStatus() != null ? o.getStatus().name() : null)
            .paymentStatus(o.getPaymentStatus() != null ? o.getPaymentStatus().name() : null)
            .paymentMethod(o.getPaymentMethod())
            .paidAt(o.getPaidAt())
            .cancelledAt(o.getCancelledAt())
            .cancelReason(o.getCancelReason())
            .createdAt(o.getCreatedAt())
            .updatedAt(o.getUpdatedAt())
            .build();
    }

    public OrderDTO withUser(String name, String email, String phone, String avatar) {
        return OrderDTO.builder()
            .id(this.id).publicId(this.publicId).orderCode(this.orderCode)
            .userId(this.userId).userName(name).userEmail(email)
            .userPhone(phone).userAvatar(avatar)
            .partnerId(this.partnerId).partnerName(this.partnerName)
            .serviceId(this.serviceId).servicePublicId(this.servicePublicId)
            .serviceName(this.serviceName).serviceImage(this.serviceImage)
            .serviceType(this.serviceType)
            .roomId(this.roomId).roomType(this.roomType).cabinClass(this.cabinClass)
            .voucherId(this.voucherId).voucherCode(this.voucherCode)
            .guestName(this.guestName).guestEmail(this.guestEmail)
            .guestPhone(this.guestPhone).guestAddress(this.guestAddress)
            .guestsCount(this.guestsCount)
            .adultsCount(this.adultsCount).childrenCount(this.childrenCount).nights(this.nights)
            .serviceDate(this.serviceDate).checkIn(this.checkIn).checkOut(this.checkOut)
            .unitPrice(this.unitPrice).quantity(this.quantity)
            .subtotal(this.subtotal).discountAmount(this.discountAmount)
            .totalPrice(this.totalPrice).currency(this.currency)
            .status(this.status).paymentStatus(this.paymentStatus)
            .paymentMethod(this.paymentMethod).paidAt(this.paidAt)
            .cancelledAt(this.cancelledAt).cancelReason(this.cancelReason)
            .createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }

    public OrderDTO withPartner(String partnerName) {
        return OrderDTO.builder()
            .id(this.id).publicId(this.publicId).orderCode(this.orderCode)
            .userId(this.userId).userName(this.userName).userEmail(this.userEmail)
            .userPhone(this.userPhone).userAvatar(this.userAvatar)
            .partnerId(this.partnerId).partnerName(partnerName)
            .serviceId(this.serviceId).servicePublicId(this.servicePublicId)
            .serviceName(this.serviceName).serviceImage(this.serviceImage)
            .serviceType(this.serviceType)
            .roomId(this.roomId).roomType(this.roomType).cabinClass(this.cabinClass)
            .voucherId(this.voucherId).voucherCode(this.voucherCode)
            .guestName(this.guestName).guestEmail(this.guestEmail)
            .guestPhone(this.guestPhone).guestAddress(this.guestAddress)
            .guestsCount(this.guestsCount)
            .adultsCount(this.adultsCount).childrenCount(this.childrenCount).nights(this.nights)
            .serviceDate(this.serviceDate).checkIn(this.checkIn).checkOut(this.checkOut)
            .unitPrice(this.unitPrice).quantity(this.quantity)
            .subtotal(this.subtotal).discountAmount(this.discountAmount)
            .totalPrice(this.totalPrice).currency(this.currency)
            .status(this.status).paymentStatus(this.paymentStatus)
            .paymentMethod(this.paymentMethod).paidAt(this.paidAt)
            .cancelledAt(this.cancelledAt).cancelReason(this.cancelReason)
            .createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }

    /** Enrich servicePublicId (lookup từ services theo serviceId). */
    public OrderDTO withService(String servicePublicId) {
        return OrderDTO.builder()
            .id(this.id).publicId(this.publicId).orderCode(this.orderCode)
            .userId(this.userId).userName(this.userName).userEmail(this.userEmail)
            .userPhone(this.userPhone).userAvatar(this.userAvatar)
            .partnerId(this.partnerId).partnerName(this.partnerName)
            .serviceId(this.serviceId).servicePublicId(servicePublicId)
            .serviceName(this.serviceName).serviceImage(this.serviceImage)
            .serviceType(this.serviceType)
            .roomId(this.roomId).roomType(this.roomType).cabinClass(this.cabinClass)
            .voucherId(this.voucherId).voucherCode(this.voucherCode)
            .guestName(this.guestName).guestEmail(this.guestEmail)
            .guestPhone(this.guestPhone).guestAddress(this.guestAddress)
            .guestsCount(this.guestsCount)
            .adultsCount(this.adultsCount).childrenCount(this.childrenCount).nights(this.nights)
            .serviceDate(this.serviceDate).checkIn(this.checkIn).checkOut(this.checkOut)
            .unitPrice(this.unitPrice).quantity(this.quantity)
            .subtotal(this.subtotal).discountAmount(this.discountAmount)
            .totalPrice(this.totalPrice).currency(this.currency)
            .status(this.status).paymentStatus(this.paymentStatus)
            .paymentMethod(this.paymentMethod).paidAt(this.paidAt)
            .cancelledAt(this.cancelledAt).cancelReason(this.cancelReason)
            .createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }

    public OrderDTO withRoom(String roomType) {
        return OrderDTO.builder()
            .id(this.id).publicId(this.publicId).orderCode(this.orderCode)
            .userId(this.userId).userName(this.userName).userEmail(this.userEmail)
            .userPhone(this.userPhone).userAvatar(this.userAvatar)
            .partnerId(this.partnerId).partnerName(this.partnerName)
            .serviceId(this.serviceId).servicePublicId(this.servicePublicId)
            .serviceName(this.serviceName).serviceImage(this.serviceImage)
            .serviceType(this.serviceType)
            .roomId(this.roomId).roomType(roomType).cabinClass(this.cabinClass)
            .voucherId(this.voucherId).voucherCode(this.voucherCode)
            .guestName(this.guestName).guestEmail(this.guestEmail)
            .guestPhone(this.guestPhone).guestAddress(this.guestAddress)
            .guestsCount(this.guestsCount)
            .adultsCount(this.adultsCount).childrenCount(this.childrenCount).nights(this.nights)
            .serviceDate(this.serviceDate).checkIn(this.checkIn).checkOut(this.checkOut)
            .unitPrice(this.unitPrice).quantity(this.quantity)
            .subtotal(this.subtotal).discountAmount(this.discountAmount)
            .totalPrice(this.totalPrice).currency(this.currency)
            .status(this.status).paymentStatus(this.paymentStatus)
            .paymentMethod(this.paymentMethod).paidAt(this.paidAt)
            .cancelledAt(this.cancelledAt).cancelReason(this.cancelReason)
            .createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }
}
