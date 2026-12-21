package com.vintravel.modules.users;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import com.vintravel.common.config.CamelCaseStrategy;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class UserDtos {

    /**
     * Payload cho POST /users/me/complete-profile
     * User Google mới phải cung cấp thêm SĐT và xác nhận tên hiển thị.
     * Tất cả ràng buộc:
     *   fullName     — bắt buộc, 2–120 ký tự
     *   phone        — bắt buộc, định dạng Việt Nam: 0xxx hoặc +84xxx (10 số, đầu 3/5/7/8/9)
     *   dateOfBirth  — bắt buộc, ngày trong quá khứ
     *   address      — bắt buộc, tối đa 500 ký tự
     *   gender       — bắt buộc, male|female|other
     *   password     — optional, nếu có thì tối thiểu 8 ký tự
     */
    @JsonNaming(CamelCaseStrategy.class)
    public record CompleteProfileRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(min = 2, max = 120, message = "Họ tên phải từ 2 đến 120 ký tự")
        @JsonAlias({"full_name"})
        String fullName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(
            regexp = "^(0|\\+84)(3|5|7|8|9)[0-9]{8}$",
            message = "Số điện thoại không hợp lệ (VD: 0912345678 hoặc +84912345678)")
        String phone,

        @NotNull(message = "Ngày sinh không được để trống")
        @Past(message = "Ngày sinh phải là ngày trong quá khứ")
        @JsonAlias({"date_of_birth"})
        LocalDate dateOfBirth,

        @NotBlank(message = "Địa chỉ không được để trống")
        @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
        String address,

        @NotBlank(message = "Giới tính không được để trống")
        @Pattern(regexp = "^(male|female|other)$",
            message = "Giới tính phải là male, female hoặc other")
        String gender,

        @Size(min = 8, message = "Mật khẩu phải từ 8 ký tự trở lên")
        String password
    ) {}

    /**
     * Payload cho PUT /users/me — cập nhật thông tin cá nhân.
     * Tất cả field đều optional; giá trị rỗng hoặc null nghĩa là giữ nguyên.
     * Ràng buộc chỉ áp dụng khi giá trị được cung cấp (non-blank).
     */
    @JsonNaming(CamelCaseStrategy.class)
    public record UpdateProfileRequest(
        @Size(min = 2, max = 120, message = "Họ tên phải từ 2 đến 120 ký tự")
        @JsonAlias({"full_name"})
        String fullName,

        @jakarta.validation.constraints.Pattern(regexp = "^$|^[0-9]{10}$",
            message = "Số điện thoại phải gồm đúng 10 chữ số")
        String phone,

        @Past(message = "Ngày sinh phải là ngày trong quá khứ")
        @JsonAlias({"date_of_birth"})
        LocalDate dateOfBirth,

        @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
        String address,

        @jakarta.validation.constraints.Pattern(regexp = "^$|^male$|^female$|^other$",
            message = "Giới tính phải là male, female hoặc other")
        String gender
    ) {}

    public record MeResponse(UserMapper.UserMe user) {}
}
