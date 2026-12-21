package com.vintravel.modules.auth;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.auth.dto.AuthDtos;
import com.vintravel.modules.auth.dto.AuthResponses;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserMapper;
import com.vintravel.modules.users.UserRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "Auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepo;

    @PostMapping("/register")
    public AuthResponses.AuthResponse register(@RequestBody @Valid AuthDtos.RegisterRequest body,
                                               HttpServletRequest req) {
        return authService.register(body, req);
    }

    /**
     * Bước 1 của flow đăng ký 2 bước (email OTP):
     *  - Client gửi email + password + (optional) fullName/phone/dob/gender/address
     *  - BE check email chưa tồn tại, rate-limit, tạo user status=pending,
     *    sinh OTP, gửi email.
     *
     * Rate-limit: tối đa 3 lần / 10 phút / email.
     */
    @PostMapping("/register/otp/request")
    public AuthResponses.MessageResponse registerOtpRequest(
            @RequestBody @Valid AuthDtos.RegisterOtpRequestRequest body,
            HttpServletRequest req) {
        authService.requestRegistrationOtp(body, req);
        return new AuthResponses.MessageResponse(
            "Mã xác nhận đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư (bao gồm thư rác).");
    }

    /**
     * Bước 2 của flow đăng ký 2 bước:
     *  - Client gửi email + OTP.
     *  - BE verify OTP → kích hoạt tài khoản → trả về JWT.
     *  - Client tiếp tục gọi /register/otp/complete để điền profile (fullName, gender, dob, address...).
     */
    @PostMapping("/register/otp/verify")
    public AuthResponses.AuthResponse registerOtpVerify(
            @RequestBody @Valid AuthDtos.RegisterOtpVerifyRequest body,
            HttpServletRequest req) {
        return authService.verifyRegistrationOtp(body, req);
    }

    /**
     * Bước 3 (tùy chọn): bổ sung profile sau OTP.
     * Nếu client không gửi → coi như profile đã OK, vẫn trả auth response.
     */
    @PostMapping("/register/otp/complete")
    public AuthResponses.AuthResponse registerOtpComplete(
            @RequestBody @Valid AuthDtos.RegisterCompleteProfileRequest body,
            HttpServletRequest req) {
        Long uid = CurrentUser.id();
        if (uid == null) {
            throw ApiException.unauthorized("UNAUTHENTICATED", "Bạn phải đăng nhập bằng tài khoản vừa xác minh");
        }
        return authService.completeRegistrationProfile(
            uid,
            body.email(),
            body.fullName(),
            body.phone(),
            body.gender(),
            body.dateOfBirth(),
            body.address(),
            req);
    }

    @PostMapping("/login")
    public AuthResponses.AuthResponse login(@RequestBody @Valid AuthDtos.LoginRequest body,
                                            HttpServletRequest req) {
        return authService.login(body, req);
    }

    @PostMapping("/otp/request")
    public AuthResponses.MessageResponse otpRequest(@RequestBody @Valid AuthDtos.OtpRequestRequest body,
                                                    HttpServletRequest req) {
        authService.requestOtp(body, req);
        return new AuthResponses.MessageResponse("OTP đã được gửi (dev: xem log server)");
    }

    @PostMapping("/otp/login")
    public AuthResponses.AuthResponse otpLogin(@RequestBody @Valid AuthDtos.OtpLoginRequest body,
                                               HttpServletRequest req) {
        return authService.otpLogin(body, req);
    }

    @PostMapping("/password/forgot")
    public AuthResponses.MessageResponse forgot(@RequestBody @Valid AuthDtos.ForgotPasswordEmailRequest body,
                                               HttpServletRequest req) {
        authService.forgotPasswordEmail(body, req);
        return new AuthResponses.MessageResponse("Đã gửi mã xác nhận đến email của bạn. Vui lòng kiểm tra hộp thư (bao gồm thư rác).");
    }

    @PostMapping("/password/reset")
    public AuthResponses.AuthResponse reset(@RequestBody @Valid AuthDtos.ForgotPasswordResetRequest body,
                                            HttpServletRequest req) {
        return authService.resetPasswordByEmail(body, req);
    }

    @PostMapping("/password/change")
    public AuthResponses.MessageResponse change(@RequestBody @Valid AuthDtos.ChangePasswordRequest body) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        authService.changePassword(uid, body);
        return new AuthResponses.MessageResponse("Đổi mật khẩu thành công");
    }

    @PostMapping("/refresh")
    public AuthResponses.AccessResponse refresh(@RequestBody AuthResponses.RefreshRequest body,
                                                HttpServletRequest req) {
        if (body == null || body.refreshToken() == null) {
            throw ApiException.badRequest("MISSING_TOKEN", "Thiếu refreshToken");
        }
        return authService.refresh(body.refreshToken(), req);
    }

    @PostMapping("/logout")
    public AuthResponses.MessageResponse logout(@RequestBody(required = false) AuthResponses.RefreshRequest body) {
        authService.logout(body == null ? null : body.refreshToken());
        return new AuthResponses.MessageResponse("Đăng xuất thành công");
    }

    @GetMapping("/me")
    public UserMapper.UserMe me() {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        User u = userRepo.findById(uid)
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy người dùng"));
        return UserMapper.toMe(u);
    }
}
