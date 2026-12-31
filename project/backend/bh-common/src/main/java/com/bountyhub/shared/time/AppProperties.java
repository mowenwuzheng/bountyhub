package com.bountyhub.shared.time;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 公共配置（键统一 app.*，ARCHITECTURE §11）；演示开关默认关闭（ADR-0009）。
 */
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Clock clock = new Clock();

    public Clock getClock() {
        return clock;
    }

    /** 时钟覆盖：仅演示/测试环境按需开启 */
    public static class Clock {

        /** 覆盖时刻（ISO-8601，如 2026-12-30T12:00:00Z）；仅 demoOverrideEnabled=true 时生效 */
        private String overrideNow;

        /** app.demo.clock-override-enabled，默认 false */
        private boolean demoOverrideEnabled;

        public String getOverrideNow() {
            return overrideNow;
        }

        public void setOverrideNow(String overrideNow) {
            this.overrideNow = overrideNow;
        }

        public boolean isDemoOverrideEnabled() {
            return demoOverrideEnabled;
        }

        public void setDemoOverrideEnabled(boolean demoOverrideEnabled) {
            this.demoOverrideEnabled = demoOverrideEnabled;
        }
    }
}
