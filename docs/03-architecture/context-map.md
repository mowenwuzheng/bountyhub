# 上下文映射（Context Map）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | v0.1（G2，架构师 Agent） |
| 日期 | 2026-12-29 |
| 任务 | T-004 |
| 输入 | `docs/01-product/PRD.md` v0.3、`user-stories.md` v0.3、`glossary.md` v0.3、`docs/00-inbox/role-names-zh.md`、`docs/handoffs/H-003-g1-confirmation-and-v0-3.md` |
| 关联 | `domain-model.md`、`ARCHITECTURE.md`（v1.0 冻结基线）、`contracts/api-contract.md`、`ADR/ADR-0001…0011` |
| 约束 | 本轮只产出 Markdown（R-003，用户 2026-12-29 重申）；**G3 及之后（表结构、Flyway、代码）不在本轮范围** |

## 1. 子域划分

| 子域 | 类型 | 说明 |
|---|---|---|
| 悬赏履约（发布 → 申请 → 选定 → 交付 → 验收/驳回） | **核心域** | 平台存在的理由；规则最密（状态机、时间窗口、轮次与驳回、附件 0–5 可选） |
| 积分托管与结算（冻结 / 退款 / 结算 / 仲裁分账） | **核心域** | 预算可信是平台立身之本；不变量最强（守恒、幂等、不为负） |
| 争议仲裁（提起 / 举证 / 接单 / 裁决） | **核心域** | 僵局唯一出口；权限判定细（接单仲裁员只读、结案失效） |
| 信誉（变动规则、主页统计、排行榜） | 支撑子域 | 规则表驱动、只加不减的读多写少能力；排行榜为 Should |
| 身份与访问（注册登录、资料、角色、后台用户管理） | 支撑子域 | 行业成熟模式，但本项目需承载"禁用即失效、管理员无裁决权"等规则 |
| 通知 | 通用子域 | 事件驱动、模板简单；失败不阻断主业务 |
| 跨上下文只读装配（大厅/详情补充字段、个人主页、排行榜、管理概览） | 非 BC（只读模块 `reporting`） | 无聚合、无写模型、无自有数据表；只调用各 BC 的 `api` 查询接口 |

## 2. 限界上下文清单

> 共 **7 个限界上下文** + 1 个只读装配模块。代码分包前缀 `com.bountyhub.<bc>`，每个 BC 内固定 `interfaces / application / domain / infrastructure` 四层。
>
> **微服务归属（ADR-0012 / `ARCHITECTURE.md` v2.0）**：7 个 BC 分属 4 个服务——`bh-iam`=`iam`；`bh-bounty`=`bounty`；`bh-trade`=`delivery`+`dispute`；`bh-support`=`ledger`+`reputation`+`notice`；`bh-gateway` 为唯一入口；原 `reporting` 只读装配取消（只读视图下沉到各拥有服务，见 `ARCHITECTURE.md` §1.1）。

| # | 上下文（包名） | 职责（一句话） | 拥有的聚合根 | 统一语言关键词 | **不负责** |
|---|---|---|---|---|---|
| 1 | `iam` 身份与访问 | 账号、认证、JWT、资料、角色与用户管理 | `User`、`SkillTagCatalog`（只读预置） | 用户名/昵称/邮箱/密码/角色/被禁用 | 不做积分、信誉（只在资料接口装配展示）、不做分类、不做仲裁员在办案件判断（改用端口） |
| 2 | `bounty` 悬赏与招募 | 悬赏草稿、发布、取消、大厅查询、申请、选定承接者、分类维护 | `Bounty`、`Application`、`Category` | 草稿/招募中/进行中/待验收/争议中/已完成/已取消、预算、最低信誉、修改轮次上限、招募截止、交付截止、本轮交付截止 | 不做交付内容与附件（在 `delivery`）；不做争议内部流转（在 `dispute`）；**不直接改账本余额**（调用 `ledger.api`） |
| 3 | `delivery` 交付与验收 | 交付轮次、交付附件（暂存/绑定/清理）、提交、验收/驳回、交付历史与下载授权 | `DeliveryRound`、`DeliveryAttachment` | 交付说明、交付附件、待绑定/已绑定、交付轮次、验收通过、驳回、终局驳回、验收期限 | 不做悬赏状态机（请求 `bounty.api` 迁移）；不做分账计算（调用 `ledger.api`）；不做争议创建（调用 `dispute.api`） |
| 4 | `dispute` 争议仲裁 | 争议创建、陈述举证、接单与回避、裁决 | `Dispute`（含内部实体 `Statement`） | 争议、来源、原告/被告、陈述、待仲裁/仲裁中/已裁决、接单、回避、分账比例、裁决理由 | 不做悬赏终态与账本（调用 `bounty.api` + `ledger.api`）；不做信誉计算（发事件） |
| 5 | `ledger` 积分账本 | 积分账户、各类入账、流水查询、账本守恒 | `PointsAccount`（流水 `LedgerEntry` 为只增记录） | 可用/冻结/总积分、托管冻结、托管退款、结算、仲裁结算、幂等键、流水 | 不做业务判断（不看悬赏状态）；只认"命令 + 幂等键"；预留 `RECHARGE` 扩展位但本期不实现 |
| 6 | `reputation` 信誉 | 信誉记录与分值、履约完成计数、排行榜数据 | `ReputationProfile`（信誉记录 `ReputationRecord` 只增） | 信誉分、信誉记录、承接完成数、发布完成数、加分/扣分/下限 0 | 不参与任何结算/权限判断（信誉仅在申请资格时由 `bounty` 读取） |
| 7 | `notice` 站内通知 | 业务事件 → 站内通知、未读数、标记已读 | `Notification` | 通知、类型、跳转链接、已读/未读、未读数 | 不做邮件/短信；通知失败不影响主业务 |
| — | `reporting` 只读装配（2026-12-30 取消） | 原：跨 BC 组装公开读模型；现：只读视图下沉到拥有主数据的服务（大厅/详情/工作台→`bh-bounty`/`bh-trade`，个人主页→`bh-iam`+`bh-support`，排行榜→`bh-support`，管理概览→`bh-iam` 聚合） | 无 | — | 无写操作、无自有表；不实现业务规则 |

## 3. 上下文映射图

```mermaid
flowchart TB
    subgraph CORE[核心域]
        BOUNTY[bounty<br/>悬赏与招募]
        DELIVERY[delivery<br/>交付与验收]
        DISPUTE[dispute<br/>争议仲裁]
        LEDGER[ledger<br/>积分账本]
    end
    subgraph SUPPORT[支撑/通用子域]
        IAM[iam<br/>身份与访问]
        REP[reputation<br/>信誉]
        NOTICE[notice<br/>站内通知]
    end
    REPORT[reporting<br/>只读装配（非 BC）]
    SCHED[scheduling<br/>定时任务触发]

    DELIVERY -- "OHS 同步：迁移悬赏状态 / 读取快照" --> BOUNTY
    DELIVERY -- "OHS 同步：终局驳回创建争议；查询仲裁员只读权限" --> DISPUTE
    DELIVERY -- "OHS 同步：结算 / 退款 / 分账" --> LEDGER
    DELIVERY -. "PL 事件：交付提交/验收/驳回" .-> OUTBOX[(outbox_events)]
    DISPUTE -- "OHS 同步：悬赏终态" --> BOUNTY
    DISPUTE -- "OHS 同步：仲裁分账" --> LEDGER
    DISPUTE -- "ACL 查询：当事人昵称" --> IAM
    DISPUTE -. "PL 事件：争议创建/陈述/接单/裁决" .-> OUTBOX
    BOUNTY -- "OHS 同步：冻结 / 退款" --> LEDGER
    BOUNTY -. "PL 事件：申请/选定/取消" .-> OUTBOX
    BOUNTY -. "DIP 端口：撤销仲裁员前查在办案件" .-> DISPUTE
    IAM -- "OHS 同步：注册赠予 1000 / 初始化信誉 100" --> LEDGER
    IAM -- "OHS 同步：初始化信誉档案" --> REP
    OUTBOX -. -> NOTICE
    OUTBOX -. -> REP
    REPORT -- "查询 api" --> BOUNTY
    REPORT -- "查询 api" --> IAM
    REPORT -- "查询 api" --> REP
    REPORT -- "查询 api" --> DISPUTE
    REPORT -- "查询 api" --> LEDGER
    SCHED -- "调用应用用例" --> BOUNTY
    SCHED -- "调用应用用例" --> DELIVERY
```

图例：实线 = 同步（同事务）调用，仅允许调用目标 BC 的 `application.api` 公开接口；虚线 = 事务提交后经 Outbox 的最终一致事件；`DIP 端口` = 调用方定义接口、被调用方实现（编译期无反向依赖）。

## 4. 关系类型与集成方式

| 上游（提供方） | 下游（消费方） | 关系类型 | 集成方式 | 是否同事务 | 用户可感知延迟 / 失败补偿 |
|---|---|---|---|---|---|
| `ledger` | `bounty` | 客户-供应商（OHS） | `PointsLedgerApi.freeze / refund` | 是（本地事务） | 无延迟；余额不足立即报错、悬赏保持 `DRAFT` |
| `ledger` | `delivery` | 客户-供应商（OHS） | `PointsLedgerApi.settle / applyRuling` | 是 | 无延迟；失败整单回滚 |
| `ledger` | `dispute` | 客户-供应商（OHS） | `PointsLedgerApi.applyRuling` | 是 | 同上 |
| `bounty` | `delivery` | 客户-供应商（OHS） | `BountyStateApi.markSubmitted / acceptDelivery / rejectDelivery / getSnapshot` | 是 | 无延迟；状态冲突返回 409 |
| `bounty` | `dispute` | 客户-供应商（OHS） | `BountyStateApi.getSnapshot / completeByRuling / cancelByRuling` | 是 | 同上 |
| `dispute` | `delivery` | 客户-供应商（OHS，只读查询） | `DisputeAccessApi.openFromFinalRejection / getArbiterAccess / existsArbitratingCaseOf` | 是 | 无延迟 |
| `iam` | `ledger`、`reputation` | 客户-供应商（OHS） | 注册用例内：`PointsLedgerApi.grantInitial`、`ReputationApi.initializeProfile` | 是 | 注册失败整体回滚，不留半初始化账号 |
| `iam` | 所有 BC | 共享查询（ACL 防腐） | 各 BC 只读调用 `iam.api.UserQueryApi` 取昵称（**不取邮箱**） | 否（只读） | 最终一致；昵称变更最多 1 次读延迟 |
| `dispute` | `iam` | **跨服务内部接口**（原 DIP 端口 `ActiveArbiterCasePort` 已在 ADR-0012 取消） | `bh-iam` 撤销仲裁员时同步调用 `bh-trade` 内部接口查在办 `ARBITRATING` 争议（Feign + Sentinel 熔断/超时 → 保守拒绝 503） | 否（跨服务无本地事务） | 无延迟；服务不可用则拒绝撤销 |
| `bounty` / `delivery` / `dispute` | `notice`、`reputation` | 发布语言（PL，事件） | 写 `outbox_events` → 轮询分发 → 进程内 `OutboxEventHandler` | **否**（事务后最终一致） | 目标 ≤ 5 秒（轮询 1 秒、重试退避）；失败重试，幂等键防重复 |
| `iam` / `bounty` / `dispute` / `reputation` / `ledger` | `reporting` | 只读装配（消费者） | 仅调用各 BC `application.api` 查询接口 | 否（只读） | 无写副作用 |
| `bounty` / `delivery` | `scheduling` | 调用者（调度触发） | 调用公开应用用例（带条件更新，幂等） | 每次调用一个独立事务 | 到点后 ≤ 1 个扫描周期（默认 30s，PRD 允许 ≤ 1 分钟） |

**禁止事项**：任何 BC 不得引用另一个 BC 的 `domain`、`infrastructure`（PO / Mapper / Repository 实现）或数据库表；禁止跨 BC 公有方法直接传对方的领域对象，跨 BC 只传 `application.api.dto` 中的原始类型/记录；不新增 `reporting` 之外的跨 BC 读取路径。

**微服务边界（ADR-0012）**：BC 关系若跨服务，只能经对方 `/internal/**` 内部接口（Feign + Sentinel 熔断降级）或 RabbitMQ 事件；禁止跨库查询；DIP 端口只在同一服务内有效；`bh-trade` 内的 `delivery`/`dispute` 与 `bh-support` 内的 `ledger`/`reputation`/`notice` 才允许同库本地事务协作。

**DIP 端口登记（`ARCHITECTURE.md` §4.1 / R8）**：当某条必须存在的依赖与 R4 冲突（成环、或领域层需技术能力）时，**[必须]** 用接口做依赖反转——由消费方定义 `application.port` 接口、提供方在 `infrastructure.acl` 实现，并在本节上表新增/更新 `DIP 端口` 行（写明定义方端口、实现方、是否同事务）；**未在本节登记的跨 BC 端口实现一律不允许存在**。

## 5. 依赖有向图（编译期）

```text
shared（技术共享内核：web/error/auth/event/time，无业务规则）
  ▲
  ├── ledger      （无 BC 依赖）
  ├── reputation  （无 BC 依赖；仅消费事件 + 查询自身）
  ├── notice      （无 BC 依赖；仅消费事件）
  ├── iam         ──▶ ledger（注册赠予）、reputation（初始化信誉档案）【跨服务：bh-iam → bh-support /internal】
  │                ──▶ dispute 在办案件校验【跨服务：bh-iam → bh-trade /internal，Sentinel 降级】
  ├── bounty  ──▶ ledger（冻结/退款）【跨服务：bh-bounty → bh-support /internal】
  ├── dispute ──▶ bounty, ledger, iam(api)【dispute 与 delivery 同属 bh-trade；对 bounty/ledger 为跨服务内部接口】
  ├── delivery ─▶ bounty, dispute, ledger【delivery 与 dispute 同服务同库；对 bounty/ledger 为跨服务内部接口】
  └── reporting（已取消，只读视图下沉到各服务）
scheduling ──▶ 各服务自身任务（bh-bounty 悬赏扫描、bh-trade 附件清理、各服务 Outbox 分发）
```

> 微服务化后（ADR-0012）服务内没有编译期依赖的 BC 之间（`delivery`↔`dispute`、`ledger`↔`reputation`↔`notice`）保留原 BC 隔离与本地事务规则；跨服务依赖一律改为 `/internal/**` + 幂等/事件，不再使用 `application.api` 直接引用。

校验规则（G4 落地为 ArchUnit 测试，见 `ARCHITECTURE.md` §4）：同服务内 BC 包之间除 `application.api` 外**零引用**；跨服务只经内部接口/事件（R9）；上表是唯一允许的依赖方向，不允许出现反向或成环引用。

## 6. 跨 BC 同步调用清单（同事务，仅限同服务内）

> 微服务化后（ADR-0012）本清单仅在**同一服务内**成立（`bh-bounty` 的 bounty；`bh-trade` 的 delivery+dispute；`bh-support` 的 ledger+reputation+notice）；跨服务流程改用同步内部接口 + Outbox/RabbitMQ 最终一致，步骤与幂等键见 `ARCHITECTURE.md` §5.4。

| 用例 | 发起 BC | 同步调用链（同一本地事务） | 失败语义 |
|---|---|---|---|
| 注册账号 | `iam` | 创建 `User` → `ledger.api.grantInitial`（1000，`INITIAL_GRANT:{userId}`）→ `reputation.api.initializeProfile`（100） | 任一步失败整体回滚，不产生半初始化账号 |
| 发布悬赏 | `bounty` | `Bounty.publish` → `ledger.api.freeze` | 余额不足：无状态变化，`LEDGER_INSUFFICIENT_POINTS` |
| 取消悬赏（手动/招募到期） | `bounty` | `Bounty.cancel` → `ledger.api.refund` | 退款幂等，失败回滚 |
| 逾期未交付取消 | `bounty` | `Bounty.cancelOverdue` → `ledger.api.refund` | 同上；事件驱动信誉 −10 |
| 提交交付 | `delivery` | 校验附件 → `bounty.api.markSubmitted` → 写轮次 → 附件 `STAGED→BOUND` | 任一失败整体回滚，无部分绑定 |
| 验收通过（人工/自动） | `delivery` | `bounty.api.acceptDelivery` → 轮次 `ACCEPTED` → `ledger.api.settle` | 状态冲突 409，无第二次结算 |
| 驳回（可重提） | `delivery` | `bounty.api.rejectDelivery`（返回去重回 `IN_PROGRESS`）→ 轮次 `REJECTED` | 同上 |
| 驳回（终局） | `delivery` | `bounty.api.rejectDelivery`（返回终局）→ 轮次 `REJECTED` → `dispute.api.openFromFinalRejection` | 争议唯一约束兜底 |
| 承接者提起仲裁 | `dispute` | `bounty.api.enterDispute`（`PENDING_ACCEPTANCE→DISPUTED`）→ 创建 `Dispute` | 重复提起被唯一约束/条件更新拒绝 |
| 仲裁裁决 | `dispute` | `Dispute.rule` → `bounty.api.applyRuling`（终态）→ `ledger.api.applyRuling` | 一次性，重复裁决 409 |
| 撤销仲裁员 | `iam` | `User.revokeArbiter` → `ActiveArbiterCasePort.hasArbitratingCase`（由 `dispute` 实现） | 有在办案件：`ARBITER_HAS_ACTIVE_DISPUTE` |

## 7. 领域事件清单（Outbox，事务后最终一致）

| 事件 `event_type` | 发布方 | 触发时机 | 消费方 | 用途 |
|---|---|---|---|---|
| `ApplicationSubmitted` | `bounty` | 申请创建成功 | `notice` | 通知发布者"收到新申请" |
| `AssigneeSelected` | `bounty` | 选定承接者成功 | `notice` | 通知入选者与落选者 |
| `BountyCancelled` | `bounty` | 手动取消 / 招募到期 / 逾期取消（`reason` 区分） | `notice`、`reputation` | 通知；`OVERDUE` 时承接者信誉 −10 |
| `DeliverySubmitted` | `delivery` | 交付提交成功 | `notice` | 通知发布者"收到交付提交" |
| `DeliveryAccepted` | `delivery` | 人工验收通过 / 自动验收通过（`acceptanceType` 区分） | `notice`、`reputation` | 通知；信誉 +10/+1 与完成数 +1 |
| `DeliveryRejected` | `delivery` | 驳回（`finalRejection` 区分） | `notice` | 通知承接者"交付被驳回" |
| `DisputeOpened` | `dispute` | 承接者提起 / 终局驳回自动创建 | `notice` | 通知对方当事人（终局驳回通知双方） |
| `DisputeStatementAdded` | `dispute` | 追加陈述成功 | `notice` | 通知对方 + 已接单仲裁员 |
| `DisputeClaimed` | `dispute` | 仲裁员接单成功 | `notice` | 通知原告、被告 |
| `DisputeResolved` | `dispute` | 裁决成功 | `notice`、`reputation` | 通知双方；按 `ratio` 计算信誉变动与完成数 |

事件负载只含 ID、枚举、数值与时间（不含邮箱、附件内容、存储路径）；版本以 `event_type` 区分，负载变更走契约变更流程。幂等键与事件处理详见 `domain-model.md` §7。

## 8. 共享内核边界（`shared` → `bh-common` 模块）

只放**技术性、无业务规则**的通用构件，且不反向依赖任何 BC；微服务化后打包为 `backend/bh-common`（包名仍 `com.bountyhub.shared`），新增 `shared.redis`（缓存/锁/幂等）与 `shared.sentinel`（限流降级统一包装）：

- `shared.web`：统一响应 `ApiResponse`、分页结构 `PageResponse`、`GlobalExceptionHandler`、`TraceIdFilter`、`ErrorResponse`。
- `shared.error`：`ErrorCode` 接口、`BizException`、HTTP 状态映射。
- `shared.auth`：`SecurityConfig`、`JwtService`、`TokenAuthenticationFilter`、`CurrentUser`（当前登录主体）。
- `shared.event`：`DomainEvent` 标记、`OutboxWriter`（写 outbox）、`OutboxDispatcher`（轮询分发）、`OutboxEventHandler` 接口（由 BC 实现）。
- `shared.time`：`Clock` Bean、`AppProperties`（配置绑定）、`IdGenerator`（如有需要）。

**不得放入 `shared`**：悬赏状态枚举、积分/信誉规则、附件校验规则、权限判定规则（这些属于各自 BC 的领域层）。

## 9. 关键术语映射（BC ↔ 统一语言）

| 统一语言（glossary） | 所属 BC | 代码标识（规划） |
|---|---|---|
| 成员 / 仲裁员 / 管理员 / 被禁用用户 | `iam` | `RoleCode.MEMBER/ARBITER/ADMIN`、`UserStatus.ACTIVE/DISABLED` |
| 悬赏、悬赏草稿、悬赏状态 | `bounty` | `Bounty`、`BountyStatus.{DRAFT,OPEN,IN_PROGRESS,PENDING_ACCEPTANCE,DISPUTED,COMPLETED,CANCELLED}` |
| 申请 / 待处理 / 入选 / 落选 / 已关闭 | `bounty` | `Application`、`ApplicationStatus.{PENDING,SELECTED,NOT_SELECTED,CLOSED}` |
| 交付轮次、交付说明、交付链接、驳回理由 | `delivery` | `DeliveryRound`、`DeliveryRoundStatus.{SUBMITTED,ACCEPTED,REJECTED}`（G2 新增轮次状态命名，见 §10） |
| 交付附件、待绑定 / 已绑定 / 已删除 / 已过期 | `delivery` | `DeliveryAttachment`、`AttachmentStatus.{STAGED,BOUND,DELETED,EXPIRED}` |
| 争议、争议来源、争议状态、陈述、裁决比例 | `dispute` | `Dispute`、`DisputeSource.{ASSIGNEE_APPEAL,FINAL_REJECTION}`、`DisputeStatus.{PENDING,ARBITRATING,RESOLVED}`、`Statement`、`RulingRatio` |
| 积分账户、流水、各类流水类型、幂等键 | `ledger` | `PointsAccount`、`LedgerEntry`、`LedgerEntryType.{INITIAL_GRANT,ESCROW_FREEZE,ESCROW_REFUND,SETTLEMENT,ARBITRATION_SETTLEMENT}` |
| 信誉分、信誉记录、承接完成数、发布完成数 | `reputation` | `ReputationProfile`、`ReputationRecord` |
| 站内通知、未读数、已读 | `notice` | `Notification` |

## 10. 向 PM 的反馈项（不阻塞 G2，登记待确认）

| 编号 | 事项 | 架构侧处理 | 需要 PM 做什么 |
|---|---|---|---|
| N-01 | `user-stories.md` 与 `PRD.md` 未给"交付轮次状态"命名（仅说"当前提交 → `ACCEPTED` / `REJECTED`"） | 领域模型暂定 `SUBMITTED / ACCEPTED / REJECTED`（`SUBMITTED` = 已提交待验收），接口枚举同名 | 在 `glossary.md` §3 增补"交付轮次状态"术语，与本文一致 |
| N-02 | PRD §6.4 仲裁流水示例幂等键为 `DISPUTE_RULING:{disputeId}` 单条，而流水按"每账户一条"设计 | 采用 `DISPUTE_RULING:{disputeId}:assignee` 与 `:publisher` 两条（同事务、同 `action_key`） | 确认术语表/PRD 示例可加后缀说明，AC-15-05 按"每账户最多一条"理解 |
| N-03 | 撤销仲裁员时"仍有在办案件"的判定 | 以争议状态 `ARBITRATING` 且 `arbiter_id = 该用户` 为准 | 无需动作，知悉即可 |

> 以上 3 条不改 FR/AC 范围；若 PM 有异议，以 Handoff 回退本文件修订。
