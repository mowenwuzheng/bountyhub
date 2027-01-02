package com.bountyhub.shared.event;

import java.time.Clock;
import java.util.List;
import org.apache.ibatis.session.SqlSessionFactory;
import org.mybatis.spring.mapper.MapperFactoryBean;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Outbox 装配：Dispatcher Bean（handler 列表由服务容器自动收集）+ 调度开关 + 间隔配置。
 */
@Configuration
@EnableScheduling
@EnableConfigurationProperties(OutboxConfig.OutboxProperties.class)
public class OutboxConfig {

    @Bean
    public OutboxDispatcher outboxDispatcher(OutboxEventMapper mapper, List<OutboxEventHandler> handlers, Clock clock,
            OutboxProperties properties) {
        return new OutboxDispatcher(mapper, handlers, clock, properties.getBatchSize());
    }

    /**
     * 显式注册 OutboxEventMapper：Boot 4 fat jar 下 @Mapper 类路径扫描无法穿透嵌套 lib jar，
     * 以 MapperFactoryBean 直连 SqlSessionFactory 注册（同时抑制 MP 的自动 Mapper 扫描，防双 Bean）。
     */
    @Bean
    public MapperFactoryBean<OutboxEventMapper> outboxEventMapper(SqlSessionFactory sqlSessionFactory) {
        MapperFactoryBean<OutboxEventMapper> factoryBean = new MapperFactoryBean<>(OutboxEventMapper.class);
        factoryBean.setSqlSessionFactory(sqlSessionFactory);
        return factoryBean;
    }

    @ConfigurationProperties(prefix = "app.scheduler.outbox")
    public static class OutboxProperties {

        /** app.scheduler.outbox.interval-ms，默认 1000（§6） */
        private long intervalMs = 1000;

        /** 单轮批量上限（§5.2：≤50） */
        private int batchSize = 50;

        public long getIntervalMs() { return intervalMs; }
        public void setIntervalMs(long intervalMs) { this.intervalMs = intervalMs; }
        public int getBatchSize() { return batchSize; }
        public void setBatchSize(int batchSize) { this.batchSize = batchSize; }
    }
}
