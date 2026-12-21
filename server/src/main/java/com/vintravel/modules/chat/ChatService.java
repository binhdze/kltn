package com.vintravel.modules.chat;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.chat.dto.ChatConversationDTO;
import com.vintravel.modules.chat.dto.ChatMessageDTO;
import com.vintravel.modules.chat.dto.OpenConversationRequestDTO;
import com.vintravel.modules.chat.dto.SendMessageRequestDTO;
import com.vintravel.modules.notifications.NotificationEntity;
import com.vintravel.modules.notifications.NotificationService;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final ConversationRepository convRepo;
    private final ChatMessageRepository msgRepo;
    private final UserRepository userRepo;
    private final PartnerRepository partnerRepo;
    private final ServiceRepository serviceRepo;
    private final OrderRepository orderRepo;
    private final NotificationService notificationService;

    // ============ USER side ============

    @Transactional
    public ChatConversationDTO openConversation(String partnerPublicId, String bookingPublicId, String servicePublicId, String subject) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        if (partnerPublicId == null || partnerPublicId.isBlank()) {
            throw ApiException.badRequest("PARTNER_REQUIRED", "Thiếu partnerPublicId");
        }
        Partner partner = partnerRepo.findByPublicId(partnerPublicId)
            .orElseThrow(() -> ApiException.notFound("PARTNER_NOT_FOUND", "Không tìm thấy đối tác"));

        Optional<ConversationEntity> existing = convRepo.findByUserIdAndPartnerId(uid, partner.getId());
        ConversationEntity conv = existing.orElseGet(() -> createConversation(uid, partner.getId(), bookingPublicId, servicePublicId, subject));

        return toDTO(conv, false);
    }

    public Map<String, Object> myConversations(int page, int size) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        Page<ConversationEntity> p = convRepo.findByUserIdOrderByLastMessageAtDesc(uid, pageable);
        return buildConvPage(p, false);
    }

    public ChatConversationDTO getMyConversation(String publicId) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        ConversationEntity conv = convRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("CONV_NOT_FOUND", "Không tìm thấy cuộc trò chuyện"));
        if (!conv.getUserId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền truy cập");
        }
        return toDTO(conv, false);
    }

    public Map<String, Object> myMessages(String conversationPublicId, int page, int size) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        ConversationEntity conv = requireMyConversation(conversationPublicId, uid, false);
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 200));
        Page<ChatMessageEntity> p = msgRepo.findByConversationIdOrderByCreatedAtAsc(conv.getId(), pageable);
        return buildMsgPage(p);
    }

    @Transactional
    public ChatMessageDTO sendMessage(String conversationPublicId, SendMessageRequestDTO req) {
        validateSendRequest(req);
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        ConversationEntity conv = requireMyConversation(conversationPublicId, uid, true);
        return saveMessage(conv, uid, ChatMessageEntity.SenderRole.user, req);
    }

    @Transactional
    public void markRead(String conversationPublicId) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        ConversationEntity conv = requireMyConversation(conversationPublicId, uid, true);
        msgRepo.markReadByRecipient(conv.getId(), ChatMessageEntity.SenderRole.user);
        if (conv.getUserUnread() != 0) {
            conv.setUserUnread(0);
            convRepo.save(conv);
        }
    }

    // ============ PARTNER side ============

    public long partnerUnreadCount() {
        return convRepo.sumPartnerUnread(currentPartner().getId());
    }

    public Map<String, Object> partnerConversations(int page, int size) {
        Partner partner = currentPartner();
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        Page<ConversationEntity> p = convRepo.findByPartnerIdOrderByLastMessageAtDesc(partner.getId(), pageable);
        return buildConvPage(p, true);
    }

    public ChatConversationDTO partnerGetConversation(String publicId) {
        Partner partner = currentPartner();
        ConversationEntity conv = convRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("CONV_NOT_FOUND", "Không tìm thấy"));
        if (!conv.getPartnerId().equals(partner.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền truy cập");
        }
        return toDTO(conv, true);
    }

    public Map<String, Object> partnerMessages(String conversationPublicId, int page, int size) {
        Partner partner = currentPartner();
        ConversationEntity conv = requirePartnerConversation(conversationPublicId, partner, false);
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 200));
        Page<ChatMessageEntity> p = msgRepo.findByConversationIdOrderByCreatedAtAsc(conv.getId(), pageable);
        return buildMsgPage(p);
    }

    @Transactional
    public ChatMessageDTO partnerSendMessage(String conversationPublicId, SendMessageRequestDTO req) {
        validateSendRequest(req);
        Partner partner = currentPartner();
        ConversationEntity conv = requirePartnerConversation(conversationPublicId, partner, true);
        return saveMessage(conv, partner.getUserId(), ChatMessageEntity.SenderRole.partner, req);
    }

    @Transactional
    public void partnerMarkRead(String conversationPublicId) {
        Partner partner = currentPartner();
        ConversationEntity conv = requirePartnerConversation(conversationPublicId, partner, true);
        msgRepo.markReadByRecipient(conv.getId(), ChatMessageEntity.SenderRole.partner);
        if (conv.getPartnerUnread() != 0) {
            conv.setPartnerUnread(0);
            convRepo.save(conv);
        }
    }

    // ============ helpers ============

    private void validateSendRequest(SendMessageRequestDTO req) {
        if (req == null) throw ApiException.badRequest("INVALID_REQUEST", "Yêu cầu không hợp lệ");
        // FE có thể gửi `body` hoặc `content` (alias khi snake_case convert).
        // Hỗ trợ cả 2 để không phải sửa lại axios ở nhiều nơi.
        if (req.getBody() == null && req.getContent() != null) {
            req.setBody(req.getContent());
        }
        if (req.getAttachmentUrl() == null && req.getAttachment() != null) {
            req.setAttachmentUrl(req.getAttachment());
        }
        String body = req.getBody();
        String att = req.getAttachmentUrl();
        if ((body == null || body.isBlank())
            && (att == null || att.isBlank())) {
            throw ApiException.badRequest("EMPTY_MESSAGE", "Nội dung hoặc tệp đính kèm không được trống");
        }
        if (body != null && body.length() > 5000) {
            throw ApiException.badRequest("MESSAGE_TOO_LONG", "Nội dung tối đa 5000 ký tự");
        }
    }

    private ConversationEntity createConversation(Long userId, Long partnerId, String bookingPublicId, String servicePublicId, String subject) {
        ConversationEntity c = new ConversationEntity();
        c.setPublicId(UUID.randomUUID().toString());
        c.setUserId(userId);
        c.setPartnerId(partnerId);
        c.setSubject(subject);
        if (bookingPublicId != null && !bookingPublicId.isBlank()) {
            orderRepo.findByPublicId(bookingPublicId).ifPresent(o -> {
                c.setBookingId(o.getId());
                c.setServiceId(o.getServiceId());
            });
        }
        if (servicePublicId != null && !servicePublicId.isBlank()) {
            serviceRepo.findByPublicId(servicePublicId).ifPresent(s -> c.setServiceId(s.getId()));
        }
        return convRepo.save(c);
    }

    private ConversationEntity findConversation(String publicId, boolean forUpdate) {
        return (forUpdate ? convRepo.findByPublicIdForUpdate(publicId) : convRepo.findByPublicId(publicId))
            .orElseThrow(() -> ApiException.notFound("CONV_NOT_FOUND", "Không tìm thấy"));
    }

    private ConversationEntity requireMyConversation(String publicId, Long uid, boolean forUpdate) {
        ConversationEntity conv = findConversation(publicId, forUpdate);
        if (!conv.getUserId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền truy cập");
        }
        return conv;
    }

    private ConversationEntity requirePartnerConversation(String publicId, Partner partner, boolean forUpdate) {
        ConversationEntity conv = findConversation(publicId, forUpdate);
        if (!conv.getPartnerId().equals(partner.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền truy cập");
        }
        return conv;
    }

    private ChatMessageDTO saveMessage(ConversationEntity conv, Long senderId,
                                       ChatMessageEntity.SenderRole role, SendMessageRequestDTO req) {
        ChatMessageEntity m = new ChatMessageEntity();
        m.setPublicId(UUID.randomUUID().toString());
        m.setConversationId(conv.getId());
        m.setSenderId(senderId);
        m.setSenderRole(role);
        m.setBody(req.getBody() != null ? req.getBody().trim() : null);
        if (req.getAttachmentUrl() != null && !req.getAttachmentUrl().isBlank()) {
            m.setAttachmentUrl(req.getAttachmentUrl());
            m.setAttachmentName(req.getAttachmentName());
            m.setMessageType(detectType(req.getAttachmentUrl()));
        } else {
            m.setMessageType(ChatMessageEntity.MessageType.text);
        }
        ChatMessageEntity saved = msgRepo.save(m);

        conv.setLastMessageAt(LocalDateTime.now());
        if (role == ChatMessageEntity.SenderRole.user) {
            conv.setPartnerUnread(conv.getPartnerUnread() + 1);
        } else {
            conv.setUserUnread(conv.getUserUnread() + 1);
        }
        convRepo.save(conv);

        // === Tạo notification cho bên nhận ===
        try {
            String preview = saved.getBody() != null
                ? (saved.getBody().length() > 80
                    ? saved.getBody().substring(0, 80) + "..."
                    : saved.getBody())
                : "[Tệp đính kèm]";
            String link = "/messages/" + conv.getPublicId();
            if (role == ChatMessageEntity.SenderRole.user) {
                // user → partner (thông báo cho partner)
                Partner partner = partnerRepo.findById(conv.getPartnerId()).orElse(null);
                if (partner != null && partner.getUserId() != null) {
                    User fromUser = userRepo.findById(senderId).orElse(null);
                    String title = "Tin nhắn mới từ " + (fromUser != null ? fromUser.getFullName() : "khách hàng");
                    notificationService.create(
                        partner.getUserId(),
                        NotificationEntity.RecipientRole.partner,
                        "CHAT_MESSAGE",
                        title,
                        preview,
                        "/partner" + link
                    );
                }
            } else {
                // partner → user (thông báo cho user)
                Partner fromPartner = partnerRepo.findById(conv.getPartnerId()).orElse(null);
                String title = "Tin nhắn mới từ " + (fromPartner != null ? fromPartner.getCompanyName() : "đối tác");
                notificationService.create(
                    conv.getUserId(),
                    NotificationEntity.RecipientRole.user,
                    "CHAT_MESSAGE",
                    title,
                    preview,
                    link
                );
            }
        } catch (Exception ignored) {
            // Không được để notification lỗi làm hỏng message lưu DB.
        }

        return new ChatMessageDTO(saved);
    }

    private ChatConversationDTO toDTO(ConversationEntity conv, boolean isPartner) {
        User user = userRepo.findById(conv.getUserId()).orElse(null);
        Partner partner = partnerRepo.findById(conv.getPartnerId()).orElse(null);
        ServiceEntity svc = conv.getServiceId() != null
            ? serviceRepo.findById(conv.getServiceId()).orElse(null) : null;
        OrderEntity order = conv.getBookingId() != null
            ? orderRepo.findById(conv.getBookingId()).orElse(null) : null;
        ChatMessageEntity last = conv.getLastMessageAt() != null
            ? msgRepo.findLastByConversationId(conv.getId())
            : null;
        return new ChatConversationDTO(conv, user, partner, svc, order, last, isPartner);
    }

    private Map<String, Object> buildConvPage(Page<ConversationEntity> page, boolean isPartner) {
        Map<String, Object> res = new HashMap<>();
        res.put("items", page.getContent().stream()
            .map(c -> toDTO(c, isPartner)).toList());
        res.put("page", page.getNumber());
        res.put("size", page.getSize());
        res.put("totalItems", page.getTotalElements());
        res.put("totalPages", page.getTotalPages());
        return res;
    }

    private Map<String, Object> buildMsgPage(Page<ChatMessageEntity> page) {
        Map<String, Object> res = new HashMap<>();
        res.put("items", page.getContent().stream()
            .map(ChatMessageDTO::new).toList());
        res.put("page", page.getNumber());
        res.put("size", page.getSize());
        res.put("totalItems", page.getTotalElements());
        res.put("totalPages", page.getTotalPages());
        return res;
    }

    private ChatMessageEntity.MessageType detectType(String url) {
        if (url == null) return ChatMessageEntity.MessageType.text;
        String lower = url.toLowerCase();
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png")
            || lower.endsWith(".gif") || lower.endsWith(".webp") || lower.endsWith(".svg")) {
            return ChatMessageEntity.MessageType.image;
        }
        return ChatMessageEntity.MessageType.file;
    }

    private Partner currentPartner() {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        return partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"));
    }

    // ============ Request DTOs ============

    public record OpenConversationRequest(
        String partnerPublicId,
        String bookingPublicId,
        String servicePublicId,
        String subject
    ) {}

    public record SendMessageRequest(
        String body,
        String messageType,
        String attachmentUrl,
        String attachmentName
    ) {}
}
