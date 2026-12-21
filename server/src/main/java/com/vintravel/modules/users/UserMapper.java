package com.vintravel.modules.users;

import com.vintravel.common.api.ApiException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public final class UserMapper {

    private UserMapper() {}

    public static UserMe toMe(User u) {
        return new UserMe(
            u.getPublicId(), u.getFullName(), u.getEmail(), u.getPhone(),
            u.getAvatarUrl(), u.getRole().name(), u.getStatus().name(),
            u.getEmailVerifiedAt() != null, u.getPhoneVerifiedAt() != null,
            u.getLastLoginAt(),
            Boolean.TRUE.equals(u.getProfileCompleted()),
            u.getDateOfBirth(), u.getAddress(),
            u.getGender() != null ? u.getGender().name() : null
        );
    }

    public static User create(String fullName, String email, String phone, String passwordHash,
                              String gender, LocalDate dateOfBirth, String address) {
        if (fullName == null || fullName.isBlank()) {
            throw ApiException.badRequest("INVALID_NAME", "Họ tên không được rỗng");
        }
        if (email == null && phone == null) {
            throw ApiException.badRequest("INVALID_CREDENTIALS", "Cần email hoặc số điện thoại");
        }
        User u = new User();
        u.setPublicId(UUID.randomUUID().toString());
        u.setFullName(fullName.trim());
        u.setEmail(email == null ? null : email.trim().toLowerCase());
        u.setPhone(phone);
        u.setPasswordHash(passwordHash);
        u.setRole(User.Role.user);
        u.setStatus(User.Status.active);
        u.setDateOfBirth(dateOfBirth);
        u.setAddress(address != null ? address.trim() : null);
        u.setGender(parseGender(gender));
        u.setProfileCompleted(true);
        return u;
    }

    private static User.Gender parseGender(String gender) {
        if (gender == null || gender.isBlank()) return null;
        try {
            return User.Gender.valueOf(gender.trim().toLowerCase());
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("INVALID_GENDER", "Giới tính phải là male, female hoặc other");
        }
    }

    public static void markVerified(User u, boolean email, boolean phone) {
        LocalDateTime now = LocalDateTime.now();
        if (email) u.setEmailVerifiedAt(now);
        if (phone) u.setPhoneVerifiedAt(now);
    }

    public record UserMe(
        String publicId, String fullName, String email, String phone,
        String avatarUrl, String role, String status,
        boolean emailVerified, boolean phoneVerified,
        LocalDateTime lastLoginAt,
        boolean profileCompleted,
        LocalDate dateOfBirth, String address, String gender
    ) {}
}