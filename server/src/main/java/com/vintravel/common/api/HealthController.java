package com.vintravel.common.api;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        try {
            Integer value = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            if (value == null || value != 1) throw new IllegalStateException("Database check failed");
            return ResponseEntity.ok(Map.of(
                "status", "UP", "database", "UP", "time", Instant.now().toString()));
        } catch (RuntimeException exception) {
            return ResponseEntity.status(503).body(Map.of(
                "status", "DOWN", "database", "DOWN", "time", Instant.now().toString()));
        }
    }
}
