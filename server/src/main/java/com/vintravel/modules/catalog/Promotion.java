package com.vintravel.modules.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "promotions")
@Getter @Setter
public class Promotion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, columnDefinition = "CHAR(36)")
    private String publicId;

    @Column(length = 255)
    private String title;

    @Column(length = 255)
    private String subtitle;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(length = 500)
    private String link;

    @Column(length = 80)
    private String badge;        // e.g. "GIẢM 50%", "FLASH SALE"

    @Column(name = "display_order")
    private Integer displayOrder = 0;

    @Column(nullable = false)
    private Boolean active = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
