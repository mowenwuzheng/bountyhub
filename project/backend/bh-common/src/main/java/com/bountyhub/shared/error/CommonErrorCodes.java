package com.bountyhub.shared.error;

/**
 * 通用错误码（api-contract.md §3 通用部分；BC 专属错误码在各 BC 的枚举中收录）。
 */
public enum CommonErrorCodes implements ErrorCode {

    VALIDATION_FAILED(400),
    UNAUTHORIZED(401),
    FORBIDDEN(403),
    NOT_FOUND(404),
    CONCURRENT_MODIFICATION(409),
    INTERNAL_ERROR(500),
    RATE_LIMITED(429),
    SERVICE_UNAVAILABLE(503),
    SERVICE_DEGRADED(503);

    private final int httpStatus;

    CommonErrorCodes(int httpStatus) {
        this.httpStatus = httpStatus;
    }

    @Override
    public String code() {
        return name();
    }

    @Override
    public int httpStatus() {
        return httpStatus;
    }
}
