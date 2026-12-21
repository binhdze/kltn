package com.vintravel.modules.settings;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class SiteSettingController {

    private final SiteSettingService service;

    @GetMapping("/settings")
    public Map<String, Object> publicSettings() {
        return service.publicSettings();
    }

    /**
     * GET /hero-slides
     * Trả về danh sách hero slide đang active, dùng cho trang chủ.
     * Public — không cần đăng nhập.
     */
    @GetMapping("/hero-slides")
    public java.util.List<Map<String, Object>> heroSlides() {
        return service.getActiveHeroSlides();
    }

    @GetMapping("/admin/settings")
    public Map<String, Object> adminAll() {
        return service.adminAll();
    }

    @GetMapping("/admin/settings/{section}")
    public Map<String, Object> adminSection(@PathVariable String section) {
        return service.adminSection(section);
    }

    @PutMapping("/admin/settings")
    public Map<String, Object> adminUpdate(@RequestBody Map<String, Object> body) {
        return service.adminUpdate(body);
    }
}
