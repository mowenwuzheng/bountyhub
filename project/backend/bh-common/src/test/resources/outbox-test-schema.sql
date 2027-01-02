-- H2（MODE=MySQL）兼容 DDL：字段与 schema.md §5.6 对齐，payload 以 VARCHAR 承载（测试体量小）
CREATE TABLE IF NOT EXISTS outbox_events (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_id      VARCHAR(36)   NOT NULL,
    event_type    VARCHAR(64)   NOT NULL,
    aggregate_type VARCHAR(32)  NOT NULL,
    aggregate_id  VARCHAR(64)   NOT NULL,
    payload       VARCHAR(4000) NOT NULL,
    occurred_at   DATETIME(3)   NOT NULL,
    status        VARCHAR(16)   NOT NULL,
    retry_count   INT           NOT NULL DEFAULT 0,
    available_at  DATETIME(3)   NOT NULL,
    created_at    DATETIME(3)   NOT NULL,
    published_at  DATETIME(3)   NULL,
    last_error    VARCHAR(1000) NULL,
    CONSTRAINT uk_outbox_event UNIQUE (event_id)
);
