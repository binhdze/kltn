package com.vintravel.modules.users;

import com.vintravel.common.api.ApiException;
import com.vintravel.modules.audit.AuditLogService;
import com.vintravel.modules.auth.AuthSecurityActions;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserAdminService {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final AuditLogService auditLog;
    private final AuthSecurityActions authSecurity;

    public List<User> list(User.Role role, User.Status status, String search) {
        return userRepo.findAll().stream()
            .filter(u -> role == null || u.getRole() == role)
            .filter(u -> status == null || u.getStatus() == status)
            .filter(u -> search == null || search.isBlank()
                || (u.getFullName() != null && u.getFullName().toLowerCase().contains(search.toLowerCase()))
                || (u.getEmail() != null && u.getEmail().toLowerCase().contains(search.toLowerCase()))
                || (u.getPhone() != null && u.getPhone().contains(search)))
            .toList();
    }

    public User get(Long id) {
        return userRepo.findById(id)
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy"));
    }

    public User getByPublicId(String publicId) {
        return userRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy"));
    }

    @Transactional
    public User adminCreate(CreateUserRequest body, HttpServletRequest http) {
        if ((body.email() == null || body.email().isBlank())
            && (body.phone() == null || body.phone().isBlank())) {
            throw ApiException.badRequest("INVALID_CREDENTIALS", "Cần email hoặc phone");
        }
        if (body.email() != null && userRepo.existsByEmail(body.email().toLowerCase())) {
            throw ApiException.conflict("EMAIL_EXISTS", "Email đã tồn tại");
        }
        if (body.phone() != null && userRepo.existsByPhone(body.phone())) {
            throw ApiException.conflict("PHONE_EXISTS", "SĐT đã tồn tại");
        }
        User u = new User();
        u.setPublicId(UUID.randomUUID().toString());
        u.setFullName(body.fullName());
        u.setEmail(body.email() != null ? body.email().toLowerCase() : null);
        u.setPhone(body.phone());
        u.setPasswordHash(body.password() != null ? encoder.encode(body.password()) : null);
        u.setRole(body.role() != null ? body.role() : User.Role.user);
        u.setStatus(body.status() != null ? body.status() : User.Status.active);
        User saved = userRepo.save(u);
        auditLog.log("user_create", "user", saved.getPublicId(),
            "Tạo user " + saved.getFullName(), null, http);
        return saved;
    }

    @Transactional
    public User adminUpdate(Long id, User body, HttpServletRequest http) {
        User u = get(id);
        boolean sessionChanged = (body.getRole() != null && body.getRole() != u.getRole())
            || (body.getStatus() != null && body.getStatus() != u.getStatus());
        if (body.getFullName() != null) u.setFullName(body.getFullName());
        if (body.getEmail() != null && !body.getEmail().equalsIgnoreCase(u.getEmail())) {
            if (userRepo.existsByEmail(body.getEmail().toLowerCase())) {
                throw ApiException.conflict("EMAIL_EXISTS", "Email đã tồn tại");
            }
            u.setEmail(body.getEmail().toLowerCase());
            u.setEmailVerifiedAt(null);
        }
        if (body.getPhone() != null && !body.getPhone().equals(u.getPhone())) {
            if (userRepo.existsByPhone(body.getPhone())) {
                throw ApiException.conflict("PHONE_EXISTS", "SĐT đã tồn tại");
            }
            u.setPhone(body.getPhone());
            u.setPhoneVerifiedAt(null);
        }
        if (body.getRole() != null) u.setRole(body.getRole());
        if (body.getStatus() != null) u.setStatus(body.getStatus());
        if (body.getAvatarUrl() != null) u.setAvatarUrl(body.getAvatarUrl());
        User saved = userRepo.save(u);
        if (sessionChanged) authSecurity.revokeAllByUser(id);
        auditLog.log("user_update", "user", saved.getPublicId(),
            "Cập nhật user", null, http);
        return saved;
    }

    @Transactional
    public User setStatus(Long id, User.Status status, HttpServletRequest http) {
        User u = get(id);
        boolean sessionChanged = status != u.getStatus();
        u.setStatus(status);
        User saved = userRepo.save(u);
        if (sessionChanged) authSecurity.revokeAllByUser(id);
        auditLog.log("user_status", "user", saved.getPublicId(),
            "Đổi trạng thái → " + status, null, http);
        return saved;
    }

    @Transactional
    public void adminDelete(Long id, HttpServletRequest http) {
        User u = get(id);
        userRepo.delete(u);
        auditLog.log("user_delete", "user", u.getPublicId(),
            "Xóa user", null, http);
    }

    public record CreateUserRequest(String fullName, String email, String phone,
                                    String password, User.Role role, User.Status status) {}
}
