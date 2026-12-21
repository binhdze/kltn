package com.vintravel.modules.audit;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository repo;

    public Page<AuditLogEntity> list(String action, Long actorId,
                                     int page, int size) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 200));
        if (action != null)  return repo.findAllByActionOrderByCreatedAtDesc(action, pageable);
        if (actorId != null) return repo.findAllByActorIdOrderByCreatedAtDesc(actorId, pageable);
        return repo.findAllByOrderByCreatedAtDesc(pageable);
    }

    @Transactional
    public AuditLogEntity log(String action, String targetType, String targetId,
                              String detail, String metaJson, HttpServletRequest http) {
        AuditLogEntity a = new AuditLogEntity();
        a.setActorId(CurrentUser.id());
        a.setAction(action);
        a.setTargetType(targetType);
        a.setTargetId(targetId);
        a.setDetail(detail);
        a.setMetaJson(metaJson);
        if (http != null) a.setIpAddress(http.getRemoteAddr());
        return repo.save(a);
    }

    @Transactional
    public void logOrThrow(String action, String targetType, String targetId) {
        log(action, targetType, targetId, null, null, null);
    }

    public AuditLogEntity byId(Long id) {
        return repo.findById(id)
            .orElseThrow(() -> ApiException.notFound("AUDIT_NOT_FOUND", "Không tìm thấy"));
    }
}
