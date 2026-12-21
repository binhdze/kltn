package com.vintravel.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class ApiRateLimitFilter extends OncePerRequestFilter {
    private static final long WINDOW_MILLIS = 60_000L;
    private static final int MAX_BUCKETS = 20_000;

    private final boolean enabled;
    private final int authLimit;
    private final int registrationLimit;
    private final int uploadLimit;
    private final int chatLimit;
    private final int aiLimit;
    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();
    private final ObjectMapper mapper = new ObjectMapper();

    public ApiRateLimitFilter(
        @Value("${security.rate-limit.enabled:true}") boolean enabled,
        @Value("${security.rate-limit.auth-per-minute:20}") int authLimit,
        @Value("${security.rate-limit.registration-per-minute:10}") int registrationLimit,
        @Value("${security.rate-limit.upload-per-minute:60}") int uploadLimit,
        @Value("${security.rate-limit.chat-per-minute:120}") int chatLimit,
        @Value("${security.rate-limit.ai-per-minute:20}") int aiLimit
    ) {
        this.enabled = enabled;
        this.authLimit = positive(authLimit);
        this.registrationLimit = positive(registrationLimit);
        this.uploadLimit = positive(uploadLimit);
        this.chatLimit = positive(chatLimit);
        this.aiLimit = positive(aiLimit);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        Limit rule = enabled ? ruleFor(request) : null;
        if (rule == null || "OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        long now = System.currentTimeMillis();
        Window window = windows.compute(rule.group() + ':' + clientAddress(request), (key, current) -> {
            if (current == null || now - current.startedAt >= WINDOW_MILLIS) return new Window(now, 1);
            return new Window(current.startedAt, current.count + 1);
        });
        cleanupIfNeeded(now);

        if (window.count <= rule.requests()) {
            response.setHeader("X-RateLimit-Limit", String.valueOf(rule.requests()));
            response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, rule.requests() - window.count)));
            filterChain.doFilter(request, response);
            return;
        }

        long retryAfter = Math.max(1, (WINDOW_MILLIS - (now - window.startedAt) + 999) / 1000);
        response.setStatus(429);
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        response.setHeader("Retry-After", String.valueOf(retryAfter));
        response.getWriter().write(mapper.writeValueAsString(Map.of(
            "success", false,
            "code", "RATE_LIMITED",
            "message", "Bạn thao tác quá nhanh. Vui lòng thử lại sau.",
            "timestamp", Instant.now().toString()
        )));
    }

    private Limit ruleFor(HttpServletRequest request) {
        String path = request.getServletPath();
        String method = request.getMethod();
        if ("POST".equalsIgnoreCase(method) && path.startsWith("/auth/")) {
            return new Limit("auth", authLimit);
        }
        if ("POST".equalsIgnoreCase(method)
            && (path.equals("/partners/register") || path.equals("/partners/registrations"))) {
            return new Limit("partner-registration", registrationLimit);
        }
        if (("POST".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method))
            && (path.startsWith("/files/upload/") || path.startsWith("/uploads/"))) {
            return new Limit("upload", uploadLimit);
        }
        if ("POST".equalsIgnoreCase(method) && path.startsWith("/chat/")) {
            return new Limit("chat", chatLimit);
        }
        if ("POST".equalsIgnoreCase(method) && path.equals("/ai/chat")) {
            return new Limit("ai", aiLimit);
        }
        return null;
    }

    private String clientAddress(HttpServletRequest request) {
        String address = request.getRemoteAddr();
        return address == null || address.isBlank() ? "unknown" : address;
    }

    private void cleanupIfNeeded(long now) {
        if (windows.size() <= MAX_BUCKETS) return;
        windows.entrySet().removeIf(entry -> now - entry.getValue().startedAt >= WINDOW_MILLIS);
    }

    private static int positive(int value) {
        return Math.max(1, value);
    }

    private record Limit(String group, int requests) {}
    private record Window(long startedAt, int count) {}
}
