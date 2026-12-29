# Handoff H-004-g2-architecture-design

| 字段 | 内容 |
|---|---|
| From（发起角色） | 架构师（Architect Agent） |
| To（接收角色） | Orchestrator（转用户 / 后续 G3 DBA、G4 Backend/Frontend/QA） |
| 任务 ID | T-004 |
| 日期 | 2026-12-29 |
| 状态 | 完成 |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | 无（工作区仅文档，未初始化 Git） |

## 1. 已完成内容

- 按"先边界 → 再模型 → 再技术方案/ADR → 再契约 → 再任务拆分"的顺序完成 G2 架构设计（仍只产出 Markdown，未创建任何代码/SQL/YAML/配置文件）。
- 划分 **7 个限界上下文 + 1 个只读装配模块 `reporting`**，给出子域分类、上下文映射图、关系类型与集成方式、编译期依赖 DAG、跨 BC 同步用例清单、10 类领域事件、BC ↔ 统一语言映射。
- 完成战术设计：各 BC 聚合（`User`、`Bounty`、`Application`、`Category`、`DeliveryRound`、`DeliveryAttachment`、`Dispute`、`PointsAccount`、`ReputationProfile`、`Notification`）、值对象、领域服务/策略、行为方法、状态机（Mermaid）、不变量（对应 FR）、仓储接口、并发/幂等策略、逻辑表清单（17+1 张，供 DBA 参考）。
- 明确关键架构决策并记 **10 篇 ADR**：模块化单体（不引入 Redis/MQ/微服务）、MyBatis-Plus + 纯 POJO 领域、ID 与存储 key、Spring Security + JWT（每请求查库）、统一响应/错误码、受控跨 BC 本地事务 + Outbox 最终一致、CAS + 乐观锁 + 业务幂等键、附件私有卷 + 流式鉴权下载、可注入时钟与管理员手动触发端点、时间/数值表示。
- 产出 **57 个端点**的 Markdown 接口契约（成功/失败结构、49 条业务错误码、10 个枚举字典、公共 DTO、逐接口请求/响应/错误/幂等、附件专项规则、US↔端点追踪矩阵）。
- 产出任务拆分建议：6 个使能任务 + 12 个后端切片 + 8 个前端切片 + 5 个 QA/交付任务，含依赖图、迭代划分与验证命令；声明 G3 及之后不在本轮执行。
- 校验：FR-01~33 在设计文档中均有落点；27 条 US 均在契约追踪矩阵与任务拆分的关联列中出现；契约端点编号与 §5 清单一致（57 条）；未生成任何非 Markdown 文件。

## 2. 产物清单（Artifacts）

| 路径 | 类型（新增/修改） | 说明 |
|---|---|---|
| `docs/03-architecture/context-map.md` | 新增 | 子域、7 BC、映射图、依赖 DAG、同步调用清单、事件清单、向 PM 的 3 条反馈（N-01~N-03） |
| `docs/03-architecture/domain-model.md` | 新增 | 各 BC 聚合/值对象/领域服务/状态机/不变量/仓储；跨 BC 编排顺序；幂等键总表；逻辑表清单 |
| `docs/03-architecture/ARCHITECTURE.md` | 新增 | 技术栈、拓扑、包结构、分层规则与 ArchUnit 规则、事务/Outbox、定时任务/时钟、认证授权、附件存储、接口约定、前端约定、可观测性与配置、NFR 对照、环境基线、风险与待确认决策 |
| `docs/03-architecture/contracts/api-contract.md` | 新增 | 接口契约 v0.1（57 端点 / 49 错误码 / 枚举 / DTO / 追踪矩阵）；`openapi.yaml` 因 R-003 暂未生成 |
| `docs/03-architecture/task-breakdown.md` | 新增 | 任务拆分建议（ID、owner、依赖、规模、FR/AC、端点、验收标准、验证命令、迭代） |
| `docs/03-architecture/ADR/ADR-0001…ADR-0010-*.md` | 新增（10 个） | 架构决策记录 |
| `docs/02-design/page-flow.md`、`ui-spec.md`、`design-tokens.md` | 新增（UX，见 H-005） | 页面/交互规范（本任务评审引用，不属 T-004 所有权） |
| `docs/task-board.md` | 修改 | 由 Orchestrator 更新（T-004/T-005 → `done`，G2 门禁 `done`，G3 起 `todo`（等待开始，换另一个 AI 处理）） |

## 3. 下游必读

- **用户 / Orchestrator**：`ARCHITECTURE.md` §14（需拍板的 D-15~D-20）、`context-map.md` §10（需 PM 确认的 N-01~N-03）、`task-breakdown.md` §7（迭代建议）。
- **DBA（G3，若后续启动）**：`domain-model.md` §6/§7.2/§8（账本结构、幂等键、逻辑表与索引线索）、`ARCHITECTURE.md` §5/§6/§9（outbox 字段、时钟约束、错误码语义）。
- **Backend（G4，若后续启动）**：`ARCHITECTURE.md` §3–§10、`domain-model.md` 全文、`contracts/api-contract.md` §1–§7、相关 ADR。
- **Frontend（G4，若后续启动）**：`contracts/api-contract.md` §1–§8、`ARCHITECTURE.md` §10、`docs/02-design/*`。
- **QA（G4/G5，若后续启动）**：`contracts/api-contract.md` §3 错误码 + §8 追踪矩阵、`ARCHITECTURE.md` §14 风险、`docs/02-design/ui-spec.md` 四态与走查清单。

## 4. 决策、假设与偏差

- **关键决策**：见 ADR-0001~0010 与 `ARCHITECTURE.md` §14（D-15~D-20）。
- **实现期命名补充**：交付轮次状态新增 `SUBMITTED`（待验收），语义即 PRD 的"当前提交"；已在契约 §2 与 `ui-spec.md` 文案映射（待验收/已验收/已驳回）。
- **流水粒度裁决**：账本流水按"每账户一条"记录，仲裁/结算各产生发布者侧与承接者侧两条，幂等键加 `:assignee`/`:publisher` 后缀、`action_key` 关联同一动作（对应 N-02）。
- **契约级裁决**（对齐 AC "以契约为准"）：引用非法附件 404 `ATTACHMENT_NOT_FOUND`（数量超限 400 `TOO_MANY_ATTACHMENTS`）；交付历史/附件下载对非授权者统一 404，争议详情对非授权已登录用户 403；管理员禁用自己 409；登录口令错 401、禁用 403；大厅接口传 `status=DRAFT` 返回 400 `VALIDATION_FAILED`（契约 §6.3 #19）。
- **假设**：`[假设]` 暂无新增产品假设；技术假设 3 条——① 课程/演示环境为单实例部署（不加分布式锁）；② 演示/测试可通过 `app.clock.override-now` + 管理端触发复现超时；③ 契约转 OpenAPI YAML 的动作延后到用户允许非 md 产物时（G3/G4 入场前置）。
- **与契约/规范的偏差**：
  1. 角色文件要求"一个事务只修改一个聚合根"，本设计在 6 类强一致用例中**受控跨聚合/跨 BC 同事务**（ADR-0006 阐述理由与边界），其余走 Outbox；属有意偏差，需用户确认 D-15。
  2. 角色文件要求 `design-tokens.json` 与 `contracts/openapi.yaml`，因 R-003（仅 md）改为 `design-tokens.md` 与 Markdown 契约，保留无损转写路径。
  3. 新增 3 个管理端运维触发端点与时钟覆盖配置（ADR-0009），PRD 未列，属支撑 AC-13-05 与演示可复现的架构补充，需用户确认 D-18。

## 5. 未决问题与风险

| 问题/风险 | 影响 | 建议处理 | 需要谁决定 |
|---|---|---|---|
| D-15 模块化单体 + 受控跨 BC 本地事务 + Outbox（不引 MQ/Redis） | 决定后续全部实现与答辩口径 | 建议接受；若拒绝需重写 ADR-0001/0006 与任务拆分 | 用户 |
| D-16 MyBatis-Plus + 手写 PO/Converter | 影响后端数据访问代码量与分层纯度 | 建议接受（与 DDD 纯 POJO 目标一致） | 用户 |
| D-17 Spring Security + JWT（仅 userId、24h、每请求查库、无刷新/登出接口） | 影响认证实现与安全断言 | 建议接受 | 用户 |
| D-18 新增 `app.clock.override-now` 与 3 个管理端触发端点（演示/测试用，默认关闭时钟覆盖） | 补 AC-13-05 可测性；新增端点写入契约 | 建议接受；如不接受，超时演示改为种子数据 + 等待 | 用户 |
| D-19 统一响应包装 + 字符串业务码 | 影响前端拦截器与 QA 断言写法 | 建议接受（契约已按此定义） | 用户 |
| D-20 账本流水每账户一条（后缀幂等键） | 需 PM 术语表补一句说明，避免与 AC-15-05 "最多一条"字面冲突 | 建议接受；请 PM 在 `glossary.md` §4 补注 | 用户 / PM |
| N-01 `SUBMITTED` 轮次状态命名 | 术语表未收录 | PM 在 `glossary.md` §3 增补 | PM |
| N-02 `DISPUTE_RULING` 幂等键后缀 | 文档示例与实现细微差异 | PM 补注或确认按本设计 | PM |
| N-03 撤销仲裁员"在办案件"判定标准 | 已按 `status=ARBITRATING AND arbiter_id=?` 设计 | 知悉即可 | PM |
| OpenAPI YAML 未生成 | 无法用 lint 校验；后续有漂移风险 | 在允许非 md 后第一时间由本文件转写并 lint；G4 前冻结 | 用户 / Architect |
| G3 及之后换另一个 AI 处理，等待开始 | 表结构、迁移、代码、测试、部署均未开始 | 看板 G3–G6 置 `todo`（等待开始），由接手的新 AI 启动；本 AI 不启动 | 用户 / 接手的新 AI |

## 6. 验收标准对照

> 对照 T-004 任务卡（`docs/task-board.md`）与 `.agent/roles/architect.md` 完成门槛。

| 验收标准 | 是否满足 | 证据 |
|---|---|---|
| 上下文映射、聚合边界、状态机、不变量、跨聚合一致性方案清晰 | 是 | `context-map.md` §1–§9；`domain-model.md` §1–§7（10 个聚合、4 个 Mermaid 状态机） |
| 技术选型与关键决策已记 ADR | 是 | `ADR/ADR-0001`~`ADR-0010`（10 篇，含备选对比/后果/验证） |
| 契约定义全部端点、错误码、分页、鉴权、幂等；可校验 | **部分**（Markdown 完整；YAML 未生成，受 R-003 限制） | `contracts/api-contract.md` §1–§9（57 端点、49 错误码、10 枚举）；转写 YAML 待用户确认 |
| 每条 Must US 可追踪到 BC→聚合→用例→端点→页面→任务 | 是 | 契约 §8（US-01~27 → 端点）；`page-flow.md` §1（US→页面）；`task-breakdown.md` §4–§5（US→任务）；`context-map.md` §9 + `domain-model.md` |
| 任务拆分覆盖全部 Must 范围，有依赖/owner/验收/验证命令，无大爆炸 | 是 | `task-breakdown.md` §3–§7（31 张卡；最大 L；§8 自检） |
| 关键选型列入待确认清单 | 是 | `ARCHITECTURE.md` §14 D-15~D-20；本 Handoff §5 |
| 未生成代码/非 md 产物 | 是 | 校验：工作区非 md 文件仅 `.agent/team.yaml`（用户早前授权） |

## 7. 验证命令与结果（真实执行）

```bash
# 命令：列出 G2 文档 / 检查非 md 产物
find docs/02-design docs/03-architecture -type f | sort
find . -type f ! -name '*.md' -not -path './.workbuddy/*' -not -path './.git/*'

# 结果（节选）：
# 18 个文档文件：docs/02-design/3 个（design-tokens.md、page-flow.md、ui-spec.md）；
# docs/03-architecture/15 个（ARCHITECTURE.md、context-map.md、domain-model.md、task-breakdown.md、
#   contracts/api-contract.md、ADR/ADR-0001..0010 共 10 个）
# 非 md 文件仅：./.agent/team.yaml（无代码/SQL/YAML 契约/配置）

# 命令：契约端点与错误码统计
grep -cE '^\| [0-9]+ \| (GET|POST|PUT|DELETE) \|' docs/03-architecture/contracts/api-contract.md
# 结果：57
grep -cE '^\| (400|401|403|404|409|413|415|500) \| `' docs/03-architecture/contracts/api-contract.md
# 结果：49

# 命令：追踪矩阵 US 覆盖
grep -oE 'US-[0-9]{2}' docs/03-architecture/contracts/api-contract.md | sort -u | tr '\n' ' '
# 结果：US-01 US-02 ... US-27（27 个，无遗漏）
grep -oE 'US-[0-9]{2}' docs/03-architecture/task-breakdown.md | sort -u | tr '\n' ' '
# 结果：US-01..US-27（27 个，无遗漏）

# 命令：FR 在 G2 文档中的落点检查（对 FR-01..FR-33 逐个检索 docs/02-design 与 docs/03-architecture）
for i in $(seq -w 1 33); do n=$(grep -rl "FR-$i" docs/02-design docs/03-architecture | wc -l); [ "$n" -eq 0 ] && echo "MISSING FR-$i"; done
# 结果：（无输出）全部 FR-01..FR-33 均有落点

# 命令：Mermaid 代码块围栏配对
for f in docs/02-design/page-flow.md docs/03-architecture/context-map.md docs/03-architecture/domain-model.md docs/03-architecture/task-breakdown.md; do echo -n "$f fences: "; grep -c '^```' $f; done
# 结果：page-flow 12、context-map 4、domain-model 8、task-breakdown 2（均为偶数，配对闭合）

# 命令：文档规模
wc -l docs/03-architecture/*.md docs/03-architecture/ADR/*.md docs/03-architecture/contracts/*.md docs/02-design/*.md
# 结果：约 2,481 行（ARCHITECTURE 274 / context-map 188 / domain-model 411 / task-breakdown 141 /
#   api-contract 455 / ADR 合计 ~362 / 02-design 651）
```

未验证项（明确声明）：① 契约未经 OpenAPI lint（YAML 未生成）；② 设计未经代码编译/ArchUnit 实跑（本轮无代码）；③ Mermaid 仅做人工结构检查与围栏配对，未做在线渲染。

## 8. 下一步

- 建议下一位角色：**用户确认**（D-15~D-20 与 N-01~N-03）→ **G3 及后续换另一个 AI 接手（状态：等待开始）**；接手方确认决策后启动 **DBA（T-006，G3）**，本 AI 不启动。
- 本轮结束后状态：G2 = `done`（文档级门禁满足，其中"契约 YAML 校验"与"关键技术决策确认"两项留待用户回复）；G3–G6 为 `todo`（等待开始，由接手的新 AI 启动）。

## 9. 可直接复制的下一位角色提示词

```text
【角色】dba（.agent/roles/dba.md）
【任务卡】T-006（docs/task-board.md）—— G3 等待开始，由接手的 AI 启动
【本轮目标】依据 G2 领域模型产出逻辑/物理表结构说明（schema.md）与 Flyway 迁移方案（如用户允许非 md 产物）
【必读】docs/03-architecture/domain-model.md（§6、§7.2、§8）、docs/03-architecture/ARCHITECTURE.md（§5、§6、§9）、docs/03-architecture/context-map.md（§7 事件清单）、docs/03-architecture/contracts/api-contract.md（查询/筛选/分页参数）、docs/handoffs/H-004-g2-architecture-design.md
【允许写入】docs/04-database/**、backend/src/main/resources/db/migration/**（需用户允许非 md 产物）
【交付】docs/04-database/schema.md、回滚说明、迁移脚本 + 新 Handoff
【验收】空库迁移一次成功；唯一约束与索引覆盖 domain-model.md §8 线索；outbox/账本幂等键唯一约束齐全
【前置】先向用户确认 D-15~D-20（ARCHITECTURE.md §14）与是否允许非 md 产物
【禁止】不生成 Java/Vue 业务代码；不修改 docs/02-design/**、docs/03-architecture/**
```
