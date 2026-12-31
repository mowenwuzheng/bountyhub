package com.bountyhub.shared.web;

import com.bountyhub.shared.error.BizException;
import java.util.List;

/**
 * 错误响应统一结构（api-contract §1）：
 * {@code { "code": "<ERROR_CODE>", "message": "<中文提示>", "fieldErrors": [...], "traceId": "<id>" }}。
 * 不含堆栈与内部细节。
 */
public record ErrorResponse(String code, String message, List<BizException.FieldErrorItem> fieldErrors, String traceId) {

    public static ErrorResponse of(String code, String message, List<BizException.FieldErrorItem> fieldErrors) {
        return new ErrorResponse(code, message, List.copyOf(fieldErrors), TraceIdFilter.currentTraceId());
    }

    public static ErrorResponse of(String code, String message) {
        return of(code, message, List.of());
    }
}
