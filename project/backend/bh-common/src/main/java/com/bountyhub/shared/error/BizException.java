package com.bountyhub.shared.error;

import java.util.List;

/**
 * 业务异常：携带契约错误码与可选字段错误（api-contract §1），
 * 由 {@code GlobalExceptionHandler} 统一输出，禁止把内部异常原样透给前端。
 */
public class BizException extends RuntimeException {

    private final ErrorCode errorCode;
    private final List<FieldErrorItem> fieldErrors;

    public BizException(ErrorCode errorCode) {
        this(errorCode, errorCode.code(), List.of());
    }

    public BizException(ErrorCode errorCode, String message) {
        this(errorCode, message, List.of());
    }

    public BizException(ErrorCode errorCode, String message, List<FieldErrorItem> fieldErrors) {
        super(message);
        this.errorCode = errorCode;
        this.fieldErrors = List.copyOf(fieldErrors);
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }

    public List<FieldErrorItem> getFieldErrors() {
        return fieldErrors;
    }

    /** 字段级错误（api-contract §1 fieldErrors） */
    public record FieldErrorItem(String field, String message) {
    }
}
