package com.vintravel.modules.auth;

import com.vintravel.common.api.ApiException;
import com.vintravel.modules.auth.dto.AuthDtos;
import com.vintravel.modules.auth.dto.AuthResponses;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth/oauth2")
@RequiredArgsConstructor
@Tag(name = "OAuth2 Social Login")
public class OAuth2Controller {

    private final OAuth2Service oauth2Service;

    /**
     * Đăng nhập / đăng ký bằng Google ID Token.
     * Frontend dùng Google Identity Services (GIS) để lấy idToken.
     *
     * @param body { idToken: string }
     */
    @PostMapping("/google")
    @Operation(summary = "Đăng nhập / đăng ký bằng Google")
    public AuthResponses.AuthResponse loginGoogle(@RequestBody @Valid AuthDtos.GoogleLoginRequest body,
                                                  HttpServletRequest req) {
        if (body.idToken() == null || body.idToken().isBlank()) {
            throw ApiException.badRequest("MISSING_TOKEN", "Thiếu Google ID Token");
        }
        return oauth2Service.loginWithGoogle(body, req);
    }
}
