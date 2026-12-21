package com.vintravel.modules.chat;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Long> {

    Page<ChatMessageEntity> findByConversationIdOrderByCreatedAtAsc(Long conversationId, Pageable pageable);

    @Query(value = "SELECT * FROM chat_messages WHERE conversation_id = :cid ORDER BY created_at DESC LIMIT 1",
           nativeQuery = true)
    ChatMessageEntity findLastByConversationId(@org.springframework.data.repository.query.Param("cid") Long conversationId);

    @Query("SELECT COUNT(m) FROM ChatMessageEntity m " +
           "WHERE m.conversationId = :cid AND m.isRead = false AND m.senderRole <> :role")
    long countUnread(@org.springframework.data.repository.query.Param("cid") Long conversationId,
                     @org.springframework.data.repository.query.Param("role") ChatMessageEntity.SenderRole role);

    @Query("UPDATE ChatMessageEntity m SET m.isRead = true " +
           "WHERE m.conversationId = :cid AND m.senderRole <> :recipientRole AND m.isRead = false")
    @org.springframework.data.jpa.repository.Modifying
    int markReadByRecipient(@Param("cid") Long conversationId,
                            @Param("recipientRole") ChatMessageEntity.SenderRole recipientRole);
}
