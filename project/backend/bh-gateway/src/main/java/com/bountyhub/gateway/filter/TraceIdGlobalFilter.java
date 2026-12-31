package com.bountyhub.gateway.filter;

import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.UUID;

/**
 * TraceId（ARCHITECTURE §11）：取 {@code X-Request-Id}（客户端透传）或自生成，
 * 存入 exchange 属性并回写响应头 {@code X-Trace-Id}；下游服务按同一请求 ID 延续链路。
 */
@Component
public class TraceIdGlobalFilter implements GlobalFilter, Ordered {

    public static final String HEADER_REQUEST_ID = "X-Request-Id";
    public static final String HEADER_TRACE_ID = "X-Trace-Id";
    public static final String ATTR_TRACE_ID = "bhTraceId";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String traceId = exchange.getRequest().getHeaders().getFirst(HEADER_REQUEST_ID);
        if (traceId == null || traceId.isBlank()) {
            traceId = UUID.randomUUID().toString().replace("-", "");
        }
        final String tid = traceId;
        exchange.getAttributes().put(ATTR_TRACE_ID, tid);
        exchange.getRequest().mutate().header(HEADER_REQUEST_ID, tid).build();
        exchange.getResponse().getHeaders().set(HEADER_TRACE_ID, tid);
        return chain.filter(exchange);
    }

    @Override
    public int getOrder() {
        return -100;
    }
}
