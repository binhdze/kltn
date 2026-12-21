package com.vintravel.modules.catalog;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.vintravel.common.util.JsonHelper;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "hotel_rooms")
@Getter
@Setter
public class HotelRoom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "service_id", nullable = false)
    private Long serviceId;

    @Column(name = "room_type", nullable = false, length = 80)
    @JsonAlias({"roomType", "room_type"})
    private String roomType;

    @Column(name = "bed_type", length = 80)
    @JsonAlias({"bedType", "bed_type"})
    private String bedType;

    @Column(nullable = false)
    private Integer beds = 1;

    @Column(name = "max_guests", nullable = false)
    @JsonAlias({"maxGuests", "max_guests"})
    private Integer maxGuests = 2;

    @Column(nullable = false)
    private Long price;

    @Column(nullable = false)
    private Integer available = 0;

    @Column(name = "size_m2")
    @JsonAlias({"sizeM2", "size_m2"})
    private Integer sizeM2;

    /**
     * Jackson-friendly images column. Accept cả snake_case lẫn camelCase.
     * FE gửi array ["url1", "url2"] → tự serialize vào JSON column.
     */
    @Column(name = "images_json", columnDefinition = "TEXT")
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @JsonProperty("imagesJson")
    @JsonAlias({"images_json"})
    private String imagesJson = "[]";

    @Transient
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    private java.util.List<String> images;

    public String getImagesJson() { return imagesJson; }
    public void setImagesJson(String imagesJson) { this.imagesJson = imagesJson; }

    public java.util.List<String> getImages() {
        if (images != null) return images;
        return imagesJson != null ? JsonHelper.toStringList(imagesJson) : java.util.Collections.emptyList();
    }
    public void setImages(java.util.List<String> images) {
        this.images = images;
        if (images != null) this.imagesJson = JsonHelper.toJson(images);
    }

    @Column(name = "amenities_json", columnDefinition = "TEXT")
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @JsonProperty("amenitiesJson")
    @JsonAlias({"amenities_json"})
    private String amenitiesJson = "[]";

    @Transient
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    private java.util.List<String> amenities;

    public String getAmenitiesJson() { return amenitiesJson; }
    public void setAmenitiesJson(String amenitiesJson) { this.amenitiesJson = amenitiesJson; }

    public java.util.List<String> getAmenities() {
        if (amenities != null) return amenities;
        return amenitiesJson != null ? JsonHelper.toStringList(amenitiesJson) : java.util.Collections.emptyList();
    }
    public void setAmenities(java.util.List<String> amenities) {
        this.amenities = amenities;
        if (amenities != null) this.amenitiesJson = JsonHelper.toJson(amenities);
    }

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
