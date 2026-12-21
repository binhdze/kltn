package com.vintravel.modules.chat.dto;

import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.chat.ChatMessageEntity;
import com.vintravel.modules.chat.ConversationEntity;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.users.User;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * DTO response cho conversation — KHÔNG bao giờ trả về entity nguyên chỉnh
 * để tránh leak passwordHash, lastOtpCode, tokenVersion...
 */
@Getter
public class ChatConversationDTO {

    private final String publicId;
    private final Long userId;
    private final String userName;
    private final String userAvatar;
    private final Long partnerId;
    private final String partnerPublicId;
    private final String partnerName;
    private final String partnerAvatar;
    private final String partnerCompanyName;
    private final Long bookingId;
    private final String bookingCode;
    private final Long serviceId;
    private final String servicePublicId;
    private final String serviceName;
    private final String serviceType;
    private final String subject;
    private final LocalDateTime lastMessageAt;
    private final Integer userUnread;
    private final Integer partnerUnread;
    private final String status;
    private final ChatMessageDTO lastMessage;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public ChatConversationDTO(ConversationEntity conv, User user, Partner partner,
                               ServiceEntity svc, OrderEntity order,
                               ChatMessageEntity last, boolean isPartnerView) {
        this.publicId = conv.getPublicId();
        this.userId = conv.getUserId();
        this.userName = user != null ? user.getFullName() : null;
        this.userAvatar = user != null ? user.getAvatarUrl() : null;
        this.partnerId = conv.getPartnerId();
        this.partnerPublicId = partner != null ? partner.getPublicId() : null;
        this.partnerName = partner != null ? partner.getCompanyName() : null;
        this.partnerAvatar = null; // Partner entity không có avatar riêng
        this.partnerCompanyName = partner != null ? partner.getCompanyName() : null;
        this.bookingId = conv.getBookingId();
        this.bookingCode = order != null ? order.getOrderCode() : null;
        this.serviceId = conv.getServiceId();
        this.servicePublicId = svc != null ? svc.getPublicId() : null;
        this.serviceName = svc != null ? svc.getName() : null;
        this.serviceType = svc != null && svc.getType() != null ? svc.getType().name() : null;
        this.subject = conv.getSubject();
        this.lastMessageAt = conv.getLastMessageAt();
        this.userUnread = conv.getUserUnread();
        this.partnerUnread = conv.getPartnerUnread();
        this.status = conv.getStatus() != null ? conv.getStatus().name() : null;
        this.lastMessage = last != null ? new ChatMessageDTO(last) : null;
        this.createdAt = conv.getCreatedAt();
        this.updatedAt = conv.getUpdatedAt();
    }
}
