package com.vintravel.modules.chat;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ConversationRepository extends JpaRepository<ConversationEntity, Long> {

    Optional<ConversationEntity> findByPublicId(String publicId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM ConversationEntity c WHERE c.publicId = :publicId")
    Optional<ConversationEntity> findByPublicIdForUpdate(@Param("publicId") String publicId);

    @Query("SELECT COALESCE(SUM(c.partnerUnread), 0) FROM ConversationEntity c WHERE c.partnerId = :partnerId")
    long sumPartnerUnread(@Param("partnerId") Long partnerId);

    Optional<ConversationEntity> findByUserIdAndPartnerId(Long userId, Long partnerId);

    Page<ConversationEntity> findByUserIdOrderByLastMessageAtDesc(Long userId, Pageable pageable);

    Page<ConversationEntity> findByPartnerIdOrderByLastMessageAtDesc(Long partnerId, Pageable pageable);

    @Query("SELECT c FROM ConversationEntity c " +
           "WHERE (c.userId = :uid OR c.partnerId = :pid) " +
           "AND c.publicId = :pidPub")
    Optional<ConversationEntity> findOneForUserOrPartner(@Param("uid") Long uid,
                                                         @Param("pid") Long pid,
                                                         @Param("pidPub") String pubId);
}
