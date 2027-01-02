package com.bountyhub.shared.event;

import java.time.Clock;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

/**
 * bh-common 单测上下文（仅测试源）：MP 自动装配 + H2 数据源（见 test resources application.yml）。
 * 调度间隔在测试 yml 中放大到 600s，避免 @Scheduled 与测试直接调用 dispatchOnce 互相干扰。
 */
@SpringBootApplication(scanBasePackages = "com.bountyhub.shared")
public class OutboxTestApp {

    @Bean
    Clock testClock() {
        return Clock.systemDefaultZone();
    }
}
