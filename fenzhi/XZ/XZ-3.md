# 分支记录 — XZ-3

> 按 `docs/分支命名.md` §1.7 要求建立；本分支未获用户验收确认前不 commit / 不 push / 不开 PR / 不触发 CI（§1.6）。

## 1. 基本信息

| 字段 | 内容 |
|---|---|
| 分支 | `XZ-3`（XZ / 新增，对应提交 type `feat`） |
| 关联任务卡 | T-006（G3 表结构与迁移方案，DBA） |
| Owner | 接手 G3 的开发 AI（DBA 角色） |
| 开分支日期 | 2026-12-30 |
| 基于提交 | `b66ffc9`（main 最新） |
| 状态 | 已合并（PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7) → `673938f`，Squash；远端与本地分支已删除） |

## 2. 背景与目的

G2 已收口（H-004 / H-005），任务看板 T-006 标记 G3 等待接手方启动。本分支承接 G3：按 `domain-model.md` §8 逻辑表清单与 `ARCHITECTURE.md` §2.2 目录规定，定稿表结构设计（`schema.md`）并在 4 个业务服务模块的 `src/main/resources/db/migration/` 下产出 Flyway 迁移脚本（每服务独立库、独立迁移历史）。

## 3. 规范核对与提交信息

- 冻结基线核对：不触碰 `ARCHITECTURE.md` §1/§2/§4 冻结结构，迁移脚本按 §2.2 规定路径存放（`backend/bh-<svc>/src/main/resources/db/migration/`）。
- 迁移命名：`V{序号}__{描述}.sql`（Flyway），种子数据用 `R__seed_*.sql` 且可重复执行（`development-process.md` §8.4）。
- 计划提交信息（用户验收后才提交）：`feat(db): G3 表结构定稿与四服务 Flyway 迁移脚本`（Refs: T-006）。
- 变更包：`fenzhi/changes/T-006-g3-db-schema.md`（批准闸门见 `development-process.md` §3.1.2）。

## 4. 变更内容

（已实施，逐文件如下；详见变更包 `fenzhi/changes/T-006-g3-db-schema.md` §3）

- 新增：`docs/03-architecture/schema.md` — G3 表结构定稿 v1.0：总则（UTC/DATETIME(3)/BIGINT 自增/无外键/CHECK 枚举）、4 库 21 张表列定义、种子口径、扩展位（RECHARGE/对象存储/清理重试）、§8 与 `domain-model.md` 对照表（26 条线索全落地）、回滚说明
- 新增：`backend/bh-iam/src/main/resources/db/migration/V1__iam_schema.sql` — users / user_roles / user_skill_tags / skill_tags
- 新增：`backend/bh-iam/src/main/resources/db/migration/R__seed_iam.sql` — 4 个演示账号（admin/publisher/assignee/arbiter，BCrypt 直写）+ 20 个预置技能标签；`ON DUPLICATE KEY UPDATE id=id` 幂等
- 新增：`backend/bh-bounty/src/main/resources/db/migration/V1__bounty_schema.sql` — categories / bounties / bounty_skill_tags / applications（含 §8 全部 6 条 bounties 索引）
- 新增：`backend/bh-bounty/src/main/resources/db/migration/R__seed_bounty.sql` — 6 个演示分类
- 新增：`backend/bh-trade/src/main/resources/db/migration/V1__trade_schema.sql` — delivery_rounds / delivery_attachments / disputes / dispute_statements + outbox_events / processed_events
- 新增：`backend/bh-support/src/main/resources/db/migration/V1__support_schema.sql` — points_accounts / ledger_entries / reputation_profiles / reputation_records / notifications + outbox_events / processed_events
- 新增：`backend/bh-support/src/main/resources/db/migration/R__seed_support.sql` — 4 个演示账号积分账户（1000 分）+ `INITIAL_GRANT:{userId}` 流水 + 信誉档案（100 分）
- 修改：`docs/分支命名.md` — §3 编号水位（XZ 2→3）、§4 登记 XZ-3

## 5. 设计说明

- **与聚合对应**：每 BC 的聚合根/实体 → 一张表；`bounty_skill_tags`/`user_skill_tags` 为标签值对象落表（主键复合）；`dispute_statements` 为 `Dispute` 内部实体随聚合加载。
- **大小写不敏感唯一**：`username`/`email` 依赖 `utf8mb4_0900_ai_ci` 排序规则天然不区分大小写，不另建归一化列（已实测 `ADMIN` 与 `admin` 冲突拒 1062）。
- **时间**：全部 `DATETIME(3)` UTC；**不用** `DEFAULT CURRENT_TIMESTAMP`/`ON UPDATE`/`NOW()`（ADR-0010：时间来源一律 Java `Clock`）；种子写固定 UTC 字面量。
- **无外键**：全库不建 FK（含服务内）——跨服务分库本无 FK；服务内靠应用校验 + 唯一约束兜底，种子/清理不受级联行为影响（`ARCHITECTURE.md` §14 风险项口径）。
- **跨库 ID 对齐**：演示账号 user_id 1–4 在 4 个库由种子显式固定；业务期用户由 `bh-iam` 注册产生、经事件/内部接口同步 `bh-support` 建户，ID 一致性由注册编排保证（`ARCHITECTURE.md` §5.4）。
- **扩展位**：`ledger_entries.entry_type` 不加 CHECK 预留 `RECHARGE`；`file_deleted_at IS NULL` 支撑附件清理重试；`storage_key` 与物理路径解耦预留对象存储（schema.md §7）。
- **补充索引**：超出 §8 的 8 条（钱包类型筛选、轮次附件列表、暂存配额计数等）均有查询场景说明（schema.md §8 表尾）。

## 6. 影响范围与兼容性

仅新增文件，不改既有文档语义；`backend/` 目前不存在，本分支首次创建其迁移子目录（不含 POM/Java 代码，工程骨架属 G4 T-161）。

## 7. 验证记录

（完整汇总见变更包 §5；关键结果如下）

- 迁移执行：本地 MySQL（root@127.0.0.1，Ver 8.0.20）空库建 `bh_iam`/`bh_bounty`/`bh_trade`/`bh_support`，4 个 V1 + 3 个 R__ 全部执行成功（目标基线 MySQL 8.4 LTS，脚本语法为其子集：CHECK 8.0.16+、utf8mb4_0900_ai_ci、JSON 均可用）。
- 幂等：3 个 R__ 重复执行无报错，行数不变（users 4 / user_roles 6 / skill_tags 20 / categories 6 / points_accounts 4 / ledger_entries 4 / reputation_profiles 4）。
- 约束：CHECK（预算 <50、可用积分 <0）拒 3819；`username='ADMIN'` 撞 `admin` 拒 1062（大小写不敏感唯一）；重复申请拒 1062；测试数据未残留。
- 种子口令：库内 BCrypt 哈希 `compareSync('mowen')` / `compareSync('demo123456')` 均通过（哈希以 bcryptjs 2.4.3 cost 10 生成，临时工具目录已清理）。
- lint：markdownlint-cli2 对 `schema.md`、`分支命名.md` 0 issues。
- 越权核对：`git status --porcelain` 仅含允许写入路径文件。

## 8. 风险与回滚

- 风险：种子数据跨库 ID 对齐（显式固定 ID 规避）；表结构若与 G4 实现期望不符需以迁移脚本演进。
- 回滚：`git revert` 本分支合并提交即可（均为新增文件）；Flyway 迁移已执行的库需按 `schema.md` 回滚说明处理。

## 9. 提交 / PR / 合并记录

- 用户 2026-12-30 验收通过（原话：「验收本次分支」）后提交：`5572f88` `feat(db): G3 表结构定稿与四服务 Flyway 迁移脚本`（Refs: T-006）。
- PR：[#7](https://github.com/mowenwuzheng/bountyhub/pull/7)（`feat(db): G3 表结构定稿与四服务 Flyway 迁移脚本`），标签 `size:exception`（迁移 SQL 不计入有效 diff，剩余约 750 行为 G3 交付文档与强制过程留痕，同 PR #3 先例）。
- 合并提交：`673938f`（Squash 合并至 main，分支已删除，本地已同步）。

## 10. 自查清单

- [x] 严格按 `ARCHITECTURE.md` §2.2 规定路径存放迁移脚本（各服务 `src/main/resources/db/migration/`）
- [x] 迁移命名符合 §8.4（`V1__*.sql` / `R__seed_*.sql`）；种子数据幂等可重复执行（已实测）
- [x] 表结构与 `domain-model.md` §8 唯一约束/索引线索一一对应（schema.md §8 对照表）
- [x] 不含业务逻辑存储过程/触发器；不含 `${}` 类动态拼接
- [x] 变更包全部勾完并附证据后才请求验收（仅"PR 描述"一项留待用户验收后）
