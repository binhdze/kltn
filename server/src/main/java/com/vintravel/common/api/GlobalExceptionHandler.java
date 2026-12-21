package com.vintravel.common.api;

import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiError> apiEx(ApiException ex) {
        return ResponseEntity.status(ex.status()).body(ApiError.of(ex.code(), ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> validationEx(MethodArgumentNotValidException ex) {
        List<FieldError> errors = ex.getBindingResult().getFieldErrors();
        Map<String, String> fieldErrors = new HashMap<>();
        for (FieldError f : errors) {
            fieldErrors.put(f.getField(), f.getDefaultMessage());
        }
        String msg = errors.stream()
            .map(f -> f.getField() + ": " + f.getDefaultMessage())
            .collect(Collectors.joining(", "));
        ApiError body = ApiError.builder()
            .code("VALIDATION_ERROR")
            .message(msg)
            .fieldErrors(fieldErrors)
            .build();
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> accessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(403)
            .body(ApiError.of("ACCESS_DENIED", "Bạn không có quyền thực hiện thao tác này"));
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiError> authFailed(AuthenticationException ex) {
        return ResponseEntity.status(401)
            .body(ApiError.of("UNAUTHENTICATED", "Yêu cầu đăng nhập"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> illegalArg(IllegalArgumentException ex) {
        return ResponseEntity.badRequest()
            .body(ApiError.of("BAD_REQUEST", ex.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> dataIntegrity(DataIntegrityViolationException ex) {
        String root = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : ex.getMessage();
        log.warn("[409 CONFLICT] {}", root);
        // Phát hiện duplicate slug → trả 409 để FE retry với slug mới
        if (root != null && root.toLowerCase().contains("slug")) {
            return ResponseEntity.status(409)
                .body(ApiError.of("DUPLICATE_SLUG", "Slug đã tồn tại, vui lòng chọn slug khác"));
        }
        return ResponseEntity.status(409)
            .body(ApiError.of("CONFLICT", "Dữ liệu bị trùng lặp hoặc vi phạm ràng buộc"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> generic(Exception ex) {
        log.error("[500 INTERNAL_ERROR] {}", ex.getMessage(), ex);
        return ResponseEntity.internalServerError()
            .body(ApiError.of("INTERNAL_ERROR", ex.getMessage()));
    }
}
