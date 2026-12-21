package com.vintravel.modules.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "voucher_usages")
@Getter @Setter
public class VoucherUsage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "voucher_id", nullable = false)
    private Long voucherId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    /** Reference tới orders.id (nullable vì có thể insert usage khi validate; set khi order created) */
    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "discount_amount", nullable = false)
    private Long discountAmount = 0L;

    @CreationTimestamp
    @Column(name = "used_at", updatable = false)
    private LocalDateTime usedAt;
}
