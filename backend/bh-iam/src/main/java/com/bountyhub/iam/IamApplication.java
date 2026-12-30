package com.bountyhub.iam;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * bh-iam 启动类（端口 8081；ARCHITECTURE §1.1/§2.2）。
 * 扫描 com.bountyhub 以装配 bh-common 共享内核（统一响应/异常/TraceId/Clock）。
 */
@SpringBootApplication(scanBasePackages = "com.bountyhub")
public class IamApplication {

    public static void main(String[] args) {
        SpringApplication.run(IamApplication.class, args);
    }
}
