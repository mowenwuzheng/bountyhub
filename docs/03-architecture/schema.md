# 表结构定稿（Schema）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | v1.0（G3，DBA Agent，T-006） |
| 日期 | 2026-12-30 |
| 输入 | `domain-model.md` §8（逻辑表清单）、`ARCHITECTURE.md` §1.1/§2.2/§5.2/§6/§7/§8、`ADR-0002`/`ADR-0003`/`ADR-0010`、`api-contract.md` §2（枚举字典）、PRD §6.2/§6.4/§6.9/§8 |
| 迁移脚本 | 各服务 `project/backend/bh-<svc>/src/main/resources/db/migration/`（`ARCHITECTURE.md` §2.2 + ADR-0013 目录迁移；每库独立迁移历史） |
| 状态 | G3 定稿；G4 起所有表结构变更以本文件 + 新增 Flyway 脚本为准（`development-process.md` §8.4：已合并脚本禁止修改，只能新增） |

---

## 1. 总则

| 项 | 约定 | 依据 |
|---|---|---|
| 数据库拆分 | 4 个业务库，同一 MySQL 8.4 LTS 实例、独立库与账号：`bh_iam` / `bh_bounty` / `bh_trade` / `bh_support` | `ARCHITECTURE.md` §1.1、D-22 |
| 存储引擎 / 字符集 | InnoDB；`utf8mb4`，排序规则 `utf8mb4_0900_ai_ci`（大小写与口音不敏感）——`users.username`/`email` 的"不区分大小写唯一"由排序规则天然满足，不另建归一化列 | `domain-model.md` §2.1、§8 |
| 主键 | 所有业务表 `id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY`（MyBatis-Plus `IdType.AUTO`；接口 ID 为 JSON number） | ADR-0003 |
| 时间 | 一律 `DATETIME(3)`，存 UTC（JDBC 连接串 `serverTimezone=UTC`）；**不使用** `DEFAULT CURRENT_TIMESTAMP` / `ON UPDATE CURRENT_TIMESTAMP` / `NOW()`——时间来源一律 Java 侧 `Clock`，应用写入；种子数据写固定 UTC 字面量 | ADR-0010 |
| 枚举 | 状态/类型列用 `VARCHAR` + `CHECK (col IN (...))`，取值与 `api-contract.md` §2 枚举字典一字不差；**例外**：`ledger_entries.entry_type` 不加 CHECK（预留充值扩展位，见 §7） | 契约冻结 |
| 乐观锁 | 可迁移聚合表带 `version INT UNSIGNED NOT NULL DEFAULT 0`（CAS `WHERE ... AND version=?`） | ADR-0007 |
| 时间戳列 | 聚合/可变表带 `created_at` + `updated_at`；只增不改的表（流水/记录/陈述/预置标签）仅 `created_at` | — |
| 外键 | **全部不建外键**（含服务内）：跨服务表本就分库；服务内靠应用层校验 + 唯一约束兜底，避免种子/测试数据清理与级联行为不可控 | `ARCHITECTURE.md` §14 风险"跨库无外键、数据归属靠纪律" |
| 命名 | 表/列 `lower_snake_case`；唯一约束 `uk_<表>_<列…>`；普通索引 `idx_<表>_<列…>`；CHECK 随列内联命名 `ck_<表>_<列>` | — |
| 迁移 | Flyway：建表 `V1__<bc>_schema.sql`；种子 `R__seed_<svc>.sql`（幂等：`INSERT ... ON DUPLICATE KEY UPDATE id = id`，重复执行不报错不重复插入）；已合并脚本禁止修改 | `development-process.md` §8.4、T-104 |
| 禁止 | 存储过程 / 触发器承载业务逻辑；`${}` 动态拼接；业务 SQL 使用 `NOW()` | `development-process.md` §8.4、ADR-0010 |

## 2. `bh_iam`（BC `iam`，服务 `bh-iam`）

### 2.1 `users` — 用户聚合

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | 用户 ID |
| `username` | VARCHAR(20) | NOT NULL, `uk_users_username` | 3–20 位字母/数字/下划线；唯一（ai_ci 不区分大小写） |
| `email` | VARCHAR(100) | NOT NULL, `uk_users_email` | 唯一（不区分大小写）；仅本人接口返回 |
| `password_hash` | VARCHAR(60) | NOT NULL | BCrypt（cost 10，长度 60） |
| `nickname` | VARCHAR(30) | NOT NULL | 1–30 字，默认 = username |
| `bio` | VARCHAR(200) | NOT NULL DEFAULT '' | ≤200 字 |
| `avatar_url` | VARCHAR(500) | NULL | 可选 http/https |
| `status` | VARCHAR(16) | NOT NULL DEFAULT 'ACTIVE', `ck_users_status IN (ACTIVE, DISABLED)` | |
| `version` | INT UNSIGNED | NOT NULL DEFAULT 0 | 乐观锁 |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | UTC |

### 2.2 `user_roles` — 用户角色（MEMBER 恒在；ARBITER/ADMIN 叠加）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `user_id` | BIGINT UNSIGNED | PK 组成 | |
| `role_code` | VARCHAR(16) | PK 组成, `ck_user_roles_role IN (MEMBER, ARBITER, ADMIN)` | |

- 主键 `(user_id, role_code)`（`domain-model.md` §8）。

### 2.3 `user_skill_tags` — 用户技能标签（0–10 个）

| 列 | 类型 | 约束 |
|---|---|---|
| `user_id` | BIGINT UNSIGNED | PK 组成 |
| `tag_code` | VARCHAR(32) | PK 组成 |

### 2.4 `skill_tags` — 预置技能标签（系统预置，不支持后台增删，约 20 个）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `code` | VARCHAR(32) | NOT NULL, `uk_skill_tags_code` | 标签编码（`bounties.skill_tags` / `user_skill_tags` 引用） |
| `name` | VARCHAR(20) | NOT NULL | 中文显示名 |
| `sort_order` | INT | NOT NULL DEFAULT 0 | |
| `created_at` | DATETIME(3) | NOT NULL | |

## 3. `bh_bounty`（BC `bounty`，服务 `bh-bounty`）

### 3.1 `categories` — 分类

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `name` | VARCHAR(20) | NOT NULL, `uk_categories_name` | 2–20 字；不可物理删除 |
| `sort_order` | INT | NOT NULL DEFAULT 0, `ck_categories_sort 0–999` | |
| `active` | TINYINT(1) | NOT NULL DEFAULT 1 | 停用后新草稿/发布被拒 |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | |

### 3.2 `bounties` — 悬赏聚合（7 状态机）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `publisher_id` | BIGINT UNSIGNED | NOT NULL | 发布者（bh_iam 侧用户，跨库无 FK） |
| `title` | VARCHAR(60) | NOT NULL | 5–60 字 |
| `description` | VARCHAR(2000) | NOT NULL | 20–2000 字 |
| `category_id` | BIGINT UNSIGNED | NOT NULL | 发布时复核启用 |
| `budget` | INT | NOT NULL, `ck_bounties_budget 50–10000` | 整数积分 |
| `min_reputation` | INT | NOT NULL DEFAULT 0, `ck_bounties_minrep 0–150` | |
| `max_revisions` | TINYINT UNSIGNED | NOT NULL DEFAULT 2, `ck_bounties_maxrev 0–3` | 修改轮次上限 |
| `recruit_deadline_at` | DATETIME(3) | NOT NULL | 招募截止 |
| `delivery_deadline_at` | DATETIME(3) | NOT NULL | 交付截止 |
| `status` | VARCHAR(32) | NOT NULL DEFAULT 'DRAFT', `ck_bounties_status IN (DRAFT, OPEN, IN_PROGRESS, PENDING_ACCEPTANCE, DISPUTED, COMPLETED, CANCELLED)` | |
| `assignee_id` | BIGINT UNSIGNED | NULL | 选定后写入，仅一次 |
| `rejection_count` | INT UNSIGNED | NOT NULL DEFAULT 0 | 选定承接者时置 0 |
| `current_submit_deadline_at` | DATETIME(3) | NULL | 选定/驳回后重算 |
| `accept_deadline_at` | DATETIME(3) | NULL | 提交成功 `submittedAt + 7d`；回 `IN_PROGRESS` 清空 |
| `submitted_rounds` | INT UNSIGNED | NOT NULL DEFAULT 0 | 已提交轮次总数（公开摘要） |
| `last_submitted_at` | DATETIME(3) | NULL | 最近提交时间（公开摘要） |
| `version` | INT UNSIGNED | NOT NULL DEFAULT 0 | |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | |

索引（对应 `domain-model.md` §8 索引线索）：
`idx_bounties_status_recruit (status, recruit_deadline_at)`、`idx_bounties_status_submit (status, current_submit_deadline_at)`、`idx_bounties_status_accept (status, accept_deadline_at)`、`idx_bounties_publisher_status (publisher_id, status)`、`idx_bounties_assignee_status (assignee_id, status)`、`idx_bounties_status_created (status, created_at)`。
三条 `(status, *_deadline_at)` 索引同时服务定时扫描（到期取消/逾期取消/自动验收，`ARCHITECTURE.md` §6）与大厅 `deliveryDeadlineAsc` 排序。

### 3.3 `bounty_skill_tags` — 悬赏技能标签（1–5 个）

| 列 | 类型 | 约束 |
|---|---|---|
| `bounty_id` | BIGINT UNSIGNED | PK 组成 |
| `tag_code` | VARCHAR(32) | PK 组成 |

### 3.4 `applications` — 申请聚合

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `bounty_id` | BIGINT UNSIGNED | NOT NULL, `uk_applications_bounty_applicant (bounty_id, applicant_id)` | 唯一约束兜底重复申请 |
| `applicant_id` | BIGINT UNSIGNED | NOT NULL | |
| `note` | VARCHAR(500) | NOT NULL | 20–500 字 |
| `status` | VARCHAR(16) | NOT NULL DEFAULT 'PENDING', `ck_applications_status IN (PENDING, SELECTED, NOT_SELECTED, CLOSED)` | |
| `version` | INT UNSIGNED | NOT NULL DEFAULT 0 | |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | |

附加索引：`idx_applications_applicant (applicant_id, status, created_at)`（工作台"我申请的"）。

## 4. `bh_trade`（BC `delivery` + `dispute`，服务 `bh-trade`）

### 4.1 `delivery_rounds` — 交付轮次

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `bounty_id` | BIGINT UNSIGNED | NOT NULL, `uk_delivery_rounds_bounty_round (bounty_id, round_no)` | 每轮仅一次提交 |
| `round_no` | INT UNSIGNED | NOT NULL | 从 1 开始；`= rejection_count + 1` |
| `assignee_id` | BIGINT UNSIGNED | NOT NULL | 提交人（承接者） |
| `summary` | VARCHAR(1000) | NOT NULL | 10–1000 字，必填 |
| `link_url` | VARCHAR(500) | NULL | 可选 http/https |
| `status` | VARCHAR(16) | NOT NULL DEFAULT 'SUBMITTED', `ck_delivery_rounds_status IN (SUBMITTED, ACCEPTED, REJECTED)` | |
| `submitted_at` | DATETIME(3) | NOT NULL | |
| `accepted_at` / `rejected_at` | DATETIME(3) | NULL | |
| `reject_reason` | VARCHAR(500) | NULL | 5–500 字；仅 REJECTED 有 |
| `version` | INT UNSIGNED | NOT NULL DEFAULT 0 | |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | |

### 4.2 `delivery_attachments` — 交付附件（STAGED→BOUND；DELETED/EXPIRED）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `bounty_id` | BIGINT UNSIGNED | NOT NULL | |
| `uploader_id` | BIGINT UNSIGNED | NOT NULL | 必须为该悬赏承接者 |
| `round_no` | INT UNSIGNED | NULL | 绑定后写入（BOUND） |
| `display_name` | VARCHAR(120) | NOT NULL | 净化后展示名（去路径/控制字符，≤120） |
| `size_bytes` | BIGINT | NOT NULL, `ck_delivery_attachments_size 1–20971520` | 1 B – 20 MB |
| `media_type` | VARCHAR(100) | NOT NULL | 由扩展名白名单推导 |
| `storage_key` | CHAR(36) | NOT NULL, `uk_delivery_attachments_key` | 随机 UUID，不含原文件名 |
| `sha256` | CHAR(64) | NULL | 可选，对账用 |
| `status` | VARCHAR(16) | NOT NULL DEFAULT 'STAGED', `ck_delivery_attachments_status IN (STAGED, BOUND, DELETED, EXPIRED)` | |
| `expires_at` | DATETIME(3) | NOT NULL | 上传时刻 + 24h |
| `uploaded_at` | DATETIME(3) | NOT NULL | |
| `bound_at` | DATETIME(3) | NULL | |
| `file_deleted_at` | DATETIME(3) | NULL | 物理文件删除成功时间；清理任务对 NULL 重试 |
| `version` | INT UNSIGNED | NOT NULL DEFAULT 0 | |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | |

索引：`idx_delivery_attachments_status_expires (status, expires_at)`（清理扫描 `STAGED` 过期）、`idx_delivery_attachments_bounty_uploader (bounty_id, uploader_id, status)`（暂存配额 ≤10 计数与暂存列表）、`idx_delivery_attachments_round (bounty_id, round_no)`（轮次附件列表）。

### 4.3 `disputes` — 争议聚合（每悬赏至多 1 个）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `bounty_id` | BIGINT UNSIGNED | NOT NULL, `uk_disputes_bounty` | **唯一**：重复提起仅一争议 |
| `source` | VARCHAR(20) | NOT NULL, `ck_disputes_source IN (ASSIGNEE_APPEAL, FINAL_REJECTION)` | |
| `claimant_id` | BIGINT UNSIGNED | NOT NULL | 原告 = 承接者 |
| `respondent_id` | BIGINT UNSIGNED | NOT NULL | 被告 = 发布者 |
| `initial_reason` | VARCHAR(500) | NOT NULL | 10–500 字；终局驳回取最后一次驳回理由 |
| `initial_evidence_url` | VARCHAR(500) | NULL | |
| `status` | VARCHAR(16) | NOT NULL DEFAULT 'PENDING', `ck_disputes_status IN (PENDING, ARBITRATING, RESOLVED)` | |
| `arbiter_id` | BIGINT UNSIGNED | NULL | 接单写入，不可覆盖 |
| `claimed_at` | DATETIME(3) | NULL | |
| `ratio` | INT | NULL, `ck_disputes_ratio 0–100` | 裁决写入，不可修改 |
| `ruling_reason` | VARCHAR(500) | NULL | |
| `resolved_at` | DATETIME(3) | NULL | |
| `version` | INT UNSIGNED | NOT NULL DEFAULT 0 | |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | |

索引：`idx_disputes_status_created (status, created_at)`（仲裁队列）、`idx_disputes_arbiter_status (arbiter_id, status)`（我的案件 + 在办校验 `existsArbitratingCaseOf`）、`idx_disputes_claimant (claimant_id)`、`idx_disputes_respondent (respondent_id)`（我的争议）。

### 4.4 `dispute_statements` — 争议陈述（内部实体；每方 ≤3 条由应用层保证）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `dispute_id` | BIGINT UNSIGNED | NOT NULL | |
| `author_id` | BIGINT UNSIGNED | NOT NULL | |
| `author_role` | VARCHAR(16) | NOT NULL, `ck_dispute_statements_role IN (CLAIMANT, RESPONDENT)` | |
| `content` | VARCHAR(500) | NOT NULL | 5–500 字 |
| `evidence_url` | VARCHAR(500) | NULL | |
| `created_at` | DATETIME(3) | NOT NULL | |

索引：`idx_dispute_statements_dispute (dispute_id, created_at)`。

### 4.5 `outbox_events` — 事件发件箱（本服务库一张；其余服务库同构，见 §5.5）

列定义见 §5.5（`outbox_events` 在 `bh_trade` / `bh_support` 各自库中重复建表，结构完全一致）。

### 4.6 `processed_events` — 消费去重（至少一次投递的消费端幂等）

列定义见 §5.6（`bh_trade` / `bh_support` 各自库中重复建表）。

## 5. `bh_support`（BC `ledger` + `reputation` + `notice`，服务 `bh-support`）

### 5.1 `points_accounts` — 积分账户

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `user_id` | BIGINT UNSIGNED | NOT NULL, `uk_points_accounts_user` | 每用户一户 |
| `available` | BIGINT | NOT NULL DEFAULT 0, `ck_points_accounts_available ≥ 0` | |
| `frozen` | BIGINT | NOT NULL DEFAULT 0, `ck_points_accounts_frozen ≥ 0` | |
| `version` | INT UNSIGNED | NOT NULL DEFAULT 0 | 乐观锁（应用服务重试 ≤3 次） |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | |

不变量：`total = available + frozen`；`Σ(available + frozen) = Σ(INITIAL_GRANT)`（本期）。

### 5.2 `ledger_entries` — 积分流水（只增不改）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `account_id` | BIGINT UNSIGNED | NOT NULL | 所属账户 |
| `user_id` | BIGINT UNSIGNED | NOT NULL | 冗余，钱包查询免联表 |
| `entry_type` | VARCHAR(32) | NOT NULL | **不加 CHECK**：当前 5 类（`INITIAL_GRANT`/`ESCROW_FREEZE`/`ESCROW_REFUND`/`SETTLEMENT`/`ARBITRATION_SETTLEMENT`），预留 `RECHARGE`（§7） |
| `available_delta` | BIGINT | NOT NULL | 可用变动（可负） |
| `frozen_delta` | BIGINT | NOT NULL | 冻结变动（可负） |
| `available_after` | BIGINT | NOT NULL | 变动后余额（对账快照） |
| `frozen_after` | BIGINT | NOT NULL | |
| `action_key` | VARCHAR(128) | NOT NULL | 业务动作键：同一动作多条流水相同（如 `SETTLEMENT:{bountyId}`） |
| `idempotency_key` | VARCHAR(128) | NOT NULL, `uk_ledger_entries_idem` | 全局唯一；幂等兜底 |
| `ref_type` | VARCHAR(16) | NOT NULL, `ck_ledger_entries_ref IN (BOUNTY, DISPUTE, USER)` | |
| `ref_id` | BIGINT UNSIGNED | NOT NULL | |
| `remark` | VARCHAR(200) | NULL | |
| `created_at` | DATETIME(3) | NOT NULL | |

索引：`idx_ledger_entries_account (account_id, created_at)`、`idx_ledger_entries_user (user_id, created_at)`（钱包流水，类型筛选在应用层过滤/或按 `idx_ledger_entries_user_type (user_id, entry_type, created_at)` 走类型筛选索引）、`idx_ledger_entries_ref (ref_type, ref_id)`。
**落地增加** `idx_ledger_entries_user_type (user_id, entry_type, created_at)`：钱包"流水类型筛选"高频（AC-14-03），前缀 `user_id` 亦覆盖普通流水查询。

### 5.3 `reputation_profiles` — 信誉档案

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `user_id` | BIGINT UNSIGNED | NOT NULL, `uk_reputation_profiles_user` | 每用户一档 |
| `score` | INT | NOT NULL DEFAULT 100, `ck_reputation_profiles_score ≥ 0` | 扣分下限 0 |
| `completed_count` | INT UNSIGNED | NOT NULL DEFAULT 0 | 仅完成后 +1 |
| `version` | INT UNSIGNED | NOT NULL DEFAULT 0 | |
| `created_at` / `updated_at` | DATETIME(3) | NOT NULL | |

### 5.4 `reputation_records` — 信誉流水（只增不改）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `user_id` | BIGINT UNSIGNED | NOT NULL | |
| `delta` | INT | NOT NULL | 实际变动值（下限 0 时记实际，如 3→0 记 −3） |
| `score_after` | INT | NOT NULL | 变动后分数 |
| `reason` | VARCHAR(64) | NOT NULL | 事件原因（`SETTLEMENT`/`AUTO_SETTLEMENT`/`DISPUTE_RULING`/`BOUNTY_OVERDUE`） |
| `idempotency_key` | VARCHAR(128) | NOT NULL, `uk_reputation_records_idem` | 全局唯一；同键重投不重复 |
| `ref_type` | VARCHAR(16) | NOT NULL, `ck_reputation_records_ref IN (BOUNTY, DISPUTE)` | |
| `ref_id` | BIGINT UNSIGNED | NOT NULL | |
| `created_at` | DATETIME(3) | NOT NULL | |

索引：`idx_reputation_records_user (user_id, created_at)`。

### 5.5 `notifications` — 站内通知

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | |
| `recipient_id` | BIGINT UNSIGNED | NOT NULL | |
| `notice_type` | VARCHAR(32) | NOT NULL, `ck_notifications_type IN (13 类，见下)` | `APPLICATION_RECEIVED`、`APPLICATION_SELECTED`、`APPLICATION_NOT_SELECTED`、`BOUNTY_CANCELLED`、`DELIVERY_SUBMITTED`、`DELIVERY_ACCEPTED`、`DELIVERY_REJECTED`、`AUTO_ACCEPTED`、`BOUNTY_OVERDUE_CANCELLED`、`DISPUTE_OPENED`、`DISPUTE_STATEMENT_ADDED`、`DISPUTE_CLAIMED`、`DISPUTE_RESOLVED` |
| `title` | VARCHAR(50) | NOT NULL | |
| `content` | VARCHAR(500) | NOT NULL | |
| `jump_link` | VARCHAR(200) | NOT NULL | `/bounties/{id}` 或 `/disputes/{id}` |
| `read_flag` | TINYINT(1) | NOT NULL DEFAULT 0 | 0 未读 / 1 已读；标记幂等 |
| `read_at` | DATETIME(3) | NULL | |
| `dedupe_key` | VARCHAR(160) | NOT NULL, `uk_notifications_dedupe` | `{eventId}:{recipientId}:{noticeType}` |
| `created_at` | DATETIME(3) | NOT NULL | |

索引：`idx_notifications_recipient (recipient_id, read_flag, created_at)`（列表 + 未读数）。

### 5.6 `outbox_events`（`bh_trade` 与 `bh_support` 各建一张，结构一致）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK AUTO | 拉取按 `id` 升序批量 ≤50 |
| `event_id` | CHAR(36) | NOT NULL, `uk_outbox_events_event` | UUID；消费端幂等键 |
| `event_type` | VARCHAR(64) | NOT NULL | 如 `DeliverySubmitted`、`DisputeResolved` |
| `aggregate_type` | VARCHAR(32) | NOT NULL | |
| `aggregate_id` | VARCHAR(64) | NOT NULL | |
| `payload` | JSON | NOT NULL | 事件体（JDK 类型/record 序列化） |
| `occurred_at` | DATETIME(3) | NOT NULL | |
| `status` | VARCHAR(16) | NOT NULL DEFAULT 'PENDING', `ck_outbox_events_status IN (PENDING, PUBLISHED, FAILED)` | |
| `retry_count` | INT UNSIGNED | NOT NULL DEFAULT 0 | ≥10 置 FAILED |
| `available_at` | DATETIME(3) | NOT NULL | 退避重试的可用时刻 |
| `created_at` | DATETIME(3) | NOT NULL | |
| `published_at` | DATETIME(3) | NULL | |
| `last_error` | VARCHAR(1000) | NULL | |

索引：`idx_outbox_events_dispatch (status, available_at, id)`。

### 5.7 `processed_events`（`bh_trade` 与 `bh_support` 各建一张，结构一致）

| 列 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `consumer` | VARCHAR(64) | PK 组成 | 消费者标识（处理器名） |
| `event_id` | CHAR(36) | PK 组成 | 与 `outbox_events.event_id` 对应 |
| `processed_at` | DATETIME(3) | NOT NULL | |

- 主键 `(consumer, event_id)`：重复投递不重复处理（§5.2 至少一次语义的消费端幂等）。

## 6. 种子数据（`R__seed_*.sql`，G3 交付，属 T-104 口径）

| 项 | 约定 |
|---|---|
| 演示账号 | 4 个，ID 固定 1–4（跨库 ID 对齐靠显式固定 ID）：① `admin` / `mowen`（角色 MEMBER+ADMIN，BCrypt 直写，不适用注册复杂度）；② `publisher` / `demo123456`（发布者）；③ `assignee` / `demo123456`（承接者）；④ `arbiter` / `demo123456`（仲裁员，MEMBER+ARBITER）。`ADMIN` 不自动含 `ARBITER`（D-06/D-13） |
| 初始资产 | 每个演示账号：积分账户 1000 分（`available=1000, frozen=0`）+ 对应 `INITIAL_GRANT:{userId}` 流水 + 信誉档案 100 分（T-104 验收标准） |
| 技能标签 | 约 20 个预置标签（`skill_tags`，固定 ID 1–20） |
| 分类 | 6 个启用分类（`categories`，固定 ID 1–6） |
| 幂等 | `INSERT ... ON DUPLICATE KEY UPDATE id = id`：重复执行不报错、不重复插入、不覆盖已修改数据 |
| 时间 | 固定 UTC 字面量 `2026-12-30 00:00:00.000`（ADR-0010） |
| 边界 | 种子不写入 `bh_trade`（无预置交付/争议）；演示悬赏由演示者手工创建，避免种子与状态机耦合 |

## 7. 扩展位（本期不实现，仅留说明）

| 扩展 | 预留 | 落地方式 |
|---|---|---|
| 充值（PRD §15、D-01） | `ledger_entries.entry_type` 为 VARCHAR 且无 CHECK | 未来新增 `RECHARGE` 流水类型 + 入账方法（如 `recharge(orderId, amount, key)`），不改冻结/退款/结算/幂等逻辑；如需充值单表（如 `recharge_orders`）以新增 Flyway `V2__*.sql` 落地 |
| 附件对象存储 | `delivery_attachments.storage_key` 为不透明 CHAR(36)，与物理路径解耦 | 仅替换 `AttachmentStorage` 实现（`bh-trade` DIP 端口），表结构不变（ADR-0008） |
| 附件清理重试 | `file_deleted_at IS NULL` + `status IN (DELETED, EXPIRED)` | `AttachmentCleanupJob` 下轮重试；`BOUND` 不清理（`ARCHITECTURE.md` §6） |
| 通知类型扩展 | `ck_notifications_type` 为契约冻结 13 类 | 新类型走契约变更流程（A 级变更）后改 CHECK（新增迁移） |

## 8. 与 `domain-model.md` §8 对照（唯一约束 / 索引线索逐条核对）

| §8 线索 | 落地 | 位置 |
|---|---|---|
| `users.username` 大小写不敏感唯一 | `uk_users_username`（ai_ci 排序规则） | §2.1 |
| `users.email` | `uk_users_email` | §2.1 |
| `user_roles(user_id, role_code)` 主键 | 主键 | §2.2 |
| `applications(bounty_id, applicant_id)` 唯一 | `uk_applications_bounty_applicant` | §3.4 |
| `bounties(status, recruit_deadline_at)` | `idx_bounties_status_recruit` | §3.2 |
| `bounties(status, current_submit_deadline_at)` | `idx_bounties_status_submit` | §3.2 |
| `bounties(status, accept_deadline_at)` | `idx_bounties_status_accept` | §3.2 |
| `bounties(publisher_id, status)` | `idx_bounties_publisher_status` | §3.2 |
| `bounties(assignee_id, status)` | `idx_bounties_assignee_status` | §3.2 |
| `bounties(status, created_at)` | `idx_bounties_status_created` | §3.2 |
| `delivery_rounds(bounty_id, round_no)` 唯一 | `uk_delivery_rounds_bounty_round` | §4.1 |
| `delivery_attachments(status, expires_at)` | `idx_delivery_attachments_status_expires` | §4.2 |
| `delivery_attachments(bounty_id, uploader_id, status)` | `idx_delivery_attachments_bounty_uploader` | §4.2 |
| `disputes(bounty_id)` 唯一 | `uk_disputes_bounty` | §4.3 |
| `disputes(status, created_at)` / `(arbiter_id, status)` / `(claimant_id)` / `(respondent_id)` | `idx_disputes_*` | §4.3 |
| `points_accounts(user_id)` 唯一 | `uk_points_accounts_user` | §5.1 |
| `ledger_entries.idempotency_key` 唯一 | `uk_ledger_entries_idem` | §5.2 |
| `ledger_entries(account_id, created_at)` | `idx_ledger_entries_account` | §5.2 |
| `ledger_entries(ref_type, ref_id)` | `idx_ledger_entries_ref` | §5.2 |
| `reputation_profiles(user_id)` 唯一 | `uk_reputation_profiles_user` | §5.3 |
| `reputation_records.idempotency_key` 唯一 | `uk_reputation_records_idem` | §5.4 |
| `reputation_records(user_id, created_at)` | `idx_reputation_records_user` | §5.4 |
| `notifications.dedupe_key` 唯一 | `uk_notifications_dedupe` | §5.5 |
| `notifications(recipient_id, read_flag, created_at)` | `idx_notifications_recipient` | §5.5 |
| `outbox_events.event_id` 唯一 | `uk_outbox_events_event` | §5.6 |
| `outbox_events(status, available_at, id)` | `idx_outbox_events_dispatch` | §5.6 |

超出 §8 的补充（均有查询场景支撑）：`idx_applications_applicant`（工作台）、`idx_delivery_attachments_round`（轮次附件列表）、`idx_ledger_entries_user`/`idx_ledger_entries_user_type`（钱包）、`uk_delivery_attachments_key`（按 key 定位附件下载）、`uk_skill_tags_code` / `uk_categories_name`（预置与分类唯一）。

## 9. 回滚说明

- **本阶段（G3）**：迁移脚本均为新增文件，代码层回滚 = `git revert` 本分支合并提交。
- **已执行迁移的库**：`V1__*.sql` 为建表脚本，Flyway 不支持 down 迁移；回滚 = 停服务后 `DROP DATABASE bh_<svc>;`（G3/G4 演示库无真实数据）→ 修正脚本 → 重新 `flyway migrate`。正式环境遵循"扩展—迁移—收缩"两阶段（`development-process.md` §4.4）。
- **种子**：重跑 `R__seed_*.sql` 幂等；如需清除演示数据，删除 4 个演示账号相关行（`user_id IN (1,2,3,4)`）后重跑种子。

## 10. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2026-12-30 | G3 定稿：4 库共 21 张表（iam 4 / bounty 4 / trade 4+outbox+dedup=6 / support 5+outbox+dedup=7）、种子数据口径、扩展位与回滚说明；变更包 `fenzhi/changes/T-006-g3-db-schema.md`（已获用户批准） |
