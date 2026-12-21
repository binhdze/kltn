package com.vintravel.modules.guides.dto;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.modules.guides.TravelGuide;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Map;

public record GuideDTO(
    Long id,
    String publicId,
    String slug,
    String title,
    String excerpt,
    Long categoryId,
    String categoryCode,
    String categoryLabel,
    List<String> tags,
    Integer readTime,
    String heroImage,
    List<String> gallery,
    List<Map<String, Object>> sections,
    Long authorId,
    String authorName,
    String authorAvatar,
    Map<String, Object> author,           // FE expect { name, avatar }
    Boolean featured,
    String status,
    LocalDateTime publishedAt,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final TypeReference<List<String>> LIST_OF_STRING = new TypeReference<>() {};
    private static final TypeReference<List<Map<String, Object>>> LIST_OF_MAP = new TypeReference<>() {};

    public static GuideDTO from(TravelGuide g) {
        Map<String, Object> author = g.getAuthorName() != null
            ? Map.of("name", g.getAuthorName(), "avatar",
                g.getAuthorAvatar() != null ? g.getAuthorAvatar() : "")
            : Map.of("name", "Admin", "avatar", "");
        return new GuideDTO(
            g.getId(),
            g.getPublicId(),
            g.getSlug(),
            g.getTitle(),
            g.getExcerpt(),
            g.getCategoryId(),
            null, null,
            parseList(g.getTagsJson()),
            g.getReadTime(),
            g.getHeroImage(),
            parseList(g.getGalleryJson()),
            parseMapList(g.getSectionsJson()),
            g.getAuthorId(),
            g.getAuthorName(),
            g.getAuthorAvatar(),
            author,
            g.getFeatured(),
            g.getStatus() != null ? g.getStatus().name() : null,
            g.getPublishedAt(),
            g.getCreatedAt(),
            g.getUpdatedAt()
        );
    }

    public GuideDTO withCategory(String code, String label) {
        return new GuideDTO(
            id, publicId, slug, title, excerpt, categoryId,
            code, label, tags, readTime, heroImage, gallery, sections,
            authorId, authorName, authorAvatar, author,
            featured, status, publishedAt, createdAt, updatedAt
        );
    }

    private static List<String> parseList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try { return MAPPER.readValue(json, LIST_OF_STRING); }
        catch (Exception e) { return Collections.emptyList(); }
    }

    private static List<Map<String, Object>> parseMapList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try { return MAPPER.readValue(json, LIST_OF_MAP); }
        catch (Exception e) { return Collections.emptyList(); }
    }
}
