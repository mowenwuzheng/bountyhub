package com.bountyhub.shared.web;

/**
 * 成功响应统一包装（api-contract §1）：{@code { "code": "OK", "data": <payload>, "traceId": "<id>" }}。
 * 错误响应结构不同，见 {@link ErrorResponse}。
 */
public record ApiResponse<T>(String code, T data, String traceId) {

    public static final String CODE_OK = "OK";

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(CODE_OK, data, TraceIdFilter.currentTraceId());
    }

    public static ApiResponse<Void> ok() {
        return new ApiResponse<>(CODE_OK, null, TraceIdFilter.currentTraceId());
    }
}
