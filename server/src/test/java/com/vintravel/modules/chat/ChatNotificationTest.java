package com.vintravel.modules.chat;

import com.vintravel.common.security.AuthPrincipal;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.chat.dto.SendMessageRequestDTO;
import com.vintravel.modules.notifications.NotificationEntity.RecipientRole;
import com.vintravel.modules.notifications.NotificationService;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ChatNotificationTest {
    private static final long CUSTOMER_ID = 11L;
    private static final long PARTNER_USER_ID = 22L;
    private static final long PARTNER_ID = 33L;
    private static final String CONVERSATION_ID = "demo-conversation";

    private final NotificationService notifications = mock(NotificationService.class);
    private final ConversationRepository conversations = mock(ConversationRepository.class);
    private final ChatMessageRepository messages = mock(ChatMessageRepository.class);
    private final PartnerRepository partners = mock(PartnerRepository.class);
    private final ChatService service = new ChatService(conversations, messages, mock(UserRepository.class),
        partners, mock(ServiceRepository.class), mock(OrderRepository.class), notifications);

    private final ConversationEntity conversation = new ConversationEntity();

    @BeforeEach
    void setUp() {
        conversation.setId(44L);
        conversation.setPublicId(CONVERSATION_ID);
        conversation.setUserId(CUSTOMER_ID);
        conversation.setPartnerId(PARTNER_ID);
        when(conversations.findByPublicIdForUpdate(CONVERSATION_ID)).thenReturn(Optional.of(conversation));
        when(messages.save(any(ChatMessageEntity.class))).thenAnswer(call -> call.getArgument(0));

        var partner = new Partner();
        partner.setId(PARTNER_ID);
        partner.setUserId(PARTNER_USER_ID);
        partner.setCompanyName("Đối tác Demo");
        when(partners.findById(PARTNER_ID)).thenReturn(Optional.of(partner));
        when(partners.findByUserId(PARTNER_USER_ID)).thenReturn(Optional.of(partner));
    }

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void partnerReplyNotifiesTheCustomerAndOpensTheirConversation() {
        authenticate(PARTNER_USER_ID, "partner");
        service.partnerSendMessage(CONVERSATION_ID, message());
        verify(notifications).create(CUSTOMER_ID, RecipientRole.user, "CHAT_MESSAGE",
            "Tin nhắn mới từ Đối tác Demo", "Xin chào", "/messages/" + CONVERSATION_ID);
    }

    @Test
    void customerMessageNotifiesThePartnerAndOpensTheirConversation() {
        authenticate(CUSTOMER_ID, "user");
        service.sendMessage(CONVERSATION_ID, message());
        verify(notifications).create(PARTNER_USER_ID, RecipientRole.partner, "CHAT_MESSAGE",
            "Tin nhắn mới từ khách hàng", "Xin chào", "/partner/messages/" + CONVERSATION_ID);
    }

    @Test
    void unreadTotalUsesTheAuthenticatedPartner() {
        authenticate(PARTNER_USER_ID, "partner");
        when(conversations.sumPartnerUnread(PARTNER_ID)).thenReturn(5L);

        assertThat(service.partnerUnreadCount()).isEqualTo(5L);
    }

    @Test
    void partnerReadingClearsOnlyTheirUnreadCountEvenForPreviouslyMarkedMessages() {
        authenticate(PARTNER_USER_ID, "partner");
        conversation.setPartnerUnread(3);
        conversation.setUserUnread(2);

        service.partnerMarkRead(CONVERSATION_ID);

        verify(messages).markReadByRecipient(conversation.getId(), ChatMessageEntity.SenderRole.partner);
        assertThat(conversation.getPartnerUnread()).isZero();
        assertThat(conversation.getUserUnread()).isEqualTo(2);
    }

    @Test
    void customerReadingKeepsNewMessagesUnreadForThePartner() {
        authenticate(CUSTOMER_ID, "user");
        conversation.setPartnerUnread(3);
        conversation.setUserUnread(2);

        service.markRead(CONVERSATION_ID);

        verify(messages).markReadByRecipient(conversation.getId(), ChatMessageEntity.SenderRole.user);
        assertThat(conversation.getUserUnread()).isZero();
        assertThat(conversation.getPartnerUnread()).isEqualTo(3);
    }

    private static SendMessageRequestDTO message() {
        var request = new SendMessageRequestDTO();
        request.setBody("Xin chào");
        return request;
    }

    private static void authenticate(long id, String role) {
        var principal = new AuthPrincipal(id, "demo-user", role);
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(principal, null, List.of()));
    }
}
