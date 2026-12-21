package com.vintravel.common.storage;

import com.cloudinary.Cloudinary;
import com.cloudinary.Transformation;
import com.vintravel.common.api.ApiException;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Service upload file — tự động chọn Cloudinary nếu credentials có sẵn,
 * không thì fallback về local filesystem.
 */
@Service
@Slf4j
public class FileStorageService {

    // ===== Local storage =====
    @Value("${storage.upload-dir:uploads}")
    private String uploadDir;

    @Value("${storage.base-url:/api/files}")
    private String baseUrl;

    // ===== Cloudinary =====
    private final Cloudinary cloudinary;
    private final boolean cloudinaryEnabled;
    private final ObjectStorage objectStorage;
    private final String storageType;

    // ===== Allowed types / size =====
    private static final Set<String> ALLOWED_TYPES = Set.of(
        "image/jpeg", "image/png", "image/webp", "image/gif",
        "application/pdf"
    );
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

    // ===== Init =====
    private Path uploadPath;

    public FileStorageService(
            @Autowired(required = false) Cloudinary cloudinary,
            @Value("${cloudinary.enabled:false}") boolean cloudinaryEnabled,
            ObjectStorage objectStorage,
            @Value("${storage.type:local}") String storageType) {
        this.cloudinary = cloudinary;
        this.cloudinaryEnabled = cloudinaryEnabled && cloudinary != null;
        this.objectStorage = objectStorage;
        this.storageType = storageType == null ? "local" : storageType;
    }

    @PostConstruct
    public void init() {
        if (!cloudinaryEnabled && "local".equalsIgnoreCase(storageType)) {
            uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
            try {
                Files.createDirectories(uploadPath);
                log.info("[FileStorage] Dùng LOCAL storage: {}", uploadPath);
            } catch (IOException e) {
                throw new RuntimeException("Không thể tạo thư mục upload: " + uploadPath, e);
            }
        } else if (cloudinaryEnabled) {
            log.info("[FileStorage] Dùng CLOUDINARY (cloud={})", cloudinary.config.cloudName);
        } else {
            log.info("[FileStorage] Dùng object storage: {}", storageType.toUpperCase());
        }
    }

    // ======================== Public API ========================

    /**
     * Upload file, trả về UploadResult gồm URL + publicId (Cloudinary) hoặc URL local.
     */
    public UploadResult upload(MultipartFile file, String subDir) {
        boolean privateDocument = "partner-licenses".equals(subDir);
        validate(file, privateDocument);
        if (cloudinaryEnabled && !privateDocument) {
            return uploadToCloudinary(file, subDir);
        }
        return uploadToObjectStorage(file, subDir);
    }

    /**
     * Xóa file theo URL.
     */
    public void delete(String url) {
        if (url == null || url.isBlank()) return;
        if (url.contains("res.cloudinary.com") && cloudinary != null) {
            deleteFromCloudinary(url);
        } else {
            deleteFromObjectStorage(url);
        }
    }

    /** Đọc file từ local hoặc S3 thông qua cùng một storage key. */
    public StoredObject read(String url) {
        String key = storageKeyFromUrl(url);
        try {
            return objectStorage.read(key);
        } catch (java.io.FileNotFoundException exception) {
            throw ApiException.notFound("FILE_NOT_FOUND", "File không tìm thấy");
        } catch (Exception exception) {
            log.error("[FileStorage/{}] Read failed {}: {}", storageType, key, exception.getMessage());
            throw new ApiException(500, "FILE_READ_FAILED", "Không thể đọc file");
        }
    }

    /**
     * Trả về URL ảnh đã resize (Cloudinary transformation) hoặc URL gốc.
     *
     * @param url   URL gốc (Cloudinary CDN hoặc local)
     * @param width chiều rộng mong muốn (null → không resize)
     */
    public String getResizedUrl(String url, Integer width) {
        if (url == null || url.isBlank() || width == null || width <= 0) return url;
        if (!cloudinaryEnabled) return url;

        String publicId = extractPublicId(url);
        if (publicId == null) return url;

        try {
            return cloudinary.url()
                .transformation(new Transformation().width(width).crop("fill").gravity("auto"))
                .generate(publicId);
        } catch (Exception e) {
            log.warn("[Cloudinary] Transform failed: {}", e.getMessage());
            return url;
        }
    }

    /**
     * Tải ảnh từ URL bên ngoài (vd: Unsplash) rồi upload lên Cloudinary,
     * trả về Cloudinary secure_url.
     *
     * @param externalUrl URL ảnh nguồn (phải là http/https)
     * @param subDir      thư mục con trong Cloudinary (vd: "activities", "banners")
     * @return Cloudinary URL (secure_url), hoặc null nếu lỗi
     */
    @SuppressWarnings("unchecked")
    public String uploadFromUrl(String externalUrl, String subDir) {
        if (externalUrl == null || externalUrl.isBlank()) return null;
        if (!cloudinaryEnabled || cloudinary == null) {
            log.warn("[FileStorage] Cloudinary chưa bật — bỏ qua uploadFromUrl: {}", externalUrl);
            return null;
        }
        try {
            String publicId = "vintravel_" + sanitize(subDir) + "_" + UUID.randomUUID();
            Map<String, Object> params = Map.of(
                "folder", "vintravel/" + sanitize(subDir),
                "public_id", publicId,
                "use_filename", false,
                "unique_filename", true,
                "overwrite", false
            );
            Map<String, Object> result = cloudinary.uploader().upload(externalUrl, params);
            String url = (String) result.get("secure_url");
            log.info("[FileStorage/CLOUDINARY] uploadFromUrl OK: {} → {}", externalUrl, url);
            return url;
        } catch (Exception e) {
            log.error("[FileStorage/CLOUDINARY] uploadFromUrl FAIL {}: {}", externalUrl, e.getMessage());
            return null;
        }
    }

    // ======================== Local Storage ========================

    private UploadResult uploadToObjectStorage(MultipartFile file, String subDir) {
        String extension = getExtension(file.getOriginalFilename());
        String fileName = UUID.randomUUID() + "." + extension;
        String key = sanitize(subDir).replace(File.separatorChar, '/') + "/" + fileName;
        try {
            objectStorage.save(key, file.getBytes(), file.getContentType());
            log.info("[FileStorage/{}] Uploaded: {}", storageType.toUpperCase(), key);
            return new UploadResult(baseUrl + "/" + key, key, fileName);
        } catch (Exception exception) {
            log.error("[FileStorage/{}] Upload failed {}: {}", storageType, key, exception.getMessage());
            throw new ApiException(500, "UPLOAD_FAILED", "Không thể lưu file");
        }
    }

    private void deleteFromObjectStorage(String url) {
        String key = storageKeyFromUrl(url);
        try {
            objectStorage.delete(key);
            log.info("[FileStorage/{}] Deleted: {}", storageType.toUpperCase(), key);
        } catch (Exception exception) {
            log.warn("[FileStorage/{}] Delete failed {}: {}", storageType, key, exception.getMessage());
        }
    }

    private String storageKeyFromUrl(String url) {
        if (url == null || !url.startsWith(baseUrl + "/")) {
            throw ApiException.badRequest("INVALID_PATH", "Đường dẫn file không thuộc hệ thống");
        }
        return validateObjectPath(url.substring((baseUrl + "/").length()));
    }

    static String validateObjectPath(String path) {
        String key = path.replaceFirst("^/+", "");
        for (String segment : key.split("/", -1)) {
            if (segment.isBlank() || segment.endsWith(".") || segment.endsWith(" ")
                    || segment.indexOf('\\') >= 0 || segment.indexOf(':') >= 0
                    || segment.chars().anyMatch(Character::isISOControl)) {
                throw ApiException.badRequest("INVALID_PATH", "Đường dẫn không hợp lệ");
            }
        }
        return key;
    }

    private UploadResult uploadToLocal(MultipartFile file, String subDir) {
        String extension = getExtension(file.getOriginalFilename());
        String fileName = UUID.randomUUID() + "." + extension;
        Path targetDir = uploadPath.resolve(sanitize(subDir));
        Path targetPath = targetDir.resolve(fileName);

        try {
            Files.createDirectories(targetDir);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            String relativePath = subDir + "/" + fileName;
            String url = baseUrl + "/" + relativePath;
            log.info("[FileStorage/LOCAL] Uploaded: {}", relativePath);
            // Local: không có Cloudinary public_id; trả null để caller biết
            return new UploadResult(url, null, fileName);
        } catch (IOException e) {
            log.error("[FileStorage/LOCAL] Write failed: {}", e.getMessage());
            throw new ApiException(500, "UPLOAD_FAILED", "Lỗi khi lưu file: " + e.getMessage());
        }
    }

    private void deleteFromLocal(String url) {
        String relative = url.replace(baseUrl + "/", "");
        Path filePath = uploadPath.resolve(sanitize(relative));
        try {
            Files.deleteIfExists(filePath);
            log.info("[FileStorage/LOCAL] Deleted: {}", relative);
        } catch (IOException e) {
            log.warn("[FileStorage/LOCAL] Delete failed {}: {}", relative, e.getMessage());
        }
    }

    public Path resolvePath(String url) {
        String relative = url.replace(baseUrl + "/", "");
        Path base = uploadPath.toAbsolutePath().normalize();
        Path target = base.resolve(sanitize(relative)).normalize();
        // SECURITY (SEC-03): chặn path traversal. Nếu kết quả không nằm trong `base`,
        // throw error → endpoint sẽ trả 400/403.
        if (!target.startsWith(base)) {
            log.warn("[FileStorage] Path traversal attempt: url={}, resolved={}", url, target);
            throw new ApiException(400, "INVALID_PATH", "Đường dẫn không hợp lệ");
        }
        return target;
    }

    // ======================== Cloudinary ========================

    @SuppressWarnings("unchecked")
    private UploadResult uploadToCloudinary(MultipartFile file, String subDir) {
        // Cloudinary v2 API: uploader().upload(File, Map)
        // Ghi file ra temp trước
        File tempFile = null;
        try {
            String extension = getExtension(file.getOriginalFilename());
            tempFile = File.createTempFile("cloudinary_", "." + extension);
            file.transferTo(tempFile);

            String publicId = "vintravel_" + subDir + "_" + UUID.randomUUID();

            Map<String, Object> params = Map.of(
                "folder", "vintravel/" + subDir,
                "public_id", publicId,
                "use_filename", false,
                "unique_filename", true,
                "overwrite", false
            );

            Map<String, Object> result = cloudinary.uploader().upload(tempFile, params);
            String url = (String) result.get("secure_url");
            String returnedPublicId = (String) result.get("public_id");

            log.info("[FileStorage/CLOUDINARY] Uploaded: {} → {}", returnedPublicId, url);
            return new UploadResult(url, returnedPublicId, file.getOriginalFilename());

        } catch (IOException e) {
            log.error("[FileStorage/CLOUDINARY] Temp file error: {}", e.getMessage());
            throw new ApiException(500, "UPLOAD_FAILED", "Lỗi khi upload lên Cloudinary");
        } catch (Exception e) {
            log.error("[FileStorage/CLOUDINARY] Upload failed: {}", e.getMessage());
            throw new ApiException(500, "UPLOAD_FAILED", "Lỗi Cloudinary: " + e.getMessage());
        } finally {
            if (tempFile != null && tempFile.exists()) {
                tempFile.delete();
            }
        }
    }

    private void deleteFromCloudinary(String url) {
        String publicId = extractPublicId(url);
        if (publicId == null) {
            log.warn("[Cloudinary] Cannot extract public_id from: {}", url);
            return;
        }
        try {
            cloudinary.uploader().destroy(publicId, Map.of());
            log.info("[Cloudinary] Deleted: {}", publicId);
        } catch (Exception e) {
            log.warn("[Cloudinary] Delete failed {}: {}", publicId, e.getMessage());
        }
    }

    /**
     * Trích public_id từ Cloudinary CDN URL.
     * URL format: https://res.cloudinary.com/{cloud}/image/upload/v{ver}/{folder}/{publicId}.{ext}
     */
    private String extractPublicId(String url) {
        if (url == null || !url.contains("res.cloudinary.com")) return null;
        try {
            int uploadIdx = url.indexOf("/image/upload/");
            if (uploadIdx == -1) return null;
            String after = url.substring(uploadIdx + "/image/upload/".length());
            // Bỏ version prefix "v1234567/"
            after = after.replaceFirst("^v\\d+/", "");
            // Bỏ extension
            if (after.contains(".")) {
                after = after.substring(0, after.lastIndexOf('.'));
            }
            return after;
        } catch (Exception e) {
            return null;
        }
    }

    // ======================== Helpers ========================

    private void validate(MultipartFile file, boolean privateDocument) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("FILE_EMPTY", "File không được để trống");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw ApiException.badRequest("FILE_TOO_LARGE",
                "Dung lượng file không được vượt quá 10MB");
        }
        String contentType = file.getContentType();
        // M7: KHÔNG chỉ tin Content-Type từ client (header có thể bị spoof).
        // Phải verify bằng magic bytes (file signature) thật của file.
        // Nếu client gửi "image/png" nhưng file thực chất là .exe → reject.
        if (contentType == null || !ALLOWED_TYPES.contains(contentType.toLowerCase())) {
            throw ApiException.badRequest("FILE_TYPE_NOT_ALLOWED",
                "Content-Type không hợp lệ. Chỉ cho phép: JPEG, PNG, WebP, GIF, PDF");
        }
        String detectedType = detectMimeType(file);
        if (!contentType.equalsIgnoreCase(detectedType)
            || ("application/pdf".equals(detectedType) && !privateDocument)) {
            throw ApiException.badRequest("FILE_TYPE_NOT_ALLOWED",
                "Loại tệp không hợp lệ. PDF chỉ dùng cho giấy phép kinh doanh.");
        }
        // Cuối cùng: check extension khớp với magic bytes.
        String ext = getExtension(file.getOriginalFilename());
        if (!isExtensionAllowedForType(ext, detectedType)) {
            throw ApiException.badRequest("FILE_TYPE_NOT_ALLOWED",
                "Phần mở rộng file không khớp với nội dung. Cho phép: jpg/jpeg/png/webp/gif/pdf");
        }
    }

    /**
     * Đọc magic bytes của file để xác định MIME type thực.
     * Trả về dạng chuẩn hoá lowercase ("image/png", v.v.).
     * Trả về "application/octet-stream" nếu không nhận diện được.
     */
    private String detectMimeType(MultipartFile file) {
        try (java.io.InputStream is = file.getInputStream()) {
            byte[] head = new byte[12];
            int read = is.read(head);
            if (read < 4) return "application/octet-stream";
            // JPEG: FF D8 FF
            if ((head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
                return "image/jpeg";
            }
            // PNG: 89 50 4E 47 0D 0A 1A 0A
            if (read >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
                return "image/png";
            }
            // GIF: 47 49 46 38
            if (head[0] == 'G' && head[1] == 'I' && head[2] == 'F' && head[3] == '8') {
                return "image/gif";
            }
            // PDF: 25 50 44 46 2D
            if (head[0] == '%' && head[1] == 'P' && head[2] == 'D' && head[3] == 'F' && read >= 5 && head[4] == '-') {
                return "application/pdf";
            }
            // WebP: 52 49 46 46 ... 57 45 42 50 (RIFF....WEBP)
            if (head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && read >= 12 && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
                return "image/webp";
            }
            return "application/octet-stream";
        } catch (Exception e) {
            log.warn("[FileStorage] probeContentType failed: {}", e.getMessage());
            return "application/octet-stream";
        }
    }

    /** Check extension hợp lệ với MIME type phát hiện được. */
    private boolean isExtensionAllowedForType(String ext, String mime) {
        if (ext == null || ext.isBlank()) return false;
        switch (mime) {
            case "image/jpeg": return ext.equals("jpg") || ext.equals("jpeg");
            case "image/png":  return ext.equals("png");
            case "image/gif":  return ext.equals("gif");
            case "image/webp": return ext.equals("webp");
            case "application/pdf": return ext.equals("pdf");
            default: return false;
        }
    }

    private String getExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) return "bin";
        return fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();
    }

    private String sanitize(String path) {
        if (path == null) return "";
        // SECURITY (SEC-03 strip): chỉ chặn traversal, không block '/' (URL có thể có folder).
        // Path traversal blocks được enforce ở resolvePath (Check startsWith base).
        // Strip null byte + replace ".." an toàn vì resolvePath sẽ double-check.
        // Strip leading separator để không bị Path.resolve hiểu thành absolute path trên Windows.
        String s = path.replace("..", "").replace("\0", "");
        while (s.startsWith("/") || s.startsWith(java.io.File.separator)) {
            s = s.substring(1);
        }
        return s.replace("/", java.io.File.separator);
    }

    /**
     * Kết quả upload. Có thể là Cloudinary (url + publicId) hoặc local (url + null publicId).
     */
    public record UploadResult(String url, String publicId, String originalName) {}
}
