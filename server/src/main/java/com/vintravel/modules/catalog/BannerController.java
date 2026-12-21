package com.vintravel.modules.catalog;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class BannerController {

    private final BannerService service;

    @GetMapping("/banners")
    public List<Banner> publicList() {
        return service.publicList();
    }

    @GetMapping("/admin/banners")
    public List<Banner> adminList() {
        return service.adminList();
    }

    @PostMapping("/admin/banners")
    public Banner adminCreate(@RequestBody Banner body) {
        return service.create(body);
    }

    @PutMapping("/admin/banners/{publicId}")
    public Banner adminUpdate(@PathVariable String publicId, @RequestBody Banner body) {
        return service.update(publicId, body);
    }

    @DeleteMapping("/admin/banners/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId) {
        service.delete(publicId);
        return Map.of("success", true);
    }
}
