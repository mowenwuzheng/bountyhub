# 变更包（Change Package）— T-006 · G3 表结构定稿与四服务 Flyway 迁移脚本

> 规则：`docs/04-process/development-process.md` §3.1；批准闸门 §3.1.2（本文输出给用户并获批准前，不生成/修改任何代码或迁移文件）。

| 字段 | 内容 |
|---|---|
| 变更 ID | T-006 |
| 分支 | `XZ-3`（XZ / 新增，feat；基于 `b66ffc9`） |
| 分支记录 | `fenzhi/XZ/XZ-3.md` |
| Owner | 接手 G3 的开发 AI（DBA 角色） |
| 创建日期 | 2026-12-30 |
| 状态 | 已完成（已合并 PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7) → `673938f`） |
| 变更类型 | 新增 feat（数据库迁移 + 表设计文档） |
| 关联需求 | FR-01/05/07/19（种子、账本初签）、NFR-06（种子数据由 G3 提供）、NFR-10（附件表与清理字段）、PRD §6.4/§6.9、AC-23-01 |
| 契约 / 设计 | `domain-model.md` §8（逻辑表清单）、`ARCHITECTURE.md` §1.1/§2.2/§5.2/§6/§7/§8、`ADR-0002`（MyBatis-Plus）、`ADR-0003`（BIGINT 自增、存储 key UUID）、`ADR-0010`（DATETIME(3) UTC、整型积分）、`api-contract.md` §2（枚举字典） |
| 允许写入路径 | `docs/03-architecture/schema.md`；`backend/bh-iam/src/main/resources/db/migration/**`；`backend/bh-bounty/src/main/resources/db/migration/**`；`backend/bh-trade/src/main/resources/db/migration/**`；`backend/bh-support/src/main/resources/db/migration/**`；`fenzhi/XZ/XZ-3.md`；`fenzhi/changes/T-006-g3-db-schema.md`；`docs/分支命名.md`（分支登记，已完成）；`docs/handoffs/H-006-g3-schema.md`（收尾清单第 2 项要求的 Handoff，2026-12-30 补登，见 §7） |
| 前置依赖 | T-004（G2 架构与领域设计，`done`） |
| 批准状态 | 已批准（2026-12-30；用户原话：「执行，mysql数据库账号密码为：root/mowen；」） |

## 1. 变更说明（开工前填写）

- 背景 / 要解决的问题：G3（数据模型）待启动。当前仓库无 `backend/` 目录、无表结构事实源（`schema.md`），G4 各持久化切片（T-110/T-111/T-112…）依赖迁移脚本就绪。
- 目标（一句话、可验证）：4 个业务库（`bh_iam`/`bh_bounty`/`bh_trade`/`bh_support`）各自可用 `V1` 建表 + 幂等种子脚本在空库上完成迁移，且表结构与 `domain-model.md` §8 的唯一约束/索引线索一一对应，由 `docs/03-architecture/schema.md` 定稿留痕。
- 做什么（范围）：
  1. 新增 `docs/03-architecture/schema.md`：按服务库列出每张表的列定义、类型（`BIGINT` 主键自增、`DATETIME(3)` UTC、整型积分）、唯一约束、索引、CHECK 约束、扩展位说明（充值流水类型 `RECHARGE` 预留、附件清理 `file_deleted_at` 重试）与回滚说明。
  2. 在 4 个业务服务模块下按 `ARCHITECTURE.md` §2.2 规定路径创建 Flyway 脚本（每库独立迁移历史）：
     - `bh-iam`：`V1__iam_schema.sql`（`users`、`user_roles`、`user_skill_tags`、`skill_tags`）+ `R__seed_iam.sql`（`admin/mowen`（BCrypt 直写）+ 发布者/承接者/仲裁员 3 个演示账号（统一演示口令）+ 约 20 个预置技能标签；幂等可重复执行）；
     - `bh-bounty`：`V1__bounty_schema.sql`（`categories`、`bounties`、`bounty_skill_tags`、`applications`）+ `R__seed_bounty.sql`（≥5 个分类；幂等）；
     - `bh-trade`：`V1__trade_schema.sql`（`delivery_rounds`、`delivery_attachments`、`disputes`、`dispute_statements`、`outbox_events`、`processed_events`）；
     - `bh-support`：`V1__support_schema.sql`（`points_accounts`、`ledger_entries`、`reputation_profiles`、`reputation_records`、`notifications`、`outbox_events`、`processed_events`）+ `R__seed_support.sql`（4 个演示账号的积分账户 + `INITIAL_GRANT` 流水（1000 分）+ 信誉档案（100 分）；幂等）。
- 不做什么（非范围）：不创建 Maven POM / Java 代码 / 前端（属 G4 T-161/T-102）；不改 `ARCHITECTURE.md`/`domain-model.md`/契约等冻结基线；不建 Compose/部署文件（T-103/T-166）；不写任何存储过程/触发器；不实现业务逻辑。
- 风险与回滚：均为新增文件，回滚 = `git revert` 本分支合并提交；已执行迁移的库回滚按 `schema.md` 回滚说明处理（G3 阶段仅空库迁移，风险极低）。跨库 ID 对齐风险用"种子显式固定 ID（1–4）"规避，并在 `schema.md` 写明约定。

## 2. 开工前检查（全部勾选后才允许生成/修改代码）

- [x] 变更包已完整输出给用户，并收到明确批准（原话：「执行，mysql数据库账号密码为：root/mowen；」；时间：2026-12-30）
- [x] 需求与验收标准明确；任务卡 T-006 在 `docs/task-board.md` 在案（G3 表结构与迁移方案，DBA）
- [x] 已核对冻结基线 `ARCHITECTURE.md` §0/§2：迁移脚本按 §2.2 规定路径存放，不触碰冻结结构
- [x] 契约/设计已确认：`domain-model.md` §8、`api-contract.md` §2、ADR-0002/0003/0010 已定稿（G2 `done`）；D-15~D-20 在 `ARCHITECTURE.md` §14 已有结论（D-15 被 D-21 取代，D-16~D-20 保留）
- [x] 分支已建并登记：`docs/分支命名.md` §3/§4（XZ-3）+ `fenzhi/XZ/XZ-3.md`
- [x] 允许写入路径与文件清单明确（见 §3），不越权改他人所有权文件（`docs/task-board.md` 归总控，本分支不改）
- [x] 规模未超限：有效 diff ≤ 400 行（8 个 SQL 迁移脚本按 §7.1 不计入；`schema.md` 约 300 行文档）

## 2.1 批准记录

| 轮次 | 时间 | 用户原话 | 处理（通过 / 按意见修改后重新输出） |
| --- | --- | --- | --- |
| 1 | 2026-12-30 | 「执行，mysql数据库账号密码为：root/mowen；」 | 通过；用户同时提供本地 MySQL（root/mowen）用于迁移验证 |

## 3. 文件变更清单（开工前填写）

| 文件路径 | 新增/修改/删除 | 用途说明 | 归属模块 / 层 |
| --- | --- | --- | --- |
| `docs/03-architecture/schema.md` | 新增 | G3 表结构定稿：4 库 × 表清单、列/类型/约束/索引、种子说明、充值扩展位、回滚说明 | DBA 产物（G3） |
| `backend/bh-iam/src/main/resources/db/migration/V1__iam_schema.sql` | 新增 | `users`/`user_roles`/`user_skill_tags`/`skill_tags` 建表 | `bh-iam`（库 `bh_iam`） |
| `backend/bh-iam/src/main/resources/db/migration/R__seed_iam.sql` | 新增 | 演示账号（`admin/mowen` BCrypt 直写等 4 个）+ 预置技能标签，幂等 | `bh-iam`（库 `bh_iam`） |
| `backend/bh-bounty/src/main/resources/db/migration/V1__bounty_schema.sql` | 新增 | `categories`/`bounties`/`bounty_skill_tags`/`applications` 建表 | `bh-bounty`（库 `bh_bounty`） |
| `backend/bh-bounty/src/main/resources/db/migration/R__seed_bounty.sql` | 新增 | ≥5 个演示分类，幂等 | `bh-bounty`（库 `bh_bounty`） |
| `backend/bh-trade/src/main/resources/db/migration/V1__trade_schema.sql` | 新增 | `delivery_rounds`/`delivery_attachments`/`disputes`/`dispute_statements`/`outbox_events`/`processed_events` 建表 | `bh-trade`（库 `bh_trade`） |
| `backend/bh-support/src/main/resources/db/migration/V1__support_schema.sql` | 新增 | `points_accounts`/`ledger_entries`/`reputation_profiles`/`reputation_records`/`notifications`/`outbox_events`/`processed_events` 建表 | `bh-support`（库 `bh_support`） |
| `backend/bh-support/src/main/resources/db/migration/R__seed_support.sql` | 新增 | 演示账号积分账户（1000 分）+ `INITIAL_GRANT` 流水 + 信誉档案（100 分），幂等 | `bh-support`（库 `bh_support`） |

## 4. 实施步骤与进度（每完成一步立即勾选并写证据）

| # | 步骤 | 产物 | 验证命令 / 判定标准 | 完成 |
| --- | --- | --- | --- | --- |
| 1 | 编写 `docs/03-architecture/schema.md`（4 库表设计定稿） | `schema.md` | 表清单与 `domain-model.md` §8 一一对应；每表含类型/约束/索引/注释 | [x] |
| 2 | `bh-iam` 迁移：V1 建表 + 种子 | 2 个 SQL | SQL 可在 MySQL 8.4 空库执行；种子重复执行不报错不重复插入 | [x] |
| 3 | `bh-bounty` 迁移：V1 建表 + 种子 | 2 个 SQL | 同上；分类 ≥5 且唯一 | [x] |
| 4 | `bh-trade` 迁移：V1 建表 | 1 个 SQL | 同上；`delivery_rounds(bounty_id,round_no)`、`disputes(bounty_id)` 唯一 | [x] |
| 5 | `bh-support` 迁移：V1 建表 + 种子 | 2 个 SQL | 同上；`ledger_entries.idempotency_key` 唯一；种子含 `INITIAL_GRANT:{userId}` 流水 | [x] |
| 6 | 核对与收尾：唯一约束/索引线索逐条比对 `domain-model.md` §8；勾完变更包与分支记录 | 核对结论 | 逐条对照表无遗漏；`git diff --name-only` 无越权文件 | [x] |

### 勾选记录

- [x] 步骤 1 ｜ 证据：`docs/03-architecture/schema.md` 已落盘（v1.0，10 章节，含 §8 对照表逐条核对 `domain-model.md` §8 全部 26 条线索）
- [x] 步骤 2 ｜ 证据：`V1__iam_schema.sql`（users/user_roles/user_skill_tags/skill_tags）+ `R__seed_iam.sql`（4 演示账号 + 20 技能标签，ON DUPLICATE KEY UPDATE 幂等）已落盘；执行验证见步骤 6 后的 §5 验证汇总
- [x] 步骤 3 ｜ 证据：`V1__bounty_schema.sql`（categories/bounties/bounty_skill_tags/applications，含 §8 全部 6 条 bounties 索引）+ `R__seed_bounty.sql`（6 个分类）已落盘
- [x] 步骤 4 ｜ 证据：`V1__trade_schema.sql`（delivery_rounds/delivery_attachments/disputes/dispute_statements + outbox_events/processed_events）已落盘
- [x] 步骤 5 ｜ 证据：`V1__support_schema.sql`（points_accounts/ledger_entries/reputation_profiles/reputation_records/notifications + outbox_events/processed_events）+ `R__seed_support.sql`（4 账户 1000 分 + INITIAL_GRANT 流水 + 信誉档案 100 分）已落盘
- [x] 步骤 6 ｜ 证据：`schema.md` §8 对照表 26 条 §8 线索逐条落地 + 8 条补充索引（均有查询场景说明）；`git diff --name-only` 核对仅含允许写入路径文件

## 5. 验证汇总（完成前填写）

- [x] SQL 语法/执行验证：4 个 V1 + 3 个 R__ 在本地 MySQL 空库迁移成功（`mysql -h127.0.0.1 -uroot`，Ver 8.0.20；目标基线 8.4 LTS，语法为其子集：CHECK 8.0.16+ 生效、utf8mb4_0900_ai_ci/JSON 均可用）；种子重复执行无报错，行数不变（users 4 / user_roles 6 / skill_tags 20 / categories 6 / points_accounts 4 / ledger_entries 4 / reputation_profiles 4）
- [x] 约束验证：CHECK 预算 <50 拒（3819）、可用积分 <0 拒（3819）；`username='ADMIN'` 与既有 admin 冲突拒（1062，大小写不敏感唯一生效）；同 `(bounty_id, applicant_id)` 重复申请拒（1062）；测试数据未残留
- [x] 种子口令校验：库内 BCrypt 哈希与 `mowen`（admin）、`demo123456`（publisher）compareSync 通过
- [x] 结构核对：唯一约束与索引逐条比对 `domain-model.md` §8（`schema.md` §8 对照表，26 条全落地）
- [x] 单元测试：不涉及（无 Java 代码）
- [x] 架构规则（ArchUnit R1–R10）/ lint：ArchUnit 不涉及（无 Java 代码）；markdownlint-cli2 对 `schema.md` 与 `分支命名.md` 0 issues
- [x] 文档同步：`schema.md` 为 G3 产物本身；不改冻结基线文档；分支记录与变更包同步勾选

## 6. 交付与收尾（完成或移交前勾选）

- [x] 分支记录已更新：`fenzhi/XZ/XZ-3.md`（§4 变更内容、§5 设计说明、§7 验证记录回填）
- [x] Handoff 已写并引用本变更包：`docs/handoffs/H-006-g3-schema.md`
- [x] PR 描述引用本变更包，并勾选 PR 自查清单（PR #7 已引用）
- [x] 无越权写入（`git diff --name-only` 核对）
- [x] 回滚方式已写明（`git revert`；已迁移库按 `schema.md` §9 回滚说明）

## 7. 变更过程记录（追加）

| 时间 | 事件（范围变更 / 问题 / 决定） | 处理 |
| --- | --- | --- |
| 2026-12-30 | 建立 XZ-3 分支并登记；创建本变更包，输出全文等待用户批准 | 按 `development-process.md` §3.1.2 停止操作 |
| 2026-12-30 | 用户批准（「执行，mysql数据库账号密码为：root/mowen；」）并本地 MySQL 验证通过 | 按 §3 实施步骤 1–6 逐项执行并勾选 |
| 2026-12-30 | 允许写入路径补登 `docs/handoffs/H-006-g3-schema.md`（收尾清单本就要求 Handoff，建包时遗漏列举） | 按 §3.1.4 先改本变更包再写 Handoff，范围未超出已批准内容 |
