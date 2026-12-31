-- =====================================================================
-- BountyHub · bh_support · V1 建表（BC ledger：账本；BC reputation：信誉；BC notice：通知）
-- 目标库：bh_support（MySQL 8.4 LTS；本脚本亦兼容 8.0.16+）
-- 约定：见 docs/03-architecture/schema.md §1（UTC、无外键、CHECK 枚举）
-- Refs: T-006（G3）
-- =====================================================================

-- ---------- BC ledger ----------
CREATE TABLE IF NOT EXISTS `points_accounts` (
    `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id`    BIGINT UNSIGNED NOT NULL COMMENT '每用户一户',
    `available`  BIGINT          NOT NULL DEFAULT 0 COMMENT '可用积分 ≥0',
    `frozen`     BIGINT          NOT NULL DEFAULT 0 COMMENT '冻结积分 ≥0；total = available + frozen',
    `version`    INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '乐观锁（冲突重试 ≤3 次）',
    `created_at` DATETIME(3)     NOT NULL,
    `updated_at` DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_points_accounts_user` (`user_id`),
    CONSTRAINT `ck_points_accounts_available` CHECK (`available` >= 0),
    CONSTRAINT `ck_points_accounts_frozen` CHECK (`frozen` >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '积分账户聚合';

CREATE TABLE IF NOT EXISTS `ledger_entries` (
    `id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `account_id`      BIGINT UNSIGNED NOT NULL,
    `user_id`         BIGINT UNSIGNED NOT NULL COMMENT '冗余，钱包查询免联表',
    `entry_type`      VARCHAR(32)     NOT NULL COMMENT '当前 5 类；不加 CHECK 预留 RECHARGE（schema.md §7）',
    `available_delta` BIGINT          NOT NULL COMMENT '可用变动（可负）',
    `frozen_delta`    BIGINT          NOT NULL COMMENT '冻结变动（可负）',
    `available_after` BIGINT          NOT NULL COMMENT '变动后余额（对账快照）',
    `frozen_after`    BIGINT          NOT NULL,
    `action_key`      VARCHAR(128)    NOT NULL COMMENT '业务动作键：同一动作多条流水相同（如 SETTLEMENT:{bountyId}）',
    `idempotency_key` VARCHAR(128)    NOT NULL COMMENT '全局唯一；幂等兜底',
    `ref_type`        VARCHAR(16)     NOT NULL COMMENT 'LedgerRefType',
    `ref_id`          BIGINT UNSIGNED NOT NULL,
    `remark`          VARCHAR(200)    NULL,
    `created_at`      DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_ledger_entries_idem` (`idempotency_key`),
    CONSTRAINT `ck_ledger_entries_ref` CHECK (`ref_type` IN ('BOUNTY', 'DISPUTE', 'USER')),
    KEY `idx_ledger_entries_account`    (`account_id`, `created_at`),
    KEY `idx_ledger_entries_user`       (`user_id`, `created_at`)                     COMMENT '钱包流水（默认）',
    KEY `idx_ledger_entries_user_type`  (`user_id`, `entry_type`, `created_at`)       COMMENT '钱包流水类型筛选（AC-14-03）',
    KEY `idx_ledger_entries_ref`        (`ref_type`, `ref_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '积分流水（只增不改）';

-- ---------- BC reputation ----------
CREATE TABLE IF NOT EXISTS `reputation_profiles` (
    `id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id`         BIGINT UNSIGNED NOT NULL COMMENT '每用户一档',
    `score`           INT             NOT NULL DEFAULT 100 COMMENT '信誉分 ≥0（扣分下限 0）',
    `completed_count` INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '仅完成后 +1',
    `version`         INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '乐观锁',
    `created_at`      DATETIME(3)     NOT NULL,
    `updated_at`      DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_reputation_profiles_user` (`user_id`),
    CONSTRAINT `ck_reputation_profiles_score` CHECK (`score` >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '信誉档案聚合';

CREATE TABLE IF NOT EXISTS `reputation_records` (
    `id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id`         BIGINT UNSIGNED NOT NULL,
    `delta`           INT             NOT NULL COMMENT '实际变动值（下限 0 时记实际，如 3→0 记 -3）',
    `score_after`     INT             NOT NULL COMMENT '变动后分数',
    `reason`          VARCHAR(64)     NOT NULL COMMENT 'SETTLEMENT / AUTO_SETTLEMENT / DISPUTE_RULING / BOUNTY_OVERDUE',
    `idempotency_key` VARCHAR(128)    NOT NULL COMMENT '全局唯一；同键重投不重复',
    `ref_type`        VARCHAR(16)     NOT NULL,
    `ref_id`          BIGINT UNSIGNED NOT NULL,
    `created_at`      DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_reputation_records_idem` (`idempotency_key`),
    CONSTRAINT `ck_reputation_records_ref` CHECK (`ref_type` IN ('BOUNTY', 'DISPUTE')),
    KEY `idx_reputation_records_user` (`user_id`, `created_at`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '信誉流水（只增不改）';

-- ---------- BC notice ----------
CREATE TABLE IF NOT EXISTS `notifications` (
    `id`           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `recipient_id` BIGINT UNSIGNED NOT NULL,
    `notice_type`  VARCHAR(32)     NOT NULL COMMENT 'NoticeType 13 类（契约冻结）',
    `title`        VARCHAR(50)     NOT NULL,
    `content`      VARCHAR(500)    NOT NULL,
    `jump_link`    VARCHAR(200)    NOT NULL COMMENT '/bounties/{id} 或 /disputes/{id}',
    `read_flag`    TINYINT(1)      NOT NULL DEFAULT 0 COMMENT '0 未读 / 1 已读；标记幂等',
    `read_at`      DATETIME(3)     NULL,
    `dedupe_key`   VARCHAR(160)    NOT NULL COMMENT '{eventId}:{recipientId}:{noticeType}',
    `created_at`   DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_notifications_dedupe` (`dedupe_key`),
    CONSTRAINT `ck_notifications_type` CHECK (`notice_type` IN
        ('APPLICATION_RECEIVED', 'APPLICATION_SELECTED', 'APPLICATION_NOT_SELECTED',
         'BOUNTY_CANCELLED', 'DELIVERY_SUBMITTED', 'DELIVERY_ACCEPTED', 'DELIVERY_REJECTED',
         'AUTO_ACCEPTED', 'BOUNTY_OVERDUE_CANCELLED', 'DISPUTE_OPENED',
         'DISPUTE_STATEMENT_ADDED', 'DISPUTE_CLAIMED', 'DISPUTE_RESOLVED')),
    KEY `idx_notifications_recipient` (`recipient_id`, `read_flag`, `created_at`) COMMENT '列表 + 未读数'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '站内通知';

-- ---------- Outbox（每服务库一张，结构见 schema.md §5.6） ----------
CREATE TABLE IF NOT EXISTS `outbox_events` (
    `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `event_id`       CHAR(36)        NOT NULL COMMENT 'UUID；消费端幂等键',
    `event_type`     VARCHAR(64)     NOT NULL,
    `aggregate_type` VARCHAR(32)     NOT NULL,
    `aggregate_id`   VARCHAR(64)     NOT NULL,
    `payload`        JSON            NOT NULL,
    `occurred_at`    DATETIME(3)     NOT NULL,
    `status`         VARCHAR(16)     NOT NULL DEFAULT 'PENDING' COMMENT 'OutboxStatus',
    `retry_count`    INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '≥10 置 FAILED',
    `available_at`   DATETIME(3)     NOT NULL COMMENT '退避重试可用时刻',
    `created_at`     DATETIME(3)     NOT NULL,
    `published_at`   DATETIME(3)     NULL,
    `last_error`     VARCHAR(1000)   NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_outbox_events_event` (`event_id`),
    CONSTRAINT `ck_outbox_events_status` CHECK (`status` IN ('PENDING', 'PUBLISHED', 'FAILED')),
    KEY `idx_outbox_events_dispatch` (`status`, `available_at`, `id`) COMMENT '分发扫描（按 id 升序批量 ≤50）'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '事件发件箱（与业务同事务写入）';

-- ---------- 消费去重（至少一次投递的消费端幂等，schema.md §5.7） ----------
CREATE TABLE IF NOT EXISTS `processed_events` (
    `consumer`     VARCHAR(64)  NOT NULL COMMENT '消费者标识（处理器名）',
    `event_id`     CHAR(36)     NOT NULL,
    `processed_at` DATETIME(3)  NOT NULL,
    PRIMARY KEY (`consumer`, `event_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '消费去重表（重复投递不重复处理）';
