package com.bountyhub.support;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * bh-support 启动类（端口 8084；ARCHITECTURE §1.1/§2.2）。
 * 服务内含 ledger、reputation、notice 三个 BC（com.bountyhub.ledger / reputation / notice，各自四层）。
 * 扫描 com.bountyhub 以装配 bh-common 共享内核。
 */
@SpringBootApplication(scanBasePackages = "com.bountyhub")
public class SupportApplication {

    public static void main(String[] args) {
        SpringApplication.run(SupportApplication.class, args);
    }
}
