package com.vintravel.modules.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Lịch sử thay đổi trạng thái dịch vụ — ghi lại mỗi lần admin/partner thay đổi status
 * để audit trail đầy đủ (PENDING → APPROVED, PENDING → REJECTED, ...).
 */
@Entity
@Table(name = "service_status_history",
       indexes = {
           @Index(name = "idx_service_history_service", columnList = "service_id"),
           @Index(name = "idx_service_history_created", columnList = "created_at DESC")
       })
@Getter @Setter
public class ServiceStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "service_id", nullable = false)
    private Long serviceId;

    @Column(name = "old_status", length = 16)
    @Enumerated(EnumType.STRING)
    private ServiceEntity.Status oldStatus;

    @Column(name = "new_status", nullable = false, length = 16)
    @Enumerated(EnumType.STRING)
    private ServiceEntity.Status newStatus;

    @Column(name = "changed_by")
    private Long changedBy;

    @Column(name = "changed_by_name", length = 128)
    private String changedByName;

    @Column(name = "changed_by_role", length = 16)
    private String changedByRole;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
