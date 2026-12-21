package com.vintravel.modules.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class AiController {
    private final AiTravelService aiTravelService;

    public AiController(AiTravelService aiTravelService) {
        this.aiTravelService = aiTravelService;
    }

    @PostMapping("/ai/chat")
    public Map<String, Object> chat(@Valid @RequestBody ChatRequest request) {
        return aiTravelService.chat(request.message(), request.history());
    }

    public record ChatRequest(
        @NotBlank @Size(max = 2000) String message,
        @Size(max = 20) List<Map<String, String>> history
    ) {}
}
