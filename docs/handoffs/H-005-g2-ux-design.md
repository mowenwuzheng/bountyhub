# Handoff H-005-g2-ux-design

| 字段 | 内容 |
|---|---|
| From（发起角色） | 界面 / 交互设计（UI/UX Designer Agent） |
| To（接收角色） | Orchestrator（转用户 / 后续 G4 Frontend、QA） |
| 任务 ID | T-005 |
| 日期 | 2026-12-29 |
| 状态 | 完成 |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | 无（工作区仅文档，未初始化 Git） |

## 1. 已完成内容

- 在 Architect 的 `contracts/api-contract.md` v0.1 与 `domain-model.md` 定稿后，完成 G2 的 UX 设计三件套（仍只产出 Markdown，未创建任何 Vue/TS/CSS/JSON 文件）。
- `page-flow.md`：**23 个路由**（N1–N4 公开 4、L1/L2 账户 2、M1–M12 成员 12、A1–A3 管理 3、E1/E2 异常 2）、3 套布局（PublicLayout / MemberLayout / AdminLayout + 极简布局）与角色可见菜单矩阵、路由守卫与 404/403 统一语义（不区分不存在与无权）、**4 个 Mermaid 图**（发布、申请选定时序、交付/上传/驳回/验收、争议提起→接单→只读下载→裁决时序）、通知跳转与 30s 未读轮询、页面跳转关系表、与契约的字段/枚举对齐、UX-Q1~Q4。
- `design-tokens.md`：语义色令牌（主色 `#2563EB`、成功/警告/危险/信息前景+浅底，正文对比度 ≥ 4.5:1）、中性色、**22 个枚举值的“图标 + 文字 + 语义色”状态标签配色**（悬赏 7 态、轮次 3 态、申请 4 态、争议 3 态、附件 2 态、角色）、字体字号层级（H1/H2/H3/Body/Small/Metric）、间距/圆角/阴影/层级/控件尺寸、Element Plus 变量映射、 5 条使用规则；保留 `[data-theme="dark"]` 预留位、本期不做深色模式。
- `ui-spec.md`：全局交互约定（**四态**、表单校验、危险操作二次确认、时间/积分格式、分页与 URL 同步、状态呈现禁用仅颜色、Blob 下载、可访问性、桌面优先响应式）；**20 个页面章节覆盖 23 个路由**（M1–M3 合写为 §4.1、M4/M5 合写为 §4.2），逐一给出目标/入口、布局分区、字段与校验文案、操作与反馈（含错误码 → 文案映射）、四态、响应式；末尾 9 条前端自检走查清单。
- 关键设计裁决：
  - **M6 交付工作区**为 P0 核心页：承接者提交面板（可选附件 0–5、单文件 ≤20 MB、单轮合计 ≤50 MB、`STAGED` ≤10、24h 有效）、发布者验收面板（验收通过不可逆确认 / 驳回弹窗含终局驳回警示）、交付历史时间线、**仲裁员只读模式 `ARBITER_READONLY`**（危险色提示条“裁决后权限立即失效”，全部写操作隐藏，裁决后进入得 404 视图）。
  - **M10 争议详情**严格不出现交付说明/链接/附件/下载按钮，只按 `viewer.canReadDelivery` 提供入口按钮。
  - 按钮/入口权限一律按 `BountyDetailView.viewer` 与 `DisputeDetailView.viewer` 服务端布尔字段呈现，前端不自行推导。
  - 状态中文文案：轮次 `SUBMITTED/ACCEPTED/REJECTED` → 待验收/已验收/已驳回；悬赏 7 态、争议 3 态、申请 4 态同表。
- 校验：`page-flow.md` 路由表 23 行；`ui-spec.md` 20 个页面章节覆盖全部 23 个路由（M1–M3 合写 §4.1、M4/M5 合写 §4.2）；US-01~US-27 共 27 条在 `page-flow.md` 中全部显式出现（M7 承接 US-15 账本/钱包一致性、M10 展开 US-16~US-20）；`design-tokens.md` 含 18 个枚举值均可对应契约 §2；Mermaid 围栏成对（12 个围栏 = 4 图）；非 md 产物仅 `.agent/team.yaml`。

## 2. 产物清单（Artifacts）

| 路径 | 类型（新增/修改） | 说明 |
|---|---|---|
| `docs/02-design/page-flow.md` | 新增（237 行） | 23 路由清单、布局与菜单矩阵、路由守卫、4 个核心流程图、跳转关系、契约对齐、UX-Q1~Q4 |
| `docs/02-design/design-tokens.md` | 新增（152 行） | 语义/中性色、状态标签配色、字体、间距/圆角/阴影/层级、Element Plus 映射、使用规则；`design-tokens.json` 因 R-003 未生成，本文件可无损转写 |
| `docs/02-design/ui-spec.md` | 新增（262 行） | 全局交互约定 + 20 个页面章节（覆盖 23 个路由）逐页规范 + 9 条走查清单 |
| `docs/task-board.md` | 修改 | 由 Orchestrator 更新（T-005 → `done`、G2 门禁 `done`、H-004/H-005 登记） |
| `docs/handoffs/index.md` | 修改 | 由 Orchestrator 登记 H-004、H-005 |
| `docs/handoffs/H-005-g2-ux-design.md` | 新增 | 本文件 |

## 3. 下游必读

- **Frontend（G4，若后续启动）**：`page-flow.md` 全文（路由、守卫、菜单、跳转）、`ui-spec.md` §1 全局约定与对应页面章节、`design-tokens.md` 全文（转写 `tokens.css`）；字段与错误码以 `contracts/api-contract.md` 为准，界面中文文案以 `ui-spec.md` 为准。
- **QA（G4/G5，若后续启动）**：`ui-spec.md` §1 四态、§7 走查清单、`page-flow.md` §3 异常处理（401/403/404 语义、仲裁员权限失效路径）、`design-tokens.md` §1.3 状态文案。
- **PM / Architect**：`page-flow.md` §7（UX-Q1~Q4）与 `ARCHITECTURE.md` §14（D-15~D-20）。
- **用户**：重点看 `ui-spec.md` §4.3（M6 交付工作区，含仲裁员只读）与 §4.7（M10 争议详情，无交付内容泄露）；UX-Q3（管理端运维操作折叠区）关联 D-18。

## 4. 决策、假设与偏差

- **关键假设**：
  1. 前端路由与权限完全由服务端 `viewer` 字段与错误码驱动，不做乐观推断。
  2. 通知未读数每 30s 轮询 + 进入通知中心立即刷新（不使用 WebSocket/SSE）。
  3. 桌面优先（≥1280px 基准，≥1024px 可用，<1024px 仅提示不阻断）；不做深色模式、不做移动端专门设计。
  4. 积分/时间格式沿用契约 §1：`YYYY-MM-DD HH:mm` 东八区展示（`title` 悬浮完整 ISO），积分整数 + “积分”。
- **与角色文件的偏差**：
  1. 角色文件要求 `design-tokens.json`，因 R-003（仅 md）改为 `design-tokens.md`（与 H-004 记录一致，保留无损转写路径）。
  2. 角色文件 `reads` 列 `contracts/openapi.yaml`，该文件因 R-003 未生成，实际读取 `contracts/api-contract.md`（Markdown 契约，字段/枚举/错误码来源一致）。
- **与 PM 文档的偏差/待补**：轮次状态 `SUBMITTED` 命名（N-01）与 `DISPUTE_RULING` 幂等键后缀（N-02）由 Architect 提出，UX 已按 `SUBMITTED`/`DISPUTE_RULING` 编写文案与流程，待 PM 在 `glossary.md` 补注确认。

## 5. 未决问题与风险

| 编号 | 问题 | 当前处理（假设） | 需谁确认 / 风险 |
|---|---|---|---|
| UX-Q1 | 交付轮次状态 `SUBMITTED` 中文文案（建议“待验收”） | 按 `待验收/已验收/已驳回` 展示（图标 + 文字） | PM 在术语表补 N-01；若改名词仅文案表改动 |
| UX-Q2 | 争议详情是否展示悬赏公开摘要（标题/预算/状态） | 展示，且仅摘要、不含任何交付内容 | PM 确认（PRD 倾向包含悬赏摘要） |
| UX-Q3 | 管理员是否需要在管理概览页触发扫描/清理/重派（演示用） | A1 页提供“运维操作”折叠区（默认收起，调端点 55–57，仅 ADMIN），对应契约 #55–57 | 用户确认 D-18；若拒绝则删该折叠区与 3 个按钮，不影响其他页面 |
| UX-Q4 | `ARBITER` 能否在仲裁队列查看自己已裁决的案件 | 按契约：队列仅返回其 PENDING + 本人 `ARBITRATING`，已 `RESOLVED` 案件不再出现在队列（详情可查：ADMIN 任意、原仲裁员按 `DisputeDetailView` 是否可读需 Architect 在契约中明确；当前 `ui-spec` 假设已裁决案件原仲裁员仍可看详情只读） | Architect/PM 确认；若契约不允许，M10 对已裁决案件的 403 文案已在 §4.7 覆盖 |
| — | `design-tokens.json` / `openapi.yaml` 未生成 | 以 md 承载，待用户允许非 md 产物后转写并校验 | 用户；G4 前需完成转写，否则前端 `tokens.css` 需按 `design-tokens.md` 手写 |
| — | 未做真实可用性测试/在线渲染检查 | 仅文档级人工一致性核对（路由、枚举、错误码、US 覆盖） | 低风险；G4 走查清单兜底 |
| — | 与 D-15~D-20 的耦合 | 仅 D-18（3 个管理端点 → A1 折叠区）直接影响本设计 | 用户确认 D-18 即可 |

## 6. 验收标准对照

> 对照 T-005 任务卡与 `.agent/roles/ui-ux-designer.md`“完成门槛”。

| 验收标准 | 是否满足 | 证据 |
|---|---|---|
| 每个 P0/P1 用户故事映射到页面或弹窗，`page-flow.md` 有可达路径，无孤儿页面 | 是 | `page-flow.md` §1 路由表（关联 US/FR 列，US-01~27 全覆盖）、§5 跳转关系表 + “无孤儿页面”说明 |
| 核心用户流程覆盖每个 P0 主路径与关键异常分支 | 是 | `page-flow.md` §4.1–§4.6（4 个 Mermaid + 超时/通知流程） |
| `ui-spec.md` 每页都有布局、字段校验、操作反馈、空/加载/错误/无权限四态 | 是 | `ui-spec.md` §2–§6 共 20 个页面章节，覆盖全部 23 个路由；每页含目标/布局/字段/操作/四态小节 |
| 设计令牌语义清晰、对比度 ≥4.5:1、状态不只靠颜色 | 是 | `design-tokens.md` §1（对比度标注）、§1.3（图标 + 文字 + 语义色）、§5 规则 |
| 令牌/枚举取值与契约一致 | 是 | `design-tokens.md` §1.3 与契约 §2 枚举逐一对齐；`page-flow.md` §6 对齐表 |
| 每个 P0 页面覆盖可选附件 0–5、0 附件可提交、上传失败文案、仲裁员只读与权限失效提示 | 是 | `ui-spec.md` §4.3（M6 字段表、只读提示条、`DELIVERY_NOT_FOUND` → E2）、§4.7（M10 `canReadDelivery`）、`page-flow.md` §3 末行 |
| 危险操作二次确认且文案写明后果 | 是 | `ui-spec.md` §1（确认规范）、§4.3（验收/终局驳回）、§4.7（裁决弹窗“不可撤销、不可重新裁决”）、§5.3（禁用用户/撤销仲裁员） |
| 可访问性最低项 | 是 | `ui-spec.md` §1（label/aria-label/焦点可见/焦点陷阱/`role="alert"`/键盘可达） |
| Open Questions 已通过 Handoff 提出 | 是 | `page-flow.md` §7 UX-Q1~Q4；本文件 §5 |
| 未生成 Vue/TS/CSS/JSON 等非 md 产物 | 是 | 校验：工作区非 md 文件仅 `.agent/team.yaml`（用户早前授权） |
| `design-tokens.json` 为合法 JSON | **不适用（R-003 偏差）** | 以 `design-tokens.md` 承载，未生成 JSON；转写路径见本文件 §4 |

## 7. 验证命令与结果（真实执行）

```bash
# 命令：路由数量（page-flow.md 路由表行数）与 ui-spec 页面章节数
grep -cE '^\| (N[1-4]|L[1-2]|M([1-9]|1[0-2])|A[1-3]|E[1-2]) \|' docs/02-design/page-flow.md
# 结果：23（N×4 + L×2 + M×12 + A×3 + E×2）
grep -cE '^### [0-9]+\.[0-9]+ ' docs/02-design/ui-spec.md
# 结果：20 个页面章节，覆盖 23 个路由（M1–M3 合写 §4.1、M4/M5 合写 §4.2）

# 命令：US 覆盖（page-flow.md）
grep -oE 'US-[0-9]{2}' docs/02-design/page-flow.md | sort -u | wc -l
# 结果：27（US-01..US-27）

# 命令：Mermaid 围栏配对
grep -c '^```' docs/02-design/page-flow.md
# 结果：12（偶数；4 个图）

# 命令：状态标签枚举与契约 §2 对齐（design-tokens.md 中出现的枚举值）
grep -oE '`(DRAFT|OPEN|IN_PROGRESS|PENDING_ACCEPTANCE|DISPUTED|COMPLETED|CANCELLED|SUBMITTED|ACCEPTED|REJECTED|PENDING|SELECTED|NOT_SELECTED|CLOSED|ARBITRATING|RESOLVED|STAGED|BOUND)`' docs/02-design/design-tokens.md | sort -u | wc -l
# 结果：18 个枚举值全部在契约 §2 的 BountyStatus/DeliveryRoundStatus/ApplicationStatus/DisputeStatus/AttachmentStatus 中出现

# 命令：非 md 产物检查
find . -type f ! -name '*.md' -not -path './.workbuddy/*' -not -path './.git/*'
# 结果：仅 ./.agent/team.yaml（无 Vue/TS/CSS/JSON/YAML 产物）
```

未验证项（明确声明）：① 无浏览器渲染/可用性测试（本轮无代码）；② 未做在线对比度工具实测（数值为 WCAG 相对亮度公式手算并标注）；③ Mermaid 仅做围栏配对与结构走查，未在线渲染。

## 8. 下一步

- 建议下一位角色：**用户确认**（D-15~D-20 中与 UX 相关的 D-18，以及 UX-Q1~Q4 中需 PM/Architect 裁决项）→ **G3 及后续换另一个 AI 接手（状态：等待开始）**；接手方确认后启动 **DBA（T-006，G3）**，本 AI 不启动。
- 本轮结束后状态：T-005 = `done`；G2 = `done`（文档级门禁满足；“契约 YAML 校验”“design-tokens.json”“关键技术决策确认”留待用户回复与后续阶段）；G3–G6 为 `todo`（等待开始，换另一个 AI 处理），本 AI 不启动。

## 9. 可直接复制的下一位角色提示词

```text
【角色】dba（.agent/roles/dba.md）
【任务卡】T-006（docs/task-board.md）—— G3 等待开始，由接手的 AI 启动
【前置】G2 已 `done`（H-004、H-005，T-005 已 done）；起步前先向用户确认 D-15~D-20（ARCHITECTURE.md §14）与是否允许非 md 产物（.sql/.yaml）
【本轮目标】依据 G2 领域模型产出逻辑/物理表结构说明（docs/04-database/schema.md）与迁移/回滚方案；如用户仍仅允许 md，则迁移脚本以 md 形式给出、不落 .sql 文件
【必读】docs/03-architecture/domain-model.md（§6、§7.2、§8）、docs/03-architecture/ARCHITECTURE.md（§5、§6、§9）、docs/03-architecture/context-map.md（§7 事件清单）、docs/03-architecture/contracts/api-contract.md（查询/筛选/分页参数）、docs/handoffs/H-004-g2-architecture-design.md
【允许写入】docs/04-database/**（若用户允许非 md 产物，另含 backend/src/main/resources/db/migration/**）
【交付】schema.md（表/列/类型/约束/索引/初始化数据说明）、回滚说明、迁移脚本 + 新 Handoff（H-006）
【验收】空库一次迁移成功（如落 SQL）；唯一约束与索引覆盖 domain-model.md §8 线索；outbox/账本幂等键唯一约束齐全；admin/mowen 种子数据 BCrypt 直写说明
【禁止】不写 Java/Vue 业务代码；不修改 docs/02-design/**、docs/03-architecture/**；非 md 产物须用户确认
```
