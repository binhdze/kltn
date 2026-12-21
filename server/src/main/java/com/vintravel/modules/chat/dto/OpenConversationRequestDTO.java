package com.vintravel.modules.chat.dto;

import lombok.Data;

/**
 * DTO dùng để nhận body POST /chat/conversations.
 * Tách riêng record OpenConversationRequest trong ChatService
 * để tránh Jackson không tạo được nested record instance.
 */
@Data
public class OpenConversationRequestDTO {
    private String partnerPublicId;
    private String bookingPublicId;
    private String servicePublicId;
    private String subject;
}
