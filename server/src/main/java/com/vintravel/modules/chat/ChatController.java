package com.vintravel.modules.chat;

import com.vintravel.modules.chat.dto.ChatConversationDTO;
import com.vintravel.modules.chat.dto.ChatMessageDTO;
import com.vintravel.modules.chat.dto.OpenConversationRequestDTO;
import com.vintravel.modules.chat.dto.SendMessageRequestDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@Tag(name = "Chat", description = "API chat trực tiếp giữa User và Partner")
public class ChatController {

    private final ChatService service;

    // ============ USER ============

    @Operation(summary = "Mở hoặc tạo conversation giữa User và Partner", description = "Trả về conversation đã có (nếu user-partner đã chat) hoặc tạo mới.")
    @PostMapping("/chat/conversations")
    public Map<String, Object> openConversation(@RequestBody OpenConversationRequestDTO body) {
        ChatConversationDTO conv = service.openConversation(
            body.getPartnerPublicId(),
            body.getBookingPublicId(),
            body.getServicePublicId(),
            body.getSubject()
        );
        Map<String, Object> res = new java.util.HashMap<>();
        res.put("conversation", conv);
        res.put("items", java.util.List.of());
        return res;
    }

    @Operation(summary = "Danh sách conversation của user hiện tại", description = "Phân trang. Mỗi item gồm user, partner, last message.")
    @GetMapping("/chat/conversations")
    public Map<String, Object> myConversations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.myConversations(page, size);
    }

    @Operation(summary = "Chi tiết 1 conversation (User)", description = "User chỉ xem được conversation mình tham gia. 403 nếu vi phạm.")
    @GetMapping("/chat/conversations/{publicId}")
    public ChatConversationDTO getConversation(@PathVariable String publicId) {
        return service.getMyConversation(publicId);
    }

    @Operation(summary = "Lịch sử tin nhắn trong conversation (User)")
    @GetMapping("/chat/conversations/{publicId}/messages")
    public Map<String, Object> messages(@PathVariable String publicId,
                                        @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "50") int size) {
        return service.myMessages(publicId, page, size);
    }

    @Operation(summary = "User gửi tin nhắn", description = "Body chấp nhận `body`/`content` và `attachment`/`attachmentUrl`.")
    @PostMapping("/chat/conversations/{publicId}/messages")
    public Map<String, Object> sendMessage(@PathVariable String publicId,
                                     @RequestBody SendMessageRequestDTO body) {
        ChatMessageDTO msg = service.sendMessage(publicId, body);
        Map<String, Object> res = new java.util.HashMap<>();
        res.put("message", msg);
        return res;
    }

    @Operation(summary = "User đánh dấu đã đọc tất cả tin nhắn trong conversation")
    @PutMapping("/chat/conversations/{publicId}/read")
    public Map<String, Object> markRead(@PathVariable String publicId) {
        service.markRead(publicId);
        return Map.of("success", true);
    }

    // ============ PARTNER ============

    @Operation(summary = "Partner: số tin nhắn chưa đọc")
    @GetMapping("/partner/chat/unread-count")
    public Map<String, Long> partnerUnreadCount() {
        return Map.of("count", service.partnerUnreadCount());
    }

    @Operation(summary = "Partner: danh sách conversation của mình")
    @GetMapping("/partner/chat/conversations")
    public Map<String, Object> partnerConversations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.partnerConversations(page, size);
    }

    @Operation(summary = "Partner: chi tiết 1 conversation", description = "Partner chỉ xem được conversation mình tham gia. 403 nếu vi phạm.")
    @GetMapping("/partner/chat/conversations/{publicId}")
    public ChatConversationDTO partnerGetConversation(@PathVariable String publicId) {
        return service.partnerGetConversation(publicId);
    }

    @Operation(summary = "Partner: lịch sử tin nhắn")
    @GetMapping("/partner/chat/conversations/{publicId}/messages")
    public Map<String, Object> partnerMessages(@PathVariable String publicId,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "50") int size) {
        return service.partnerMessages(publicId, page, size);
    }

    @Operation(summary = "Partner gửi tin nhắn")
    @PostMapping("/partner/chat/conversations/{publicId}/messages")
    public Map<String, Object> partnerSendMessage(@PathVariable String publicId,
                                            @RequestBody SendMessageRequestDTO body) {
        ChatMessageDTO msg = service.partnerSendMessage(publicId, body);
        Map<String, Object> res = new java.util.HashMap<>();
        res.put("message", msg);
        return res;
    }

    @Operation(summary = "Partner đánh dấu đã đọc")
    @PutMapping("/partner/chat/conversations/{publicId}/read")
    public Map<String, Object> partnerMarkRead(@PathVariable String publicId) {
        service.partnerMarkRead(publicId);
        return Map.of("success", true);
    }
}
