package com.vintravel.modules.catalog;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "services")
@Getter @Setter
public class ServiceEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, length = 36)
    private String publicId;

    @Column(name = "partner_id", nullable = false)
    private Long partnerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ServiceType type;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(length = 300, unique = true)
    private String slug;

    @Column(length = 200)
    private String location;

    @Column(precision = 10, scale = 7)
    private BigDecimal latitude;

    @Column(precision = 10, scale = 7)
    private BigDecimal longitude;

    @Column(name = "destination_id")
    private Long destinationId;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "short_description", length = 500)
    private String shortDescription;

    @Column(nullable = false)
    private Long price;

    @Column(name = "original_price")
    private Long originalPrice;

    @Column(name = "discount_percent")
    private Integer discountPercent = 0;

    @Column(precision = 2, scale = 1)
    private BigDecimal rating = BigDecimal.ZERO;

    @Column(name = "review_count")
    private Integer reviewCount = 0;

    @Column(name = "view_count")
    private Integer viewCount = 0;

    @Column(name = "max_guests")
    private Integer maxGuests;

    @Column(name = "pickup_info", columnDefinition = "TEXT")
    private String pickupInfo;

    @Column(name = "cancellation_policy", columnDefinition = "TEXT")
    private String cancellationPolicy;

    @Column(length = 80)
    private String duration;

    /**
     * Cột JSON array lưu dưới dạng String. Jackson với SNAKE_CASE mặc định map key
     * "images_json" → field này. Tuy nhiên FE (và Postman thường gửi) dùng camelCase
     * "images" → thêm @JsonAlias để Jackson nhận cả hai.
     * Custom setter chấp nhận cả String (JSON) lẫn List<String> để không phải sửa FE.
     * Lombok @Setter ở class-level sẽ skip field này vì đã có setImagesJson() defined.
     */
    @JsonAlias({"images", "imagesList"})
    @Column(name = "images_json", columnDefinition = "TEXT")
    private String imagesJson;

    public void setImagesJson(Object value) {
        this.imagesJson = normalizeJsonField(value);
    }

    @JsonAlias({"amenities", "amenitiesList"})
    @Column(name = "amenities_json", columnDefinition = "TEXT")
    private String amenitiesJson;

    public void setAmenitiesJson(Object value) {
        this.amenitiesJson = normalizeJsonField(value);
    }

    @JsonAlias({"includes", "includesList"})
    @Column(name = "includes_json", columnDefinition = "TEXT")
    private String includesJson;

    public void setIncludesJson(Object value) {
        this.includesJson = normalizeJsonField(value);
    }

    @JsonAlias({"tags", "tagsList"})
    @Column(name = "tags_json", columnDefinition = "TEXT")
    private String tagsJson;

    public void setTagsJson(Object value) {
        this.tagsJson = normalizeJsonField(value);
    }

    @Column(name = "category_extra", length = 50)
    private String categoryExtra;

    @Column(name = "origin_city", length = 100)
    private String originCity;

    @Column(name = "destination_city", length = 100)
    private String destinationCity;

    @Column(length = 120)
    private String airline;

    @Column(length = 120)
    private String operator;

    @Column(name = "flight_number", length = 20)
    private String flightNumber;

    @Column(name = "train_number", length = 20)
    private String trainNumber;

    @Column(name = "bus_number", length = 20)
    private String busNumber;

    @Column(length = 120)
    private String aircraft;

    @Column(name = "cabin_class", length = 40)
    private String cabinClass;

    @JsonAlias({"carriageTypes", "carriageTypesList"})
    @Column(name = "carriage_types_json", columnDefinition = "TEXT")
    private String carriageTypesJson;

    public void setCarriageTypesJson(Object value) {
        this.carriageTypesJson = normalizeJsonField(value);
    }

    @Column(name = "bus_type", length = 80)
    private String busType;

    @Column(name = "seats_available")
    private Integer seatsAvailable;

    @Column(length = 255)
    private String baggage;

    @Column(name = "origin_station", length = 255)
    private String originStation;

    @Column(name = "destination_station", length = 255)
    private String destinationStation;

    @Column(name = "departure_time")
    private java.time.LocalTime departureTime;

    @Column(name = "arrival_time")
    private java.time.LocalTime arrivalTime;

    @Column(nullable = false)
    private Boolean featured = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.pending;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    private String rejectReason;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "approved_by")
    private Long approvedBy;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum ServiceType { hotel, tour, activity, combo, flight, train, bus }
    public enum Status      { draft, pending, active, inactive, rejected }

    /**
     * Chuẩn hóa giá trị cho các cột JSON (images_json, amenities_json, ...):
     *   - String hợp lệ: giữ nguyên
     *   - String không phải JSON: trả null (để service-layer xử lý tiếp hoặc bỏ qua)
     *   - Collection (List/Set): JSON.stringify về mảng
     *   - null: trả null
     *
     * Service layer (ServiceCatalogService.asJson) sẽ chạy tiếp validate + chống base64.
     * Dùng ObjectMapper riêng để tránh circular dep với service-layer.
     */
    private static String normalizeJsonField(Object value) {
        if (value == null) return null;
        if (value instanceof String s) {
            String trimmed = s.trim();
            if (trimmed.isEmpty()) return "[]";
            // Nếu là JSON hợp lệ → giữ nguyên
            if ((trimmed.startsWith("[") && trimmed.endsWith("]"))
                || (trimmed.startsWith("\"") && trimmed.endsWith("\""))) {
                return trimmed;
            }
            // Không phải JSON: trả null để service-layer bỏ qua
            return null;
        }
        if (value instanceof java.util.Collection<?> coll) {
            try {
                return new com.fasterxml.jackson.databind.ObjectMapper()
                    .writeValueAsString(coll);
            } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
                return null;
            }
        }
        return null;
    }
}
