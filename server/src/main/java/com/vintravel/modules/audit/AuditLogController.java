package com.vintravel.modules.audit;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class AuditLogController {

    private final AuditLogService service;

    @GetMapping("/admin/audit-logs")
    public Page<AuditLogEntity> list(
            @RequestParam(required = false) String action,
            @RequestParam(required = false) Long actorId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return service.list(action, actorId, page, size);
    }

    @GetMapping("/admin/audit-logs/{id}")
    public AuditLogEntity get(@PathVariable Long id) {
        return service.byId(id);
    }
}
