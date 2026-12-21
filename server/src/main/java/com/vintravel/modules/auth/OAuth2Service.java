package com.vintravel.modules.auth;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.common.api.ApiException;
import com.vintravel.modules.auth.dto.AuthDtos;
import com.vintravel.modules.auth.dto.AuthResponses;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserMapper;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.util.Optional;
import java.util.UUID;

/**
 * Xử lý đăng nhập qua Google ID Token.
 * KHÔNG dùng Spring Security OAuth2 Client (để tránh redirect server-side).
 * Frontend gọi Google Identity Services (GIS) lấy idToken, gửi lên backend để verify + login.
 */
@Service
@RequiredArgsConstructor
public class OAuth2Service {

    private final UserRepository userRepo;
    private final AuthService authService;
    private final ObjectMapper om = new ObjectMapper();

    @Value("${oauth2.google.client-id:}")
    private String googleClientId;

    /**
     * Verify Google ID Token và đăng nhập / tạo tài khoản.
     * Sử dụng Google Tokeninfo endpoint (KHÔNG cần Google API key).
     */
    @Transactional
    public AuthResponses.AuthResponse loginWithGoogle(AuthDtos.GoogleLoginRequest req,
                                                     jakarta.servlet.http.HttpServletRequest http) {
        GoogleUserInfo userInfo = verifyGoogleToken(req.idToken());

        // 1) Tìm user đã liên kết Google trước đó
        Optional<User> byGoogleId = userRepo.findByGoogleId(userInfo.sub);
        if (byGoogleId.isPresent()) {
            return authService.buildAuthForOAuth(byGoogleId.get(), http, "google", userInfo.email);
        }

        // 2) Tìm user theo email để auto-link
        if (userInfo.email != null) {
            Optional<User> byEmail = userRepo.findByEmail(userInfo.email.toLowerCase());
            if (byEmail.isPresent()) {
                User u = byEmail.get();
                u.setGoogleId(userInfo.sub);
                if (u.getAvatarUrl() == null && userInfo.picture != null) {
                    u.setAvatarUrl(userInfo.picture);
                }
                if (u.getFullName() == null || u.getFullName().isBlank()) {
                    u.setFullName(userInfo.name != null ? userInfo.name : "User");
                }
                userRepo.save(u);
                return authService.buildAuthForOAuth(u, http, "google", userInfo.email);
            }
        }

        // 3) Tạo tài khoản mới — chưa hoàn tất profile
        User newUser = new User();
        newUser.setPublicId(UUID.randomUUID().toString());
        newUser.setFullName(userInfo.name != null ? userInfo.name : "User-" + UUID.randomUUID().toString().substring(0, 6));
        newUser.setEmail(userInfo.email != null ? userInfo.email.toLowerCase() : null);
        newUser.setGoogleId(userInfo.sub);
        newUser.setAvatarUrl(userInfo.picture);
        newUser.setRole(User.Role.user);
        newUser.setStatus(User.Status.active);
        newUser.setProfileCompleted(false); // user mới từ Google cần set up profile
        if (userInfo.email != null) {
            UserMapper.markVerified(newUser, true, false);
        }
        newUser = userRepo.save(newUser);
        return authService.buildAuthForOAuth(newUser, http, "google", userInfo.email);
    }

    private GoogleUserInfo verifyGoogleToken(String idToken) {
        try {
            RestTemplate rt = new RestTemplate();
            String tokenInfoUrl = "https://oauth2.googleapis.com/tokeninfo?id_token=" + idToken;
            String resp = rt.getForObject(tokenInfoUrl, String.class);
            JsonNode node = om.readTree(resp);

            String aud = node.has("aud") ? node.get("aud").asText() : "";
            String sub = node.has("sub") ? node.get("sub").asText() : "";

            if (!googleClientId.isBlank() && !aud.equals(googleClientId)) {
                throw ApiException.unauthorized("INVALID_GOOGLE_TOKEN",
                    "Google ID Token có audience không đúng");
            }
            if (sub.isBlank()) {
                throw ApiException.unauthorized("INVALID_GOOGLE_TOKEN", "Google ID Token không hợp lệ");
            }

            return new GoogleUserInfo(
                sub,
                node.has("email") ? node.get("email").asText() : null,
                node.has("name") ? node.get("name").asText() : null,
                node.has("picture") ? node.get("picture").asText() : null
            );
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw ApiException.unauthorized("INVALID_GOOGLE_TOKEN",
                "Không xác thực được Google ID Token: " + e.getMessage());
        }
    }

    private record GoogleUserInfo(String sub, String email, String name, String picture) {}
}
