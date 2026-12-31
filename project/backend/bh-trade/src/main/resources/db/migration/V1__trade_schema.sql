-- =====================================================================
-- BountyHub · bh_trade · V1 建表（BC delivery：交付轮次/附件；BC dispute：争议/陈述）
-- 目标库：bh_trade（MySQL 8.4 LTS；本脚本亦兼容 8.0.16+）
-- 约定：见 docs/03-architecture/schema.md §1（UTC、无外键、CHECK 枚举）
-- Refs: T-006（G3）
-- =====================================================================

-- ---------- BC delivery ----------
CREATE TABLE IF NOT EXISTS `delivery_rounds` (
    `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `bounty_id`     BIGINT UNSIGNED NOT NULL,
    `round_no`      INT UNSIGNED    NOT NULL COMMENT '从 1 开始；= rejection_count + 1',
    `assignee_id`   BIGINT UNSIGNED NOT NULL COMMENT '提交人（承接者）',
    `summary`       VARCHAR(1000)   NOT NULL COMMENT '10-1000 字，必填',
    `link_url`      VARCHAR(500)    NULL COMMENT '可选 http/https',
    `status`        VARCHAR(16)     NOT NULL DEFAULT 'SUBMITTED' COMMENT 'RoundStatus',
    `submitted_at`  DATETIME(3)     NOT NULL,
    `accepted_at`   DATETIME(3)     NULL,
    `rejected_at`   DATETIME(3)     NULL,
    `reject_reason` VARCHAR(500)    NULL COMMENT '5-500 字；仅 REJECTED 有',
    `version`       INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '乐观锁（重复验收/驳回 409）',
    `created_at`    DATETIME(3)     NOT NULL,
    `updated_at`    DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_delivery_rounds_bounty_round` (`bounty_id`, `round_no`) COMMENT '每轮仅一次提交',
    CONSTRAINT `ck_delivery_rounds_status` CHECK (`status` IN ('SUBMITTED', 'ACCEPTED', 'REJECTED')),
    KEY `idx_delivery_rounds_bounty_submitted` (`bounty_id`, `submitted_at`) COMMENT '交付历史时间线'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '交付轮次聚合';

CREATE TABLE IF NOT EXISTS `delivery_attachments` (
    `id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `bounty_id`       BIGINT UNSIGNED NOT NULL,
    `uploader_id`     BIGINT UNSIGNED NOT NULL COMMENT '必须为该悬赏承接者',
    `round_no`        INT UNSIGNED    NULL COMMENT '绑定（BOUND）后写入',
    `display_name`    VARCHAR(120)    NOT NULL COMMENT '净化后展示名（去路径/控制字符）',
    `size_bytes`      BIGINT          NOT NULL COMMENT '1 B – 20 MB',
    `media_type`      VARCHAR(100)    NOT NULL COMMENT '由扩展名白名单推导（不信任请求头）',
    `storage_key`     CHAR(36)        NOT NULL COMMENT '随机 UUID，不含原文件名；物理路径由 AttachmentStorage 推导',
    `sha256`          CHAR(64)        NULL COMMENT '可选，对账用',
    `status`          VARCHAR(16)     NOT NULL DEFAULT 'STAGED' COMMENT 'AttachmentStatus',
    `expires_at`      DATETIME(3)     NOT NULL COMMENT '上传时刻 + 24h',
    `uploaded_at`     DATETIME(3)     NOT NULL,
    `bound_at`        DATETIME(3)     NULL,
    `file_deleted_at` DATETIME(3)     NULL COMMENT '物理文件删除成功时间；清理任务对 NULL 重试',
    `version`         INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '乐观锁（CAS STAGED→BOUND）',
    `created_at`      DATETIME(3)     NOT NULL,
    `updated_at`      DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_delivery_attachments_key` (`storage_key`),
    CONSTRAINT `ck_delivery_attachments_size` CHECK (`size_bytes` BETWEEN 1 AND 20971520),
    CONSTRAINT `ck_delivery_attachments_status` CHECK (`status` IN ('STAGED', 'BOUND', 'DELETED', 'EXPIRED')),
    KEY `idx_delivery_attachments_status_expires`  (`status`, `expires_at`)              COMMENT '清理任务扫描 STAGED 过期',
    KEY `idx_delivery_attachments_bounty_uploader` (`bounty_id`, `uploader_id`, `status`) COMMENT '暂存配额 ≤10 计数 + 暂存列表',
    KEY `idx_delivery_attachments_round`           (`bounty_id`, `round_no`)             COMMENT '轮次附件列表'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '交付附件聚合';

-- ---------- BC dispute ----------
CREATE TABLE IF NOT EXISTS `disputes` (
    `id`                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `bounty_id`            BIGINT UNSIGNED NOT NULL COMMENT '每悬赏至多 1 个争议（唯一）',
    `source`               VARCHAR(20)     NOT NULL COMMENT 'DisputeSource',
    `claimant_id`          BIGINT UNSIGNED NOT NULL COMMENT '原告=承接者',
    `respondent_id`        BIGINT UNSIGNED NOT NULL COMMENT '被告=发布者',
    `initial_reason`       VARCHAR(500)    NOT NULL COMMENT '10-500 字；终局驳回取最后一次驳回理由',
    `initial_evidence_url` VARCHAR(500)    NULL,
    `status`               VARCHAR(16)     NOT NULL DEFAULT 'PENDING' COMMENT 'DisputeStatus',
    `arbiter_id`           BIGINT UNSIGNED NULL COMMENT '接单写入，不可覆盖',
    `claimed_at`           DATETIME(3)     NULL,
    `ratio`                INT             NULL COMMENT '0-100 裁决比例',
    `ruling_reason`        VARCHAR(500)    NULL COMMENT '裁决理由',
    `resolved_at`          DATETIME(3)     NULL,
    `version`              INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '乐观锁（并发接单/裁决 CAS）',
    `created_at`           DATETIME(3)     NOT NULL,
    `updated_at`           DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_disputes_bounty` (`bounty_id`) COMMENT '重复提起仅一争议（兜底）',
    CONSTRAINT `ck_disputes_source` CHECK (`source` IN ('ASSIGNEE_APPEAL', 'FINAL_REJECTION')),
    CONSTRAINT `ck_disputes_status` CHECK (`status` IN ('PENDING', 'ARBITRATING', 'RESOLVED')),
    CONSTRAINT `ck_disputes_ratio` CHECK (`ratio` IS NULL OR `ratio` BETWEEN 0 AND 100),
    KEY `idx_disputes_status_created`   (`status`, `created_at`)   COMMENT '仲裁队列',
    KEY `idx_disputes_arbiter_status`   (`arbiter_id`, `status`)   COMMENT '我的案件 + existsArbitratingCaseOf（撤销仲裁员校验）',
    KEY `idx_disputes_claimant`         (`claimant_id`)            COMMENT '我的争议-原告',
    KEY `idx_disputes_respondent`       (`respondent_id`)          COMMENT '我的争议-被告'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '争议聚合（每方陈述 ≤3 条由应用层保证）';

CREATE TABLE IF NOT EXISTS `dispute_statements` (
    `id`           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `dispute_id`   BIGINT UNSIGNED NOT NULL,
    `author_id`    BIGINT UNSIGNED NOT NULL,
    `author_role`  VARCHAR(16)     NOT NULL COMMENT '当事人角色',
    `content`      VARCHAR(500)    NOT NULL COMMENT '5-500 字',
    `evidence_url` VARCHAR(500)    NULL,
    `created_at`   DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    CONSTRAINT `ck_dispute_statements_role` CHECK (`author_role` IN ('CLAIMANT', 'RESPONDENT')),
    KEY `idx_dispute_statements_dispute` (`dispute_id`, `created_at`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '争议陈述（内部实体，随聚合加载）';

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
