package com.bountyhub.trade;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * bh-trade 启动类（端口 8083；ARCHITECTURE §1.1/§2.2）。
 * 服务内含 delivery、dispute 两个 BC（com.bountyhub.delivery / com.bountyhub.dispute，各自四层）。
 * 扫描 com.bountyhub 以装配 bh-common 共享内核。
 */
@SpringBootApplication(scanBasePackages = "com.bountyhub")
public class TradeApplication {

    public static void main(String[] args) {
        SpringApplication.run(TradeApplication.class, args);
    }
}
