package com.vintravel.common.api;

public class ApiException extends RuntimeException {
    private final int status;
    private final String code;

    public ApiException(int status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public int status()  { return status; }
    public String code() { return code; }

    public static ApiException badRequest(String code, String msg) {
        return new ApiException(400, code, msg);
    }
    public static ApiException unauthorized(String code, String msg) {
        return new ApiException(401, code, msg);
    }
    public static ApiException forbidden(String code, String msg) {
        return new ApiException(403, code, msg);
    }
    public static ApiException notFound(String code, String msg) {
        return new ApiException(404, code, msg);
    }
    public static ApiException conflict(String code, String msg) {
        return new ApiException(409, code, msg);
    }
    public static ApiException tooManyRequests(String code, String msg) {
        return new ApiException(429, code, msg);
    }
    public static ApiException serviceUnavailable(String code, String msg) {
        return new ApiException(503, code, msg);
    }
}
