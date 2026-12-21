package com.vintravel.modules.catalog;

import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.common.api.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class DestinationController {

    private final DestinationService service;
    private final DestinationRepository repo;
    private final PartnerRepository partnerRepo;

    // ============ Public ============
    @GetMapping("/destinations")
    public List<DestinationDTO> publicList() {
        return service.listActiveWithCount();
    }

    @GetMapping("/destinations/{publicId}")
    public Destination publicGet(@PathVariable String publicId) {
        return service.getByPublicId(publicId);
    }

    // ============ Admin ============
    @GetMapping("/admin/destinations")
    public List<Destination> adminList() {
        return service.listAll();
    }

    @PostMapping("/admin/destinations")
    public Destination adminCreate(@RequestBody Destination body) {
        return service.create(body);
    }

    @PutMapping("/admin/destinations/{publicId}")
    public Destination adminUpdate(@PathVariable String publicId, @RequestBody Destination body) {
        return service.update(publicId, body);
    }

    @DeleteMapping("/admin/destinations/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId) {
        service.delete(publicId);
        return Map.of("success", true);
    }
}
