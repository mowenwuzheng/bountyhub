package com.bountyhub.shared.event;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * OutboxDispatcher（ARCHITECTURE §5.2/§6）：
 * 拉取 PENDING 且 available_at≤now 按 id 升序 ≤50 条，逐条分发；
 * 成功置 PUBLISHED；失败退避 5s→10s→20s→…→上限 5min，retry_count≥10 置 FAILED；
 * 单条失败不影响整批；无匹配 handler 的事件留在 PENDING（不消耗重试）。
 */
public class OutboxDispatcher {

    private static final Logger log = LoggerFactory.getLogger(OutboxDispatcher.class);
    private static final int MAX_RETRY = 10;
    private static final long BACKOFF_START_SECONDS = 5;
    private static final long BACKOFF_MAX_SECONDS = 300;

    private final OutboxEventMapper mapper;
    private final List<OutboxEventHandler> handlers;
    private final Clock clock;
    private final int batchSize;

    public OutboxDispatcher(OutboxEventMapper mapper, List<OutboxEventHandler> handlers, Clock clock, int batchSize) {
        this.mapper = mapper;
        this.handlers = handlers == null ? List.of() : handlers;
        this.clock = clock;
        this.batchSize = batchSize;
    }

    @Scheduled(fixedDelayString = "${app.scheduler.outbox.interval-ms:1000}")
    public void scheduledDispatch() {
        try {
            dispatchOnce();
        } catch (Exception ex) {
            log.error("Outbox 分发轮次异常", ex);
        }
    }

    /** 单轮分发（public 供单测直接调用，避免依赖定时器） */
    public void dispatchOnce() {
        LocalDateTime now = LocalDateTime.now(clock);
        List<OutboxEventPO> batch = mapper.selectList(new LambdaQueryWrapper<OutboxEventPO>()
                .eq(OutboxEventPO::getStatus, OutboxWriter.STATUS_PENDING)
                .le(OutboxEventPO::getAvailableAt, now)
                .orderByAsc(OutboxEventPO::getId)
                .last("LIMIT " + batchSize));
        for (OutboxEventPO event : batch) {
            dispatchOne(event, now);
        }
    }

    private void dispatchOne(OutboxEventPO event, LocalDateTime now) {
        OutboxEventHandler handler = handlers.stream().filter(h -> h.supports(event.getEventType())).findFirst().orElse(null);
        if (handler == null) {
            log.debug("事件 {} 无匹配处理器，留在 PENDING（不消耗重试）", event.getEventId());
            return;
        }
        try {
            handler.handle(event);
            mapper.update(null, new LambdaUpdateWrapper<OutboxEventPO>()
                    .eq(OutboxEventPO::getId, event.getId())
                    .set(OutboxEventPO::getStatus, OutboxWriter.STATUS_PUBLISHED)
                    .set(OutboxEventPO::getPublishedAt, LocalDateTime.now(clock)));
        } catch (Exception ex) {
            int retryCount = (event.getRetryCount() == null ? 0 : event.getRetryCount()) + 1;
            if (retryCount >= MAX_RETRY) {
                log.error("事件 {} 重试 {} 次仍失败，置 FAILED（traceId 见 lastError）", event.getEventId(), retryCount, ex);
                mapper.update(null, new LambdaUpdateWrapper<OutboxEventPO>()
                        .eq(OutboxEventPO::getId, event.getId())
                        .set(OutboxEventPO::getStatus, OutboxWriter.STATUS_FAILED)
                        .set(OutboxEventPO::getRetryCount, retryCount)
                        .set(OutboxEventPO::getLastError, String.valueOf(ex.getMessage())));
            } else {
                long backoffSeconds = backoffSeconds(retryCount);
                log.warn("事件 {} 第 {} 次失败，{}s 后重试", event.getEventId(), retryCount, backoffSeconds, ex);
                mapper.update(null, new LambdaUpdateWrapper<OutboxEventPO>()
                        .eq(OutboxEventPO::getId, event.getId())
                        .set(OutboxEventPO::getRetryCount, retryCount)
                        .set(OutboxEventPO::getAvailableAt, now.plusSeconds(backoffSeconds)));
            }
        }
    }

    /** 退避 5s→10s→20s→…→上限 5min */
    static long backoffSeconds(int retryCount) {
        long seconds = BACKOFF_START_SECONDS;
        for (int i = 1; i < retryCount; i++) {
            seconds = Math.min(seconds * 2, BACKOFF_MAX_SECONDS);
        }
        return seconds;
    }
}
