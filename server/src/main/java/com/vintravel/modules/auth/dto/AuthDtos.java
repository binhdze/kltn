package com.vintravel.modules.auth.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.vintravel.common.config.CamelCaseStrategy;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class AuthDtos {

    /**
     * Payload cho POST /auth/register
     *
     * Các trường bắt buộc khi đăng ký:
     *   fullName     — @NotBlank, 2–120 ký tự
     *   email        — @NotBlank, định dạng email
     *   phone        — @NotBlank, đúng 10 chữ số
     *   password     — @NotBlank, 6–64 ký tự
     *   dateOfBirth  — @NotNull, @Past (ngày trong quá khứ)
     *   gender       — @NotBlank, male|female|other
     *   address      — @NotBlank, tối đa 500 ký tự
     */
    @JsonNaming(CamelCaseStrategy.class)
    public record RegisterRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(min = 2, max = 120, message = "Họ tên phải từ 2 đến 120 ký tự")
        @JsonAlias({"full_name"})
        String fullName,

        @NotBlank(message = "Email không được để trống")
        @jakarta.validation.constraints.Pattern(regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
            message = "Định dạng email không hợp lệ")
        String email,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^[0-9]{10}$", message = "Số điện thoại phải gồm đúng 10 chữ số")
        String phone,

        @NotBlank(message = "Mật khẩu không được để trống")
        @Size(min = 6, max = 64, message = "Mật khẩu phải từ 6 đến 64 ký tự")
        String password,

        @NotNull(message = "Ngày sinh không được để trống")
        @Past(message = "Ngày sinh phải là ngày trong quá khứ")
        @JsonAlias({"date_of_birth"})
        LocalDate dateOfBirth,

        @NotBlank(message = "Giới tính không được để trống")
        @Pattern(regexp = "^(male|female|other)$",
            message = "Giới tính phải là male, female hoặc other")
        String gender,

        @NotBlank(message = "Địa chỉ không được để trống")
        @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
        String address
    ) {}

    public record LoginRequest(
        @NotBlank String identifier,         // email hoặc phone
        @NotBlank String password
    ) {}

    public record OtpRequestRequest(
        @NotBlank String phone
    ) {}

    public record OtpLoginRequest(
        @NotBlank String phone,
        @NotBlank String otp
    ) {}

    /**
     * Payload cho POST /auth/password/forgot
     * Chỉ nhận email (không phải identifier chung).
     * Backend tìm user → sinh OTP → gửi email.
     */
    public record ForgotPasswordEmailRequest(
        @NotBlank(message = "Email không được để trống")
        @jakarta.validation.constraints.Pattern(
            regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
            message = "Định dạng email không hợp lệ")
        String email
    ) {}

    /**
     * Payload cho POST /auth/password/reset
     * Nhận email, OTP, và mật khẩu mới.
     * Backend xác thực OTP → cập nhật password → trả token đăng nhập.
     */
    public record ForgotPasswordResetRequest(
        @NotBlank(message = "Email không được để trống")
        @jakarta.validation.constraints.Pattern(
            regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
            message = "Định dạng email không hợp lệ")
        String email,

        @NotBlank(message = "Mã xác nhận không được để trống")
        String otp,

        @NotBlank(message = "Mật khẩu mới không được để trống")
        @Size(min = 6, max = 64, message = "Mật khẩu phải từ 6 đến 64 ký tự")
        String newPassword
    ) {}

    public record ChangePasswordRequest(
        @NotBlank String currentPassword,
        @NotBlank @Size(min = 6, max = 64) String newPassword
    ) {}

    public record GoogleLoginRequest(
        @NotBlank String idToken
    ) {}

    /**
     * Payload cho POST /auth/register/otp/request
     * Bước 1 của flow đăng ký 2 bước: gửi OTP xác minh email.
     * BE sinh OTP, hash + lưu vào User, gửi email.
     */
    public record RegisterOtpRequestRequest(
        @NotBlank(message = "Email không được để trống")
        @jakarta.validation.constraints.Pattern(
            regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
            message = "Định dạng email không hợp lệ")
        String email,

        @NotBlank(message = "Mật khẩu không được để trống")
        @Size(min = 6, max = 64, message = "Mật khẩu phải từ 6 đến 64 ký tự")
        String password
    ) {}

    /**
     * Payload cho POST /auth/register/otp/verify
     * Bước 2: xác thực OTP → kích hoạt tài khoản đã tạo ở bước 1.
     * Đồng thời nhận profile data (fullName, phone, dob, gender, address) để lưu luôn
     * trong cùng 1 transaction — không cần gọi /complete riêng.
     */
    @JsonNaming(CamelCaseStrategy.class)
    public record RegisterOtpVerifyRequest(
        @NotBlank(message = "Email không được để trống")
        @jakarta.validation.constraints.Pattern(
            regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
            message = "Định dạng email không hợp lệ")
        String email,

        @NotBlank(message = "Mã xác nhận không được để trống")
        @Pattern(regexp = "^[0-9]{6}$", message = "Mã xác nhận phải gồm 6 chữ số")
        String otp,

        // ── Profile fields (tùy chọn — vẫn validate nếu có) ──
        // @JsonNaming(CamelCaseStrategy) ở class: input JSON key camelCase (fullName, dateOfBirth) khớp 1-1 với field Java.
        @Size(min = 2, max = 120, message = "Họ tên phải từ 2 đến 120 ký tự")
        @JsonAlias({"full_name"})
        String fullName,

        @JsonAlias({"phone"})
        @Pattern(regexp = "^[0-9]{10}$", message = "Số điện thoại phải gồm đúng 10 chữ số")
        String phone,

        @JsonAlias({"gender"})
        @Pattern(regexp = "^(male|female|other)$",
            message = "Giới tính phải là male, female hoặc other")
        String gender,

        @JsonAlias({"date_of_birth"})
        @Past(message = "Ngày sinh phải là ngày trong quá khứ")
        LocalDate dateOfBirth,

        @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
        String address
    ) {}

    /**
     * Payload cho POST /auth/register/otp/complete
     * Bước 3 (tùy chọn): bổ sung thông tin cá nhân sau khi OTP verify thành công.
     * Email là bắt buộc để xác định tài khoản.
     */
    @JsonNaming(CamelCaseStrategy.class)
    public record RegisterCompleteProfileRequest(
        @NotBlank(message = "Email không được để trống")
        @jakarta.validation.constraints.Pattern(
            regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
            message = "Định dạng email không hợp lệ")
        String email,

        @NotBlank(message = "Họ tên không được để trống")
        @Size(min = 2, max = 120, message = "Họ tên phải từ 2 đến 120 ký tự")
        @JsonAlias({"full_name"})
        String fullName,

        @Pattern(regexp = "^[0-9]{10}$", message = "Số điện thoại phải gồm đúng 10 chữ số")
        String phone,

        @Pattern(regexp = "^(male|female|other)$", message = "Giới tính phải là male, female hoặc other")
        String gender,

        @Past(message = "Ngày sinh phải là ngày trong quá khứ")
        @JsonAlias({"date_of_birth"})
        LocalDate dateOfBirth,

        @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
        String address
    ) {}
}
