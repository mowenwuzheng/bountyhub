package com.bountyhub.shared.event;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;

/**
 * outbox_events PO（schema.md §5.6；每服务库一张，表名固定 outbox_events）。
 * 时间列 DATETIME(3) UTC（ADR-0010）；状态 PENDING/PUBLISHED/FAILED。
 */
@TableName("outbox_events")
public class OutboxEventPO {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** UUID；消费端幂等键 */
    private String eventId;

    private String eventType;

    private String aggregateType;

    private String aggregateId;

    /** 事件体（JDK 类型/record 序列化） */
    private String payload;

    private LocalDateTime occurredAt;

    private String status;

    private Integer retryCount;

    /** 退避重试的可用时刻 */
    private LocalDateTime availableAt;

    private LocalDateTime createdAt;

    private LocalDateTime publishedAt;

    private String lastError;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getAggregateType() { return aggregateType; }
    public void setAggregateType(String aggregateType) { this.aggregateType = aggregateType; }
    public String getAggregateId() { return aggregateId; }
    public void setAggregateId(String aggregateId) { this.aggregateId = aggregateId; }
    public String getPayload() { return payload; }
    public void setPayload(String payload) { this.payload = payload; }
    public LocalDateTime getOccurredAt() { return occurredAt; }
    public void setOccurredAt(LocalDateTime occurredAt) { this.occurredAt = occurredAt; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Integer getRetryCount() { return retryCount; }
    public void setRetryCount(Integer retryCount) { this.retryCount = retryCount; }
    public LocalDateTime getAvailableAt() { return availableAt; }
    public void setAvailableAt(LocalDateTime availableAt) { this.availableAt = availableAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getPublishedAt() { return publishedAt; }
    public void setPublishedAt(LocalDateTime publishedAt) { this.publishedAt = publishedAt; }
    public String getLastError() { return lastError; }
    public void setLastError(String lastError) { this.lastError = lastError; }
}
