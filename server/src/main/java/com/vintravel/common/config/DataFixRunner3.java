package com.vintravel.common.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.common.storage.FileStorageService;
import com.vintravel.modules.catalog.Banner;
import com.vintravel.modules.catalog.BannerRepository;
import com.vintravel.modules.catalog.Destination;
import com.vintravel.modules.catalog.DestinationRepository;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * DataFixRunner3 — Upload mọi URL ảnh ngoài (Unsplash, ...) còn tồn tại
 * trong DB lên Cloudinary, rồi ghi lại secure_url Cloudinary vào DB.
 *
 * Lý do: Ảnh phải được lưu trên Cloudinary (CDN của project), không lưu
 * link ngoài. URL Cloudinary có dạng https://res.cloudinary.com/...
 * Idempotent: nếu URL đã là Cloudinary thì bỏ qua.
 */
@Slf4j
@Component
@Profile("!prod")
@RequiredArgsConstructor
@Order(3) // chạy sau DataFixRunner2
public class DataFixRunner3 implements CommandLineRunner {

    private final BannerRepository bannerRepo;
    private final DestinationRepository destRepo;
    private final ServiceRepository serviceRepo;
    private final FileStorageService fileStorage;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public void run(String... args) {
        log.info("[DataFixRunner3] Quét & upload ảnh ngoài → Cloudinary...");

        final int[] totalScanned = { 0 };
        final int[] totalUploaded = { 0 };

        // 1. Services: cập nhật từng URL trong images_json
        List<ServiceEntity> services = serviceRepo.findAll();
        for (ServiceEntity s : services) {
            String json = s.getImagesJson();
            if (json == null || json.isBlank()) continue;
            String updated = processJsonArray(json, "services", totalScanned, totalUploaded);
            if (!updated.equals(json)) {
                s.setImagesJson(updated);
                serviceRepo.save(s);
                log.info("[DataFixRunner3] Service {} images updated", s.getPublicId());
            }
        }

        // 2. Banners
        for (Banner b : bannerRepo.findAll()) {
            final String url = b.getImageUrl();
            if (url == null || url.isBlank()) continue;
            totalScanned[0]++;
            if (shouldSkipUpload(url)) continue;
            String uploaded = fileStorage.uploadFromUrl(url, "banners");
            if (uploaded != null) {
                b.setImageUrl(uploaded);
                bannerRepo.save(b);
                totalUploaded[0]++;
                log.info("[DataFixRunner3] Banner {} → Cloudinary", b.getPublicId());
            }
        }

        // 3. Destinations
        for (Destination d : destRepo.findAll()) {
            final String url = d.getImageUrl();
            if (url == null || url.isBlank()) continue;
            totalScanned[0]++;
            if (shouldSkipUpload(url)) continue;
            String uploaded = fileStorage.uploadFromUrl(url, "destinations");
            if (uploaded != null) {
                d.setImageUrl(uploaded);
                destRepo.save(d);
                totalUploaded[0]++;
                log.info("[DataFixRunner3] Destination {} → Cloudinary", d.getPublicId());
            }
        }

        log.info("[DataFixRunner3] Hoàn tất. Quét {} URL, upload {} lên Cloudinary.",
            totalScanned[0], totalUploaded[0]);
    }

    /** Xử lý JSON array kiểu ["url1","url2"]. */
    private String processJsonArray(String json, String subDir,
                                    int[] scanned, int[] uploaded) {
        try {
            List<String> urls = objectMapper.readValue(json, new TypeReference<>() {});
            boolean changed = false;
            for (int i = 0; i < urls.size(); i++) {
                String url = urls.get(i);
                if (url == null || url.isBlank()) continue;
                scanned[0]++;
                if (shouldSkipUpload(url)) continue;
                String cdnUrl = fileStorage.uploadFromUrl(url, subDir);
                if (cdnUrl != null) {
                    urls.set(i, cdnUrl);
                    uploaded[0]++;
                    changed = true;
                }
            }
            return changed ? objectMapper.writeValueAsString(urls) : json;
        } catch (Exception e) {
            log.warn("[DataFixRunner3] Không parse được JSON ảnh: {}", e.getMessage());
            return json;
        }
    }

    /**
     * Chỉ chuyển các URL http(s) bên ngoài sang CDN. Ảnh tương đối (/images/...)
     * là tài nguyên hợp lệ do frontend phục vụ, không phải file hệ thống của backend;
     * cố upload các đường dẫn này sẽ gây lỗi "file not found" ở mỗi lần khởi động.
     */
    private boolean shouldSkipUpload(String url) {
        if (url == null || url.isBlank()) return true;
        String normalized = url.trim().toLowerCase();
        return normalized.contains("res.cloudinary.com")
            || normalized.startsWith("/")
            || normalized.startsWith("./")
            || normalized.startsWith("../")
            || (!normalized.startsWith("http://") && !normalized.startsWith("https://"));
    }
}
