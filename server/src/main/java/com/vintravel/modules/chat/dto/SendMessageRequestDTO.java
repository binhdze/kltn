package com.vintravel.modules.chat.dto;

import lombok.Data;

/**
 * Body gửi lên POST /chat/conversations/{id}/messages
 * (và /partner/chat/conversations/{id}/messages).
 *
 * Hỗ trợ cả snake_case lẫn camelCase FE: `body` ↔ `content`, `attachmentUrl` ↔ `attachment`.
 * Jackson SNAKE_CASE sẽ đọc "content" / "attachment" nếu FE gửi snake_case (qua axios interceptor).
 */
@Data
public class SendMessageRequestDTO {
    private String body;
    private String content;       // alias của body (FE đôi khi gửi { content: "..." })
    private String messageType;
    private String attachmentUrl;
    private String attachment;    // alias của attachmentUrl
    private String attachmentName;
}
