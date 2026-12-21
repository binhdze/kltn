package com.vintravel.modules.auth.dto;

public class AuthResponses {

    public record AuthResponse(
        String accessToken,
        String refreshToken,
        long   accessExpiresIn,
        long   refreshExpiresIn,
        AuthUser user
    ) {}

    public record AuthUser(
        String publicId,
        String fullName,
        String email,
        String phone,
        String avatarUrl,
        String role,
        boolean emailVerified,
        boolean phoneVerified,
        boolean profileCompleted,
        String dateOfBirth,
        String address,
        String gender
    ) {}

    public record RefreshRequest(String refreshToken) {}

    public record AccessResponse(
        String accessToken,
        long   accessExpiresIn
    ) {}

    public record MessageResponse(String message) {}
}