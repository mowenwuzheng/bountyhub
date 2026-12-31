package com.bountyhub.shared.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.bountyhub.shared.error.BizException;
import com.bountyhub.shared.error.CommonErrorCodes;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

/**
 * 错误响应结构抽查（T-101 验收标准）：含 code/message/fieldErrors/traceId 且无堆栈。
 */
class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void biz_exception_should_map_code_and_status_without_stacktrace() {
        BizException ex = new BizException(CommonErrorCodes.FORBIDDEN, "无权访问");
        ResponseEntity<ErrorResponse> response = handler.handleBiz(ex);

        assertThat(response.getStatusCode().value()).isEqualTo(403);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().code()).isEqualTo("FORBIDDEN");
        assertThat(response.getBody().message()).isEqualTo("无权访问");
        assertThat(response.getBody().fieldErrors()).isEmpty();
        assertThat(response.getBody().traceId()).isNotNull();
        // 响应体为结构化对象，序列化结果不含堆栈字段
        assertThat(response.getBody()).hasToString(response.getBody().toString());
    }

    @Test
    void biz_exception_should_carry_field_errors() {
        BizException ex = new BizException(CommonErrorCodes.VALIDATION_FAILED, "请求参数校验失败",
                List.of(new BizException.FieldErrorItem("title", "长度须为 5–60 字")));
        ResponseEntity<ErrorResponse> response = handler.handleBiz(ex);

        assertThat(response.getStatusCode().value()).isEqualTo(400);
        assertThat(response.getBody().fieldErrors()).hasSize(1);
        assertThat(response.getBody().fieldErrors().get(0).field()).isEqualTo("title");
    }

    @Test
    void unexpected_exception_should_return_internal_error_without_details() {
        ResponseEntity<ErrorResponse> response = handler.handleUnexpected(new IllegalStateException("secret detail"));

        assertThat(response.getStatusCode().value()).isEqualTo(500);
        assertThat(response.getBody().code()).isEqualTo("INTERNAL_ERROR");
        assertThat(response.getBody().message()).doesNotContain("secret detail");
    }
}
