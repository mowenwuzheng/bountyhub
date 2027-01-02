package com.bountyhub.shared.event;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Outbox 基础设施单测（T-105 验收标准）：
 * ①Writer 同事务语义（回滚即不落库）②Dispatcher 退避/FAILED/单条失败不断批/无 handler 不耗重试 ③redispatch 复位。
 */
@SpringBootTest(classes = OutboxTestApp.class)
class OutboxWriterDispatcherTest {

    @Autowired
    private OutboxWriter writer;

    @Autowired
    private OutboxEventMapper mapper;

    @Autowired
    private TransactionTemplate transactionTemplate;

    /** 步进时钟：每次读取前进 301s，覆盖最大退避（5min），使逐轮 dispatchOnce 均可拿到到期事件 */
    private static class SteppingClock extends Clock {
        private Instant current = Instant.now();
        @Override
        public ZoneId getZone() { return ZoneId.systemDefault(); }
        @Override
        public Clock withZone(ZoneId zone) { return this; }
        @Override
        public Instant instant() {
            current = current.plus(Duration.ofSeconds(301));
            return current;
        }
    }

    private OutboxDispatcher dispatcher(OutboxEventHandler handler) {
        return new OutboxDispatcher(mapper, handler == null ? List.of() : List.of(handler), new SteppingClock(), 50);
    }

    private void cleanTable() {
        mapper.delete(null);
    }

    @Test
    void writer_append_should_join_caller_transaction_and_rollback_together() {
        cleanTable();
        // 事务内写入后回滚 → 事件一并回滚（同事务语义）
        String result = transactionTemplate.execute(new org.springframework.transaction.support.TransactionCallback<>() {
            @Override
            public String doInTransaction(org.springframework.transaction.TransactionStatus status) {
                writer.append("E_ROLLBACK", "TEST", "1", "{}", null);
                status.setRollbackOnly();
                return "rolled";
            }
        });
        assertThat(result).isEqualTo("rolled");
        assertThat(mapper.selectCount(null)).isZero();

        writer.append("E_COMMIT", "TEST", "2", "{}", null);
        assertThat(mapper.selectCount(null)).isEqualTo(1);
    }

    @Test
    void dispatcher_should_publish_when_handler_succeeds() {
        cleanTable();
        OutboxEventPO event = writer.append("T_OK", "TEST", "1", "{}", null);
        OutboxDispatcher dispatcher = dispatcher(new OutboxEventHandler() {
            @Override
            public boolean supports(String eventType) { return "T_OK".equals(eventType); }
            @Override
            public void handle(OutboxEventPO e) { /* 成功 */ }
        });
        dispatcher.dispatchOnce();
        OutboxEventPO after = mapper.selectById(event.getId());
        assertThat(after.getStatus()).isEqualTo("PUBLISHED");
        assertThat(after.getPublishedAt()).isNotNull();
    }

    @Test
    void dispatcher_should_backoff_then_fail_after_10_retries() {
        cleanTable();
        OutboxEventPO event = writer.append("T_FAIL", "TEST", "3", "{}", null);
        OutboxDispatcher dispatcher = dispatcher(new OutboxEventHandler() {
            @Override
            public boolean supports(String eventType) { return "T_FAIL".equals(eventType); }
            @Override
            public void handle(OutboxEventPO e) { throw new IllegalStateException("boom"); }
        });
        for (int i = 1; i <= 10; i++) {
            dispatcher.dispatchOnce();
        }
        OutboxEventPO after = mapper.selectById(event.getId());
        assertThat(after.getStatus()).isEqualTo("FAILED");
        assertThat(after.getRetryCount()).isEqualTo(10);
        assertThat(after.getLastError()).contains("boom");
        // 第 11 次轮询不再处理 FAILED
        dispatcher.dispatchOnce();
        assertThat(mapper.selectById(event.getId()).getStatus()).isEqualTo("FAILED");
    }

    @Test
    void dispatcher_single_failure_should_not_break_batch() {
        cleanTable();
        writer.append("T_OK", "TEST", "4", "{}", null);
        writer.append("T_FAIL", "TEST", "5", "{}", null);
        OutboxDispatcher dispatcher = dispatcher(new OutboxEventHandler() {
            @Override
            public boolean supports(String eventType) { return true; }
            @Override
            public void handle(OutboxEventPO e) {
                if ("T_FAIL".equals(e.getEventType())) throw new IllegalStateException("boom");
            }
        });
        dispatcher.dispatchOnce();
        assertThat(mapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper<OutboxEventPO>()
                .eq(OutboxEventPO::getStatus, "PUBLISHED"))).hasSize(1);
        assertThat(mapper.selectList(new com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper<OutboxEventPO>()
                .eq(OutboxEventPO::getStatus, "PENDING"))).hasSize(1);
    }

    @Test
    void dispatcher_no_handler_should_leave_pending_without_retry_cost() {
        cleanTable();
        OutboxEventPO event = writer.append("T_NOBODY", "TEST", "6", "{}", null);
        OutboxDispatcher dispatcher = dispatcher(null);
        dispatcher.dispatchOnce();
        dispatcher.dispatchOnce();
        OutboxEventPO after = mapper.selectById(event.getId());
        assertThat(after.getStatus()).isEqualTo("PENDING");
        assertThat(after.getRetryCount()).isZero();
    }

    @Test
    void redispatch_should_reset_failed_to_pending_and_republish() {
        cleanTable();
        OutboxEventPO event = writer.append("T_RECOVER", "TEST", "7", "{}", null);
        OutboxDispatcher failing = dispatcher(new OutboxEventHandler() {
            @Override
            public boolean supports(String eventType) { return "T_RECOVER".equals(eventType); }
            @Override
            public void handle(OutboxEventPO e) { throw new IllegalStateException("boom"); }
        });
        for (int i = 0; i < 10; i++) failing.dispatchOnce();
        assertThat(mapper.selectById(event.getId()).getStatus()).isEqualTo("FAILED");

        assertThat(writer.redispatchFailed()).isEqualTo(1);
        OutboxEventPO reset = mapper.selectById(event.getId());
        assertThat(reset.getStatus()).isEqualTo("PENDING");
        assertThat(reset.getRetryCount()).isZero();

        OutboxDispatcher recovered = dispatcher(new OutboxEventHandler() {
            @Override
            public boolean supports(String eventType) { return "T_RECOVER".equals(eventType); }
            @Override
            public void handle(OutboxEventPO e) { /* 恢复成功 */ }
        });
        recovered.dispatchOnce();
        assertThat(mapper.selectById(event.getId()).getStatus()).isEqualTo("PUBLISHED");
    }

    @Test
    void backoff_should_double_from_5s_and_cap_at_5min() {
        assertThat(OutboxDispatcher.backoffSeconds(1)).isEqualTo(5);
        assertThat(OutboxDispatcher.backoffSeconds(2)).isEqualTo(10);
        assertThat(OutboxDispatcher.backoffSeconds(3)).isEqualTo(20);
        assertThat(OutboxDispatcher.backoffSeconds(7)).isEqualTo(300);
        assertThat(OutboxDispatcher.backoffSeconds(9)).isEqualTo(300);
    }

    @Test
    void writer_available_at_should_equal_now_and_retry_zero() {
        cleanTable();
        LocalDateTime before = LocalDateTime.now();
        OutboxEventPO event = writer.append("T_META", "TEST", "8", "{\"k\":1}", null);
        assertThat(event.getStatus()).isEqualTo("PENDING");
        assertThat(event.getRetryCount()).isZero();
        assertThat(event.getAvailableAt()).isAfterOrEqualTo(before.minusSeconds(1));
        assertThat(Duration.between(before, event.getCreatedAt()).abs().getSeconds()).isLessThan(5);
    }
}
