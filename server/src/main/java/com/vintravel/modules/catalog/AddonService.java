package com.vintravel.modules.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * AddonService — Catalog các dịch vụ cộng thêm (extra services)
 * mà partner có thể offer cho khách như:
 *   - Đưa đón sân bay
 *   - Hướng dẫn viên du lịch
 *   - Thuê xe riêng
 *   - Khách sạn 4* gần bãi biển
 *   - Vé tham quan ưu tiên
 *   - Ăn tối cao cấp
 *
 * Lưu dạng global catalog (không thuộc về partner nào cụ thể).
 * Khi partner áp dụng, partner sẽ tạo mapping bảng `service_addon_offerings`.
 *
 * Bảng chuẩn hoá, dùng ASCII column names để khớp convention chung.
 */
@Entity
@Table(name = "addon_services")
@Getter @Setter
public class AddonService {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** UUID public — dùng trên API/frontend, không leak numeric id. */
    @Column(name = "public_id", nullable = false, unique = true, columnDefinition = "CHAR(36)")
    private String publicId;

    /** Tên dịch vụ bằng tiếng Việt — luôn required (UI chính là VN). */
    @Column(nullable = false, length = 200)
    private String name;

    /** Tên tiếng Anh (phụ, có thể null). */
    @Column(name = "name_en", length = 200)
    private String nameEn;

    /** Slug duy nhất, không chứa dấu — dùng cho URL /travel-guide/<slug>. */
    @Column(nullable = false, unique = true, length = 220)
    private String slug;

    /** Mô tả ngắn tiếng Việt (1-2 câu). */
    @Column(name = "short_description", length = 500)
    private String shortDescription;

    /** Mô tả chi tiết — HTML/markdown tuỳ FE render. */
    @Column(columnDefinition = "TEXT")
    private String description;

    /** Icon dạng emoji hoặc Lucide icon name. */
    @Column(length = 20)
    private String icon;

    /** Ảnh đại diện — Cloudinary URL hoặc local upload. */
    @Column(name = "image_url", length = 500)
    private String imageUrl;

    /** Nhóm dịch vụ: airport, transport, guide, accommodation, food, ticket, other. */
    @Column(length = 50)
    private String category;

    /** Đơn vị tính giá: per_person, per_booking, per_day. */
    @Column(name = "pricing_unit", length = 30)
    private String pricingUnit = "per_booking";

    /** Giá cơ bản (VND). */
    @Column(nullable = false)
    private Long price = 0L;

    /** Giá tối đa (nếu khoảng giá — VD tuỳ loại xe). */
    @Column(name = "max_price")
    private Long maxPrice;

    /** Thời lượng ước tính (phút). */
    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    /** Nổi bật — hiện lên trang chủ. */
    @Column(nullable = false)
    private Boolean featured = false;

    /** active/inactive. */
    @Column(nullable = false)
    private Boolean active = true;

    /** Thứ tự hiển thị. */
    @Column(name = "display_order")
    private Integer displayOrder = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
