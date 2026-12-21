package com.vintravel.modules.catalog;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.Setter;

/**
 * Destination với số lượng service (hotel + tour + activity + combo) đang active.
 * FE map: { id, publicId, name, image, region, serviceCount, slug }
 */
@Getter @Setter
public class DestinationDTO {

    private Long id;
    @JsonProperty("publicId")
    private String publicId;
    private String name;
    private String slug;
    private String region;
    private String country;
    @JsonProperty("imageUrl")
    private String imageUrl;
    private String description;
    private Boolean active;
    @JsonProperty("displayOrder")
    private Integer displayOrder;
    /** Tổng số service (hotel/tour/activity/combo) đang active ở điểm đến này */
    @JsonProperty("serviceCount")
    private Long serviceCount;

    public DestinationDTO(Destination d) {
        this.id = d.getId();
        this.publicId = d.getPublicId();
        this.name = d.getName();
        this.slug = d.getSlug();
        this.region = d.getRegion();
        this.country = d.getCountry();
        this.imageUrl = d.getImageUrl();
        this.description = d.getDescription();
        this.active = d.getActive();
        this.displayOrder = d.getDisplayOrder();
    }
}
