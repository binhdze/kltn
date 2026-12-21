package com.vintravel.common.storage;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;


/**
 * Controller xử lý upload và download file.
 *
 * Upload: POST /api/files/upload/{subDir}  (authenticated)
 *   - subDir là whitelist: avatars, partners, services, rooms, tours, destinations,
 *                          banners, promotions, blogs, reviews, homepage
 *   - PARTNER + ADMIN: tất cả subDir
 *   - USER: chỉ "avatars" và "reviews"
 *   - Trả về URL công khai (Cloudinary hoặc local)
 *
 * Serve: GET /api/files/{*path}           (public)
 *   - local file: đọc & trả về nội dung
 *   - Cloudinary URL: redirect tới CDN
 */
@RestController
@RequestMapping("/files")
@Slf4j
public class FileController {

    private final FileStorageService storage;

    @Value("${storage.base-url:/api/files}")
    private String baseUrl;

    // Whitelist các subDir cho phép upload — đảm bảo Cloudinary folder structure rõ ràng.
    // Lưu ý: "avatars" và "reviews" là subDir chung cho MỌI role (user/partner/admin đều có
    // avatar và có thể review). Các subDir nghiệp vụ khác chỉ dành cho admin + partner.
    private static final java.util.Set<String> ADMIN_PARTNER_DIRS = java.util.Set.of(
        "partners", "services", "rooms", "tours", "destinations",
        "banners", "promotions", "blogs", "homepage", "hero", "categories",
        "transport", "flights", "buses", "trains", "guides"
    );
    private static final java.util.Set<String> COMMON_USER_DIRS = java.util.Set.of(
        "avatars", "reviews"
    );

    public FileController(FileStorageService storage) {
        this.storage = storage;
    }

    /**
     * Upload file lên thư mục con.
     * POST /api/files/upload/{subDir}
     * Trả về { url, publicId, originalName, size }.
     *
     * Authorization:
     *  - subDir nằm trong ADMIN_PARTNER_DIRS  →  chỉ ADMIN hoặc PARTNER
     *  - subDir nằm trong COMMON_USER_DIRS    →  USER, PARTNER, ADMIN (mọi role đã đăng nhập)
     *  - ngoài whitelist                     →  403
     */
    @PostMapping("/upload/{subDir}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<UploadResponse> upload(
            @PathVariable String subDir,
            @RequestParam("file") MultipartFile file,
            org.springframework.security.core.Authentication auth) {

        // Validate subDir whitelist
        String normalizedSubDir = subDir.toLowerCase().trim();
        boolean isAdminOrPartner = auth.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")
                        || a.getAuthority().equals("ROLE_PARTNER"));
        boolean allowed = (isAdminOrPartner && ADMIN_PARTNER_DIRS.contains(normalizedSubDir))
                       || COMMON_USER_DIRS.contains(normalizedSubDir);

        // Log chi tiết để debug khi bị 403
        log.info("[FileController.upload] subDir='{}' user='{}' authorities={} isAdminOrPartner={} allowed={}",
            normalizedSubDir, auth.getName(), auth.getAuthorities(), isAdminOrPartner, allowed);

        if (!allowed) {
            throw ApiException.forbidden("UPLOAD_DIR_DENIED",
                "Bạn không có quyền upload vào thư mục '" + normalizedSubDir + "'");
        }

        FileStorageService.UploadResult result = storage.upload(file, normalizedSubDir);
        return ResponseEntity.ok(new UploadResponse(
            result.url(),
            result.publicId(),
            file.getOriginalFilename(),
            file.getSize()
        ));
    }

    /**
     * Xóa file (Cloudinary hoặc local) — chỉ admin hoặc partner.
     * Body: { url: "...", publicId?: "..." }
     */
    @DeleteMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@RequestBody java.util.Map<String, String> body) {
        String url = body != null ? body.get("url") : null;
        if (url == null || url.isBlank()) {
            throw ApiException.badRequest("URL_REQUIRED", "Thiếu trường 'url'");
        }
        storage.delete(url);
        return ResponseEntity.noContent().build();
    }

    /**
     * Serve file từ local storage.
     * GET /api/files/{subDir}/{fileName}
     * (Cloudinary URLs đã là CDN URL, FE gọi trực tiếp không qua endpoint này)
     */
    @GetMapping("/{*path}")
    public ResponseEntity<ByteArrayResource> serve(@PathVariable String path) {
        String key = FileStorageService.validateObjectPath(path);
        boolean privateDocument = key.toLowerCase(java.util.Locale.ROOT).startsWith("partner-licenses/");
        if (privateDocument && !CurrentUser.isAdmin()) {
            throw ApiException.forbidden("FILE_ACCESS_DENIED", "Chỉ quản trị viên được xem giấy phép.");
        }

        // Local và S3 dùng chung ObjectStorage; S3 bucket giữ private và backend
        // stream nội dung về sau khi kiểm tra storage key.
        String url = baseUrl + "/" + key;
        StoredObject object = storage.read(url);
        String contentType = object.contentType() == null ? "application/octet-stream" : object.contentType();
        privateDocument |= MediaType.APPLICATION_PDF_VALUE.equalsIgnoreCase(contentType);
        if (privateDocument && !CurrentUser.isAdmin()) {
            throw ApiException.forbidden("FILE_ACCESS_DENIED", "Chỉ quản trị viên được xem giấy phép.");
        }

        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(contentType))
            .header("X-Content-Type-Options", "nosniff")
            .header(HttpHeaders.CACHE_CONTROL, privateDocument ? "no-store" : "private, max-age=3600")
            .header(HttpHeaders.CONTENT_DISPOSITION,
                org.springframework.http.ContentDisposition.inline()
                    .filename(key.substring(key.lastIndexOf('/') + 1), java.nio.charset.StandardCharsets.UTF_8)
                    .build().toString())
            .body(new ByteArrayResource(object.bytes()));
    }

    // ======================== Response record ========================
    public record UploadResponse(String url, String publicId, String originalName, long size) {}
}
