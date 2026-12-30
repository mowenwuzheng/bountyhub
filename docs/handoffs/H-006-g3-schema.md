# Handoff H-006-g3-schema

| 字段 | 内容 |
|---|---|
| From（发起角色） | DBA（接手 G3 的开发 AI） |
| To（接收角色） | Orchestrator（转用户 / 后续 G4 Backend、DevOps、QA） |
| 任务 ID | T-006（G3 表结构与迁移方案） |
| 日期 | 2026-12-30 |
| 状态 | 完成（待用户验收确认；验收前不 commit / 不 push / 不开 PR / 不触发 CI） |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | `XZ-3`（基于 `b66ffc9`，本地未提交） |
| 变更包 | `fenzhi/changes/T-006-g3-db-schema.md`（已获用户批准，批准原话与时间见其 §2.1） |
| 分支记录 | `fenzhi/XZ/XZ-3.md` |

## 1. 已完成内容

- G3 交付三件：**表结构定稿（`schema.md`）+ 4 个业务库的 Flyway 建表脚本 + 幂等种子脚本**，全部为新增文件，未触碰任何冻结基线文档。
- `docs/03-architecture/schema.md` v1.0：总则（4 库拆分、`utf8mb4_0900_ai_ci`、`BIGINT UNSIGNED` 自增主键、`DATETIME(3)` UTC 且不用 `DEFAULT CURRENT_TIMESTAMP`/`NOW()`、VARCHAR+CHECK 枚举与契约 §2 一字不差、乐观锁 `version`、全库不建外键、Flyway 命名）；4 库 21 张表逐列定义与索引；种子数据口径；扩展位（充值 `RECHARGE` 不加 CHECK、`storage_key` 解耦对象存储、`file_deleted_at` 清理重试）；与 `domain-model.md` §8 的 26 条唯一约束/索引线索逐条对照表（全落地，另补 8 条有查询场景支撑的索引）；回滚说明。
- 迁移脚本按 `ARCHITECTURE.md` §2.2 规定路径存放（各服务 `src/main/resources/db/migration/`，每库独立迁移历史）：
  - `bh-iam`：`V1__iam_schema.sql`（users / user_roles / user_skill_tags / skill_tags）+ `R__seed_iam.sql`（4 个演示账号 + 20 个预置技能标签）；
  - `bh-bounty`：`V1__bounty_schema.sql`（categories / bounties / bounty_skill_tags / applications）+ `R__seed_bounty.sql`（6 个分类）；
  - `bh-trade`：`V1__trade_schema.sql`（delivery_rounds / delivery_attachments / disputes / dispute_statements + outbox_events / processed_events）；
  - `bh-support`：`V1__support_schema.sql`（points_accounts / ledger_entries / reputation_profiles / reputation_records / notifications + outbox_events / processed_events）+ `R__seed_support.sql`（演示账户 1000 分 + `INITIAL_GRANT` 流水 + 信誉档案 100 分）。
- 演示账号（T-104 / PRD §8 / D-13 口径，ID 固定 1–4 跨库对齐）：`admin/mowen`（MEMBER+ADMIN，BCrypt cost 10 直写）、`publisher` / `assignee` / `arbiter`（统一演示口令 `demo123456`，`arbiter` 为 MEMBER+ARBITER；`ADMIN` 不自动含 `ARBITER`）。
- 关键设计裁决：
  - `users.username`/`email` 的"大小写不敏感唯一"由 `utf8mb4_0900_ai_ci` 排序规则天然满足，不另建归一化列（已实测 `ADMIN` 撞 `admin` 拒 1062）；
  - `ledger_entries.entry_type` 不加 CHECK，预留充值扩展位（PRD §15 / D-01）；其余枚举列均 CHECK 限死为契约取值；
  - 全库不建外键（含服务内）：跨服务分库本无 FK；服务内靠应用校验 + 唯一约束兜底（与 `ARCHITECTURE.md` §14"跨库无外键、数据归属靠纪律"口径一致）；
  - 不使用 `DEFAULT CURRENT_TIMESTAMP` / `ON UPDATE CURRENT_TIMESTAMP`：时间来源一律 Java 侧 `Clock`（ADR-0010），应用写入。

## 2. 产物清单（Artifacts）

| 路径 | 类型 | 说明 |
|---|---|---|
| `docs/03-architecture/schema.md` | 新增 | G3 表结构定稿 v1.0（10 章节，含 §8 对照表、扩展位、回滚说明） |
| `backend/bh-iam/src/main/resources/db/migration/V1__iam_schema.sql` | 新增 | iam 4 张表 |
| `backend/bh-iam/src/main/resources/db/migration/R__seed_iam.sql` | 新增 | 演示账号 + 技能标签（幂等） |
| `backend/bh-bounty/src/main/resources/db/migration/V1__bounty_schema.sql` | 新增 | bounty 4 张表 |
| `backend/bh-bounty/src/main/resources/db/migration/R__seed_bounty.sql` | 新增 | 6 个分类（幂等） |
| `backend/bh-trade/src/main/resources/db/migration/V1__trade_schema.sql` | 新增 | trade 4 张表 + outbox + 去重表 |
| `backend/bh-support/src/main/resources/db/migration/V1__support_schema.sql` | 新增 | support 5 张表 + outbox + 去重表 |
| `backend/bh-support/src/main/resources/db/migration/R__seed_support.sql` | 新增 | 演示账户账本/信誉种子（幂等） |
| `docs/分支命名.md` | 修改 | §3 编号水位（XZ 2→3）、§4 登记 XZ-3 |
| `fenzhi/XZ/XZ-3.md`、`fenzhi/changes/T-006-g3-db-schema.md` | 新增 | 分支记录与变更包（逐项勾选含证据） |
| `docs/task-board.md`、`docs/handoffs/index.md` | 待 Orchestrator 更新 | T-006 → `done`、G3 门禁状态、H-006 登记（本 AI 按单写者规则不改看板） |

## 3. 验证记录（真实执行）

| 验证项 | 命令 / 方式 | 结果 |
|---|---|---|
| 迁移执行 | 本地 MySQL（root@127.0.0.1，Ver 8.0.20）：建 4 空库 → 依次执行 4 个 V1 + 3 个 R__ | 全部成功（目标基线 MySQL 8.4 LTS；脚本语法为其子集） |
| 种子幂等 | 3 个 R__ 各重复执行一次 | 无报错；行数不变（users 4 / user_roles 6 / skill_tags 20 / categories 6 / points_accounts 4 / ledger_entries 4 / reputation_profiles 4） |
| CHECK 约束 | 插入 `budget=10`、`available=-5` | 均拒（ERROR 3819 Check constraint violated） |
| 大小写不敏感唯一 | 插入 `username='ADMIN'` | 拒（ERROR 1062 Duplicate entry，命中 `uk_users_username`） |
| 复合唯一 | 同 `(bounty_id, applicant_id)` 重复申请 | 拒（ERROR 1062，命中 `uk_applications_bounty_applicant`） |
| 种子口令 | 库内哈希 `bcryptjs compareSync` | `admin/mowen` 通过；`publisher/demo123456` 通过 |
| lint | `npx markdownlint-cli2@0.25.0`（含 `schema.md`） | 0 issues |
| 越权核对 | `git status --porcelain` | 仅变更包允许写入路径内的文件 |

> 说明：本地验证库为用户提供的 MySQL 8.0.20（root/mowen），4 个 `bh_*` 库已创建并完成迁移与种子，可直接供 G4 联调使用；目标环境基线为 MySQL 8.4 LTS（`ARCHITECTURE.md` §1.2），语法完全兼容。

## 4. 下游必读

- **G4 Backend**：建骨架（T-161）时每服务 Flyway 指向各自 `db/migration/`；PO/条件更新按 `schema.md` 列名与 `version` 列实现；`domain-model.md` §8 与 `schema.md` §8 冲突时以 `schema.md` 为准（差异仅为补充索引，已在 §8 表尾说明）。
- **DevOps**：Compose 中 4 服务各自库/账号与 Flyway 配置（T-166）；种子随首次迁移自动执行（Flyway `R__` 每次迁移运行校验、内容变更才重跑）。
- **QA**：种子口径见 `schema.md` §6（演示账号/初始资产/幂等）；T-104 验收标准"空库迁移 + 种子后 `admin/mowen` 可登录且具备 ADMIN、重复执行不报错不重复插数据"已在本分支验证，可在 Compose 环境复验。
- **回滚**：见 `schema.md` §9（G3 阶段均为新增文件，`git revert` 即可；已迁移库 `DROP DATABASE bh_<svc>` 后重迁）。

## 5. 遗留与说明

- `docs/task-board.md` 的 T-006 状态与 G3 门禁标记、`docs/handoffs/index.md` 登记，按单写者规则由 Orchestrator 在用户验收后统一更新。
- Maven 工程骨架（聚合 POM、模块 POM、Java 代码、ArchUnit）不在 G3 范围，属 G4 T-161；本分支仅创建迁移脚本目录与 SQL 文件。
- 种子统一演示口令 `demo123456` 为本次 G3 新定（PRD §8 授权"由种子脚本说明"），需在 G6 README 演示账号章节引用；正式环境必须修改（NFR-03）。

## 6. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2026-12-30 | G3 交付初稿（变更包已获用户批准；待用户验收确认后提交） |
