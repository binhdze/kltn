package com.vintravel.modules.support;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {
    Optional<SupportTicket> findByPublicId(String publicId);

    @Query("SELECT t FROM SupportTicket t WHERE t.senderId = :senderId AND t.status IN ('open','in_progress','resolved','closed') ORDER BY t.updatedAt DESC")
    List<SupportTicket> findAllBySenderIdOrderByUpdatedAtDesc(Long senderId);

    @Query("SELECT t FROM SupportTicket t WHERE t.status IN ('open','in_progress','resolved','closed') ORDER BY t.updatedAt DESC")
    List<SupportTicket> findAllByOrderByUpdatedAtDesc();
}
