package com.vintravel.modules.favorites;

import com.vintravel.modules.catalog.dto.ServiceDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class FavoriteController {

    private final FavoriteService service;

    @GetMapping("/favorites/me")
    public List<ServiceDTO> mine() {
        return service.mine().stream().map(this::toDto).toList();
    }

    @PostMapping("/favorites/{servicePublicId}")
    public Map<String, Boolean> add(@PathVariable String servicePublicId) {
        service.add(servicePublicId);
        return Map.of("success", true);
    }

    @DeleteMapping("/favorites/{servicePublicId}")
    public Map<String, Boolean> remove(@PathVariable String servicePublicId) {
        service.remove(servicePublicId);
        return Map.of("success", true);
    }

    /**
     * Service đã chưa phê duyệt (status != active) vẫn có thể nằm trong favorite
     * của user; ta vẫn trả DTO để FE hiển thị đầy đủ thông tin.
     */
    private ServiceDTO toDto(com.vintravel.modules.catalog.ServiceEntity e) {
        return ServiceDTO.from(e);
    }
}
