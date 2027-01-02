package com.bountyhub.shared.event;

/**
 * Outbox 事件处理器（ARCHITECTURE §5.2）：每服务实现并注册为 Spring Bean，
 * Dispatcher 按 supports 匹配分发；处理器自身幂等（至少一次投递）。
 */
public interface OutboxEventHandler {

    /** 是否处理该事件类型 */
    boolean supports(String eventType);

    /** 处理事件；抛异常视为本条失败（退避重试） */
    void handle(OutboxEventPO event);
}
