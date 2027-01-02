package com.bountyhub.shared.event;

import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * OutboxWriter（ARCHITECTURE §5.2）：与业务同一事务 INSERT（不自带 @Transactional，
 * 加入调用方 application 层事务边界——事务回滚则事件一并回滚）。
 */
@Component
public class OutboxWriter {

    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_PUBLISHED = "PUBLISHED";
    public static final String STATUS_FAILED = "FAILED";

    private final OutboxEventMapper mapper;
    private final Clock clock;

    public OutboxWriter(OutboxEventMapper mapper, Clock clock) {
        this.mapper = mapper;
        this.clock = clock;
    }

    /** 与业务同事务写入一条待发布事件；occurredAt 用业务时刻，payload 为序列化事件体 */
    public OutboxEventPO append(String eventType, String aggregateType, String aggregateId, String payload, LocalDateTime occurredAt) {
        LocalDateTime now = LocalDateTime.now(clock);
        OutboxEventPO po = new OutboxEventPO();
        po.setEventId(UUID.randomUUID().toString());
        po.setEventType(eventType);
        po.setAggregateType(aggregateType);
        po.setAggregateId(aggregateId);
        po.setPayload(payload);
        po.setOccurredAt(occurredAt == null ? now : occurredAt);
        po.setStatus(STATUS_PENDING);
        po.setRetryCount(0);
        po.setAvailableAt(now);
        po.setCreatedAt(now);
        mapper.insert(po);
        return po;
    }

    /** FAILED 事件复位为 PENDING 并立即可用（管理端 outbox-redispatch；返回复位条数） */
    public int redispatchFailed() {
        return mapper.update(null, new LambdaUpdateWrapper<OutboxEventPO>()
                .eq(OutboxEventPO::getStatus, STATUS_FAILED)
                .set(OutboxEventPO::getStatus, STATUS_PENDING)
                .set(OutboxEventPO::getAvailableAt, LocalDateTime.now(clock))
                .set(OutboxEventPO::getRetryCount, 0));
    }
}
