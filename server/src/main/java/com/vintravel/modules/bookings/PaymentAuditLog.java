package com.vintravel.modules.bookings;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * PaymentAuditLog — lưu lịch sử thay đổi trạng thái payment.
 *
 * Dùng cho:
 *   - Debug "payment đổi từ pending → paid khi nào, ai thực hiện"
 *   - Hiển thị cho user: "thanh toán của bạn đã được ghi nhận lúc X bởi Y"
 *   - Compliance/audit nội bộ
 */
@Entity
@Table(name = "payment_audit_logs",
        indexes = {
            @Index(name = "idx_pmt_audit_payment", columnList = "payment_id"),
            @Index(name = "idx_pmt_audit_order", columnList = "order_id"),
            @Index(name = "idx_pmt_audit_action", columnList = "action")
        })
@Getter @Setter
public class PaymentAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "payment_id", nullable = false)
    private Long paymentId;

    @Column(name = "order_id", nullable = false)
    private Long orderId;

    /** INITIATE / WEBHOOK_RECEIVED / MARK_PAID / MARK_FAILED / CANCEL / EXPIRE / ADMIN_MANUAL_VERIFY */
    @Column(nullable = false, length = 32)
    private String action;

    @Column(name = "old_status", length = 16)
    private String oldStatus;

    @Column(name = "new_status", length = 16)
    private String newStatus;

    @Column(length = 64)
    private String actor;

    @Column(columnDefinition = "TEXT")
    private String reason;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false, nullable = false)
    private LocalDateTime createdAt;

    // Action constants — đồng bộ với enum trong code
    public static final String ACTION_INITIATE = "INITIATE";
    public static final String ACTION_WEBHOOK_RECEIVED = "WEBHOOK_RECEIVED";
    public static final String ACTION_MARK_PAID = "MARK_PAID";
    public static final String ACTION_MARK_FAILED = "MARK_FAILED";
    public static final String ACTION_CANCEL = "CANCEL";
    public static final String ACTION_EXPIRE = "EXPIRE";
    public static final String ACTION_ADMIN_MANUAL_VERIFY = "ADMIN_MANUAL_VERIFY";
}
