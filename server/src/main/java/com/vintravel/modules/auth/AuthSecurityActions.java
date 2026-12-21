package com.vintravel.modules.auth;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;

import java.time.LocalDateTime;

/**
 * Các thao tác bảo mật dùng chung cho quản trị tài khoản.
 */
@Component
@RequiredArgsConstructor
public class AuthSecurityActions {

    private final RefreshTokenRepository refreshTokenRepository;

    /**
     * Thu hồi toàn bộ refresh token của user (SEC-12).
     */
    @Transactional
    public void revokeAllByUser(Long userId) {
        if (userId == null) return;
        refreshTokenRepository.revokeAllByUser(userId, LocalDateTime.now());
    }
}
