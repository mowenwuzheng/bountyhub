-- =====================================================================
-- BountyHub · bh_bounty · V1 建表（BC bounty：分类 / 悬赏 / 悬赏标签 / 申请）
-- 目标库：bh_bounty（MySQL 8.4 LTS；本脚本亦兼容 8.0.16+）
-- 约定：见 docs/03-architecture/schema.md §1（UTC、无外键、CHECK 枚举）
-- Refs: T-006（G3）
-- =====================================================================

CREATE TABLE IF NOT EXISTS `categories` (
    `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name`       VARCHAR(20)     NOT NULL COMMENT '2-20 字；不可物理删除',
    `sort_order` INT             NOT NULL DEFAULT 0 COMMENT '0-999',
    `active`     TINYINT(1)      NOT NULL DEFAULT 1 COMMENT '停用后新草稿/发布被拒',
    `created_at` DATETIME(3)     NOT NULL,
    `updated_at` DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_categories_name` (`name`),
    CONSTRAINT `ck_categories_sort` CHECK (`sort_order` BETWEEN 0 AND 999)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '分类（停用/启用，不可物理删除）';

CREATE TABLE IF NOT EXISTS `bounties` (
    `id`                         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `publisher_id`               BIGINT UNSIGNED NOT NULL COMMENT '发布者（bh_iam 侧用户，跨库无 FK）',
    `title`                      VARCHAR(60)     NOT NULL COMMENT '5-60 字',
    `description`                VARCHAR(2000)   NOT NULL COMMENT '20-2000 字',
    `category_id`                BIGINT UNSIGNED NOT NULL COMMENT '发布时复核启用',
    `budget`                     INT             NOT NULL COMMENT '整数积分',
    `min_reputation`             INT             NOT NULL DEFAULT 0 COMMENT '0-150',
    `max_revisions`              TINYINT UNSIGNED NOT NULL DEFAULT 2 COMMENT '0-3 修改轮次上限',
    `recruit_deadline_at`        DATETIME(3)     NOT NULL COMMENT '招募截止（UTC）',
    `delivery_deadline_at`       DATETIME(3)     NOT NULL COMMENT '交付截止（UTC）',
    `status`                     VARCHAR(32)     NOT NULL DEFAULT 'DRAFT' COMMENT 'BountyStatus 7 状态机',
    `assignee_id`                BIGINT UNSIGNED NULL COMMENT '选定后写入，仅一次',
    `rejection_count`            INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '选定承接者时置 0',
    `current_submit_deadline_at` DATETIME(3)     NULL COMMENT '选定/驳回后重算',
    `accept_deadline_at`         DATETIME(3)     NULL COMMENT '提交成功 submittedAt+7d；回 IN_PROGRESS 清空',
    `submitted_rounds`           INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '已提交轮次总数（公开摘要）',
    `last_submitted_at`          DATETIME(3)     NULL COMMENT '最近提交时间（公开摘要）',
    `version`                    INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '乐观锁（CAS）',
    `created_at`                 DATETIME(3)     NOT NULL,
    `updated_at`                 DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    CONSTRAINT `ck_bounties_budget` CHECK (`budget` BETWEEN 50 AND 10000),
    CONSTRAINT `ck_bounties_minrep` CHECK (`min_reputation` BETWEEN 0 AND 150),
    CONSTRAINT `ck_bounties_maxrev` CHECK (`max_revisions` BETWEEN 0 AND 3),
    CONSTRAINT `ck_bounties_status` CHECK (`status` IN
        ('DRAFT', 'OPEN', 'IN_PROGRESS', 'PENDING_ACCEPTANCE', 'DISPUTED', 'COMPLETED', 'CANCELLED')),
    KEY `idx_bounties_status_recruit`    (`status`, `recruit_deadline_at`)        COMMENT '到期取消扫描 + 大厅筛选',
    KEY `idx_bounties_status_submit`     (`status`, `current_submit_deadline_at`) COMMENT '逾期取消扫描',
    KEY `idx_bounties_status_accept`     (`status`, `accept_deadline_at`)         COMMENT '自动验收扫描',
    KEY `idx_bounties_publisher_status`  (`publisher_id`, `status`)               COMMENT '工作台-我发布的',
    KEY `idx_bounties_assignee_status`   (`assignee_id`, `status`)                COMMENT '工作台-我承接的',
    KEY `idx_bounties_status_created`    (`status`, `created_at`)                 COMMENT '大厅 latest 排序'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '悬赏聚合（7 状态机）';

CREATE TABLE IF NOT EXISTS `bounty_skill_tags` (
    `bounty_id` BIGINT UNSIGNED NOT NULL,
    `tag_code`  VARCHAR(32)     NOT NULL COMMENT '1-5 个、不重复、来自 skill_tags 预置表',
    PRIMARY KEY (`bounty_id`, `tag_code`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '悬赏技能标签';

CREATE TABLE IF NOT EXISTS `applications` (
    `id`           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `bounty_id`    BIGINT UNSIGNED NOT NULL,
    `applicant_id` BIGINT UNSIGNED NOT NULL,
    `note`         VARCHAR(500)    NOT NULL COMMENT '20-500 字',
    `status`       VARCHAR(16)     NOT NULL DEFAULT 'PENDING' COMMENT 'ApplicationStatus',
    `version`      INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '乐观锁',
    `created_at`   DATETIME(3)     NOT NULL,
    `updated_at`   DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_applications_bounty_applicant` (`bounty_id`, `applicant_id`) COMMENT '重复申请唯一约束兜底',
    CONSTRAINT `ck_applications_status` CHECK (`status` IN ('PENDING', 'SELECTED', 'NOT_SELECTED', 'CLOSED')),
    KEY `idx_applications_applicant` (`applicant_id`, `status`, `created_at`) COMMENT '工作台-我申请的'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '申请聚合';
