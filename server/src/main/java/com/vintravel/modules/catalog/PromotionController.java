package com.vintravel.modules.catalog;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class PromotionController {

    private final PromotionService service;

    @GetMapping("/promotions")
    public List<Promotion> publicList() {
        return service.publicList();
    }

    @GetMapping("/admin/promotions")
    public List<Promotion> adminList() {
        return service.adminList();
    }

    @PostMapping("/admin/promotions")
    public Promotion adminCreate(@RequestBody Promotion body) {
        return service.create(body);
    }

    @PutMapping("/admin/promotions/{publicId}")
    public Promotion adminUpdate(@PathVariable String publicId, @RequestBody Promotion body) {
        return service.update(publicId, body);
    }

    @DeleteMapping("/admin/promotions/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId) {
        service.delete(publicId);
        return Map.of("success", true);
    }
}
