-- =====================================================================
-- BountyHub · bh_iam · V1 建表（BC iam：用户 / 角色 / 技能标签）
-- 目标库：bh_iam（MySQL 8.4 LTS；本脚本亦兼容 8.0.16+）
-- 约定：见 docs/03-architecture/schema.md §1（UTC、无外键、CHECK 枚举）
-- Refs: T-006（G3）
-- =====================================================================

CREATE TABLE IF NOT EXISTS `users` (
    `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `username`      VARCHAR(20)     NOT NULL COMMENT '3-20位字母/数字/下划线；唯一（ai_ci 不区分大小写）',
    `email`         VARCHAR(100)    NOT NULL COMMENT '唯一（不区分大小写）；仅本人接口返回',
    `password_hash` VARCHAR(60)     NOT NULL COMMENT 'BCrypt cost 10',
    `nickname`      VARCHAR(30)     NOT NULL COMMENT '1-30 字，默认=username',
    `bio`           VARCHAR(200)    NOT NULL DEFAULT '' COMMENT '≤200 字',
    `avatar_url`    VARCHAR(500)    NULL COMMENT '可选 http/https',
    `status`        VARCHAR(16)     NOT NULL DEFAULT 'ACTIVE' COMMENT 'UserStatus',
    `version`       INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '乐观锁',
    `created_at`    DATETIME(3)     NOT NULL COMMENT 'UTC；应用侧 Clock 写入',
    `updated_at`    DATETIME(3)     NOT NULL COMMENT 'UTC；应用侧 Clock 写入',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_users_username` (`username`),
    UNIQUE KEY `uk_users_email` (`email`),
    CONSTRAINT `ck_users_status` CHECK (`status` IN ('ACTIVE', 'DISABLED'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '用户聚合';

CREATE TABLE IF NOT EXISTS `user_roles` (
    `user_id`   BIGINT UNSIGNED NOT NULL,
    `role_code` VARCHAR(16)     NOT NULL COMMENT 'RoleCode',
    PRIMARY KEY (`user_id`, `role_code`),
    CONSTRAINT `ck_user_roles_role` CHECK (`role_code` IN ('MEMBER', 'ARBITER', 'ADMIN'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '用户角色（MEMBER 恒在；ARBITER/ADMIN 叠加）';

CREATE TABLE IF NOT EXISTS `user_skill_tags` (
    `user_id`  BIGINT UNSIGNED NOT NULL,
    `tag_code` VARCHAR(32)     NOT NULL COMMENT '引用 skill_tags.code',
    PRIMARY KEY (`user_id`, `tag_code`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '用户技能标签（0-10 个）';

CREATE TABLE IF NOT EXISTS `skill_tags` (
    `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `code`       VARCHAR(32)     NOT NULL COMMENT '标签编码（预置）',
    `name`       VARCHAR(20)     NOT NULL COMMENT '中文显示名',
    `sort_order` INT             NOT NULL DEFAULT 0,
    `created_at` DATETIME(3)     NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_skill_tags_code` (`code`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '预置技能标签（系统预置，不支持后台增删）';
