package com.vintravel.modules.catalog;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "vouchers")
@Getter @Setter
public class Voucher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // @JsonAlias cho phép Jackson chấp nhận cả camelCase lẫn snake_case khi deserialize.
    // @JsonProperty giữ tên camelCase trong response (FE đọc trực tiếp từ response không qua interceptor).
    @JsonProperty("publicId")
    @JsonAlias({"publicId", "public_id"})
    @Column(name = "public_id", nullable = false, unique = true, length = 36)
    private String publicId;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @JsonProperty("discountType")
    @JsonAlias({"discountType", "discount_type"})
    @Enumerated(EnumType.STRING)
    @Column(name = "discount_type", nullable = false, length = 16)
    private DiscountType discountType;

    @JsonProperty("discountValue")
    @JsonAlias({"discountValue", "discount_value"})
    @Column(name = "discount_value", nullable = false)
    private Long discountValue;

    @JsonProperty("minOrderValue")
    @JsonAlias({"minOrderValue", "min_order_value"})
    @Column(name = "min_order_value")
    private Long minOrderValue = 0L;

    @JsonProperty("maxDiscount")
    @JsonAlias({"maxDiscount", "max_discount"})
    @Column(name = "max_discount")
    private Long maxDiscount;

    @Column(nullable = false)
    private Integer quantity = 0;

    @Column(nullable = false)
    private Integer used = 0;

    @JsonProperty("validFrom")
    @JsonAlias({"validFrom", "valid_from"})
    @Column(name = "valid_from", nullable = false)
    private LocalDate validFrom;

    @JsonProperty("validTo")
    @JsonAlias({"validTo", "valid_to"})
    @Column(name = "valid_to", nullable = false)
    private LocalDate validTo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.active;

    @JsonProperty("createdAt")
    @Column(name = "created_at", updatable = false)
    @CreationTimestamp
    private LocalDateTime createdAt;

    @JsonProperty("updatedAt")
    @Column(name = "updated_at")
    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public enum DiscountType { fixed, percentage }
    public enum Status       { active, inactive, expired }
}