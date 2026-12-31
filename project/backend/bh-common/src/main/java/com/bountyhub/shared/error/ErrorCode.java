package com.bountyhub.shared.error;

/**
 * 错误码契约（ARCHITECTURE §9 / api-contract §3）。
 * 业务错误码由各 BC 的枚举实现本接口；通用错误码见 {@link CommonErrorCodes}。
 */
public interface ErrorCode {

    /** 错误码字符串，与 api-contract.md §3 一字不差 */
    String code();

    /** 映射的 HTTP 状态码（400/401/403/404/409/413/415/429/500/503） */
    int httpStatus();
}
