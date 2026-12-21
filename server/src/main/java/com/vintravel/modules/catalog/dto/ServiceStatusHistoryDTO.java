package com.vintravel.modules.catalog.dto;

import com.vintravel.modules.catalog.ServiceStatusHistory;

import java.time.LocalDateTime;

public record ServiceStatusHistoryDTO(
    Long id,
    Long serviceId,
    String oldStatus,
    String newStatus,
    Long changedBy,
    String changedByName,
    String changedByRole,
    String reason,
    LocalDateTime createdAt
) {
    public static ServiceStatusHistoryDTO from(ServiceStatusHistory h) {
        return new ServiceStatusHistoryDTO(
            h.getId(),
            h.getServiceId(),
            h.getOldStatus() != null ? h.getOldStatus().name() : null,
            h.getNewStatus() != null ? h.getNewStatus().name() : null,
            h.getChangedBy(),
            h.getChangedByName(),
            h.getChangedByRole(),
            h.getReason(),
            h.getCreatedAt()
        );
    }
}
