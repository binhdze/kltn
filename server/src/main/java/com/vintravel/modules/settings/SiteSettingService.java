package com.vintravel.modules.settings;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SiteSettingService {

    private final SiteSettingRepository repo;
    private final ObjectMapper json;

    private static final List<String> PUBLIC_SECTIONS =
        List.of("general", "hero", "payment");

    // ============ Public ============

    /**
     * Trả về tất cả hero slides đang active.
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getActiveHeroSlides() {
        Map<String, Object> all = getAllAsMap();
        Map<String, Object> hero = (Map<String, Object>) all.getOrDefault("hero", Map.of());
        List<Map<String, Object>> slides = (List<Map<String, Object>>) hero.getOrDefault("slides", List.of());
        return slides.stream()
            .filter(s -> !Boolean.FALSE.equals(s.get("active")))
            .toList();
    }

    public Map<String, Object> publicSettings() {
        Map<String, Object> all = getAllAsMap();
        Map<String, Object> result = new HashMap<>();
        for (String s : PUBLIC_SECTIONS) result.put(s, all.getOrDefault(s, new HashMap<>()));
        return result;
    }

    // ============ Admin ============

    public Map<String, Object> adminAll() {
        return getAllAsMap();
    }

    public Map<String, Object> adminSection(String section) {
        Map<String, Object> all = getAllAsMap();
        return (Map<String, Object>) all.getOrDefault(section, new HashMap<>());
    }

    @Transactional
    public Map<String, Object> adminUpdate(Map<String, Object> data) {
        for (Map.Entry<String, Object> e : data.entrySet()) {
            SiteSetting s = repo.findBySection(e.getKey()).orElseGet(SiteSetting::new);
            s.setSection(e.getKey());
            try {
                s.setDataJson(json.writeValueAsString(e.getValue()));
            } catch (JsonProcessingException ex) {
                throw ApiException.badRequest("INVALID_JSON", "JSON không hợp lệ");
            }
            s.setUpdatedBy(CurrentUser.id());
            repo.save(s);
        }
        return getAllAsMap();
    }

    // ============ helpers ============

    private Map<String, Object> getAllAsMap() {
        Map<String, Object> result = new HashMap<>();
        for (SiteSetting s : repo.findAll()) {
            try {
                result.put(s.getSection(), json.readValue(s.getDataJson(), Map.class));
            } catch (Exception ex) {
                result.put(s.getSection(), new HashMap<>());
            }
        }
        return result;
    }
}
