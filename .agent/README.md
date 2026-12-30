# .agent — 多 Agent 协作总纲（项目总地图）

> 本目录是一支"AI 开发团队"的岗位说明书与协作协议。任何 Agent 开始工作前，先读本文件与 `workflow.md`，再读自己的角色文件。
> 写法参考了 CSDN、GitHub 与 Claude Code 官方文档上的多 Agent 实践（见 §11），并按「Vue 3 + Spring Boot 4 + DDD 中型 Web 项目」做了裁剪。

---

## 1. 项目与技术基线

- **选题**：待用户确认（记录到 `docs/00-inbox/project-brief.md`）
- **形态**：前后端分离 Web 应用；后端为 Spring Cloud 微服务（4 业务服务 + 网关，每服务独立库 + Redis + RabbitMQ + Nacos + Sentinel，ADR-0012），前端为 SPA，Docker Compose 一键启动
- **后端**：Java 21（本机 JDK 23，编译用 `maven.compiler.release=21`）、Spring Boot 4.2.x + Spring Cloud 2026.0.x / Spring Cloud Alibaba 2026.0.x（`ARCHITECTURE.md` v2.2；Boot 3.x 已 EOL）、Maven 3.10.x、MySQL 8.4 LTS、Flyway 13.x、springdoc-openapi 3.3.x、MyBatis-Plus 3.5.19、Redis 8.12.x、RabbitMQ 4.4.x、Nacos 3.3.x、Sentinel 1.8.10、Redisson 4.9.0、JJWT 0.13.0、JUnit（Boot BOM）+ AssertJ + Mockito + ArchUnit
- **前端**：Vue 3.5（Composition API + **`<script setup>` 语法糖**，**JavaScript，不使用 TypeScript**；无 `vue-tsc` / `type-check`）、Vite 8.3（Rolldown）、Vue Router 5.4、Pinia 4.1、Element Plus 2.14、Axios、Vitest 5.0 + Vue Test Utils、Playwright 1.64（JS）、ESLint + Prettier；Node 24 LTS（或 26 Active LTS）
- **架构**：DDD 四层——`interfaces → application → domain ← infrastructure`；按限界上下文分包；依赖方向由 ArchUnit 测试强制校验；**架构基线已冻结（`ARCHITECTURE.md` v1.0、ADR-0011）：除用户要求的重构任务外不得修改，公开资料的其它 DDD 写法仅作参考**
- **部署**：Docker Compose（mysql + backend + frontend/nginx；Redis 仅在确有必要时引入）

> 具体版本、ORM 选型、鉴权方案由 Architect 以 ADR 形式定稿；其他角色不得擅自更换技术栈或新增中间件。

---

## 2. 协作铁律（所有角色必须遵守）

1. **文件即事实源**：需求在 `docs/`，接口契约在 `docs/03-architecture/contracts/`，任务在 `docs/task-board.md`，交接在 `docs/handoffs/`。聊天内容不算数，没写进文件的决定视为未发生。
2. **总控不干活**：Orchestrator 只路由、拆任务、写看板、催交接、守门禁；不写业务代码与专业文档。
3. **单写者**：每个文件只有一个所有者（见 §4）。需要别人改文件时，写 Handoff 并说明原因，不越权直接改。
4. **契约先行**：OpenAPI 契约与领域模型评审通过后，前后端才能并行开发；实现与契约冲突时，先由 Architect 改契约并同步通知，再改实现。
5. **独立制衡**：开发不自审；Reviewer 只读、只审不改；QA 只依据 PRD 验收标准与 API 契约独立验证；只有 QA 给出 PASS，Orchestrator 才能把任务标为 `done`。
6. **小步交接**：一次只做一张任务卡（Task Card）范围；完成即写 Handoff，附验证命令与真实结果。
7. **打回有上限**：同一任务被 Review/QA 打回累计 3 次，Orchestrator 必须暂停并升级给用户裁决（`bounces: 3`）。
8. **安全红线**：密钥/口令只进 `.env`（提交 `.env.example`）；不提交真实密钥；不把密码、Token 写入日志；不引入未经架构师批准的第三方依赖。
9. **不臆造**：不确定的需求标 `[待确认]`，不确定的接口查契约，不确定的规则查 PRD / 领域模型；禁止编造字段、错误码或业务规则。
10. **文档即交付物**：产出必须落盘到指定路径，并在 `docs/handoffs/` 留下结构化交接；没有落盘的结论一律无效。

---

## 3. 角色清单

| 角色 | 提示词文件 | 一句话职责 | 何时调用 |
|---|---|---|---|
| 总控 / 协调者 | `roles/orchestrator.md` | 路由、拆任务、维护看板、守门禁、汇总交付 | 主线程默认角色，全程在线 |
| 产品经理 | `roles/product-manager.md` | 把选题/想法收敛为 PRD、用户故事、范围与验收标准 | 立项、需求变更、验收争议 |
| 界面/交互设计 | `roles/ui-ux-designer.md` | 页面流程、信息架构、页面状态、设计令牌与可访问性 | PRD 初稿后、前端开发前 |
| 架构师 | `roles/architect.md` | 限界上下文、领域模型、技术方案、OpenAPI 契约、任务拆分、ADR | 需求评审后；契约变更时 |
| 数据库工程师 | `roles/dba.md` | 逻辑模型到物理表结构、Flyway 迁移脚本、索引与回滚说明 | 领域模型初稿后 |
| 后端工程师 | `roles/backend-dev.md` | 按 DDD 四层实现 Spring Boot 后端与单元测试 | 契约与表结构就绪后 |
| 前端工程师 | `roles/frontend-dev.md` | 按 UI 规范与契约实现 Vue 3 前端 | 契约与 UI 规范就绪后 |
| 代码审查员 | `roles/reviewer.md` | 独立只读审查代码与测试，给出 APPROVE / REQUEST_CHANGES | 开发提交 Handoff 后 |
| 测试工程师 | `roles/qa-engineer.md` | 测试设计、接口/E2E 测试、缺陷跟踪、验收结论 | 审查通过后；每轮回归 |
| DevOps 工程师 | `roles/devops-engineer.md` | 容器化、Compose、CI、部署文档与运行手册 | 骨架就绪后；交付前 |

> 默认只有这 10 个角色。确实存在持续性的能力缺口（例如引入全文检索、实时通信）时，由 Architect 提出、用户同意后再增设专才角色，不预设"全能大军"。

---

## 4. 文件所有权与可写路径

| 路径 | 所有者（唯一写者） | 说明 |
|---|---|---|
| `docs/00-inbox/raw-requirement.md` | 用户 | 原始需求，只增不改 |
| `docs/00-inbox/project-brief.md`、`clarifications.md`、`docs/01-product/**` | 产品经理 | PRD、用户故事、术语表 |
| `docs/02-design/**` | 界面/交互设计 | 页面流程、UI 规范、设计令牌 |
| `docs/03-architecture/**` | 架构师 | 架构、上下文映射、领域模型、OpenAPI、ADR、任务拆分建议 |
| `docs/04-database/**`、`backend/src/main/resources/db/migration/**` | 数据库工程师 | 表结构说明、Flyway 脚本、回滚说明 |
| `backend/**`（`db/migration/**` 与 `Dockerfile` 除外） | 后端工程师 | Java 源码、`backend/src/test/**`、`pom.xml` |
| `frontend/**`（`Dockerfile`、`nginx.conf` 除外） | 前端工程师 | Vue 源码、前端单测、`package.json` |
| `docs/06-review/**` | 代码审查员 | 审查报告；对源码只读 |
| `docs/05-test/**`、`tests/**` | 测试工程师 | 测试计划、用例、缺陷单、QA 报告、独立接口/E2E 测试工程 |
| `docker-compose.yml`、`.env.example`、`.gitignore`、`backend/Dockerfile`、`frontend/Dockerfile`、`frontend/nginx.conf`、`.github/workflows/**`、`scripts/**`、`docs/07-delivery/deployment.md`、`docs/07-delivery/runbook.md`、`README.md` | DevOps 工程师 | 部署、CI、运行手册 |
| `docs/task-board.md`、`docs/handoffs/index.md`、`docs/07-delivery/final-report.md` | 总控 | 看板与交付索引 |
| `docs/handoffs/H-xxx.md` | 发起交接的角色 | 每个交接文件只有发起者可写 |
| `.agent/**` | 用户 / 经用户同意的总控 | 团队规则本身，不随业务任务改动 |

**通用约束**：对不属于自己的文件默认只读；确实需要修改时，写 Handoff 给所有者，不得直接编辑。

---

## 5. 文档地图（产物契约）

```text
docs/
├── 00-inbox/
│   ├── raw-requirement.md        # 用户原始需求（用户）
│   ├── project-brief.md          # 立项简报：背景/目标/范围/非目标（PM）
│   └── clarifications.md         # 澄清问答记录（PM）
├── 01-product/
│   ├── PRD.md                    # 产品需求文档：FR/NFR/流程/里程碑（PM）
│   ├── user-stories.md           # 用户故事 + Given/When/Then 验收标准（PM）
│   └── glossary.md               # 统一语言 / 术语表（PM）
├── 02-design/
│   ├── page-flow.md              # 页面清单、路由地图、核心流程（UX）
│   ├── ui-spec.md                # 逐页布局、组件、状态、交互规则（UX）
│   └── design-tokens.json        # 颜色/字体/间距/圆角等设计令牌（UX）
├── 03-architecture/
│   ├── ARCHITECTURE.md           # 技术选型、模块划分、分层规则、非功能设计（Architect）
│   ├── context-map.md            # 子域划分、限界上下文、上下文映射（Architect）
│   ├── domain-model.md           # 聚合/实体/值对象/领域事件/状态机/不变量（Architect）
│   ├── task-breakdown.md         # 垂直切片任务与依赖图（Architect）
│   ├── contracts/openapi.yaml    # 唯一接口契约（Architect）
│   └── ADR/ADR-XXXX-*.md         # 架构决策记录（Architect）
├── 04-database/
│   ├── schema.md                 # 表、字段、约束、索引、ER 图（DBA）
│   └── rollback/                 # 每个迁移的回滚说明（DBA）
├── 05-test/
│   ├── test-plan.md              # 测试范围、环境、策略（QA）
│   ├── test-cases.md             # 用例与验收标准追踪矩阵（QA）
│   ├── bug-list.md               # 缺陷单（QA）
│   └── qa-report.md              # 每轮结论与证据（QA）
├── 06-review/
│   └── review-report.md          # 代码审查记录与结论（Reviewer）
├── 07-delivery/
│   ├── deployment.md             # 部署说明（DevOps）
│   ├── runbook.md                # 启停、备份、排障手册（DevOps）
│   └── final-report.md           # 最终交付索引（Orchestrator）
├── task-board.md                 # 任务看板：状态、owner、依赖、bounces（Orchestrator）
└── handoffs/
    ├── index.md                  # 交接索引（Orchestrator）
    └── H-XXX-<slug>.md           # 单次交接卡（发起角色）
```

代码目录（G2 架构阶段定稿，以下为基线；完整目录树、DDD 包结构、测试目录见 `docs/03-architecture/ARCHITECTURE.md` §2.1–§2.4）：

```text
backend/     # Spring Boot：按限界上下文分包，每个上下文内 interfaces/application/domain/infrastructure
frontend/    # Vue 3 SPA：views/components/stores/router/api/styles/mocks
tests/       # QA 独立维护：api（REST Assured）/ e2e（Playwright）
scripts/     # 开发与运维脚本（scripts/ci 为 CI 脚本）
```

---

## 6. 工作流（总览，细则见 `workflow.md`）

```text
G0 立项      用户 + PM + Orchestrator      → project-brief.md
G1 需求      PM（UX/Architect 评审）        → PRD / user-stories / glossary
G2 架构设计  Architect + UX + DBA(旁听)     → 架构 / 领域模型 / OpenAPI / UI 规范 / 任务拆分
G3 数据模型  DBA（Architect 评审）          → schema.md + Flyway 脚本
G4 迭代开发  Backend / Frontend 并行         → 每任务：实现 → Reviewer → QA → done
G5 验收      QA 全量回归 + Reviewer/Architect 复核 → qa-report + 验收结论
G6 交付      DevOps + Orchestrator          → Compose / CI / README / final-report
```

- **G1、G2 的关键决策必须由用户确认**（范围、技术选型、演示重点）。
- **G3 可与 G4 的脚手架任务并行**，但涉及持久化的任务必须等对应表结构合并后再开工。
- **G4 的每个任务都走完整闭环**：`todo → in_progress → in_review → in_qa → done`；任一步不通过 → `bounced`（计数 +1）退回责任人。

---

## 7. 任务状态机与看板

| 状态 | 含义 | 进入条件 | 写者 |
|---|---|---|---|
| `todo` | 待开始 | 任务卡已建、输入齐备 | Orchestrator |
| `in_progress` | 开发中 | 已派发给唯一 owner | Orchestrator（依据 Handoff） |
| `in_review` | 审查中 | 开发提交 Handoff 含自测证据 | Orchestrator |
| `in_qa` | 测试中 | Reviewer 给出 APPROVE | Orchestrator |
| `bounced` | 被打回 | Reviewer/QA 提出 Blocker/Major | Orchestrator |
| `blocked` | 阻塞 | 缺输入/缺契约/环境故障，写明谁可解锁 | Orchestrator |
| `done` | 完成 | **QA 报告 PASS + 证据齐全** | Orchestrator |

看板每行至少包含：`T-xxx | 标题 | owner | 优先级 | 规模 | 依赖 | 状态 | bounces | 产物/证据链接`。

---

## 8. 交接协议（Handoff Contract）

- 每次交接生成 `docs/handoffs/H-XXX-<slug>.md`，编号连续，并登记到 `docs/handoffs/index.md`。
- 模板：`.agent/templates/handoff.md`。必填：From/To、任务 ID、状态、已完成内容、产物路径、必读文件、决策与假设、未决问题/风险、验收标准对照、验证命令与结果、下一步、可直接复制的下一位角色提示词。
- **没有 Handoff 就不算完成**；下游发现 Handoff 信息缺失，退回上游补齐，不得自行猜测。
- 下游不得修改上游产物；需要改时反向写 Handoff（例如 Backend → Architect 申请契约变更）。

---

## 9. 失败处理与升级机制

| 情形 | 处理 |
|---|---|
| 需求有歧义 | PM 汇总为最多 8 个关键问题，一次向用户澄清；可先按 `[假设]` 推进并显著标注 |
| 技术方案争议 | Architect 裁决并记 ADR；涉及产品取舍交 PM，再到用户 |
| 开发发现契约不可实现 | 写 Handoff 给 Architect；Architect 改契约并同时通知前后端，禁止自行"就地改字段" |
| 审查/测试不通过 | 写 Handoff 退回开发；bounces +1；3 次后 Orchestrator 升级用户 |
| 依赖阻塞 | 标 `blocked`，写明阻塞原因、解锁条件、责任角色；Orchestrator 调整顺序做无依赖任务 |
| 无法在本环境验证 | 明确写出"未验证项 + 原因 + 建议验证方式"，不得谎报通过 |

---

## 10. 如何调用角色

1. **主线程**始终加载 `.agent/README.md` + `.agent/workflow.md`，以 Orchestrator 身份工作。
2. 需要某个角色时，把对应 `.agent/roles/<role>.md` 作为该子 Agent 的系统提示词/首条指令，并只传入该任务需要的文件，不传无关上下文。
3. 每个子 Agent 的启动顺序：`.agent/README.md` → `.agent/workflow.md` → `.agent/roles/<self>.md` → 任务卡 / 上游 Handoff / 必读输入。
4. 推荐派发格式（Orchestrator 使用）：

```text
【角色】<role 文件名>
【任务卡】T-XXX（docs/task-board.md）
【本轮目标】<一句话>
【必读】<文件路径列表：任务卡、上游 Handoff、契约/规范>
【允许写入】<路径>
【交付】<产物路径 + Handoff 路径>
【验收】<可验证的完成条件 + 验证命令>
【禁止】<本轮明确不做的事>
```

5. 各工具（Claude Code / Codex / WorkBuddy 等）若支持子代理目录，可将 `.agent/roles/*.md` 复制或软链到对应目录；不复制时，直接粘贴角色文件内容亦可运行。

---

## 11. 参考来源（角色提示词的设计依据）

> 角色文件不是凭空写的，以下资料分别贡献了结构、职责划分与制衡机制：

1. **GitHub · AayushGour/news-bot `AGENTS.md`** — 主线程即 Orchestrator 不干活；PLAN/AGILE 两模式；看板单写者；`done` 只能来自 tester PASS；`bounces:3` 升级用户；短提示词优先。
   https://github.com/AayushGour/news-bot/blob/main/AGENTS.md
2. **GitHub · sayeed1999/aidlc-agent-crew `AGENTS.md`** — 文件所有权（Files and owners）；MUST/NEVER 清单；Handoff 交接；不替别人修问题。
   https://github.com/sayeed1999/aidlc-agent-crew/blob/main/AGENTS.md
3. **GitHub · VoltAgent/awesome-claude-code-subagents + Claude Code 官方文档（子代理）** — `name / description / tools / model` frontmatter；`description` 写"何时用我"；最小工具权限；正文即系统提示词；开发/审查分工。
   https://github.com/VoltAgent/awesome-claude-code-subagents
   https://code.claude.com/docs/zh-CN/sub-agents
4. **CSDN ·《多Agent协同实战：16个AI员工在飞书群自主开会与协作》(weixin_29031057)** — "岗位说明书"式提示词：角色定位、核心职责、协作接口、决策权限、汇报对象；意见不一致 3 轮升级给人。
   https://bbs.csdn.net/weixin_29031057/article/details/100857458
5. **CSDN ·《多Agent并行协作开发实战：从需求拆解到代码交付的完整流程》(weixin_29061041)** — 需求解析/架构设计/编码实现/测试验证/文档生成五类提示词；验收标准；提示词具体到字段；测试与编码使用独立上下文；发现缺陷可反馈。
   https://bbs.csdn.net/weixin_29061041/article/details/100857933
6. **CSDN ·《AI Agent 指令分层工程：System Prompt、AGENTS.md 与条件加载实战》(weixin_29056865)** — 角色提示词只放身份、不可违背的约束与基调，短提示词遵守率更高；总纲做索引；规则要可机械校验。
   https://blog.csdn.net/weixin_29056865/article/details/166535551
7. **CSDN ·《10人团队AI协作30天复盘：AGENTS.md配置+5分支Git+Agent角色矩阵》(weixin_29041443)** — `.agents/roles/*.md` 写法示例；角色矩阵 `allowed_paths`；开发不改测试、测试不改源码的路径隔离。
   https://blog.csdn.net/weixin_29041443/article/details/172588018
8. **GitHub · kinncj/Heimdall `AGENTS.md`** — 流水线阶段与质量门禁（DISCOVER → ARCHITECT → PLAN → IMPLEMENT → VALIDATE → DOCUMENT → FINAL GATE）。
   https://github.com/kinncj/Heimdall/blob/main/AGENTS.md
9. **GitHub · vimalrajv/engineering-team-agents** — 产品/UX/架构/审查/DevOps 的协作回路与文档化产出（需求、旅程图、ADR、审查报告、部署指南）。
   https://github.com/vimalrajv/engineering-team-agents
10. **CSDN ·《Java DDD 工程实战手册(SpringBoot)》(wbkang)** — 四层职责表、按聚合分包、domain 不依赖框架、`@Transactional` 只在应用服务、聚合内强一致/跨聚合事件、领域事件与建模速查表、提交前评审清单。
    https://blog.csdn.net/wbkang/article/details/172172744
11. **CSDN ·《领域驱动设计(DDD)在 Spring Boot 微服务中的实践指南》** — 限界上下文、上下文映射、聚合根/值对象/领域服务/仓储/领域事件在 Spring Boot 中的落地方式。
    https://devpress.csdn.net/v1/article/detail/162035815
12. **GitHub · agents.md** — AGENTS.md 作为"给 Agent 看的 README"的通用格式与就近优先原则。
    https://agents.md/
