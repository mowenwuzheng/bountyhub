package com.bountyhub.shared.time;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * 可注入时钟（ADR-0009）：业务代码一律注入 Clock 取时，禁止裸 now()。
 * 时钟覆盖仅当 app.demo.clock-override-enabled=true 时生效并打 WARN，默认关闭。
 */
@Configuration
@EnableConfigurationProperties(AppProperties.class)
public class ClockConfig {

    private static final Logger log = LoggerFactory.getLogger(ClockConfig.class);

    @Bean
    public Clock clock(AppProperties properties) {
        AppProperties.Clock clockProps = properties.getClock();
        if (clockProps.isDemoOverrideEnabled() && clockProps.getOverrideNow() != null && !clockProps.getOverrideNow().isBlank()) {
            log.warn("演示时钟覆盖已开启：固定为 {}（仅限演示/测试环境）", clockProps.getOverrideNow());
            return Clock.fixed(Instant.parse(clockProps.getOverrideNow()), ZoneId.systemDefault());
        }
        if (clockProps.getOverrideNow() != null && !clockProps.getOverrideNow().isBlank()) {
            log.warn("已配置 app.clock.override-now 但 app.demo.clock-override-enabled=false，忽略时钟覆盖");
        }
        return Clock.systemDefaultZone();
    }
}
