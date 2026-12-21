package com.vintravel.modules.auth;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.mail.EmailService;
import com.vintravel.common.security.JwtService;
import com.vintravel.modules.auth.dto.AuthDtos;
import com.vintravel.modules.auth.dto.AuthResponses;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserMapper;
import com.vintravel.modules.users.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepo;
    private final PendingRegistrationRepository pendingRepo;
    private final RefreshTokenRepository refreshRepo;
    private final LoginAuditRepository auditRepo;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final EmailService emailSvc;
    private final SecureRandom rng = new SecureRandom();

    @Value("${otp.ttl-seconds}")
    private long otpTtlSeconds;

    @Value("${otp.ttl-minutes:5}")
    private int otpTtlMinutes;

    @Value("${otp.register.rate-limit-max:3}")
    private int registerOtpMaxPerWindow;

    @Value("${otp.register.rate-limit-window-seconds:600}")
    private int registerOtpWindowSec;

    @Value("${otp.dev-log-enabled:false}")
    private boolean devLogOtpEnabled;

    private static final String RL_KEY_REGISTER_OTP = "register_otp:";

    /** Register với email hoặc phone + password */
    @Transactional
    public AuthResponses.AuthResponse register(AuthDtos.RegisterRequest req,
                                               HttpServletRequest http) {
        if (req.email() != null) {
            if (userRepo.existsByEmail(req.email().trim().toLowerCase())) {
                throw ApiException.conflict("EMAIL_EXISTS", "Email đã được đăng ký");
            }
        }
        if (req.phone() != null && userRepo.existsByPhone(req.phone())) {
            throw ApiException.conflict("PHONE_EXISTS", "Số điện thoại đã được đăng ký");
        }
        User u = UserMapper.create(req.fullName(), req.email(), req.phone(),
            encoder.encode(req.password()),
            req.gender(), req.dateOfBirth(), req.address());
        u = userRepo.save(u);
        return buildAuth(u, http, "register", null, true);
    }

    /**
     * Bước 1 của flow đăng ký 2 bước (email OTP).
     * <p>
     * Lưu ý: KHÔNG tạo row {@code users} ở bước này. Tất cả dữ liệu tạm
     * được lưu vào bảng {@code pending_registrations}. Chỉ khi verify OTP
     * thành công thì row {@code users} mới được tạo.
     * <ul>
     *   <li>Check email chưa tồn tại trong {@code users} cũng như {@code pending_registrations} (còn hạn).</li>
     *   <li>Rate-limit: tối đa {@code registerOtpMaxPerWindow} lần / {@code registerOtpWindowSec}s / email.</li>
     *   <li>Sinh OTP 6 số → hash BCrypt → lưu vào {@code pending_registrations}.</li>
     *   <li>Gửi OTP qua email (async).</li>
     * </ul>
     */
    @Transactional
    public void requestRegistrationOtp(AuthDtos.RegisterOtpRequestRequest req,
                                      HttpServletRequest http) {
        String email = req.email().trim().toLowerCase();
        if (userRepo.existsByEmail(email)) {
            throw ApiException.conflict("EMAIL_EXISTS", "Email đã được đăng ký");
        }

        // Nếu pending cũ đã hết hạn OTP (không verify) → xóa đi để user đăng ký lại.
        pendingRepo.findByEmail(email).ifPresent(existing -> {
            if (existing.getOtpExpiresAt() != null
                && LocalDateTime.now().isAfter(existing.getOtpExpiresAt())) {
                pendingRepo.delete(existing);
            }
        });

        // Rate-limit theo email
        String rlKey = RL_KEY_REGISTER_OTP + email;
        if (!com.vintravel.common.security.RateLimiter.tryAcquire(
                rlKey, registerOtpMaxPerWindow, registerOtpWindowSec)) {
            int remaining = com.vintravel.common.security.RateLimiter.remaining(
                rlKey, registerOtpMaxPerWindow, registerOtpWindowSec);
            throw ApiException.tooManyRequests(
                "OTP_RATE_LIMIT",
                "Bạn đã yêu cầu OTP quá nhiều lần. Vui lòng thử lại sau ít phút. (Còn " + remaining + " lần trong 10 phút)");
        }

        String otp = String.format("%06d", rng.nextInt(1_000_000));
        // Nếu người dùng bấm gửi lại, cập nhật chính pending hiện tại thay vì báo EMAIL_PENDING.
        PendingRegistration existingPending = pendingRepo.findByEmail(email).orElse(null);
        PendingRegistration pr = existingPending != null ? existingPending : new PendingRegistration();
        pr.setEmail(email);
        // Gửi lại OTP không được âm thầm thay đổi mật khẩu mà người dùng đã nhập ở bước 1.
        if (existingPending == null) pr.setPasswordHash(encoder.encode(req.password()));
        pr.setOtpHash(encoder.encode(otp));
        pr.setOtpExpiresAt(LocalDateTime.now().plusSeconds(otpTtlSeconds));
        pr.setAttempts(0);
        if (http != null) {
            pr.setIpAddress(http.getRemoteAddr());
            pr.setUserAgent(http.getHeader("User-Agent"));
        }
        pendingRepo.save(pr);

        // Dev log
        if (devLogOtpEnabled) log.warn("[DEV REGISTER OTP] email={} code={}", email, otp);
        try {
            emailSvc.sendRegistrationOtp(email, otp, otpTtlMinutes);
        } catch (Exception e) {
            log.warn("[Email] Failed to send registration OTP to {}: {}", email, e.getMessage());
            throw ApiException.serviceUnavailable("EMAIL_DELIVERY_FAILED",
                "Không thể gửi email xác nhận lúc này. Vui lòng thử lại sau ít phút.");
        }
        audit(email, null, "register_otp_request", true, null, http);
    }

    /**
     * Bước 2: verify OTP → tạo {@code User} từ {@code pending_registrations}.
     * <ul>
     *   <li>Tìm pending theo email; nếu không có → báo chưa bắt đầu đăng ký.</li>
     *   <li>Check OTP hash + còn hạn. Tăng attempts (rate-limit nội tại) cho mỗi lần sai.</li>
     *   <li>Khi verify OK: insert {@code users} (status=active, email_verified_at=NOW), DELETE pending, cấp token.</li>
     *   <li>Profile (fullName, phone, gender, dob, address) lấy từ request body — có thể null ở bước này.</li>
     * </ul>
     */
    @Transactional
    public AuthResponses.AuthResponse verifyRegistrationOtp(AuthDtos.RegisterOtpVerifyRequest req,
                                                            HttpServletRequest http) {
        String email = req.email().trim().toLowerCase();
        if (!com.vintravel.common.security.RateLimiter.tryAcquire(
                "register_otp_verify:" + email, 5, otpWindowSeconds())) {
            throw ApiException.tooManyRequests("OTP_VERIFY_RATE_LIMIT",
                "Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã xác nhận mới.");
        }
        PendingRegistration pr = pendingRepo.findByEmail(email)
            .orElseThrow(() -> ApiException.badRequest("REGISTER_NOT_STARTED",
                "Bạn cần bắt đầu đăng ký và yêu cầu OTP trước"));

        // Bảo vệ: nếu email đã được verify xong (đã có user active) thì không cho verify lại.
        if (userRepo.existsByEmail(email)) {
            pendingRepo.delete(pr);
            throw ApiException.conflict("EMAIL_EXISTS",
                "Email này đã được xác minh và đang hoạt động");
        }

        // Check OTP
        if (pr.getOtpHash() == null
            || pr.getOtpExpiresAt() == null
            || LocalDateTime.now().isAfter(pr.getOtpExpiresAt())
            || !encoder.matches(req.otp(), pr.getOtpHash())) {
            pr.setAttempts(pr.getAttempts() + 1);
            pendingRepo.save(pr);
            audit(email, null, "register_otp_verify", false, "invalid_or_expired_otp", http);
            throw ApiException.unauthorized("INVALID_OTP", "Mã xác nhận không đúng hoặc đã hết hạn");
        }

        // Validate profile phone (nếu có) trước khi tạo user
        String phone = (req.phone() != null && !req.phone().isBlank()) ? req.phone().trim() : null;
        if (phone != null && userRepo.existsByPhone(phone)) {
            throw ApiException.conflict("PHONE_EXISTS", "Số điện thoại đã được đăng ký");
        }

        // Tạo User mới — chỉ xảy ra SAU khi OTP verify thành công.
        User u = new User();
        u.setPublicId(UUID.randomUUID().toString());
        u.setEmail(email);
        String fullName = (req.fullName() != null && !req.fullName().isBlank())
            ? req.fullName().trim()
            : email.split("@")[0];
        u.setFullName(fullName);
        u.setPhone(phone);
        u.setPasswordHash(pr.getPasswordHash());
        u.setStatus(User.Status.active);
        u.setEmailVerifiedAt(LocalDateTime.now());
        u.setProfileCompleted(false);
        if (req.gender() != null && !req.gender().isBlank()) {
            try {
                u.setGender(User.Gender.valueOf(req.gender().toLowerCase()));
            } catch (IllegalArgumentException ignored) { /* bỏ qua giá trị không hợp lệ */ }
        }
        u.setDateOfBirth(req.dateOfBirth());
        u.setAddress(req.address());
        u = userRepo.save(u);

        // Xóa pending ngay sau khi tạo user thành công
        pendingRepo.delete(pr);

        // Reset rate-limit để user có thể gửi lại nếu cần (đã verify thành công)
        com.vintravel.common.security.RateLimiter.reset(RL_KEY_REGISTER_OTP + email);
        com.vintravel.common.security.RateLimiter.reset("register_otp_verify:" + email);

        audit(email, u.getId(), "register_otp_verify", true, null, http);
        return buildAuth(u, http, "register_otp", email, true);
    }

    /**
     * Hoàn tất profile sau khi verify OTP (client gửi kèm thông tin profile).
     * Cập nhật fullName, phone, dob, address, gender.
     */
    @Transactional
    public AuthResponses.AuthResponse completeRegistrationProfile(Long userId,
                                                                   String email,
                                                                   String fullName,
                                                                   String phone,
                                                                   String gender,
                                                                   java.time.LocalDate dateOfBirth,
                                                                   String address,
                                                                   HttpServletRequest http) {
        String e = email.trim().toLowerCase();
        User u = userRepo.findById(userId)
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy tài khoản"));
        if (u.getEmail() == null || !u.getEmail().equalsIgnoreCase(e)) {
            throw ApiException.forbidden("PROFILE_ACCOUNT_MISMATCH", "Không được cập nhật hồ sơ của tài khoản khác");
        }
        if (fullName != null && !fullName.isBlank()) u.setFullName(fullName.trim());
        if (phone != null && !phone.isBlank()) {
            if (userRepo.existsByPhone(phone) && !phone.equals(u.getPhone())) {
                throw ApiException.conflict("PHONE_EXISTS", "Số điện thoại đã được đăng ký");
            }
            u.setPhone(phone.trim());
        }
        u.setGender(gender == null || gender.isBlank() ? null : User.Gender.valueOf(gender.toLowerCase()));
        u.setDateOfBirth(dateOfBirth);
        u.setAddress(address);
        u.setProfileCompleted(true);
        userRepo.save(u);
        return buildAuth(u, http, "register_complete_profile", email, true);
    }

    /** Đăng nhập email/phone + password */
    @Transactional
    public AuthResponses.AuthResponse login(AuthDtos.LoginRequest req, HttpServletRequest http) {
        String id = req.identifier().trim();
        User u = userRepo.findByEmail(id.toLowerCase()).or(() -> userRepo.findByPhone(id)).orElse(null);
        if (u == null || u.getPasswordHash() == null
            || !encoder.matches(req.password(), u.getPasswordHash())) {
            audit(id, null, "email", false, "invalid_credentials", http);
            throw ApiException.unauthorized("INVALID_CREDENTIALS",
                "Email/SĐT hoặc mật khẩu không đúng");
        }
        if (u.getStatus() != User.Status.active) {
            audit(id, u.getId(), "email", false, "account_" + u.getStatus().name(), http);
            throw ApiException.forbidden("ACCOUNT_DISABLED",
                "Tài khoản đang bị khóa hoặc chưa kích hoạt");
        }
        return buildAuth(u, http, "email", id, true);
    }

    /** Sinh OTP (lưu BCrypt hash) */
    @Transactional
    public void requestOtp(AuthDtos.OtpRequestRequest req, HttpServletRequest http) {
        String phone = req.phone().trim();
        if (phone.isBlank()) throw ApiException.badRequest("INVALID_PHONE", "SĐT không hợp lệ");
        String otp = String.format("%06d", rng.nextInt(1_000_000));
        User u = userRepo.findByPhone(phone).orElse(null);
        // Tạo tài khoản với status pending nếu chưa tồn tại
        if (u == null) {
            u = UserMapper.create(
                "User-" + phone.substring(Math.max(0, phone.length() - 4)),
                null, phone, null, null, null, null);
            u.setStatus(User.Status.pending);
            u = userRepo.save(u);
        }
        u.setLastOtpCode(encoder.encode(otp));
        u.setLastOtpExpiresAt(LocalDateTime.now().plusSeconds(otpTtlSeconds));
        userRepo.save(u);

        // Trong dev: log OTP thay vì gửi SMS. Tích hợp Twilio/Viettel SDK tại đây.
        if (devLogOtpEnabled) log.warn("[DEV OTP] phone={} code={}", phone, otp);
        audit(phone, u.getId(), "phone_otp", true, null, http);
    }

    /** Xác thực OTP → trả access+refresh */
    @Transactional
    public AuthResponses.AuthResponse otpLogin(AuthDtos.OtpLoginRequest req, HttpServletRequest http) {
        if (!com.vintravel.common.security.RateLimiter.tryAcquire(
                "phone_otp_verify:" + req.phone().trim(), 5, otpWindowSeconds())) {
            throw ApiException.tooManyRequests("OTP_VERIFY_RATE_LIMIT",
                "Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã OTP mới.");
        }
        User u = userRepo.findByPhone(req.phone().trim())
            .orElseThrow(() -> ApiException.unauthorized("INVALID_OTP", "OTP không hợp lệ"));
        if (u.getLastOtpCode() == null
            || u.getLastOtpExpiresAt() == null
            || LocalDateTime.now().isAfter(u.getLastOtpExpiresAt())
            || !encoder.matches(req.otp(), u.getLastOtpCode())) {
            audit(req.phone(), u.getId(), "phone_otp", false, "invalid_otp", http);
            throw ApiException.unauthorized("INVALID_OTP", "OTP không hợp lệ hoặc đã hết hạn");
        }
        // OTP chỉ dùng 1 lần
        u.setLastOtpCode(null);
        u.setLastOtpExpiresAt(null);
        if (u.getPhoneVerifiedAt() == null && u.getPhone() != null) {
            UserMapper.markVerified(u, false, true);
        }
        if (u.getStatus() == User.Status.pending) u.setStatus(User.Status.active);
        com.vintravel.common.security.RateLimiter.reset("phone_otp_verify:" + req.phone().trim());
        return buildAuth(u, http, "phone_otp", req.phone(), true);
    }

    /**
     * Gửi OTP đặt lại mật khẩu tới email.
     * Tìm user theo email → sinh OTP → lưu hash → gửi email thật.
     * Nếu email không tồn tại → báo lỗi tài khoản không tồn tại.
     */
    @Transactional
    public void forgotPasswordEmail(AuthDtos.ForgotPasswordEmailRequest req, HttpServletRequest http) {
        String email = req.email().trim().toLowerCase();
        User u = userRepo.findByEmail(email).orElse(null);
        if (u == null) {
            throw ApiException.notFound("ACCOUNT_NOT_FOUND", "Tài khoản không tồn tại");
        }
        String otp = String.format("%06d", rng.nextInt(1_000_000));
        u.setLastOtpCode(encoder.encode(otp));
        u.setLastOtpExpiresAt(LocalDateTime.now().plusSeconds(otpTtlSeconds));
        userRepo.save(u);

        // Gửi email thật (async); trong dev: log OTP ra console để test
        if (devLogOtpEnabled) log.warn("[DEV RESET OTP] email={} code={}", email, otp);
        try {
            emailSvc.sendPasswordResetOtp(email, otp, otpTtlMinutes);
        } catch (Exception e) {
            log.warn("[Email] Failed to send OTP to {}: {}", email, e.getMessage());
            throw ApiException.serviceUnavailable("EMAIL_DELIVERY_FAILED",
                "Không thể gửi email xác nhận lúc này. Vui lòng thử lại sau ít phút.");
        }
        audit(email, u.getId(), "forgot_password", true, null, http);
    }

    /**
     * Đặt lại mật khẩu bằng OTP gửi qua email.
     * Xác thực OTP → cập nhật password → trả token đăng nhập mới.
     */
    @Transactional
    public AuthResponses.AuthResponse resetPasswordByEmail(AuthDtos.ForgotPasswordResetRequest req,
                                                         HttpServletRequest http) {
        String email = req.email().trim().toLowerCase();
        if (!com.vintravel.common.security.RateLimiter.tryAcquire(
                "password_reset_verify:" + email, 5, otpWindowSeconds())) {
            throw ApiException.tooManyRequests("OTP_VERIFY_RATE_LIMIT",
                "Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã xác nhận mới.");
        }
        User u = userRepo.findByEmail(email)
            .orElseThrow(() -> ApiException.unauthorized("INVALID_OTP", "Mã xác nhận không hợp lệ"));
        if (u.getLastOtpCode() == null
            || u.getLastOtpExpiresAt() == null
            || LocalDateTime.now().isAfter(u.getLastOtpExpiresAt())
            || !encoder.matches(req.otp(), u.getLastOtpCode())) {
            audit(email, u.getId(), "reset_password", false, "invalid_otp", http);
            throw ApiException.unauthorized("INVALID_OTP", "Mã xác nhận không hợp lệ hoặc đã hết hạn");
        }
        // OTP chỉ dùng 1 lần
        u.setLastOtpCode(null);
        u.setLastOtpExpiresAt(null);
        u.setPasswordHash(encoder.encode(req.newPassword()));
        userRepo.save(u);
        com.vintravel.common.security.RateLimiter.reset("password_reset_verify:" + email);
        audit(email, u.getId(), "reset_password", true, null, http);
        return buildAuth(u, http, "reset_password", email, true);
    }

    /** Đổi mật khẩu (yêu cầu đăng nhập) */
    @Transactional
    public void changePassword(Long userId, AuthDtos.ChangePasswordRequest req) {
        User u = userRepo.findById(userId)
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy người dùng"));
        if (u.getPasswordHash() == null || !encoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw ApiException.badRequest("INVALID_PASSWORD", "Mật khẩu hiện tại không đúng");
        }
        u.setPasswordHash(encoder.encode(req.newPassword()));
        userRepo.save(u);
        // Thu hồi toàn bộ refresh token cũ
        refreshRepo.revokeAllByUser(u.getId(), LocalDateTime.now());
    }

    /** Làm mới access token */
    @Transactional
    public AuthResponses.AccessResponse refresh(String refreshToken, HttpServletRequest http) {
        io.jsonwebtoken.Claims claims;
        try {
            claims = jwt.parseRefresh(refreshToken);
        } catch (io.jsonwebtoken.JwtException exception) {
            throw ApiException.unauthorized("INVALID_TOKEN", "Phiên đăng nhập đã hết hạn");
        }
        if (!"refresh".equals(claims.get("type", String.class))) {
            throw ApiException.unauthorized("INVALID_TOKEN", "Token không hợp lệ");
        }
        Long userId = Long.parseLong(claims.getSubject());
        String hash = JwtService.hash(refreshToken);
        RefreshToken stored = refreshRepo.findByTokenHash(hash)
            .orElseThrow(() -> ApiException.unauthorized("INVALID_TOKEN", "Token không tồn tại"));
        if (stored.getRevokedAt() != null || stored.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw ApiException.unauthorized("TOKEN_EXPIRED", "Refresh token đã hết hạn");
        }
        User u = userRepo.findById(userId)
            .orElseThrow(() -> ApiException.unauthorized("INVALID_TOKEN", "Tài khoản không tồn tại"));
        if (u.getStatus() != User.Status.active) {
            throw ApiException.forbidden("ACCOUNT_DISABLED", "Tài khoản đang bị khóa hoặc chưa kích hoạt");
        }
        String newAccess = jwt.generateAccessToken(u.getId(), u.getPublicId(), u.getRole().name());
        audit(claims.get("pid", String.class), u.getId(), "refresh", true, null, http);
        return new AuthResponses.AccessResponse(newAccess, jwt.getAccessTtl() / 1000L);
    }

    /** Đăng xuất (revoke refresh token) */
    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) return;
        try {
            String hash = JwtService.hash(refreshToken);
            refreshRepo.findByTokenHash(hash).ifPresent(rt -> {
                rt.setRevokedAt(LocalDateTime.now());
                refreshRepo.save(rt);
            });
        } catch (Exception ignored) {}
    }

    private int otpWindowSeconds() {
        return (int) Math.max(1, Math.min(Integer.MAX_VALUE, otpTtlSeconds));
    }

    // ========================= helpers =========================

    // ===== OAuth2 helpers =====

    /**
     * Build auth response cho OAuth2 login (Google / Facebook).
     * Tương tự buildAuth() nhưng dùng bởi OAuth2Service.
     */
    @Transactional
    public AuthResponses.AuthResponse buildAuthForOAuth(User u, jakarta.servlet.http.HttpServletRequest http,
                                                        String method, String identifier) {
        return buildAuth(u, http, method, identifier, true);
    }

    private AuthResponses.AuthResponse buildAuth(User u, HttpServletRequest http,
                                                 String method, String identifier, boolean success) {
        u.setLastLoginAt(LocalDateTime.now());
        // Lock the user row before inserting refresh tokens or audit rows that reference it.
        userRepo.saveAndFlush(u);

        String access  = jwt.generateAccessToken(u.getId(), u.getPublicId(), u.getRole().name());
        String refresh = jwt.generateRefreshToken(u.getId(), u.getPublicId());

        RefreshToken rt = new RefreshToken();
        rt.setUserId(u.getId());
        rt.setTokenHash(JwtService.hash(refresh));
        rt.setExpiresAt(LocalDateTime.now().plusSeconds(jwt.getRefreshTtl() / 1000L));
        if (http != null) {
            rt.setIpAddress(http.getRemoteAddr());
            rt.setUserAgent(http.getHeader("User-Agent"));
        }
        refreshRepo.save(rt);

        audit(identifier, u.getId(), method, success, success ? null : "unknown", http);

        return new AuthResponses.AuthResponse(
            access, refresh,
            jwt.getAccessTtl() / 1000L,
            jwt.getRefreshTtl() / 1000L,
            toAuthUser(u)
        );
    }

    private AuthResponses.AuthUser toAuthUser(User u) {
        return new AuthResponses.AuthUser(
            u.getPublicId(), u.getFullName(), u.getEmail(), u.getPhone(),
            u.getAvatarUrl(), u.getRole().name(),
            u.getEmailVerifiedAt() != null, u.getPhoneVerifiedAt() != null,
            Boolean.TRUE.equals(u.getProfileCompleted()),
            u.getDateOfBirth() != null ? u.getDateOfBirth().toString() : null,
            u.getAddress(),
            u.getGender() != null ? u.getGender().name() : null
        );
    }

    private void audit(String identifier, Long userId, String method,
                       boolean success, String reason, HttpServletRequest http) {
        LoginAudit a = new LoginAudit();
        a.setEmailOrPhone(identifier);
        a.setUserId(userId);
        a.setMethod(method);
        a.setSuccess(success);
        a.setFailureReason(reason);
        if (http != null) {
            a.setIpAddress(http.getRemoteAddr());
            a.setUserAgent(http.getHeader("User-Agent"));
        }
        auditRepo.save(a);
    }
}
