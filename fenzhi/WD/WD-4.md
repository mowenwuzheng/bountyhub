# WD-4 · 补全被中断的 XZ-4 验收（合并 PR #8 + 全量记录回填）

- 日期：2026-12-30
- 分支：`WD-4`（WD / 文档，基于 `main` `afb9303`）
- 状态：已提交 PR [#9](https://github.com/mowenwuzheng/bountyhub/pull/9)（CI 通过后 Squash 合并）
- 依据：用户 2026-12-30 指令「补全/继续刚才的一次验收」

## 1. 基本信息

| 字段 | 内容 |
|---|---|
| 关联任务卡 | T-014（验收收尾回填） |
| Owner | Orchestrator |
| 上游 | T-006（PR #7 已合并 `673938f`）、T-161 切片 1（XZ-4，PR #8 合并 `afb9303`） |
| 相关记录 | `fenzhi/XZ/XZ-3.md`、`fenzhi/XZ/XZ-4.md`、`docs/handoffs/H-006`、`H-007`、`docs/分支命名.md`、`docs/task-board.md` |

## 2. 背景与目的

接手的 AI 已完成 G3（XZ-3 → PR #7）与 G4 首切片 T-161 切片 1（XZ-4），用户对 XZ-4 的验收原话为「后端能启动的话验收当前分支」，实测 `bh-iam` 启动、`/actuator/health` 200 UP 通过并已提交 PR #8（CI 全绿）。但验收在**合并 PR #8 之前中断**，遗留：PR #8 未合并、远端 `XZ-4` 与遗留 `XZ-3` 分支未删、`docs/task-board.md` / `docs/handoffs/index.md` / `fenzhi/changes/README.md` / `fenzhi/XZ/README.md` / 变更包勾选未回填、SCA 版本分歧未登记为待裁决项。本分支补全上述收尾。

## 3. 规范核对

- 分支名 `WD-4` 符合 `^(XZ|XF|CG|WD|CS|YH|GJ|CI|GS|ZX|GH|XG)-[1-9][0-9]*$`；已登记 `docs/分支命名.md` §3/§4/§5。
- 提交：`docs: 回填 XZ-3 / XZ-4 验收记录与任务状态`（Conventional Commits，type `docs`）；PR 描述含 `T-014`。
- 仅文档改动，不触碰代码与冻结架构基线；无变更包（文档回填）。待裁决项 R-016 只登记、不擅自改基线。

## 4. 已完成的验收动作（本分支之外）

- PR #8 已 Squash 合并：`afb9303 feat(shared): 后端多模块骨架与共享内核（T-161 切片 1） (#8)`；远端与本地 `XZ-4` 已删除。
- 遗留远端分支 `XZ-3`（PR #7 已合并）已删除；本地过期分支 `WD-2`/`XZ-1`/`XZ-2` 已清理。

## 5. 变更内容

- `docs/task-board.md`：顶部阶段摘要；G3 → `done`、G4 → `in_progress`；T-006 → `done`（PR #7）；T-008 → `done`；新增 T-161（`in_progress`，切片 1 PR #8 + CI 耗时）；Inbox 新增 R-015（G3 与 T-161 切片 1 验收）、R-016（SCA 版本基线待裁决）；R-007/R-009 状态改为已合并；阻塞项更新；交接索引补 H-006/H-007。
- `fenzhi/XZ/XZ-4.md`：状态改「已合并（PR #8 → `afb9303`）」；§9 合并提交回填；§10 勾选更新。
- `fenzhi/XZ/XZ-3.md`：状态改「已合并（PR #7 → `673938f`）」。
- `fenzhi/XZ/README.md`：补 XZ-3、XZ-4 两行。
- `fenzhi/changes/T-006-g3-db-schema.md`、`T-161-01-backend-skeleton.md`：状态改已完成；PR 勾选与 CI 勾选回填（含 CI 实测耗时）。
- `fenzhi/changes/README.md`：变更包索引补两行。
- `docs/handoffs/H-007-g4-backend-skeleton.md`：状态与关联分支改为已验收合并；版本记录 v1.1。
- `docs/handoffs/index.md`：补 H-006、H-007。
- `docs/分支命名.md`：水位 WD=4（下一 WD-5）；XZ-3/XZ-4 备注补合并提交；§5 补 XZ-4 分歧行与 WD-4 收尾行；登记 WD-4。
- `fenzhi/WD/WD-4.md`、`fenzhi/WD/README.md`：本记录与索引。

## 6. 影响范围与兼容性

仅过程与索引文档，不影响代码、迁移与 CI 配置；待裁决项 R-016 需用户选择后才可能触及 `ARCHITECTURE.md` §1.2（A 级变更）。

## 7. 验证记录

- `npx markdownlint-cli2@0.25.0`：见提交前结果（0 issues）。
- `node scripts/ci/check-docs.mjs`：通过。
- PR #8 CI：`review`/`docs`/`changes`/`deps`/`static`/`unit-1..6`/`unit-report`/`ci-required` 全 pass，`e2e` 跳过（暂无前端与 E2E 工程），整轮约 3 分 20 秒。

## 8. 风险与回滚

- 风险：低，纯记录回填；若后续合并提交号/状态有误，按实际修正即可。
- 回滚：`git revert` 本 PR。

## 9. 提交 / PR / 合并记录

- PR：[#9](https://github.com/mowenwuzheng/bountyhub/pull/9)（`docs: 回填 XZ-3 / XZ-4 验收收尾记录与任务状态`）。
- 合并提交：合并后在 `main` 历史中体现（Squash）。

## 10. 自查清单

- [x] 仅修改记录与索引文档
- [x] 合并结果（`afb9303`）与分支清理已核对
- [x] 待裁决项已登记 R-016
- [x] 无越权写入、无密钥
