package com.vintravel.common.api;

import com.vintravel.common.storage.ObjectStorage;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.*;
import javax.imageio.ImageIO;

@RestController
public class UploadController {
    private final ObjectStorage storage;

    public UploadController(ObjectStorage storage) {
        this.storage = storage;
    }

    @PostMapping({"/uploads/images", "/uploads/licenses"})
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file,
                                      jakarta.servlet.http.HttpServletRequest request) throws IOException {
        if (file.isEmpty() || file.getSize() > 5 * 1024 * 1024) {
            throw ApiException.badRequest("FILE_SIZE", "File phai tu 1 byte den 5 MB");
        }
        byte[] bytes = file.getBytes();
        String extension;
        boolean pdf = bytes.length >= 5 && new String(bytes, 0, 5, java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF-");
        if (pdf && request.getServletPath().endsWith("/licenses")) {
            extension = "pdf";
        } else {
            try (var input = ImageIO.createImageInputStream(new java.io.ByteArrayInputStream(bytes))) {
                var readers = ImageIO.getImageReaders(input);
                if (!readers.hasNext()) throw ApiException.badRequest("FILE_TYPE", "Chi chap nhan anh JPEG, PNG hoac giay phep PDF");
                var reader = readers.next();
                try {
                    reader.setInput(input);
                    String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                    if (!Set.of("jpeg", "png").contains(format) || (long) reader.getWidth(0) * reader.getHeight(0) > 25000000) {
                        throw ApiException.badRequest("FILE_TYPE", "Anh JPEG/PNG toi da 25 megapixel");
                    }
                    reader.read(0);
                    extension = format.equals("jpeg") ? "jpg" : "png";
                } finally { reader.dispose(); }
            }
        }
        String name = UUID.randomUUID() + "." + extension;
        String contentType = extension.equals("pdf") ? "application/pdf" : extension.equals("png") ? "image/png" : "image/jpeg";
        storage.save(name, bytes, contentType);
        return Map.of("url", "/uploads/files/" + name);
    }

    @GetMapping("/uploads/files/{name}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ByteArrayResource> read(@PathVariable String name) throws IOException {
        if (!name.matches("[a-f0-9-]{36}\\.(png|jpg|pdf)")) throw ApiException.notFound("FILE_NOT_FOUND", "Khong tim thay file");
        try {
            var object = storage.read(name);
            return ResponseEntity.ok().header("Content-Type", object.contentType())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Disposition", "inline; filename=\"" + name + "\"")
                .header("Cache-Control", "private, max-age=3600")
                .body(new ByteArrayResource(object.bytes()));
        } catch (java.io.FileNotFoundException exception) {
            throw ApiException.notFound("FILE_NOT_FOUND", "Khong tim thay file");
        }
    }
}
