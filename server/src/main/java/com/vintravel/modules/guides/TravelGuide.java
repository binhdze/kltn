package com.vintravel.modules.guides;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "travel_guides")
@Getter @Setter
@NoArgsConstructor
public class TravelGuide {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, length = 36)
    private String publicId;

    @Column(nullable = false, unique = true, length = 300)
    private String slug;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(length = 500)
    private String excerpt;

    @Column(name = "category_id")
    @JsonProperty("categoryId")
    @JsonAlias("category_id")
    private Long categoryId;

    @Column(name = "tags_json", columnDefinition = "TEXT")
    @JsonProperty("tagsJson")
    @JsonAlias("tags_json")
    private String tagsJson;

    @Column(name = "read_time", nullable = false)
    @JsonAlias("read_time")
    private Integer readTime = 5;

    @Column(name = "hero_image", length = 500)
    @JsonProperty("heroImage")
    @JsonAlias("hero_image")
    private String heroImage;

    @Column(name = "gallery_json", columnDefinition = "TEXT")
    @JsonProperty("galleryJson")
    @JsonAlias("gallery_json")
    private String galleryJson;

    @Column(name = "sections_json", columnDefinition = "TEXT")
    @JsonProperty("sectionsJson")
    @JsonAlias("sections_json")
    private String sectionsJson;

    @Column(name = "author_id")
    @JsonProperty("authorId")
    @JsonAlias("author_id")
    private Long authorId;

    @Column(name = "author_name", length = 120)
    @JsonProperty("authorName")
    @JsonAlias("author_name")
    private String authorName;

    @Column(name = "author_avatar", length = 500)
    @JsonProperty("authorAvatar")
    @JsonAlias("author_avatar")
    private String authorAvatar;

    @Column(nullable = false)
    private Boolean featured = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.published;

    @Column(name = "published_at")
    @JsonProperty("publishedAt")
    @JsonAlias("published_at")
    private LocalDateTime publishedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum Status { draft, published }
}
