# Handoff H-001-g1-requirements-draft

> **历史快照说明**：本文件记录的是 G1 **v0.1 初稿**（31 条 FR、25 条用户故事、118 条 AC、"不做文件上传、交付历史公开"）。2026-12-29 用户提出 R-004 后，PM 已按"交付必须上传附件 + 交付内容仅提交方与接收方可下载查看"修订为 **v0.2**；最新口径以 `docs/01-product/PRD.md`（v0.2）与 `docs/handoffs/H-002-g1-delivery-attachment-revision.md` 为准。

| 字段 | 内容 |
|---|---|
| From（发起角色） | Product Manager |
| To（接收角色） | Orchestrator（转交用户确认） |
| 任务 ID | T-002 |
| 日期 | 2026-12-29 |
| 状态 | 完成（G1 初稿，待用户确认） |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | 无（本轮仅文档，未初始化代码仓库） |

## 1. 已完成内容

- 基于用户选定的 **BountyHub · 开源悬赏协作平台**，完成 G0 立项材料与 G1 全套需求文档：
  - 立项简报（背景、目标用户、核心问题、范围 In/Out、成功指标、约束、风险、里程碑）
  - 8 项关键澄清问题与默认假设
  - PRD（角色权限、核心流程、31 条 FR、状态机、字段规则、账本/仲裁/信誉/时间规则、9 条 NFR、演示故事、边界场景）
  - 25 条用户故事及 118 条 Given/When/Then 验收标准（AC），并附 FR ↔ US 追踪矩阵
  - 统一语言术语表（含易混淆术语对照）
- 同时完成 `.agent/` 多 Agent 角色体系（另见 T-001），其中角色提示词参考了 CSDN 与 GitHub 公开实践（见 `.agent/README.md` §11）。

## 2. 产物清单（Artifacts）

| 路径 | 类型 | 说明 |
|---|---|---|
| `docs/00-inbox/raw-requirement.md` | 新增 | 用户原始需求与范围补充（R-001~R-003） |
| `docs/00-inbox/project-brief.md` | 新增 | 立项简报 |
| `docs/00-inbox/clarifications.md` | 新增 | 8 项澄清问题与默认假设 |
| `docs/01-product/PRD.md` | 新增 | 产品需求文档 v0.1 |
| `docs/01-product/user-stories.md` | 新增 | 用户故事与验收标准 v0.1 |
| `docs/01-product/glossary.md` | 新增 | 统一语言 / 术语表 v0.1 |
| `docs/00-inbox/topic-proposals.md` | 修改 | 标记已选定方案一 |
| `docs/task-board.md` | 新增 | 看板与门禁状态 |
| `docs/handoffs/index.md` | 新增 | 交接索引 |

## 3. 下游必读

- 用户确认：`docs/00-inbox/clarifications.md`（Q1–Q8）、`docs/01-product/PRD.md` §13、`docs/task-board.md` §5（D-01~D-08）。
- 若进入 G2：Architect 必读 `PRD.md` 全文（尤其 §6 业务规则）、`user-stories.md`、`glossary.md`、`project-brief.md`；UX 必读 PRD §3–§4、§6.7、§9 与 user-stories；DBA 旁听领域模型评审。

## 4. 决策、假设与偏差

- 关键决策：MVP 采用"单人承接 + 说明与链接交付 + 平台积分（不涉真实资金）+ 7 天验收期 + 默认 2 次修改 + 一案一仲裁员按 0–100% 比例裁决"；不抽成；管理员默认无裁决权。
- 假设：`clarifications.md` 中 Q1–Q8 全部标为"默认假设"，待用户确认。
- 与契约/规范的偏差：无（本轮未定义 OpenAPI 契约；接口路径、错误码、统一响应体留待 G2 Architect 定稿）。

## 5. 未决问题与风险

| 问题/风险 | 影响 | 建议处理 | 需要谁决定 |
|---|---|---|---|
| Q1–Q8 默认假设尚未获用户逐条确认 | PRD 规则可能返工 | 请用户逐条确认或只指出需改项 | 用户 |
| 规则数量较多（状态机 + 账本 + 仲裁 + 信誉 + 定时任务），代码实现复杂度偏高 | 后续 G4 工作量与测试成本 | 已通过 MVP 范围收敛；Should/Could 可后置；G2 需重点设计一致性方案与可注入时钟 | Architect / 用户 |
| "积分"可能被误解为真实资金 | 合规与表达风险 | 全站与 README 明确"虚拟积分，不可充值/提现/兑换现金" | PM / UX / Frontend |
| 跨聚合最终一致性的实现方案未定（Outbox vs 本地事务） | 影响状态机与测试方式 | 交由 G2 Architect 在 ADR 中定稿，QA 按 PRD §6.3–§6.6 的不变量验收 | Architect |

## 6. 验收标准对照（G1 门禁）

| 验收标准 | 是否满足 | 证据 |
|---|---|---|
| 所有 Must 功能有唯一 `FR-xx` 与至少一条 `AC-xx` | 是 | `user-stories.md` 末尾追踪矩阵：FR-01~FR-26、FR-28 均被覆盖 |
| 核心流程、状态流转、业务规则、边界场景、Out of Scope 齐全 | 是 | `PRD.md` §4、§6、§10、§11 |
| `[待确认]` 清零或明确转为假设 | 是 | `clarifications.md` Q1–Q8 均显式标注"默认假设" |
| `glossary.md` 覆盖核心业务名词并与 PRD 一致 | 是 | 术语表 §1–§8 |
| 仅生成 Markdown 文档，未生成任何项目代码 | 是 | 工作区仅有 `.agent/**`、`docs/**` 与本轮新建的 `.md` 文件；无 `backend/`、`frontend/` |

## 7. 验证命令与结果

本轮无代码、无构建；已执行文档结构检查：

```bash
# 检查文档文件清单
find .agent docs -type f | sort
# 退出码：0

# 检查角色文件 frontmatter 与 README 中角色引用一致（此前已执行）
# 10 个角色文件全部以 '---' 开头；README 引用的 10 个 roles/*.md 全部存在
```

## 8. 下一步

- 由 Orchestrator 将 Q1–Q8 与 D-01~D-08 提交用户确认。
- 用户确认后：更新 `clarifications.md` 答复记录，T-002 → `done`，T-003 → `done`；再决定是否启动 G2（继续只产出 Markdown 设计文档：`context-map.md`、`domain-model.md`、`ARCHITECTURE.md`、ADR、`page-flow.md`、`ui-spec.md`、`openapi.yaml` 等）。
- 本轮不启动 G4，不写任何代码。

## 9. 可直接复制的下一位角色提示词

```text
【角色】.agent/roles/orchestrator.md
【任务卡】T-003（docs/task-board.md）
【本轮目标】把 H-001 中的 Q1–Q8 默认假设与 D-01~D-08 决策点提交用户确认，并根据用户答复更新 docs/00-inbox/clarifications.md 与看板。
【必读】docs/handoffs/H-001-g1-requirements-draft.md、docs/00-inbox/clarifications.md、docs/task-board.md
【允许写入】docs/task-board.md、docs/handoffs/index.md、docs/handoffs/H-002-*.md
【交付】更新后的看板 + 用户确认记录 Handoff
【验收】用户对 8 项假设全部给出"确认/修改"答复；未确认项不得进入 G2
【禁止】不写任何代码；不启动 G2；不修改 PM 所有的 PRD 正文（如需修改，退回 PM）
```
