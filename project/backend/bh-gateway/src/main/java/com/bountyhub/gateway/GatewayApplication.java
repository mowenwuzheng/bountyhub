package com.bountyhub.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * bh-gateway 启动类（端口 8080；ARCHITECTURE §1.1/§2.2）。
 * 唯一后端入口：路由 / traceId / 统一错误体（本切片）；JWT 前置校验与 Sentinel 属 T-162/T-165。
 * 响应式栈（WebFlux），不依赖 bh-common（其 web 类为 Servlet 体系，R10：网关无业务逻辑）。
 */
@SpringBootApplication(scanBasePackages = "com.bountyhub.gateway")
public class GatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(GatewayApplication.class, args);
    }
}
