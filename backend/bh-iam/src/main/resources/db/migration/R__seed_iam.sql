-- =====================================================================
-- BountyHub · bh_iam · R__ 种子（演示账号 + 预置技能标签）
-- 幂等：INSERT ... ON DUPLICATE KEY UPDATE id = id（重复执行不报错、不重复插入、不覆盖已改数据）
-- 演示账号（T-104 / PRD §8 / D-13）：admin/mowen（BCrypt 直写）+ publisher/assignee/arbiter 统一演示口令 demo123456
-- 时间：固定 UTC 字面量（ADR-0010）
-- Refs: T-006（G3）
-- =====================================================================

-- ---------- 演示账号（ID 固定 1-4，跨库 ID 对齐约定见 schema.md §6） ----------
INSERT INTO `users`
    (`id`, `username`, `email`, `password_hash`, `nickname`, `bio`, `status`, `created_at`, `updated_at`)
VALUES
    (1, 'admin',     'admin@bountyhub.demo',     '$2a$10$N3vcbvj/boI2swZIHxuYMupkxMB2VLDo/b5GGQvOaZ1YcnUgulIvW', '管理员',     '平台管理员（演示种子）',   'ACTIVE', '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (2, 'publisher', 'publisher@bountyhub.demo', '$2a$10$rAbU/qoQTUrYc016Vus0o.cLMamuylSRF9iV/zhXYnXjQCmEO34B2', '演示发布者', '演示用发布者账号（口令 demo123456，仅本地）', 'ACTIVE', '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (3, 'assignee',  'assignee@bountyhub.demo',  '$2a$10$rAbU/qoQTUrYc016Vus0o.cLMamuylSRF9iV/zhXYnXjQCmEO34B2', '演示承接者', '演示用承接者账号（口令 demo123456，仅本地）', 'ACTIVE', '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000'),
    (4, 'arbiter',   'arbiter@bountyhub.demo',   '$2a$10$rAbU/qoQTUrYc016Vus0o.cLMamuylSRF9iV/zhXYnXjQCmEO34B2', '演示仲裁员', '演示用仲裁员账号（口令 demo123456，仅本地）', 'ACTIVE', '2026-12-30 00:00:00.000', '2026-12-30 00:00:00.000')
ON DUPLICATE KEY UPDATE `id` = `id`;

INSERT INTO `user_roles` (`user_id`, `role_code`)
VALUES
    (1, 'MEMBER'), (1, 'ADMIN'),                       -- ADMIN 不自动含 ARBITER（D-06）
    (2, 'MEMBER'),
    (3, 'MEMBER'),
    (4, 'MEMBER'), (4, 'ARBITER')
ON DUPLICATE KEY UPDATE `user_id` = `user_id`;

INSERT INTO `user_skill_tags` (`user_id`, `tag_code`)
VALUES
    (2, 'copywriting'), (2, 'prototyping'),
    (3, 'frontend'), (3, 'backend'), (3, 'testing'),
    (4, 'algorithm'), (4, 'data-analysis')
ON DUPLICATE KEY UPDATE `user_id` = `user_id`;

-- ---------- 预置技能标签（约 20 个，ID 固定 1-20） ----------
INSERT INTO `skill_tags` (`id`, `code`, `name`, `sort_order`, `created_at`)
VALUES
    (1,  'frontend',      '前端开发', 1,  '2026-12-30 00:00:00.000'),
    (2,  'backend',       '后端开发', 2,  '2026-12-30 00:00:00.000'),
    (3,  'mobile',        '移动开发', 3,  '2026-12-30 00:00:00.000'),
    (4,  'ui-design',     'UI 设计',  4,  '2026-12-30 00:00:00.000'),
    (5,  'ux-research',   '体验研究', 5,  '2026-12-30 00:00:00.000'),
    (6,  'copywriting',   '文案写作', 6,  '2026-12-30 00:00:00.000'),
    (7,  'translation',   '翻译',     7,  '2026-12-30 00:00:00.000'),
    (8,  'video-editing', '视频剪辑', 8,  '2026-12-30 00:00:00.000'),
    (9,  'audio-editing', '音频处理', 9,  '2026-12-30 00:00:00.000'),
    (10, 'data-annotation', '数据标注', 10, '2026-12-30 00:00:00.000'),
    (11, 'data-analysis', '数据分析', 11, '2026-12-30 00:00:00.000'),
    (12, 'testing',       '软件测试', 12, '2026-12-30 00:00:00.000'),
    (13, 'devops',        '运维部署', 13, '2026-12-30 00:00:00.000'),
    (14, 'algorithm',     '算法',     14, '2026-12-30 00:00:00.000'),
    (15, 'prototyping',   '产品原型', 15, '2026-12-30 00:00:00.000'),
    (16, 'ppt-design',    'PPT 制作', 16, '2026-12-30 00:00:00.000'),
    (17, 'illustration',  '插画绘制', 17, '2026-12-30 00:00:00.000'),
    (18, 'seo',           'SEO 优化', 18, '2026-12-30 00:00:00.000'),
    (19, 'operation',     '运营推广', 19, '2026-12-30 00:00:00.000'),
    (20, '3d-modeling',   '3D 建模',  20, '2026-12-30 00:00:00.000')
ON DUPLICATE KEY UPDATE `id` = `id`;
