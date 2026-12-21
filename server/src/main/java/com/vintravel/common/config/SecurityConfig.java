package com.vintravel.common.config;

import com.vintravel.common.security.JwtAuthFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CharacterEncodingFilter;

import java.util.List;
import java.util.Arrays;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final List<String> allowedOrigins;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter,
                          @Value("${cors.allowed-origins}") String allowed) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.allowedOrigins = Arrays.stream(allowed.split(","))
            .map(String::trim)
            .filter(origin -> !origin.isBlank())
            .distinct()
            .toList();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(c -> c.disable())
            .cors(c -> c.configurationSource(corsConfigurationSource()))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .authorizeHttpRequests(a -> a
                // ===== Public Auth =====
                .requestMatchers("/auth/**").permitAll()
                // ===== OAuth2 Callback — public =====
                .requestMatchers("/auth/oauth2/**").permitAll()
                // ===== Public catalog =====
                .requestMatchers(
                    org.springframework.http.HttpMethod.GET,
                    "/destinations", "/destinations/**",
                    "/services", "/services/**",
                    "/services/featured",
                    "/banners",
                    "/promotions",
                    "/vouchers",
                    "/vouchers/check",
                    "/guides", "/guides/**",
                    "/guide-categories",
                    "/popular-tags",
                    "/settings"
                ).permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.POST,
                    "/partners/register").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/ai/chat").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.POST,
                    "/partners/registrations").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.GET,
                    "/partners/registrations/*/status").permitAll()
                // ===== Public provider profiles (để user xem chi tiết nhà cung cấp) =====
                .requestMatchers(org.springframework.http.HttpMethod.GET,
                    "/providers", "/providers/**").permitAll()
                // ===== Swagger =====
                .requestMatchers(
                    "/openapi/**", "/docs/**", "/swagger-ui/**", "/v3/api-docs/**",
                    "/actuator/health",
                    "/health"
                ).permitAll()
                // Metrics, Prometheus và thông tin actuator khác chỉ dành cho admin.
                .requestMatchers("/actuator/**").hasRole("ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/hero-slides").permitAll()
                // Callback từ cổng thanh toán không mang JWT; chữ ký HMAC là lớp xác thực.
                .requestMatchers("/webhooks/payment/**").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/payments/demo-qr").permitAll()
                // Giấy phép kinh doanh chứa dữ liệu nhạy cảm: chỉ admin được tải.
                .requestMatchers(org.springframework.http.HttpMethod.GET,
                    "/files/partner-licenses/**").hasRole("ADMIN")
                // Ảnh/avatar/dịch vụ là tài nguyên public để frontend hiển thị.
                // Storage key đã được kiểm tra path traversal trước khi đọc.
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/files/**", "/images/catalog/*.webp").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.HEAD, "/images/catalog/*.webp").permitAll()
                // ===== Admin =====
                .requestMatchers("/admin/**").hasRole("ADMIN")
                // ===== Partner =====
                // Admin được phép truy cập mọi route partner để admin có thể xem/sửa dịch vụ
                // của đối tác (vd: dashboard, orders, services, payouts).
                .requestMatchers("/partner/**").hasAnyRole("PARTNER", "ADMIN")
                // ===== Còn lại cần đăng nhập =====
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
            // Bắt buộc UTF-8 cho cả request và response — tránh mojibake tiếng Việt
            // Constructor: CharacterEncodingFilter(String encoding, boolean forceRequestEncoding, boolean forceResponseEncoding)
            .addFilterBefore(new CharacterEncodingFilter("UTF-8", true, true), JwtAuthFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cfg = new CorsConfiguration();
        cfg.setAllowedOrigins(allowedOrigins);
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("*"));
        cfg.setAllowCredentials(true);
        cfg.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cfg);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
