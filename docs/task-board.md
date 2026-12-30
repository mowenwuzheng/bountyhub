# 任务看板（Task Board）

> 唯一进度事实源（Orchestrator 维护）。状态：`todo / in_progress / in_review / in_qa / bounced / blocked / done`。
> 最后更新：2026-12-30 · 当前阶段：**G1 `done`；G2 `done`（仅 md 文档，待用户确认 D-15~D-20）；G3 `done`（2026-12-30 由接手的 AI 完成，PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7) → `673938f`）；G4 `in_progress`（T-161 切片 1 已合并 PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`，切片 2/3 与业务切片待做）；G5–G6 `todo`。待用户裁决 1 项：SCA 版本基线（R-016 / H-007 §5）。本次验收收尾由 `WD-4` 补全（合并 PR #8、分支清理与文档回填）。**

## 1. 当前阶段与门禁

| 门禁 | 内容 | 状态 | 说明 |
|---|---|---|---|
| G0 | 立项与范围 | `done` | 用户选定 BountyHub；`project-brief.md` 完成（v0.3） |
| G1 | 需求 | `done` | 用户 2026-12-29 确认 Q1–Q11（R-005）；PRD / 用户故事 / 术语表 / 澄清记录 / 角色中文称呼表定稿为 v0.3（`approved`），交接见 H-003 |
| G2 | 架构与设计 | `done` | 2026-12-29 完成（仅 md）：Architect 产 `docs/03-architecture/**`（H-004）、UX 产 `docs/02-design/**`（H-005）；契约 YAML / `design-tokens.json` 因 R-003 未生成，保留无损转写路径；D-15~D-20 与 UX-Q1~Q4 待用户/PM/Architect 确认 |
| G3 | 数据模型 | `done` | 2026-12-30 由接手的 AI 完成：`docs/03-architecture/schema.md` 表设计定稿 + 四服务 Flyway 迁移（XZ-3，PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7) → `673938f`）；交接 H-006 |
| G4 | 迭代开发 | `in_progress` | 2026-12-30 启动（接手的 AI）：T-161 切片 1（多模块骨架 + `bh-common` + `bh-iam`）已合并（XZ-4，PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`）；切片 2/3（其余 3 服务、网关、Nacos/Redis/RabbitMQ/Sentinel）与业务切片待做 |
| G5 | 验收 | `todo`（等待开始） | 换另一个 AI 处理，等待开始；依赖 G4 |
| G6 | 交付 | `todo`（等待开始） | 换另一个 AI 处理，等待开始；依赖 G5 |

## 2. Inbox（新需求 / 变更请求）

| 编号 | 内容 | 来源 | 状态 |
|---|---|---|---|
| R-001 | 初始需求（Vue + Spring Boot + DDD 中型项目） | 用户 | 已分诊 → 立项 |
| R-002 | 选定方案一 BountyHub | 用户 | 已分诊 → G0/G1 |
| R-003 | 本轮仅生成 Markdown 文档，不实际生成代码 | 用户 | 已生效：范围收敛为 `.agent/**` + `docs/**` |
| R-004 | 交付提交必须能真实上传文件；提交内容仅提交方与接收方可下载查看 | 用户（2026-12-29） | 已完成（v0.2，H-002） |
| R-005 | G1 澄清答复与调整：Q1 演示积分/预留充值、Q2 单人承接（团队亦然）、Q4–Q6 确认、Q7 管理员 `admin`/`mowen`、Q8 中文角色称呼、Q9 接单仲裁员只读下载结案失效、Q10 附件 0–5 可选、Q11 确认 | 用户（2026-12-29） | 已完成 → PM 更新 G1 文档至 v0.3（H-003），G1 关闭 |
| R-006 | 用户指令：完成 G2；**G3 及后续（表结构、代码、测试、部署）换另一个 AI 处理，状态改为“等待开始”**（用户 2026-12-29 澄清：不是“不由 AI 处理”，而是换一个 AI） | 用户（2026-12-29） | 已生效：G2 已收口（H-004、H-005）；G3–G6 为 `todo`（等待开始），由接手的新 AI 启动 |
| R-008 | 用户指令：**在用户确认本次任务分支结束/验收通过之前，不提交、不推送、不开 PR、不触发 CI**；并把该规则写入开发流程与分支命名文档 | 用户（2026-12-30） | 已写入 `development-process.md` §5.2.2 / §7.1 与 `分支命名.md` §1.6 / §2，随 XZ-2 分支在用户验收后统一提交 |
| R-015 | G3 与 G4 首切片验收：G3（T-006）用户 2026-12-30 验收通过 → PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7) 合并 `673938f`；T-161 切片 1（XZ-4）用户按「后端能启动的话验收当前分支」验收通过（`/actuator/health` 200 UP）→ PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) 合并 `afb9303` | 用户（2026-12-30） | 已完成；验收收尾（合并、分支清理与文档回填）由 `WD-4` 补全 |
| R-016 | 待用户裁决（实现期分歧，H-007 §5）：冻结基线 §1.2 的 Spring Cloud Alibaba 版本 `2026.0.0.0` 在仓库中不存在，T-161 切片 1 实际使用最新配套版 `2025.1.0.0`（parent = SC 2026.0.x 线） | 接手的 AI 记录（2026-12-30） | **待用户裁决**：A）修订 `ARCHITECTURE.md` §1.2 为 `2025.1.0.0`（§0 A 级变更：ADR + 版本升 v2.4）；B）维持 `2026.0.0.0`，待该版本发布后升级 |
| R-014 | 用户指令（2026-12-30）：① 生成 change 包后先输出 change 包内容、停止操作，等用户「执行」/「执行 change 包」/「批准」等答复后再按包执行；② 前端使用 Vue + JavaScript 编写，不用 TypeScript；③ 前端组件 `<script>` 部分使用 `<script setup>` 语法糖 | 用户（2026-12-30） | 已落地：`development-process.md` §3.1.2 批准闸门/v1.12、变更包模板批准记录、`fenzhi/changes/README.md`、`workflow.md`、`done-gate.md`；前端 JS 化：`ARCHITECTURE.md` v2.3、§8.3/§9/§10、`task-breakdown.md`、`api-contract.md`、`ui-spec.md`、`project-brief.md`、`.agent/*`、`ci.yml` 移除 type-check；已提交 PR [#6](https://github.com/mowenwuzheng/bountyhub/pull/6)（`WD-3`） |
| R-013 | 用户要求检查开发流程文档：是否有"开始生成代码前必须先创建 change 包、每完成一部分就勾选一部分"的机制 | 用户（2026-12-30） | 原文档有任务卡/DoR/PR 自查/Done 门禁/分支记录，但无"变更包"机制；已新增 `development-process.md` §3.1、模板 `.agent/templates/change-package.md`、目录 `fenzhi/changes/`、工作流/任务卡/Handoff/Done 清单同步、v1.11；随 PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5) 提交 |
| R-012 | 用户指令（2026-12-30）：后端改用微服务——网关作为后端唯一入口、加 Redis 减少并发压力、加流量熔断与降级保障高并发；用户选定：4 业务服务 + 网关、每服务独立库 + RabbitMQ + Outbox、Nacos + Sentinel、本次只出架构文档 + ADR | 用户（2026-12-30） | 已落地：`ARCHITECTURE.md` v2.0（微服务基线重新冻结）、新增 `ADR-0012`（取代 ADR-0001，修订 0004/0006/0009）、`context-map.md`/`domain-model.md`/`task-breakdown.md`/`api-contract.md`（429/503 错误码）/`development-process.md` v1.8/评审清单 §H/PRD v0.4 同步；未改任何代码；随 PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5) 提交 |
| R-011 | 用户指令（2026-12-30）：冻结当前检索得到的 DDD 架构基线，公开资料中不同流派/差异不作为修改依据；除后续"重构代码"任务外不允许修改架构，统一以当前为准 | 用户（2026-12-30） | 已落地：`ARCHITECTURE.md` 升 v1.0 并新增 §0 冻结声明（含 §2 目录结构、§4.1 DIP R8）；新增 `ADR-0011`；`development-process.md` §4.0/§12.6/v1.7；DDD 评审清单与 `.agent/README.md` 同步；本地未提交 |
| R-010 | 用户指令（2026-12-30）：修改 CI 流水线——单测（保证修改前基础功能无影响的基线回归 + 新功能/修改功能的增量测试）→ 端到端测试；CI 前判断依赖是否新增/变化，未变直接拉缓存、变化重新下载全部依赖；单元测试拆成 6 份并行执行并合并为一份报告；本次使用 `XG` 分支 | 用户（2026-12-30） | 已落地：PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5)（`XG-1`）；`.github/workflows/ci.yml`、`scripts/ci/*`、分支前缀与文档 |
| R-009 | 用户指令（2026-12-30）：① 每个新分支及其过程/内容统一放到根目录 `fenzhi/` 下（如 `fenzhi/ui-prototype`、`fenzhi/XZ`、`fenzhi/XF`），**后续若出现 `fenzhi/` 下没有的其他需求分支目录，自行在 `fenzhi/` 下新建即可**；② 检索 CSDN/GitHub 等 UI 组件库、布局、配色与 GitHub AI 绘图/建页工具；③ 为页面增加动态可视化/动画（冒泡、从下往上渐显等，优先现有组件），HTML 能做就先做，不能做的写文档说明组件/效果映射 | 用户（2026-12-30） | 已完成：（1）目录归位 `fenzhi/` 并写入规则 §1.7；（2）调研见 `fenzhi/XZ/动画与UI调研.md`；（3）动效已随 PR [#4](https://github.com/mowenwuzheng/bountyhub/pull/4) 合并（`d0301ea`） |
| R-007 | 用户指令：新建文件夹存放 HTML 原型；先检索 CSDN/GitHub 等公开的 UI 组件库、页面排列、配色与 AI 绘图/建站工具；为项目**每个页面**各出 2 份不同版式的 HTML 供挑选；**后续收窄：先做导航直达的初始功能页面，再要求把剩余页面两版补全** | 用户（2026-12-30） | 初始 20 页已合并（PR #3 → `5780f5d`）；M5 / M6 / M10 的 A/B 两版、终选版、交互与动效已随 `XZ-2` 合并（PR [#4](https://github.com/mowenwuzheng/bountyhub/pull/4) → `d0301ea`，用户验收通过），原型位于 `fenzhi/ui-prototype/` |

## 3. 任务表

| 任务 ID | 标题 | Owner | 优先级 | 规模 | 依赖 | 状态 | bounces | 产物 / 证据 |
|---|---|---|---|---|---|---|---|---|
| T-001 | 多 Agent 协作体系与选题建议（`.agent/**`、`topic-proposals.md`） | Orchestrator + 各角色 | P0 | M | 无 | `done` | 0 | `.agent/README.md`、`.agent/workflow.md`、10 个角色文件、3 个模板、2 个检查清单、`team.yaml`；`docs/00-inbox/topic-proposals.md` |
| T-002 | 立项简报 + G1 需求文档（PRD / 用户故事 / 术语表 / 澄清记录 / 角色中文称呼），含 R-004 与 R-005 修订 | Product Manager | P0 | L | T-001 | `done` | 0 | v0.3（`approved`）：`project-brief.md`、`clarifications.md`（Q1–Q11 全部关闭）、`role-names-zh.md`、`PRD.md`（33 FR / 29 Must / 2 Should / 2 Could）、`user-stories.md`（27 US / 134 AC）、`glossary.md`；交接 H-001（v0.1 历史）、H-002（v0.2）、H-003（v0.3 定稿） |
| T-003 | 用户确认 G1（Q1–Q11 逐条答复） | 用户 | P0 | S | T-002 | `done` | 0 | 用户 2026-12-29 答复；记录于 `clarifications.md`、`raw-requirement.md` R-005、H-003 |
| T-004 | G2 架构与领域设计（上下文、领域模型、ADR、接口契约、任务拆分；含附件存储端口与访问控制设计，含仲裁员只读下载权限、0–5 可选附件与预留充值扩展位） | Architect | P0 | L | T-003 | `done` | 0 | `context-map.md`、`domain-model.md`、`ARCHITECTURE.md`、`contracts/api-contract.md`（57 端点/49 错误码/10 枚举）、`task-breakdown.md`、`ADR/ADR-0001~0010`；交接 H-004 |
| T-005 | G2 页面流程与 UI 规范（含可选附件上传/暂存/下载、0 附件提交、仲裁员只读视图与权限失效提示、四态） | UI/UX Designer | P1 | M | T-003 | `done` | 0 | `docs/02-design/page-flow.md`（23 路由/4 流程图/UX-Q1~Q4）、`design-tokens.md`、`ui-spec.md`（20 页面章节覆盖 23 路由 + 走查清单）；交接 H-005 |
| T-006 | G3 表结构与迁移方案（`schema.md` 表设计定稿 + 四服务 Flyway 迁移脚本与幂等种子） | DBA | P1 | M | T-004 | `done` | 0 | 2026-12-30 由接手的 AI 完成：`docs/03-architecture/schema.md`、`docs/handoffs/H-006-g3-schema.md`、变更包 `fenzhi/changes/T-006-g3-db-schema.md`；PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7) → `673938f` |
| T-161 | G4 后端多模块骨架与网关（切片 1/3 已完成：聚合 POM + `bh-common` 共享内核 + `bh-iam` 最小可启动服务 + ArchUnit R1/R2/R3/R5/R7；切片 2/3 待做） | Backend（接手的 AI） | P1 | L | T-006 | `in_progress` | 0 | 切片 1：PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`；变更包 `fenzhi/changes/T-161-01-backend-skeleton.md`（用户批准「执行」）、`docs/handoffs/H-007-g4-backend-skeleton.md`；CI 实测整轮约 3 分 20 秒（deps 48s、static 14s、unit 1–6 各 11–14s、unit-report 10s）；切片 2 = 其余 3 服务镜像化，切片 3 = 网关 + Nacos/Sentinel/Redis/RabbitMQ |
| T-007 | 拼音分支命名规范落地：`WD-1` 分支 + `docs/分支命名.md`（规则/编号水位/登记表/问题记录）+ CI 分支名校验 + 流程文档 §5.2 修订 | Orchestrator | P1 | S | T-001 | `done` | 0 | `docs/分支命名.md`；`docs/04-process/development-process.md` v1.2 §5.2/§5.2.1；`scripts/ci/review.mjs` 分支名校验；PR 见握手后回填 |
| T-008 | UI 原型页面（`fenzhi/ui-prototype/`：23 个路由 × 2 版式静态 HTML 全量 + 终选混搭版 `final/` + 总览 + 调研说明；检索 UI 组件库/配色/AI 工具；交互与动效接通） | UI/UX Designer | P1 | L | T-005 | `done` | 0 | 初始 20 页已 Squash 合并为 `5780f5d`（PR [#3](https://github.com/mowenwuzheng/bountyhub/pull/3)）；`XZ-2` 完成 M5/M6/M10 的 A/B 两版、终选版、`app.js` 交互、`motion.css/js` 动效、目录迁至 `fenzhi/ui-prototype/`（用户已验收，PR [#4](https://github.com/mowenwuzheng/bountyhub/pull/4)）；共 23 页 + 23 终选页 |
| T-013 | 文档修订：变更包批准闸门（输出 change 包后停止等用户"执行/批准"再执行）+ 前端改为 Vue 3 + JavaScript（不使用 TypeScript、`<script setup>` 语法糖） | Orchestrator | P1 | S | T-001 | `done` | 0 | PR [#6](https://github.com/mowenwuzheng/bountyhub/pull/6)（`WD-3`）；`development-process.md` v1.12、变更包模板、`ARCHITECTURE.md` v2.3、`.agent/*`、`ci.yml` 等；见 `fenzhi/WD/WD-3.md` |
| T-012 | 流程文档：新增「变更包（Change Package）」强制机制（代码生成前建包、逐项勾选留证据、PR/Handoff 引用、Done 门禁） | Orchestrator | P1 | S | T-001 | `done` | 0 | `development-process.md` §3/§3.1/v1.11、`.agent/templates/change-package.md`、`fenzhi/changes/README.md`、`workflow.md`、任务卡/Handoff/Done 清单；用户 2026-12-30 验收通过，PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5) |
| T-011 | 微服务架构修订（ADR-0012）：4 业务服务 + 网关、每服务独立库 + Outbox/RabbitMQ、Redis、Nacos + Sentinel 熔断降级；同步 ARCHITECTURE v2.2、context-map/domain-model/task-breakdown/api-contract、CI 与流程文档 | Architect | P1 | L | T-004 | `done` | 0 | 产物 `docs/03-architecture/ARCHITECTURE.md` v2.2、`ADR/ADR-0011`、`ADR/ADR-0012`、关联文档；用户 2026-12-30 选型并验收通过，PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5) |
| T-010 | CI 流水线改造（单测基线回归 + 增量测试、6 分片与报告合并、依赖哈希缓存/变更全量重装、单测通过后 E2E；新增 XG 前缀校验） | DevOps Engineer | P1 | M | T-007 | `done` | 0 | PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5)（`XG-1`）；产物 `.github/workflows/ci.yml`、`scripts/ci/plan-ci.mjs`、`run-unit-shard.mjs`、`merge-unit-reports.mjs`、`run-e2e.mjs`、`fenzhi/XG/XG-1.md`；临时工程验证 6 分片→合并 14 tests 通过、E2E 通过 |
| T-009 | 流程文档修订：新增「用户验收确认前不提交/不推送/不开 PR/不触发 CI」闸门（`development-process.md` §5.2.2、§7.1、v1.3；`分支命名.md` §1.6、§2；本看板 R-008 / T-009） | Orchestrator | P1 | S | T-001 | `done` | 0 | 规则已落地；改动并入 `XZ-2` 分支 PR [#4](https://github.com/mowenwuzheng/bountyhub/pull/4)（原 `WD-2` 未单独提 PR） |

> 代码实现类任务（后端骨架、前端骨架、Compose、业务切片）本轮不创建；由接手 G4 的新 AI 在确认设计后建卡。
> T-004/T-005 只产出 Markdown 文档；R-003 明确 OpenAPI YAML / `design-tokens.json` 等非 md 产物不在本轮范围，已以 Markdown 承载并保留无损转写路径。
> 开发流程规定（工程规范：分支/提交/PR 评审/编码/测试/CI/缺陷/发布/变更，G3–G6 接手方必读）：`docs/04-process/development-process.md`（v1.4，2026-12-30）。
> 分支过程与产物目录：`fenzhi/`（过程记录 `fenzhi/<前缀>/<分支名>.md`；当前原型 `fenzhi/ui-prototype/`）。
> 分支命名与登记（**2026-12-30 起改用拼音前缀+序号**：新增 `XZ-1`、修复 `XF-1`、文档 `WD-1`…；每次开分支与解决问题后必须更新）：`docs/分支命名.md`。
> 仓库与自动门禁：`https://github.com/mowenwuzheng/bountyhub`（public）。`main` 受 Rulesets `protect-main` 保护：必须经 PR 合并、必需检查 `ci-required` 通过（strict）、仅允许 Squash、禁止直接 push；流水线 `.github/workflows/ci.yml` 含 `review` / `docs` / `backend` / `frontend` / `ci-required`，本地等价命令与规则见开发流程规定 §10.4。

## 4. 阻塞项

| 阻塞任务 | 原因 | 解锁条件 | 责任角色 |
|---|---|---|---|
| T-161 切片 2/3（含网关） | 待用户继续派发；切片 1 已合并 | 用户确认继续 G4（切片 2：其余 3 服务镜像化；切片 3：网关 + Nacos/Sentinel/Redis/RabbitMQ） | 用户 → 接手的 AI |
| （待裁决）R-016 SCA 版本基线 | 基线写的 `2026.0.0.0` 不存在，实际用 `2025.1.0.0` | 用户裁决：修订基线（A 级变更）或确认现状（H-007 §5） | 用户 / Architect |
| （已解除）T-004、T-005 | G1 文档待确认 | 已确认：用户 2026-12-29 答复 Q1–Q11，G1 `done`；T-004/T-005 已于 2026-12-29 完成 | 用户 / Orchestrator |
| （已解除）T-006 依赖 T-004 | T-004 未完成 | T-004 已完成（H-004） | Architect |

> 当前状态：G3 已交付合并（PR #7）；G4 进行中，T-161 切片 1 已合并（PR #8），后续由接手的 AI 继续切片 2/3 与业务切片；`WD-4` 完成本次验收收尾回填。待用户裁决：SCA 版本基线（R-016）。

## 5. 用户决策记录（全部已关闭）

| 编号 | 决策点 | 最终口径（写入 v0.3） | 状态 |
|---|---|---|---|
| D-01 | 虚拟积分、不接真实资金/充值/提现 | 本期演示性虚拟积分；账本预留后续充值扩展位，本期不实现 | **已确认**（Q1，含补充） |
| D-02 | 单人承接、无团队/子任务 | 每个悬赏始终一名承接者；团队也只能由单人个人账号承接 | **已确认**（Q2，含补充） |
| D-03 | 交付构成 | 交付说明必填（10–1000 字）+ 交付附件 **0–5 个可选**（真实上传，`STAGED`→`BOUND`）+ 交付链接可选 | **已确认**（Q3 / R-004 + Q10 调整） |
| D-04 | 时间口径：招募截止 1h–14d、交付截止 ≤30d、验收期 7 天、驳回后修改窗口 = max(交付截止, 驳回+72h) | 采用 | **已确认**（Q4） |
| D-05 | 修改轮次上限默认 2（0–3）；终局驳回自动转仲裁 | 采用 | **已确认**（Q4） |
| D-06 | 仲裁员由管理员任命；管理员默认无裁决权；一案一仲裁员、比例裁决 0–100% | 采用 | **已确认**（Q5） |
| D-07 | 平台不抽成；仲裁按比例分账、余款退发布者 | 采用 | **已确认**（Q5） |
| D-08 | 排行榜为 Should；管理概览为 Should；收藏/举报为 Could（本轮不实现） | 采用 | **已确认**（Q6） |
| D-09 | 交付内容可见性 | 发布者与承接者可查看/下载；公开详情仅显示轮次数与最近提交时间；无公开链接 | **已确认**（R-004） |
| D-10 | 争议中交付附件的访问 | 仅该案已接单仲裁员在争议 `ARBITRATING` 期间可只读查看交付历史并下载 `BOUND` 附件，`RESOLVED` 后失效；未接单仲裁员、结案后仲裁员、ADMIN 不可 | **已确认**（Q9，采用备选） |
| D-11 | 上传限额与格式白名单 | 附件 0–5 个可选；单文件 20 MB；单轮合计 50 MB；`STAGED` ≤ 10 个；扩展名白名单 + 魔数校验；链接可选 | **已确认**（Q10，含调整） |
| D-12 | 附件生命周期与存储 | `STAGED` 24h 过期清理；`BOUND` 不可变且终态保留；本地私有卷 + 后端流式鉴权下载；不做公开分享/在线预览/断点续传/对象存储/病毒查杀 | **已确认**（Q11） |
| D-13 | 管理员种子账号 | 用户名 `admin`、初始口令 `mowen`（仅本地/演示环境；BCrypt 写入，正式环境须改）；其余 3 个演示账号统一演示口令 | **已确认**（Q7） |
| D-14 | 中文角色称呼 | 采用 `docs/00-inbox/role-names-zh.md`（平台角色、业务身份、10 个 AI Agent 角色） | **已确认**（Q8） |

## 6. 交接索引（摘要，详见 `docs/handoffs/index.md`）

| Handoff | 任务 | From → To | 状态 |
|---|---|---|---|
| H-001 | T-002 | Product Manager → Orchestrator（转用户） | 已完成（v0.1 初稿历史快照） |
| H-002 | T-002（R-004 修订） | Product Manager → Orchestrator（转用户） | 已完成（v0.2 交付附件修订） |
| H-003 | T-002 / T-003（R-005 定稿） | Product Manager → Orchestrator（转用户） | 已完成（v0.3 G1 定稿与确认记录；G1 关闭） |
| H-004 | T-004（G2 架构与领域设计） | Architect → Orchestrator（转用户 / 后续 G3 DBA、G4 Backend/Frontend/QA） | 已完成（`docs/03-architecture/**`；D-15~D-20 待用户确认） |
| H-005 | T-005（G2 页面流程与 UI 规范） | UI/UX Designer → Orchestrator（转用户 / 后续 G4 Frontend、QA） | 已完成（`docs/02-design/**`；UX-Q1~Q4 待确认） |
| H-006 | T-006 | 接手 G3 的 DBA → Orchestrator / G4 Backend | 已完成（`schema.md` + 四服务 Flyway 迁移；PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7) → `673938f`） |
| H-007 | T-161（切片 1/3） | 接手 G4 的 Backend → Orchestrator / 后续切片与 DevOps | 已完成（多模块骨架 + `bh-common` + `bh-iam`；PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`；遗留 SCA 版本分歧待用户裁决） |
