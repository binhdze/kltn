package com.vintravel.modules.leads;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class LeadController {

    private final LeadService service;

    @GetMapping("/partner/leads")
    public List<LeadEntity> partnerList() {
        return service.partnerList();
    }

    @PostMapping("/partner/leads")
    public LeadEntity partnerCreate(@RequestBody LeadEntity body) {
        return service.partnerCreate(body);
    }

    @PutMapping("/partner/leads/{publicId}")
    public LeadEntity partnerUpdate(@PathVariable String publicId,
                                    @RequestBody LeadEntity body) {
        return service.partnerUpdate(publicId, body);
    }

    @PostMapping("/partner/leads/{publicId}/notes")
    public LeadEntity partnerAddNote(@PathVariable String publicId,
                                     @RequestBody Map<String, String> body) {
        return service.partnerAddNote(publicId, body.get("text"));
    }

    @DeleteMapping("/partner/leads/{publicId}")
    public Map<String, Boolean> partnerDelete(@PathVariable String publicId) {
        service.partnerDelete(publicId);
        return Map.of("success", true);
    }

    @GetMapping("/admin/leads")
    public List<LeadEntity> adminList() {
        return service.adminList();
    }
}
