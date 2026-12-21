package com.vintravel.modules.partners;

import com.vintravel.common.api.ApiException;
import com.vintravel.modules.partners.dto.RegistrationDetailDTO;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;

/**
 * Public endpoints cho Flow B — cho phép người ngoài gửi đơn đăng ký đối tác.
 *
 * <p>URL: <code>/partners/registrations</code>
 * <ul>
 *   <li>POST /                       → submit đơn mới (multipart: file + JSON fields)</li>
 *   <li>GET  /{publicId}/status      → tra cứu trạng thái đơn</li>
 * </ul>
 *
 * <p>So với {@code /partners/register} (Flow A cũ — auto-activate): Flow B đi qua
 * admin approval, an toàn hơn.
 */
@RestController
@RequestMapping("/partners/registrations")
@RequiredArgsConstructor
public class PartnerRegistrationPublicController {

    private final PartnerRegistrationPublicService service;

    /**
     * Submit đơn đăng ký mới.
     *
     * <p>Body dạng multipart/form-data:
     * <ul>
     *   <li>file: MultipartFile — giấy phép kinh doanh (bắt buộc)</li>
     *   <li>payload: JSON string — các trường đăng ký (companyName, email, ...)</li>
     * </ul>
     *
     * <p>Hoặc gửi từng field riêng lẻ (camelCase form fields).
     */
    @PostMapping(consumes = {"multipart/form-data"})
    public ResponseEntity<Map<String, Object>> submit(
            @RequestPart("file") MultipartFile file,
            @RequestParam(value = "payload", required = false) String payloadJson,
            @RequestParam(value = "companyName", required = false) String companyName,
            @RequestParam(value = "taxCode", required = false) String taxCode,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "address", required = false) String address,
            @RequestParam(value = "city", required = false) String city,
            @RequestParam(value = "website", required = false) String website,
            @RequestParam(value = "representativeName", required = false) String representativeName,
            @RequestParam(value = "representativePhone", required = false) String representativePhone,
            @RequestParam(value = "representativeEmail", required = false) String representativeEmail,
            @RequestParam(value = "email", required = false) String email,
            @RequestParam(value = "phone", required = false) String phone,
            @RequestParam(value = "password", required = false) String password,
            HttpServletRequest http) {

        PartnerRegistrationPublicService.RegistrationSubmissionRequest req;
        if (payloadJson != null && !payloadJson.isBlank()) {
            // FE gửi JSON ở field "payload"
            req = parsePayload(payloadJson);
        } else {
            // Hoặc gửi từng form field riêng
            req = new PartnerRegistrationPublicService.RegistrationSubmissionRequest(
                companyName,
                taxCode,
                parseCategory(category),
                address,
                city,
                website,
                representativeName,
                representativePhone,
                representativeEmail,
                email,
                phone,
                password
            );
        }

        PartnerRegistration saved = service.submit(req, file, http);
        RegistrationDetailDTO detail = RegistrationDetailDTO.from(saved);

        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Đơn đăng ký đã được gửi. Admin sẽ phản hồi trong 24–48 giờ.",
            "data", detail
        ));
    }

    /** Tra cứu trạng thái đơn (FE polling hoặc user nhập lại publicId). */
    @GetMapping("/{publicId}/status")
    public PartnerRegistrationPublicService.RegistrationStatusDTO getStatus(
            @PathVariable String publicId) {
        return service.getStatus(publicId);
    }

    // ======================== helpers ========================

    private PartnerRegistrationPublicService.RegistrationSubmissionRequest parsePayload(String json) {
        try {
            // Đọc payload với UTF-8 + strip BOM (PowerShell hay chèn BOM)
            byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
            int offset = 0;
            if (bytes.length >= 3 && (bytes[0] & 0xFF) == 0xEF && (bytes[1] & 0xFF) == 0xBB && (bytes[2] & 0xFF) == 0xBF) {
                offset = 3;
            }
            String clean = new String(bytes, offset, bytes.length - offset, StandardCharsets.UTF_8);
            com.fasterxml.jackson.databind.ObjectMapper mapper =
                new com.fasterxml.jackson.databind.ObjectMapper();
            mapper.registerModule(new com.fasterxml.jackson.datatype.jsr310.JavaTimeModule());
            var node = mapper.readTree(clean);
            return new PartnerRegistrationPublicService.RegistrationSubmissionRequest(
                textOrNull(node, "companyName"),
                textOrNull(node, "taxCode"),
                parseCategory(textOrNull(node, "category")),
                textOrNull(node, "address"),
                textOrNull(node, "city"),
                textOrNull(node, "website"),
                textOrNull(node, "representativeName"),
                textOrNull(node, "representativePhone"),
                textOrNull(node, "representativeEmail"),
                textOrNull(node, "email"),
                textOrNull(node, "phone"),
                textOrNull(node, "password")
            );
        } catch (Exception ex) {
            throw ApiException.badRequest("INVALID_PAYLOAD",
                "Payload JSON không hợp lệ: " + ex.getMessage());
        }
    }

    private static String textOrNull(com.fasterxml.jackson.databind.JsonNode node, String field) {
        var v = node.get(field);
        return v == null || v.isNull() ? null : v.asText();
    }

    private static Partner.Category parseCategory(String s) {
        if (s == null || s.isBlank()) return null;
        try {
            return Partner.Category.valueOf(s.trim().toLowerCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("INVALID_CATEGORY",
                "Loại hình kinh doanh không hợp lệ: " + s);
        }
    }
}
