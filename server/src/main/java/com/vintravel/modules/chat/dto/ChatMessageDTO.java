package com.vintravel.modules.chat.dto;

import com.vintravel.modules.chat.ChatMessageEntity;
import lombok.Getter;

import java.time.LocalDateTime;

/**
 * DTO response cho message — kiểm soát field được serialize.
 */
@Getter
public class ChatMessageDTO {

    private final Long id;
    private final String publicId;
    private final Long conversationId;
    private final Long senderId;
    private final String senderRole;
    private final String messageType;
    private final String body;
    private final String attachmentUrl;
    private final String attachmentName;
    private final Boolean isRead;
    private final LocalDateTime createdAt;

    public ChatMessageDTO(ChatMessageEntity m) {
        this.id = m.getId();
        this.publicId = m.getPublicId();
        this.conversationId = m.getConversationId();
        this.senderId = m.getSenderId();
        this.senderRole = m.getSenderRole() != null ? m.getSenderRole().name() : null;
        this.messageType = m.getMessageType() != null ? m.getMessageType().name() : null;
        this.body = m.getBody();
        this.attachmentUrl = m.getAttachmentUrl();
        this.attachmentName = m.getAttachmentName();
        this.isRead = m.getIsRead();
        this.createdAt = m.getCreatedAt();
    }
}
