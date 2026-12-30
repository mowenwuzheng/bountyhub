# 工作流与门禁（Workflow）

> 配套 `.agent/README.md` 使用。本文件只规定"什么阶段、谁负责、产出什么、何时可以通过"；各角色的具体做法见 `roles/*.md`。

---

## 0. 阶段总表

| 阶段 | 名称 | 主责 | 参与/评审 | 主要产物 | 出口门禁 |
|---|---|---|---|---|---|
| G0 | 立项与范围 | Orchestrator | PM、用户 | `project-brief.md` | 用户确认选题与范围 |
| G1 | 需求 | PM | UX、Architect（可行性）、用户 | `PRD.md`、`user-stories.md`、`glossary.md` | 用户确认 PRD；Must 故事均有验收标准 |
| G2 | 架构与设计 | Architect | UX、DBA（旁听）、用户 | 架构、上下文映射、领域模型、OpenAPI、UI 规范、任务拆分 | 契约通过校验；每条 Must 故事都有用例/接口/页面归属；用户确认关键技术决策 |
| G3 | 数据模型 | DBA | Architect | `schema.md`、Flyway 迁移、回滚说明 | 全新 MySQL 8 上迁移成功；与领域模型一致 |
| G4 | 迭代开发 | Orchestrator 调度；Backend / Frontend 执行 | Reviewer、QA | 代码、单测、`review-report.md`、`qa-report.md` | 每个任务闭环：实现 → 审查 APPROVE → QA PASS → `done` |
| G5 | 验收 | QA | Reviewer、Architect、用户 | 全量回归报告、验收演示脚本 | 所有 Must 验收标准通过；无未关闭 Blocker/Major |
| G6 | 交付 | DevOps | Orchestrator、QA | Compose、CI、README、部署/运行手册、`final-report.md` | 全新环境一条命令启动成功；CI 通过；演示流程可复现 |

> 中型项目（M）默认走完整流程，不跳过 G1–G3，不省略 Reviewer 与 QA。

---

## G0 立项与范围（约 0.5 轮对话）

**输入**：用户的选题方向与约束（Vue + Spring Boot + DDD，中型，非小型商城）。

**动作**：
1. Orchestrator 建立 `docs/00-inbox/raw-requirement.md`，原文记录用户需求。
2. PM 写 `project-brief.md`：背景、目标用户、要解决的 3 个核心问题、范围（In / Out）、成功指标、约束（技术栈、DDD、规模 M）、初版风险。
3. Orchestrator 建看板，拆出 G1–G6 的里程碑行。

**G0 通过条件**：用户确认选题与范围；Out 清单明确（避免范围蔓延）。

---

## G1 需求（PM 主责）

**输入**：`project-brief.md`、`raw-requirement.md`。

**动作**：
1. PM 先产出"澄清问题清单"（最多 8 个），写入 `clarifications.md` 交用户；无法等待时用 `[假设]` 标注并继续。
2. PM 编写 `PRD.md`、`user-stories.md`、`glossary.md`（要求见 `roles/product-manager.md`）。
3. UX 检查核心流程是否闭合、是否存在缺失页面；Architect 只做可行性粗评（半天内，不出详细设计）。
4. PM 汇总评审意见修订，Orchestrator 提交用户确认。

**G1 通过条件**：
- 所有 Must 功能有唯一编号 `FR-xx` / `US-xx`，且每条至少一条 `AC-xx`（Given/When/Then）。
- 范围 In / Out、非功能需求、业务规则、状态流转、术语表齐全。
- `[待确认]` 项已清零，或明确作为假设并获用户默认。

---

## G2 架构与设计（Architect 主责，UX 并行）

**输入**：PRD、user-stories、glossary、clarifications。

**动作**：
1. Architect 产出：`context-map.md` → `domain-model.md` → `ARCHITECTURE.md` + ADR → `contracts/openapi.yaml` → `task-breakdown.md`（顺序不可颠倒：先边界，再模型，再契约，再任务）。
2. UX 依据 PRD 产出：`page-flow.md`、`ui-spec.md`、`design-tokens.json`；与 Architect 对齐路由清单和 API 字段展示需求。
3. DBA 旁听领域模型评审，提前识别持久化风险。
4. Orchestrator 组织 G2 评审（Architect 自述 5 分钟 + UX/PM/DBA 提问），将需用户拍板的点列成清单。

**G2 通过条件**：
- 限界上下文、上下文映射、聚合边界、状态机、不变量、跨聚合一致性方案清晰。
- `openapi.yaml` 可解析（OpenAPI 3.x 校验通过），所有错误码、分页、鉴权规则已定义。
- 每条 Must 用户故事都有：对应用例、聚合、接口、页面/路由。
- 任务拆分覆盖全部 Must 范围，每张卡有依赖、owner、验收标准与验证命令；无"大爆炸"任务。
- 用户确认关键技术决策与演示重点。

---

## G3 数据模型（DBA 主责）

**输入**：`domain-model.md`、`ARCHITECTURE.md`、OpenAPI 中的查询/筛选需求。

**动作**：
1. DBA 写 `schema.md`（表、字段、类型、约束、索引说明、ER 图）。
2. 写 Flyway 脚本到 `backend/src/main/resources/db/migration/`，回滚说明放 `docs/04-database/rollback/`。
3. 在本地 Docker 的全新 MySQL 8 上执行迁移并验证；同时验证种子数据脚本可重复执行。

**G3 通过条件**：迁移在空库上一次成功；约束/唯一索引能兜住关键不变量；字段与领域模型/契约一致；无存储过程/触发器承载业务逻辑；Architect 评审通过。

---

## G4 迭代开发（按任务卡闭环）

**拆片原则**：优先**垂直切片**（一个用户可感知的小功能，从接口到页面闭环），而不是"先写完全部实体再写全部接口"。基础设施、鉴权、布局可作为使能任务先行。

**单个任务的标准流转**：

```text
Orchestrator 派发
   ↓
Dev 开工（读任务卡 + 契约 + 规范 → 在 fenzhi/changes/ 建变更包并勾完「开工前检查」）
   ↓
【批准闸门】把变更包内容完整输出给用户 → 停止操作，等用户「执行」/「执行 change 包」/「批准」→ 记录批准时间与原话
   ↓
Dev 实现（按已批准的变更包分步实施，每完成一步立即勾选并附证据 → 单测 → 自检 → 写 Handoff 并引用变更包）
   ↓
Reviewer 审查（只读）── REQUEST_CHANGES ──→ 退回 Dev（bounce +1）
   ↓ APPROVE
QA 测试（独立用例 + 执行 + 报告）── FAIL ──→ 写缺陷单退回 Dev（bounce +1）
   ↓ PASS
Orchestrator 标记 done（附 QA 报告与证据）
```

**并行规则**：
- 后端、前端可在契约冻结后并行；前端在接口未就绪时使用 `src/mocks/` 隔离 mock，不得改契约迁就实现。
- 同一文件同一时间只允许一个写者；有依赖的任务等上游 `done` 再开始。
- DBA 的迁移脚本先合并后，对应持久化任务才能标 `done`（代码可先用内存实现开发，但交付前必须切到真实仓储）。

**每轮结束**：Orchestrator 更新看板，写 5–10 行进度摘要；bounces ≥ 3 立即升级用户。

**G4 退出条件**：所有 Must 任务 `done`；无 `in_progress` 超过 2 轮无进展的任务；全部任务均有 QA PASS 证据。

---

## G5 验收（QA 主责）

1. QA 按 `test-plan.md` 执行全量回归（接口 + E2E + 权限 + 关键异常路径），输出 `qa-report.md`。
2. Reviewer 复核修复项是否引入回归，Architect 复核架构一致性（ArchUnit 通过、无越层依赖、契约无漂移）。
3. Orchestrator 准备演示脚本（3–5 条核心用户旅程，含测试账号与种子数据），交用户验收。
4. 未通过项写入 `bug-list.md` 并派回责任人；Grade 为 Blocker/Major 的不允许带病交付。

**G5 通过条件**：Must 验收标准 100% 通过；Blocker/Major 清零；演示脚本在全新环境可复现。

---

## G6 交付（DevOps 主责，Orchestrator 收口）

1. DevOps 完成 Dockerfile、Compose、Nginx 配置、`.env.example`、CI、部署文档与运行手册，并在全新克隆环境验证一条命令启动。
2. Architect / DevOps 完善 `README.md`（项目简介、架构图、技术栈、快速开始、演示账号、文档索引）。
3. QA 在 Compose 环境跑一遍冒烟；Orchestrator 写 `final-report.md`（交付清单、已知限制、演示路径、后续可演进方向）。

**G6 通过条件**：`docker compose up -d` 后健康检查全部通过；CI 绿；新用户按 README 可完成注册/登录/核心流程；文档索引无死链。

---

## 附：Orchestrator 派发模板

```text
【角色】<roles/xxx.md>
【任务卡】T-XXX（见 docs/task-board.md）
【本轮目标】<一句话，可验证>
【必读】<任务卡 / Handoff / 契约 / 规范 的绝对或相对路径>
【允许写入】<本角色所有权路径>
【交付】<产物路径> + docs/handoffs/H-XXX-<slug>.md
【验收】<对照任务卡验收标准 + 验证命令>
【禁止】<本轮明确不做的范围；提醒不得改他人文件>
```

## 附：角色"读什么、写什么"速查

| 角色 | 必读输入 | 必写输出 |
|---|---|---|
| Orchestrator | README、workflow、看板、Handoff | `task-board.md`、`handoffs/index.md`、`final-report.md` |
| Product Manager | `raw-requirement.md`、`project-brief.md`、用户澄清 | `PRD.md`、`user-stories.md`、`glossary.md`、`clarifications.md` |
| UI/UX Designer | PRD、user-stories、glossary、后续契约字段 | `page-flow.md`、`ui-spec.md`、`design-tokens.json` |
| Architect | PRD、stories、glossary、UX 流程 | `ARCHITECTURE.md`、`context-map.md`、`domain-model.md`、`contracts/openapi.yaml`、ADR、`task-breakdown.md` |
| DBA | domain-model、ARCHITECTURE、OpenAPI 查询需求 | `schema.md`、Flyway 迁移、回滚说明 |
| Backend Dev | 任务卡、domain-model、OpenAPI、schema、ADR | 后端代码、单测、Handoff |
| Frontend Dev | 任务卡、OpenAPI、ui-spec、design-tokens、page-flow | 前端代码、前端单测、Handoff |
| Reviewer | 任务卡、Handoff、diff、契约、DDD 检查清单 | `review-report.md`、审查结论 Handoff |
| QA Engineer | PRD/stories、OpenAPI、test-plan、环境信息 | 测试计划/用例/缺陷单/QA 报告、`tests/**` |
| DevOps Engineer | ARCHITECTURE、部署需求、依赖版本、健康检查约定 | Dockerfile、Compose、CI、部署/运行手册 |
