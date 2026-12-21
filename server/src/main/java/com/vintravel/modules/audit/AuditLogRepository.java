package com.vintravel.modules.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLogEntity, Long> {
    Page<AuditLogEntity> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<AuditLogEntity> findAllByActionOrderByCreatedAtDesc(String action, Pageable pageable);
    Page<AuditLogEntity> findAllByActorIdOrderByCreatedAtDesc(Long actorId, Pageable pageable);
}
