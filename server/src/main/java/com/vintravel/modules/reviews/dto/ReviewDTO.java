package com.vintravel.modules.reviews.dto;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.modules.reviews.ReviewEntity;
import lombok.Builder;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

/**
 * DTO Review chuẩn cho FE — bổ sung userName, userAvatar, serviceName, serviceType,
 * serviceImage (ảnh đầu tiên của service để hiển thị thumbnail).
 * Trả về cả orderPublicId nếu có (để FE link tới order).
 */
@Builder
public record ReviewDTO(
    Long id,
    String publicId,
    Long serviceId,
    String servicePublicId,
    String serviceName,
    String serviceType,
    String serviceImage,
    Long userId,
    String userName,
    String userAvatar,
    Long orderId,
    String orderPublicId,
    Integer rating,
    String comment,
    String status,
    String partnerReplyText,
    LocalDateTime partnerRepliedAt,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    /** Parse imagesJson (String) → List<String>. Trả về list rỗng nếu lỗi. */
    public static List<String> parseImages(String imagesJson) {
        if (imagesJson == null || imagesJson.isBlank()) return Collections.emptyList();
        try {
            List<String> list = MAPPER.readValue(imagesJson, new TypeReference<List<String>>() {});
            return list != null ? list : Collections.emptyList();
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    public static ReviewDTO from(ReviewEntity r) {
        return ReviewDTO.builder()
            .id(r.getId())
            .publicId(r.getPublicId())
            .serviceId(r.getServiceId())
            .userId(r.getUserId())
            .orderId(r.getOrderId())
            .rating(r.getRating() != null ? r.getRating().intValue() : null)
            .comment(r.getComment())
            .status(r.getStatus() != null ? r.getStatus().name() : null)
            .partnerReplyText(r.getPartnerReplyText())
            .partnerRepliedAt(r.getPartnerRepliedAt())
            .createdAt(r.getCreatedAt())
            .updatedAt(r.getUpdatedAt())
            .build();
    }

    public ReviewDTO withUser(String name, String avatar) {
        return ReviewDTO.builder()
            .id(this.id).publicId(this.publicId)
            .serviceId(this.serviceId).servicePublicId(this.servicePublicId)
            .serviceName(this.serviceName).serviceType(this.serviceType)
            .serviceImage(this.serviceImage)
            .userId(this.userId).userName(name).userAvatar(avatar)
            .orderId(this.orderId).orderPublicId(this.orderPublicId)
            .rating(this.rating).comment(this.comment)
            .status(this.status).partnerReplyText(this.partnerReplyText)
            .partnerRepliedAt(this.partnerRepliedAt)
            .createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }

    public ReviewDTO withService(String name, String type, String publicId, String image) {
        return ReviewDTO.builder()
            .id(this.id).publicId(this.publicId)
            .serviceId(this.serviceId).servicePublicId(publicId)
            .serviceName(name).serviceType(type)
            .serviceImage(image)
            .userId(this.userId).userName(this.userName).userAvatar(this.userAvatar)
            .orderId(this.orderId).orderPublicId(this.orderPublicId)
            .rating(this.rating).comment(this.comment)
            .status(this.status).partnerReplyText(this.partnerReplyText)
            .partnerRepliedAt(this.partnerRepliedAt)
            .createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }

    public ReviewDTO withOrder(String orderPublicId) {
        return ReviewDTO.builder()
            .id(this.id).publicId(this.publicId)
            .serviceId(this.serviceId).servicePublicId(this.servicePublicId)
            .serviceName(this.serviceName).serviceType(this.serviceType)
            .serviceImage(this.serviceImage)
            .userId(this.userId).userName(this.userName).userAvatar(this.userAvatar)
            .orderId(this.orderId).orderPublicId(orderPublicId)
            .rating(this.rating).comment(this.comment)
            .status(this.status).partnerReplyText(this.partnerReplyText)
            .partnerRepliedAt(this.partnerRepliedAt)
            .createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }
}
