package com.bountyhub.gateway.fallback;

import com.bountyhub.gateway.filter.TraceIdGlobalFilter;
import org.springframework.boot.webflux.error.ErrorWebExceptionHandler;
import org.springframework.core.io.buffer.DataBufferFactory;
import org.springframework.http.HttpStatus;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.nio.charset.StandardCharsets;

/**
 * 统一错误体（ARCHITECTURE §9）：网关层错误输出 {@code {code, message, traceId}}，
 * 不含堆栈与内部细节。下游不可达等 → SERVICE_UNAVAILABLE(503)；路由未命中 → NOT_FOUND(404)；
 * 其余 4xx → VALIDATION_FAILED(400)；其他异常 → INTERNAL_ERROR(500)。
 * （Sentinel 429 限流错误体属 T-165，届时在同一出口扩展。）
 */
@Component
@Order(-2)
public class UnifiedErrorWebHandler implements ErrorWebExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(UnifiedErrorWebHandler.class);

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable ex) {
        if (exchange.getResponse().isCommitted()) {
            return Mono.error(ex);
        }
        log.warn("网关统一错误处理：{} {}", exchange.getRequest().getMethod(), exchange.getRequest().getPath(), ex);
        String code;
        String message;
        HttpStatus httpStatus;
        if (ex instanceof ResponseStatusException statusEx) {
            httpStatus = HttpStatus.valueOf(statusEx.getStatusCode().value());
            if (httpStatus == HttpStatus.NOT_FOUND) {
                code = "NOT_FOUND";
                message = "资源不存在";
            } else {
                code = "VALIDATION_FAILED";
                message = "请求不合法";
            }
        } else {
            code = "SERVICE_UNAVAILABLE";
            message = "服务繁忙，请稍后重试";
            httpStatus = HttpStatus.SERVICE_UNAVAILABLE;
        }
        String traceId = String.valueOf(exchange.getAttributes().getOrDefault(TraceIdGlobalFilter.ATTR_TRACE_ID, ""));
        String body = "{\"code\":\"" + code + "\",\"message\":\"" + message + "\",\"traceId\":\"" + traceId + "\"}";
        exchange.getResponse().setStatusCode(httpStatus);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        DataBufferFactory bufferFactory = exchange.getResponse().bufferFactory();
        return exchange.getResponse().writeWith(
                Mono.just(bufferFactory.wrap(body.getBytes(StandardCharsets.UTF_8))));
    }
}
