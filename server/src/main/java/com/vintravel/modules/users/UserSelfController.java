package com.vintravel.modules.users;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.AuthPrincipal;
import com.vintravel.common.storage.FileStorageService;
import com.vintravel.modules.users.UserDtos.CompleteProfileRequest;
import com.vintravel.modules.users.UserDtos.UpdateProfileRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/**
 * Self-service endpoints cho user đã đăng nhập.
 * Các route ở đây đều cần Bearer token, do SecurityConfig.anyRequest().authenticated().
 */
@RestController
@RequestMapping("/users/me")
@RequiredArgsConstructor
@Tag(name = "User Self")
public class UserSelfController {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final FileStorageService fileStorage;

    /**
     * Lấy thông tin profile hiện tại.
     */
    @GetMapping
    @Operation(summary = "Lấy thông tin user hiện tại")
    public UserMapper.UserMe me(@AuthenticationPrincipal AuthPrincipal me) {
        User u = userRepo.findById(me.userId())
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy user"));
        return UserMapper.toMe(u);
    }

    /**
     * Upload avatar cho user hiện tại.
     * Flow: multipart file → FileStorageService (Cloudinary/local) → lưu URL vào user.avatar_url.
     *
     * Trả về { url, publicId } giống /api/files/upload/{subDir} để client tái sử dụng.
     */
    @PutMapping(value = "/avatar", consumes = "multipart/form-data")
    @Transactional
    @Operation(summary = "Upload avatar cho user hiện tại")
    public Map<String, String> uploadAvatar(@AuthenticationPrincipal AuthPrincipal me,
                                            @RequestParam("file") MultipartFile file) {
        User u = userRepo.findById(me.userId())
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy user"));
        FileStorageService.UploadResult result = fileStorage.upload(file, "avatars");
        // Xoá avatar cũ trên Cloudinary (best-effort) — không chặn flow nếu lỗi
        if (u.getAvatarUrl() != null && !u.getAvatarUrl().isBlank()) {
            try { fileStorage.delete(u.getAvatarUrl()); } catch (Exception ignored) {}
        }
        u.setAvatarUrl(result.url());
        userRepo.save(u);
        return Map.of("url", result.url(), "publicId", result.publicId() == null ? "" : result.publicId());
    }

    /**
     * Hoàn tất profile (sau khi đăng nhập bằng Google lần đầu).
     * - Cập nhật tên + SĐT + ngày sinh + địa chỉ + giới tính
     * - Set profile_completed = true
     * - Nếu có password → đặt mật khẩu để đăng nhập bằng email/sđt sau này
     */
    @PostMapping("/complete-profile")
    @Transactional
    @Operation(summary = "Hoàn tất profile sau OAuth2")
    public UserMapper.UserMe completeProfile(@AuthenticationPrincipal AuthPrincipal me,
                                              @RequestBody @Valid CompleteProfileRequest body) {
        User u = userRepo.findById(me.userId())
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy user"));

        u.setFullName(body.fullName().trim());

        if (body.phone() != null && !body.phone().isBlank()) {
            String phone = body.phone().trim();
            // Không cho trùng SĐT của user khác
            userRepo.findByPhone(phone).ifPresent(other -> {
                if (!other.getId().equals(u.getId())) {
                    throw ApiException.conflict("PHONE_EXISTS", "Số điện thoại đã được sử dụng");
                }
            });
            u.setPhone(phone);
        }

        if (body.dateOfBirth() != null) {
            u.setDateOfBirth(body.dateOfBirth());
        }
        if (body.address() != null) {
            u.setAddress(body.address().trim());
        }
        if (body.gender() != null && !body.gender().isBlank()) {
            try {
                u.setGender(User.Gender.valueOf(body.gender().toLowerCase()));
            } catch (IllegalArgumentException ignored) {
                // Bỏ qua giá trị không hợp lệ
            }
        }

        // Đặt mật khẩu nếu user cung cấp (để đăng nhập bằng email/sđt sau này)
        if (body.password() != null && !body.password().isBlank()) {
            u.setPasswordHash(encoder.encode(body.password()));
        }

        u.setProfileCompleted(true);
        userRepo.save(u);
        return UserMapper.toMe(u);
    }

    /**
     * Cập nhật thông tin cá nhân (fullName, phone, dateOfBirth, address, gender).
     * Tất cả field đều optional.
     */
    @PutMapping
    @Transactional
    @Operation(summary = "Cập nhật thông tin cá nhân")
    public UserMapper.UserMe updateProfile(@AuthenticationPrincipal AuthPrincipal me,
                                          @RequestBody @Valid UpdateProfileRequest body) {
        User u = userRepo.findById(me.userId())
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy user"));

        if (body.fullName() != null && !body.fullName().isBlank()) {
            u.setFullName(body.fullName().trim());
        }

        if (body.phone() != null && !body.phone().isBlank()) {
            String phone = body.phone().trim();
            userRepo.findByPhone(phone).ifPresent(other -> {
                if (!other.getId().equals(u.getId())) {
                    throw ApiException.conflict("PHONE_EXISTS", "Số điện thoại đã được sử dụng");
                }
            });
            u.setPhone(phone);
        }

        if (body.dateOfBirth() != null) {
            u.setDateOfBirth(body.dateOfBirth());
        }

        if (body.address() != null) {
            u.setAddress(body.address().trim());
        }

        if (body.gender() != null && !body.gender().isBlank()) {
            try {
                u.setGender(User.Gender.valueOf(body.gender().toLowerCase()));
            } catch (IllegalArgumentException ignored) {
                // Bỏ qua giá trị không hợp lệ
            }
        }

        userRepo.save(u);
        return UserMapper.toMe(u);
    }
}
