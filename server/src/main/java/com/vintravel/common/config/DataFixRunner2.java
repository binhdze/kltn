package com.vintravel.common.config;

import com.vintravel.modules.catalog.BannerRepository;
import com.vintravel.modules.catalog.DestinationRepository;
import com.vintravel.modules.catalog.ServiceRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * DataFixRunner2 — dọn dẹp các URL Cloudinary không hợp lệ trong DB
 * (do seed demo cũ dùng cloud_name "prod").
 *
 * Chiến lược: thay mọi image_url / images_json chứa "res.cloudinary.com/prod/"
 * (seed demo cũ) bằng placeholder local của hệ thống. Không dùng Unsplash vì:
 *  - Vi phạm nguyên tắc "không mock image nghiệp vụ"
 *  - Phụ thuộc bên thứ 3, không đáng tin cậy
 *  - Cloudinary URL lỗi cần được upload lại qua DataFixRunner3 hoặc admin
 */
@Slf4j
@Component
@Profile("!prod")
@RequiredArgsConstructor
@Order(1) // chạy trước DataFixRunner3
public class DataFixRunner2 implements CommandLineRunner {

    private final BannerRepository bannerRepo;
    private final DestinationRepository destRepo;
    private final ServiceRepository serviceRepo;

    @PersistenceContext
    private EntityManager em;

    // Placeholder local (frontend public/placeholder.svg).
    // Dùng đường dẫn tương đối vì frontend serve qua Vite/Webpack.
    // Khi admin upload ảnh thật, placeholder sẽ được thay thế tự động.
    private static final String PLACEHOLDER = "/placeholder.svg";

    @Override
    @Transactional
    public void run(String... args) {
        log.info("[DataFixRunner2] Dọn dẹp URL Cloudinary lỗi...");
        // Banners
        bannerRepo.findAll().forEach(b -> {
            if (isBroken(b.getImageUrl())) {
                String fixed = PLACEHOLDER;
                b.setImageUrl(fixed);
                bannerRepo.save(b);
                log.info("[DataFixRunner2] Banner {} → {}", b.getPublicId(), fixed);
            }
        });
        // Destinations
        destRepo.findAll().forEach(d -> {
            if (isBroken(d.getImageUrl())) {
                String fixed = PLACEHOLDER;
                d.setImageUrl(fixed);
                destRepo.save(d);
                log.info("[DataFixRunner2] Destination {} → {}", d.getPublicId(), fixed);
            }
        });
        // Services (ảnh nằm trong cột images_json)
        serviceRepo.findAll().forEach(s -> {
            String imagesJson = s.getImagesJson();
            if (imagesJson != null && imagesJson.contains("res.cloudinary.com/prod")) {
                String safeJson = "[\"" + PLACEHOLDER + "\"]";
                s.setImagesJson(safeJson);
                serviceRepo.save(s);
                log.info("[DataFixRunner2] Service {} images → {}", s.getPublicId(), safeJson);
            }
        });
        log.info("[DataFixRunner2] Hoàn tất.");
    }

    private boolean isBroken(String url) {
        if (url == null || url.isBlank()) return true;
        if (url.contains("res.cloudinary.com/prod")) return true;
        // các URL mà runtime không truy cập được — ví dụ: img-final.png cố ý
        if (url.contains("/prod/img-final")) return true;
        return false;
    }
}
