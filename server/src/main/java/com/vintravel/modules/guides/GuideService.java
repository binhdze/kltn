package com.vintravel.modules.guides;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class GuideService {

    private final TravelGuideRepository guideRepo;
    private final GuideCategoryRepository categoryRepo;
    private final PopularTagRepository tagRepo;
    private final UserRepository userRepo;

    // ============ Public ============

    public Page<TravelGuide> publicList(Long categoryId, String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 50),
            Sort.by(Sort.Direction.DESC, "publishedAt"));
        return guideRepo.search(TravelGuide.Status.published, categoryId, keyword, pageable);
    }

    public TravelGuide publicGet(String publicIdOrSlug) {
        return guideRepo.findByPublicId(publicIdOrSlug)
            .or(() -> guideRepo.findBySlug(publicIdOrSlug))
            .filter(guide -> guide.getStatus() == TravelGuide.Status.published)
            .orElseThrow(() -> ApiException.notFound("GUIDE_NOT_FOUND", "Không tìm thấy bài viết"));
    }

    public TravelGuide adminGet(String publicIdOrSlug) {
        return guideRepo.findByPublicId(publicIdOrSlug)
            .or(() -> guideRepo.findBySlug(publicIdOrSlug))
            .orElseThrow(() -> ApiException.notFound("GUIDE_NOT_FOUND", "Không tìm thấy bài viết"));
    }

    public List<GuideCategory> publicCategories() {
        return categoryRepo.findAllByOrderByDisplayOrderAsc();
    }

    public List<PopularTag> publicTags() {
        return tagRepo.findAllByOrderByDisplayOrderAsc();
    }

    // ============ Admin ============

    public Page<TravelGuide> adminList(Long categoryId, String keyword, TravelGuide.Status status,
                                        int page, int size) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 100),
            Sort.by(Sort.Direction.DESC, "createdAt"));
        TravelGuide.Status st = status != null ? status : TravelGuide.Status.published;
        return guideRepo.search(st, categoryId, keyword, pageable);
    }

    @Transactional
    public TravelGuide adminCreate(TravelGuide body) {
        if (body.getPublicId() == null) body.setPublicId(UUID.randomUUID().toString());
        if (body.getSlug() == null || body.getSlug().isBlank()) {
            body.setSlug(slugify(body.getTitle()));
        }
        if (body.getStatus() == null) body.setStatus(TravelGuide.Status.published);
        if (body.getReadTime() == null) body.setReadTime(5);
        if (body.getFeatured() == null) body.setFeatured(false);
        if (body.getPublishedAt() == null) body.setPublishedAt(LocalDateTime.now());
        // Author snapshot (chỉ set nếu request không có authorName)
        Long uid = CurrentUser.id();
        if (uid != null) {
            body.setAuthorId(uid);
            if (body.getAuthorName() == null || body.getAuthorName().isBlank()) {
                userRepo.findById(uid).ifPresent(u -> body.setAuthorName(u.getFullName()));
            }
        }
        return guideRepo.save(body);
    }

    @Transactional
    public TravelGuide adminUpdate(String publicId, TravelGuide body) {
        TravelGuide g = guideRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("GUIDE_NOT_FOUND", "Không tìm thấy bài viết"));
        if (body.getTitle() != null)   g.setTitle(body.getTitle());
        if (body.getSlug() != null)    g.setSlug(body.getSlug());
        if (body.getExcerpt() != null) g.setExcerpt(body.getExcerpt());
        if (body.getCategoryId() != null) g.setCategoryId(body.getCategoryId());
        if (body.getTagsJson() != null)   g.setTagsJson(body.getTagsJson());
        if (body.getReadTime() != null)   g.setReadTime(body.getReadTime());
        if (body.getHeroImage() != null)  g.setHeroImage(body.getHeroImage());
        if (body.getGalleryJson() != null) g.setGalleryJson(body.getGalleryJson());
        if (body.getSectionsJson() != null) g.setSectionsJson(body.getSectionsJson());
        if (body.getAuthorName() != null)   g.setAuthorName(body.getAuthorName());
        if (body.getAuthorAvatar() != null) g.setAuthorAvatar(body.getAuthorAvatar());
        if (body.getFeatured() != null)   g.setFeatured(body.getFeatured());
        if (body.getStatus() != null)     g.setStatus(body.getStatus());
        if (body.getPublishedAt() != null) g.setPublishedAt(body.getPublishedAt());
        return guideRepo.save(g);
    }

    @Transactional
    public void adminDelete(String publicId) {
        TravelGuide g = guideRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("GUIDE_NOT_FOUND", "Không tìm thấy bài viết"));
        guideRepo.delete(g);
    }

    // ============ Categories ============

    public List<GuideCategory> adminCategories() {
        return categoryRepo.findAllByOrderByDisplayOrderAsc();
    }

    @Transactional
    public GuideCategory adminCategoryCreate(GuideCategory body) {
        if (body.getCode() == null || body.getCode().isBlank()) {
            body.setCode(slugify(body.getLabel()));
        }
        if (categoryRepo.findByCode(body.getCode()).isPresent()) {
            throw ApiException.conflict("CODE_EXISTS", "Mã danh mục đã tồn tại");
        }
        if (body.getDisplayOrder() == null) body.setDisplayOrder(0);
        return categoryRepo.save(body);
    }

    @Transactional
    public GuideCategory adminCategoryUpdate(String code, GuideCategory body) {
        GuideCategory c = categoryRepo.findByCode(code)
            .orElseThrow(() -> ApiException.notFound("CATEGORY_NOT_FOUND", "Không tìm thấy danh mục"));
        if (body.getLabel() != null) c.setLabel(body.getLabel());
        if (body.getIcon() != null) c.setIcon(body.getIcon());
        if (body.getColor() != null) c.setColor(body.getColor());
        if (body.getDisplayOrder() != null) c.setDisplayOrder(body.getDisplayOrder());
        return categoryRepo.save(c);
    }

    @Transactional
    public void adminCategoryDelete(String code) {
        if (code.equals("all")) throw ApiException.badRequest("CANNOT_DELETE", "Không thể xóa danh mục 'all'");
        GuideCategory c = categoryRepo.findByCode(code)
            .orElseThrow(() -> ApiException.notFound("CATEGORY_NOT_FOUND", "Không tìm thấy danh mục"));
        categoryRepo.delete(c);
    }

    // ============ Tags ============

    @Transactional
    public List<PopularTag> adminUpdateTags(List<PopularTag> newTags) {
        tagRepo.deleteAll();
        if (newTags == null) newTags = List.of();
        for (int i = 0; i < newTags.size(); i++) {
            PopularTag t = newTags.get(i);
            if (t.getCode() == null || t.getCode().isBlank()) {
                t.setCode(slugify(t.getLabel()));
            }
            if (t.getDisplayOrder() == null) t.setDisplayOrder(i);
        }
        return tagRepo.saveAll(newTags);
    }

    // ============ helpers ============

    private String slugify(String s) {
        if (s == null) return "";
        return s.toLowerCase()
            .replaceAll("[đĐ]", "d")
            .replaceAll("[^a-z0-9\\s-]", "")
            .trim()
            .replaceAll("\\s+", "-");
    }
}
