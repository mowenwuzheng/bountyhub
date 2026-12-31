package com.bountyhub.bounty;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * bh-bounty 启动类（端口 8082；ARCHITECTURE §1.1/§2.2）。
 * 扫描 com.bountyhub 以装配 bh-common 共享内核。
 */
@SpringBootApplication(scanBasePackages = "com.bountyhub")
public class BountyApplication {

    public static void main(String[] args) {
        SpringApplication.run(BountyApplication.class, args);
    }
}
