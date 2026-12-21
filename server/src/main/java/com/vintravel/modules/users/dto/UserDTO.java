package com.vintravel.modules.users.dto;

import com.vintravel.modules.users.User;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * DTO User chuẩn cho FE — chuyển fullName → name (cả hai đều trả để tương thích).
 */
public record UserDTO(
    Long id,
    String publicId,
    String name,           // ← từ fullName
    String fullName,
    String email,
    String phone,
    String avatarUrl,
    String role,
    String status,
    Boolean emailVerified,
    Boolean phoneVerified,
    Boolean profileCompleted,
    LocalDate dateOfBirth,
    String address,
    String gender,
    LocalDateTime lastLoginAt,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static UserDTO from(User u) {
        return new UserDTO(
            u.getId(),
            u.getPublicId(),
            u.getFullName(),
            u.getFullName(),
            u.getEmail(),
            u.getPhone(),
            u.getAvatarUrl(),
            u.getRole() != null ? u.getRole().name() : null,
            u.getStatus() != null ? u.getStatus().name() : null,
            u.getEmailVerifiedAt() != null,
            u.getPhoneVerifiedAt() != null,
            u.getProfileCompleted(),
            u.getDateOfBirth(),
            u.getAddress(),
            u.getGender() != null ? u.getGender().name() : null,
            u.getLastLoginAt(),
            u.getCreatedAt(),
            u.getUpdatedAt()
        );
    }
}
