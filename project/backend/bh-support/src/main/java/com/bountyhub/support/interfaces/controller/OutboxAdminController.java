package com.bountyhub.support.interfaces.controller;

import com.bountyhub.shared.error.BizException;
import com.bountyhub.shared.error.CommonErrorCodes;
import com.bountyhub.shared.event.OutboxWriter;
import com.bountyhub.shared.web.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Arrays;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Outbox 重投端点（ARCHITECTURE §5.2）：FAILED 复位 PENDING 重投。
 * 鉴权口径：网关注入 X-User-Roles（T-162 JwtGlobalFilter）；骨架期校验 ADMIN 头，缺省 403。
 * TODO(T-162): 网关正式鉴权后复核端点权限链路。
 */
@RestController
public class OutboxAdminController {

    private final OutboxWriter outboxWriter;

    public OutboxAdminController(OutboxWriter outboxWriter) {
        this.outboxWriter = outboxWriter;
    }

    @PostMapping("/api/v1/admin/jobs/outbox-redispatch")
    public ApiResponse<Integer> redispatchFailed(HttpServletRequest request) {
        String roles = request.getHeader("X-User-Roles");
        boolean admin = roles != null && Arrays.asList(roles.split(",")).contains("ADMIN");
        if (!admin) {
            throw new BizException(CommonErrorCodes.FORBIDDEN, "需要管理员权限");
        }
        return ApiResponse.ok(outboxWriter.redispatchFailed());
    }
}
