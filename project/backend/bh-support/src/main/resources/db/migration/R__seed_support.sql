-- =====================================================================
-- BountyHub · bh_support · R__ 种子（演示账号积分账户 / INITIAL_GRANT 流水 / 信誉档案）
-- 幂等：INSERT ... ON DUPLICATE KEY UPDATE id = id
-- 口径（T-104）：每个演示账号初始 1000 积分 + 100 信誉（INITIAL_GRANT 流水与信誉档案）
-- user_id 1-4 与 bh_iam 种子对齐（schema.md §6）
-- Refs: T-006（G3）
-- =====================================================================

INSERT INTO `points_accounts`
    (`id`, `user_id`, `available`, `frozen`, `created_at`, `updated_at`)
VALUES
    (1, 1, 1000, 0, '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (2, 2, 1000, 0, '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (3, 3, 1000, 0, '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (4, 4, 1000, 0, '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000')
ON DUPLICATE KEY UPDATE `id` = `id`;

INSERT INTO `ledger_entries`
    (`id`, `account_id`, `user_id`, `entry_type`, `available_delta`, `frozen_delta`,
     `available_after`, `frozen_after`, `action_key`, `idempotency_key`,
     `ref_type`, `ref_id`, `remark`, `created_at`)
VALUES
    (1, 1, 1, 'INITIAL_GRANT', 1000, 0, 1000, 0,
     'INITIAL_GRANT:1', 'INITIAL_GRANT:1', 'USER', 1, '注册初始赠予（演示种子）', '2026-12-30 00:00:00.000'),
    (2, 2, 2, 'INITIAL_GRANT', 1000, 0, 1000, 0,
     'INITIAL_GRANT:2', 'INITIAL_GRANT:2', 'USER', 2, '注册初始赠予（演示种子）', '2026-12-30 00:00:00.000'),
    (3, 3, 3, 'INITIAL_GRANT', 1000, 0, 1000, 0,
     'INITIAL_GRANT:3', 'INITIAL_GRANT:3', 'USER', 3, '注册初始赠予（演示种子）', '2026-12-30 00:00:00.000'),
    (4, 4, 4, 'INITIAL_GRANT', 1000, 0, 1000, 0,
     'INITIAL_GRANT:4', 'INITIAL_GRANT:4', 'USER', 4, '注册初始赠予（演示种子）', '2026-12-30 00:00:00.000')
ON DUPLICATE KEY UPDATE `id` = `id`;

INSERT INTO `reputation_profiles`
    (`id`, `user_id`, `score`, `completed_count`, `created_at`, `updated_at`)
VALUES
    (1, 1, 100, 0, '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (2, 2, 100, 0, '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (3, 3, 100, 0, '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (4, 4, 100, 0, '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000')
ON DUPLICATE KEY UPDATE `id` = `id`;
