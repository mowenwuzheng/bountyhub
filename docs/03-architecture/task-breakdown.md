# 任务拆分建议（Task Breakdown）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | v0.1（G2，架构师 Agent） |
| 日期 | 2026-12-29 |
| 任务 | T-004（拆分建议；**正式 Task Card 由 Orchestrator 在 G4 立项时创建**） |
| 说明 | 本轮**不执行**任何代码任务；G3（表结构与 Flyway，T-006）与 G4+ 均为后续轮次，由用户另行启动。本文件仅提供依赖图、owner 建议、验收标准与验证命令 |
| 前置 | 契约冻结（`contracts/api-contract.md` 转写为 YAML 并 lint）、T-006 G3 迁移脚本就绪；后端持久化类任务依赖 T-006，前端与使能任务可先并行（mock） |

> **架构变更说明（2026-12-30，ADR-0012 / `ARCHITECTURE.md` v2.0）**：后端由模块化单体改为 **Spring Cloud 微服务**（`bh-gateway` + `bh-iam` / `bh-bounty` / `bh-trade` / `bh-support`，每服务独立库 + Redis + RabbitMQ + Nacos + Sentinel）。本文件原任务卡（T-101~T-151）的功能、验收标准（AC）与需求追踪**仍然有效**，但工程结构与验证命令需按下列变更执行：
> 1. 任务卡按服务归属迁移：`T-110/T-113/T-117/T-119(部分)` → `bh-iam`/`bh-bounty`；`T-112/T-114/T-118` → `bh-bounty`/`bh-trade`；`T-115/T-116` → `bh-trade`/`bh-support`；`T-121` 只读装配按 §1.1 下沉；测试命令改为在聚合根执行 `mvn -q -pl <module> -Dtest='...' test`。
> 2. 跨服务一致性用例（发布冻结、提交交付、验收结算、裁决、注册初始化）的断言改为"最终一致"口径（≤5s），步骤见 `ARCHITECTURE.md` §5.4。
> 3. 新增微服务化任务见 §9「微服务化增量任务（待 G4 前纳入正式任务卡）」；正式重排由 Orchestrator 在 G4 开工前完成并同步 `docs/task-board.md`。

## 1. 拆分原则

- **垂直切片优先**：每个后端切片交付"接口 + 领域行为 + 持久化 + 领域单测 + 集成测试 + Handoff"，前端切片对应"页面 + 路由 + 四态 + 组件单测"；避免"先写完所有实体再写接口"。
- **单写者**：`backend/**` 归后端，`frontend/**` 归前端，`db/migration/**` 归 DBA，`tests/**` 归 QA，`docs/task-board.md` 归总控。
- **并行规则**：使能任务（骨架/Outbox/调度/前端骨架/Compose）先合并；后端切片按依赖串行推进，前端切片在契约冻结后用 `src/mocks/` 先开发并与接口联调；同一 BC 的写任务不安排并行。
- 规模：S ≤ 0.5 天，M ≈ 1 天，L ≈ 2 天（仅供排期参考，不作为承诺）。

## 2. 依赖图

```mermaid
flowchart LR
    G3[T-006 G3 迁移] --> B1[T-110 账户与认证]
    G3 --> B2[T-111 账本核心]
    G3 --> B3[T-112 悬赏/分类/大厅详情]
    E1[T-101 后端骨架] --> E2[T-105 Outbox]
    E1 --> E3[T-106 调度骨架]
    E1 --> B1
    E1 --> B2
    E1 --> B3
    B2 --> B3
    E2 --> B8[T-117 信誉核心]
    B8 --> B1
    B8 --> B4[T-113 申请/选定/工作台]
    B1 --> B4
    B3 --> B4
    B1 --> B9[T-118 争议仲裁]
    B2 --> B9
    B3 --> B9
    E2 --> B9
    B1 --> B5[T-114 交付与附件]
    B3 --> B5
    B9 --> B5
    B4 --> B6[T-115 验收与驳回]
    B5 --> B6
    B9 --> B6
    E2 --> B6
    E2 --> B7[T-116 通知]
    B1 --> B10[T-119 管理后台]
    B2 --> B10
    B3 --> B10
    B9 --> B10
    E3 --> B11[T-120 扫描与清理]
    B6 --> B11
    B7 --> B11
    B8 --> B11
    B1 --> B12[T-121 reporting 装配]
    B3 --> B12
    B8 --> B12
    B10 --> Q1[T-131 接口/E2E 自动化]
    B11 --> Q1
    B12 --> Q1
    T102[T-102 前端骨架] --> F1[T-140 登录注册/布局]
    F1 --> F2[T-141 大厅/详情]
    F1 --> F3[T-142 草稿/工作台]
    F1 --> F4[T-143 交付工作区]
    F1 --> F5[T-144 钱包/通知/主页/设置]
    F1 --> F6[T-145 争议与仲裁队列]
    F1 --> F7[T-146 管理后台]
    F1 --> F8[T-147 排行榜与走查收尾]
    T103[T-103 Compose 基础环境] --> T150[T-150 Compose/CI/README]
```

## 3. 使能任务（Iteration 0）

| ID | 标题 | Owner | 依赖 | 规模 | 关联 FR / AC | 契约端点 | 验收标准 | 验证命令 |
|---|---|---|---|---|---|---|---|---|
| T-101 | 后端骨架与共享内核：Maven 工程、`com.bountyhub.shared`（`ApiResponse`/`PageResponse`/`GlobalExceptionHandler`/`TraceIdFilter`/`ErrorCode`/`BizException`）、`Clock`/`AppProperties`、profile 配置、ArchUnit 规则 R1–R7、`/actuator/health` | Backend | 无 | M | NFR-04/07；ARCHITECTURE §4/§11 | — | `mvn spring-boot:run` 启动成功、`/actuator/health` 200 UP；错误响应结构含 `code/message/traceId` 且无堆栈；ArchUnit 初始规则测试通过；无裸 `now()`（grep 检查） | `mvn -q test`；`curl -s localhost:8080/actuator/health` |
| T-102 | 前端骨架：Vite + Vue 3 + JavaScript（不使用 TypeScript，`<script setup>` 语法糖）、Router（公开/成员/管理布局）、Pinia（auth/notice/meta）、Axios 拦截器（解包/错误码提示/401 跳登录）、`styles/tokens.css`、403/404 页、`utils/format.js`、`utils/download.js` | Frontend | 契约冻结 | M | NFR-05；ARCHITECTURE §10 | — | `npm run build` 通过；未登录访问受保护路由跳 `/login?redirect=`；无角色访问 `/admin/**` 显示 403；tokens.css 与 `design-tokens.md` 一致；单测通过 | `npm run build`；`npm run test:unit`；`npm run lint` |
| T-103 | Compose 基础环境：mysql、backend、frontend（Nginx 反代 `/api`、`client_max_body_size 60m`、不暴露上传目录）、命名卷 `bh_uploads`、`.env.example`；Dockerfile ×2 | DevOps | T-101、T-102 | M | NFR-04/10；ARCHITECTURE §2/§8 | — | `docker compose up -d` 后三容器 healthy；经 Nginx 调 `/api/v1/categories` 200；`/data/uploads` 不可经 HTTP 直接访问 | `docker compose up -d --build`；`curl -i http://localhost/api/v1/categories`；`curl -i http://localhost/uploads/` 应 404 |
| T-104 | 种子数据：4 个演示账号（`admin/mowen` 为 BCrypt 直写；发布者/承接者/仲裁员统一演示口令）、分类（≥5）、预置技能标签（~20）；Flyway `R__seed` 或独立 seed 脚本；可重复执行 | DBA | T-006 | S | PRD §8、FR-05、AC-23-01 | — | 空库迁移 + 种子后 `admin/mowen` 可登录且具备 `ADMIN`；重复执行不报错不重复插数据；演示账号初始 1000 积分/100 信誉（`INITIAL_GRANT` 流水与信誉档案） | `docker compose down -v && docker compose up -d`；`curl -s -X POST localhost/api/v1/auth/login -d '{"username":"admin","password":"mowen"}' -H 'Content-Type: application/json'` |
| T-105 | Outbox 基础设施：`outbox_events` PO/Mapper、`OutboxWriter`（同事务写入）、`OutboxDispatcher`（轮询/退避/重试上限 10/FAILED）、`OutboxEventHandler` 接口、admin `outbox-redispatch` 端点 | Backend | T-101、T-006 | M | NFR-02；ADR-0006/0009 | 57 | 事件写入与业务同事务；投递成功置 `PUBLISHED`；handler 抛异常时重试并在第 10 次置 `FAILED`；`redispatch` 复位为 `PENDING`；重投不重复（由 handler 幂等） | `mvn -q -Dtest='Outbox*Test' test`；手工 `curl -X POST .../admin/jobs/outbox-redispatch` |
| T-106 | 调度骨架：`scheduling` 包、`@Scheduled` 三任务占位（调用未实现用例时 no-op 计数）、`app.clock.override-now` 时钟覆盖（仅 `app.demo.clock-override-enabled=true` 生效 + 启动 WARN）、`bounty-scan`/`attachment-cleanup` 手动触发端点 | Backend | T-101 | S | FR-16、NFR-06、AC-13-05；ADR-0009 | 55、56 | 开启时钟覆盖后 `Clock.now()` 返回固定时刻；关闭时忽略配置；手动触发端点仅 ADMIN（非 ADMIN 403）；`fixedDelay` 取配置值 | `mvn -q -Dtest='Clock*,Job*Test' test`；`curl -X POST -H 'Authorization: Bearer ...' .../admin/jobs/bounty-scan` |

## 4. 后端垂直切片（Iteration 1–4）

| ID | 标题 | 依赖 | 规模 | 关联 FR / AC | 契约端点 | 验收标准（摘要，以 AC 为准） | 验证命令 |
|---|---|---|---|---|---|---|---|
| T-110 | 账户与认证：`User` 聚合、注册（→`ledger.api.grantInitial` + `reputation.api.initializeProfile`）、登录、JWT 过滤器（每请求查库判 `ACTIVE`）、`/users/me`、编辑资料、`GET /skill-tags`、登录失败与禁用语义 | T-101、T-104、T-117（信誉初始化/查询 api） | L | US-01、US-02；FR-01/02/03、FR-19（赠予）；AC-01-01~06、AC-02-01~04 | 1、2、3、4、7 | 注册即得 1000 分与 `INITIAL_GRANT` 流水；大小写不敏感唯一；弱口令/非法字段 400 + `fieldErrors`；口令错误统一 401；禁用后旧令牌请求 403 `AUTH_ACCOUNT_DISABLED`；资料接口忽略越权字段且他人编辑 403 | `mvn -q -Dtest='Register*,Login*,Profile*,JwtFilter*Test' test` |
| T-111 | 账本核心：`PointsAccount`/`LedgerEntry`、`PointsLedgerApi`（`grantInitial`/`freezeEscrow`/`refundEscrow`/`settle`/`applyRuling`）、幂等键与乐观锁重试、钱包/流水查询 | T-101、T-104 | L | US-14、US-15；FR-18/19；AC-14-01~03、AC-15-01~05 | 41、42（写能力供内部调用） | 余额不足抛 `LEDGER_INSUFFICIENT_POINTS` 且无流水；同幂等键重复调用只入账一次；并发双扣款仅一笔成功；`total = available + frozen` 守恒；流水类型筛选/分页/倒序符合契约 | `mvn -q -Dtest='Ledger*,Wallet*Test' test` |
| T-112 | 悬赏写侧与目录：`Bounty`/`Category` 聚合（含 `markSubmitted`/`acceptDelivery`/`rejectDelivery`/`enterDispute`/`applyRuling` 行为）、草稿 CRUD、发布（冻结）、取消（退款）、分类管理接口、`BountyQueryApi`（大厅检索/详情原始数据/快照，供 `delivery`/`dispute`/`reporting` 调用） | T-101、T-111 | L | US-04、US-05、US-06、US-23；FR-05/06/07/08；AC-04-01~04、AC-05-01~05、AC-06-01~03、AC-23-01~02 | 8、14–18、21–25（19/20 由 T-121 装配） | 草稿不冻结不入公共查询（`BountyQueryApi` 保证 `DRAFT` 不进入大厅结果）；发布窗口/分类停用/余额不足拒绝且状态不变；重复发布仅一次冻结；取消退款+申请 `CLOSED`；分类停用后新草稿/发布被拒且不可物理删除 | `mvn -q -Dtest='Bounty*Test,Category*Test,BountyQueryApi*Test' test` |
| T-113 | 申请与选定：`Application` 聚合、申请校验（非发布者/信誉/重复/截止）、`AssigneeSelectionService`（跨聚合同事务）、我的工作台三列表（我发布的/我申请的/我承接的） | T-112、T-117（信誉查询 api） | M | US-07、US-08、US-09；FR-09/10/12；AC-07-01~04、AC-08-01~05、AC-09-01~04 | 26、27、28、38、39 | 重复申请唯一约束兜底；信誉不足 `REPUTATION_TOO_LOW`；选定后其余 `NOT_SELECTED`、悬赏 `IN_PROGRESS`、`currentSubmitDeadlineAt = deliveryDeadlineAt`；并发选定仅一人成功（其余 409）；工作台三列表仅返回本人数据且分页/筛选正确 | `mvn -q -Dtest='Application*,Selection*,Workbench*Test' test` |
| T-114 | 交付与附件：`AttachmentStorage`+`LocalFileAttachmentStorage`、`AttachmentPolicy`（白名单/魔数/名称净化/大小）、上传暂存（锁行配额 ≤10）、删除暂存、暂存列表、`DeliveryRound` 提交（0–5 附件原子绑定）、交付历史、下载授权（`DeliveryAccessPolicy` + 真实接入 `dispute.api.getArbiterAccess`） | T-112、T-118 | L | US-10、US-26、US-27；FR-13/17/32/33；AC-10-01~07、AC-26-01~06、AC-27-01~07 | 29–34 | 0 个附件提交成功；6 个整单拒绝；引用非法附件 404 且无部分绑定；重复/并发提交仅一条轮次；魔数不符 415；0 字节 400；>20MB 413；第 11 个 `STAGED` 409；下载头符合契约；非双方/ADMIN/未授权仲裁员 404；物理文件缺失 500 `ATTACHMENT_FILE_MISSING` | `mvn -q -Dtest='Attachment*,DeliverySubmit*,DeliveryQuery*Test' test` |
| T-115 | 验收与驳回：验收通过（结算+事件）、自动验收用例复用、驳回（可重提重算 72h / 终局转 `DISPUTED` 并调用 `dispute.api.openFromFinalRejection`）、`DeliveryRejected`/`DeliveryAccepted` outbox 事件 | T-114、T-113、T-118、T-105 | L | US-11、US-12（US-13 自动验收用例接入见 T-120）；FR-14/15；AC-11-01~04、AC-12-01~05 | 35、36 | 验收后轮次 `ACCEPTED`、悬赏 `COMPLETED`、恰好一条 `SETTLEMENT`（两侧流水）；重复/并发验收 409 无二次结算；`maxRevisions=0/2/3` 边界正确；终局驳回生成唯一争议且 `disputeId` 返回；`now ≥ acceptDeadlineAt` 人工验收 409 | `mvn -q -Dtest='Acceptance*,Rejection*,AutoAccept*Test' test` |
| T-116 | 站内通知：`Notification` 聚合、`NoticeFactory` 映射 13 类通知、事件处理器（幂等去重）、列表/未读数/单条已读（幂等）/全部已读、权限（仅本人） | T-105、T-106 | M | US-22；FR-28；AC-22-01~06 | 43–46 | 13 类事件各生成正确接收者/类型/标题/跳转链接（`/bounties/{id}` 或 `/disputes/{id}`）；同事件重投不重复；A 读/标记 B 的通知 403；重复标记幂等；通知失败不回滚业务 | `mvn -q -Dtest='Notice*,Notification*Test' test` |
| T-117 | 信誉核心：`ReputationProfile`/`ReputationRecord`、`ReputationApi`（`initializeProfile`/`getSummary`/记录查询）、`ReputationPolicy`（人工/自动验收、仲裁 100/1–99/0、逾期 −10）、事件处理器（幂等键）、本人信誉记录查询 | T-105 | M | US-21、US-24（数据侧）；FR-25/26；AC-21-02~05、AC-24-02 | 6（数据部分） | 扣分下限 0 且记录实际变动值（3→0 记 −3）；仲裁各比例加分正确（+floor(ratio/10) 为 0 不记）；同键重投不重复；完成数仅在完成后 +1；他人信誉记录接口 403 | `mvn -q -Dtest='ReputationPolicy*,Reputation*Test' test` |
| T-118 | 争议仲裁：`Dispute` 聚合（陈述≤3/方、回避、接单、裁决）、`DisputeRulingService`（悬赏终态+分账流水+事件）、`DisputeAccessApi`（`openFromFinalRejection` / `getArbiterAccess`）、`ActiveArbiterCasePort` 实现（供 `iam` 撤销仲裁员校验）、我的争议/队列/详情（访问规则 403/404）、`Bounty` 的 `enterDispute`/`applyRuling` 行为接线 | T-110、T-111、T-112、T-105 | L | US-16、US-17、US-18、US-19、US-20；FR-20/21/22/23/24；AC-16-01~04、AC-17-01~05、AC-18-01~06、AC-19-01~07、AC-20-01~05、AC-27-08（判定数据侧） | 37、47–52 | 重复提起仅一争议；第 4 条陈述 409；当事人接单 403 `ARBITER_CONFLICT_OF_INTEREST`；并发接单仅一人成功；裁决 `ratio=33` → 330/670、`ratio=0` → 退款 1000 + 承接者 −5、`ratio=100` → +10/+1；非接单仲裁员裁决 403；`getArbiterAccess` 仅在 `ARBITRATING` 且为 `arbiterId` 时返回授权；`RESOLVED` 后立即不授权；`ADMIN` 永不 | `mvn -q -Dtest='Dispute*,Ruling*,DisputeAccess*Test' test` |
| T-119 | 管理后台后端：用户检索/禁用/启用/任命/撤销仲裁员（含自我禁用 409、在办案件 409）、`GET /admin/overview` 数据聚合、管理端分类接口复核 | T-110、T-111、T-112、T-118 | M | US-23、US-25；FR-04/29；AC-23-03~07、AC-25-01~03 | 9–18、54 | 禁用/启用生效；非 ADMIN 访问管理接口 403；`admin` 无 `ARBITER` 调接单/裁决 403；撤销在办仲裁员 409；概览各项与账本/数据一致（`frozenPointsTotal = Σfrozen`、`grantedPointsTotal = ΣINITIAL_GRANT`） | `mvn -q -Dtest='Admin*,Overview*Test' test` |
| T-120 | 定时扫描与清理接入：`BountyDeadlineScanner` 三扫描（到期取消/逾期取消/自动验收）、`AttachmentCleanupJob`（过期置 `EXPIRED` + 物理删除重试）、手动触发端点接入真实用例 | T-106、T-115、T-116、T-117 | M | US-13、US-26（清理）；FR-16；AC-13-01~05、AC-26-04 | 55、56 | 三类扫描条件正确（含 `DISPUTED` 不自动验收）；重复扫描/并发人工操作只生效一次；清理重跑幂等；`filesFailed` 统计并在下轮重试 | `mvn -q -Dtest='*Scanner*,*Cleanup*Test' test` |
| T-121 | `reporting` 只读装配：`GET /users/{userId}`（主页含信誉摘要与最近 20 条）、`GET /users/{userId}/reputation-records`（本人分页）、`GET /leaderboard`、`GET /bounties`、`GET /bounties/{bountyId}`（调用 `bounty.api`/`iam.api`/`reputation.api` 装配发布者/承接者 `UserBrief`、发布者信誉、`viewer` 计算）；禁止写操作与新表 | T-110、T-112、T-117 | M | US-03、US-21、US-24；FR-11/26/27；AC-03-01~06、AC-21-01~02、AC-24-01~02 | 5、6、19、20、53 | 大厅默认仅 `OPEN`、`DRAFT` 永不出现、`status=DRAFT` 400；筛选/排序/分页符合契约；详情对他人草稿 404、公开摘要字段正确；`viewer` 在匿名/登录/双方/非双方 下取值正确；他人主页不含邮箱/用户名/钱包；他人访问 `/reputation-records` 403；按 ID 批量取 `UserBrief` 无 N+1 | `mvn -q -Dtest='Reporting*,HallQuery*,BountyDetailView*,Leaderboard*Test' test` |

> 说明：T-114 的交付历史/下载需在 T-118 完成后可获得真实仲裁员授权（依赖已显式列出）；事件处理器（T-116/T-117）独立于业务切片开发，切片测试只断言 outbox 写入，端到端通知/信誉在 T-116/T-117 合并后由 QA 联调（未验证项需在 Handoff 明示）。

## 5. 前端垂直切片（Iteration 1–4，可与后端并行，契约冻结后启动）

| ID | 标题 | 依赖 | 规模 | 关联 US / AC | 覆盖路由 | 验收标准 | 验证命令 |
|---|---|---|---|---|---|---|---|
| T-140 | 登录/注册/公共与成员布局/路由守卫/403/404/令牌失效处理 | T-102 | M | US-01、US-02；AC-01、AC-02 | `/login`、`/register`、`/403`、`/404` | 表单校验字段级提示与契约一致；登录成功回 `redirect`；401 自动清除登录态并跳登录；角色可见菜单正确 | `npm run test:unit -- login register`；`npm run build` |
| T-141 | 悬赏大厅 + 悬赏详情 | T-102（mock）→ T-112/T-121 联调 | L | US-03；AC-03-01~06 | `/bounties`、`/bounties/:bountyId` | 筛选/排序/分页写 URL；`DRAFT` 永不出现在列表；详情按 `viewer` 显示申请/进入交付/管理按钮；草稿遇 404 呈现 NotFound；仅显示公开摘要不显示交付内容 | `npm run test:unit -- hall detail`；Playwright 走查脚本（QA 提供） |
| T-142 | 草稿创建/编辑 + 工作台三 Tab | T-141 | L | US-04、US-05、US-06、US-07；AC-04~07 | `/bounties/new`、`/bounties/:bountyId/edit`、`/dashboard/{published,applied,assigned}` | 字段校验与契约一致；发布前二次确认展示预算与冻结说明；余额不足/分类停用/窗口错误按 `code` 给出可读提示；工作台 Tab 与 URL 同步且仅显示本人数据 | `npm run test:unit -- draft dashboard` |
| T-143 | 交付工作区（核心）：暂存附件列表/上传（进度/失败重试/删除）、0–5 附件提交、交付历史时间线、下载（带令牌 blob）、验收/驳回弹窗、接单仲裁员只读模式 | T-142 | L | US-10、US-11、US-12、US-26、US-27；AC-10~12、AC-26、AC-27 | `/bounties/:bountyId/delivery` | 0 附件可提交且按钮可用；>5 不可选；上传类型/大小前端预校验 + 服务端错误按 `code` 展示；驳回必填 5–500 字；验收/驳回危险操作二次确认；`accessMode=ARBITER_READONLY` 时隐藏上传/提交/验收并显示只读提示；`ATTACHMENT_NOT_FOUND`/`DELIVERY_NOT_FOUND` 呈现 404 态 | `npm run test:unit -- delivery` |
| T-144 | 钱包/通知中心/个人主页/设置 | T-140 | M | US-14、US-21、US-22、US-02；AC-14、AC-21、AC-22 | `/wallet`、`/notifications`、`/users/:userId`、`/settings/profile` | 钱包三数字与流水类型筛选；未读角标 30s 刷新且点通知标已读后刷新；主页不显示邮箱；他人主页不出现编辑入口；设置保存后即时反映 | `npm run test:unit -- wallet notice profile` |
| T-145 | 争议：我的争议、争议详情（陈述/接单/裁决面板按角色）、仲裁队列 | T-140 | L | US-16~20；AC-16~20 | `/disputes`、`/disputes/:disputeId`、`/disputes/queue` | 详情不出现交付内容区（仅 `canReadDelivery` 时显示"查看交付内容"链接跳交付工作区）；裁决面板 ratio 0–100 整数校验 + 二次确认（说明不可撤销与分账预览）；`ARBITER_CONFLICT_OF_INTEREST` 等错误码按契约提示；非授权 403 呈现 Forbidden | `npm run test:unit -- dispute` |
| T-146 | 管理后台：概览、分类管理、用户管理 | T-140 | M | US-23、US-25；AC-23、AC-25 | `/admin/overview`、`/admin/categories`、`/admin/users` | 仅 ADMIN 可见菜单与路由（守卫 + 后端兜底）；分类不可删除仅可停用；禁用自己按钮禁用并解释；撤销在办仲裁员 409 提示；概览数字展示清晰 | `npm run test:unit -- admin` |
| T-147 | 排行榜（Should）+ 全站四态统一 + 对照 `ui-spec.md` 走查收尾 | T-141~T-146 | M | US-24、NFR-05；AC-24、全部页面四态 | `/leaderboard` | 排行榜 Top20 排序正确；逐页核对空/加载/错误/无权限四态与窄屏（≥1024px）可用；偏差记录写 Handoff 给 UX | `npm run lint`；`npm run build`；对照 `ui-spec.md` 走查表 |

## 6. 质量与交付任务（G5/G6，仅规划）

| ID | 标题 | Owner | 依赖 | 规模 | 验收标准 | 验证命令 |
|---|---|---|---|---|---|---|
| T-130 | 测试计划 + 用例矩阵（134 条 AC → 接口/E2E 用例映射，含越权/并发/幂等/附件安全专项） | QA | 契约冻结（T-004） | M | `docs/05-test/test-plan.md`、`test-cases.md` 覆盖所有 Must AC；越权与 404 枚举用例齐全 | 评审通过（抽查映射无遗漏） |
| T-131 | 独立接口/E2E 自动化工程（`tests/api` REST Assured + `tests/e2e` Playwright；多角色夹具；并发与重放辅助） | QA | 各切片 done | L | CI 可跑；Must AC 自动化覆盖 ≥ 90%；失败用例可定位（含 traceId 输出） | `mvn -f tests/api/pom.xml test`；`npx playwright test` |
| T-132 | G5 全量回归 + `qa-report.md`、`bug-list.md` | QA | T-131、全部 Must 任务 done | M | Must ACC 100% 通过；Blocker/Major 清零；演示脚本可复现 | 回归报告 + 证据（请求/响应/截图） |
| T-150 | 交付：Compose 一键启动验证、CI（后端 `mvn verify` + 前端 `npm build/test/lint`）、`README.md`、`deployment.md`、`runbook.md` | DevOps | T-103、T-131 | M | 全新克隆 `docker compose up -d` 成功且健康检查全绿；CI 绿；README 含演示账号（`admin/mowen` 仅本地）、架构图、文档索引 | 全新目录克隆后执行 README 步骤 |
| T-151 | `final-report.md` 交付索引与演示脚本收口 | Orchestrator | T-132、T-150 | S | 交付清单、已知限制、5 条演示故事步骤、后续演进（充值/对象存储）说明 | 文档评审 + 演示走查 |

## 7. 排期建议（迭代划分）

| 迭代 | 目标（可演示闭环） | 包含任务 |
|---|---|---|
| Iteration 0 | 可启动骨架 + 契约/迁移就绪 | T-101、T-102、T-103、T-104、T-105、T-106（后端持久化依赖 T-006 完成） |
| Iteration 1 | "注册 → 登录 → 发布悬赏（冻结）→ 大厅可见 → 申请" 闭环 | T-117、T-110、T-111、T-112、T-113 + 前端 T-140、T-141、T-142 |
| Iteration 2 | "选定 → 上传附件 → 提交交付 → 驳回/验收 → 结算与通知" + 争议后端（演示故事 1、2、4 的接口闭环） | T-114、T-115、T-116、T-118 + 前端 T-143、T-144 |
| Iteration 3 | "超时自动处理 + 信誉主页/排行榜 + 管理后台 + 争议页面（含仲裁员只读下载与失效）" 闭环（演示故事 3、4、5） | T-119、T-120、T-121 + 前端 T-145、T-146、T-147 |
| Iteration 4 | 回归、验收、交付 | T-130–T-132、T-150、T-151 |

## 8. 拆分自检

- **Must 覆盖**：FR-01~26、FR-28、FR-32、FR-33 全部落到 ≥1 张卡；Should（FR-27 排行榜、FR-29 概览）有卡（T-117/T-121/T-119/T-146）；Could（FR-30、FR-31）不建模、不建卡（PRD 本轮不实现）。
- **US 覆盖**：US-01~US-27 均在后端/前端卡中被引用（US-13/26 经 T-120/T-114，US-24 经 T-117/T-147，US-25 经 T-119/T-146）。
- **无大爆炸任务**：最大单卡为 L（抽取了领域行为+单测+集成测试+Handoff，不跨 BC）。
- **并行安全**：同一 BC 写任务未并行；`reporting` 只读不写库；前端以 mock 先行为准，不改契约迁就实现。

## 9. 微服务化增量任务（2026-12-30，ADR-0012；待 G4 前纳入正式任务卡）

| 建议编号 | 任务 | Owner 建议 | 规模 | 依赖 | 验收要点 |
|---|---|---|---|---|---|
| T-161 | Maven 多模块骨架：聚合 POM + `bh-common`（shared 内核迁入）+ 4 服务 + 网关模块、Nacos 注册/配置、Bootstrap 配置、各服务 `application-*.yml` | Backend / DevOps | L | T-101、T-102 | 各服务可独立启动并注册 Nacos；`bh-common` 无业务依赖；ArchUnit 骨架测试就位 |
| T-162 | Spring Cloud Gateway 网关：路由表（按契约路径到服务）、`JwtGlobalFilter`（验签 + iam 状态/角色缓存）、CORS、traceId 透传、`/internal/**` 不路由、统一错误体（429/503） | Backend | L | T-161、T-110 | 所有 `/api/v1/**` 经网关可达；无 JWT 访问受保护接口 401；降级/限流返回统一错误码 |
| T-163 | Redis 接入：缓存（大厅/详情/分类/用户 brief/排行榜/概览，Key 规范与 TTL）、Redisson 分布式锁、幂等去重、缓存击穿保护；写后失效 | Backend | L | T-161、T-112、T-117 | 大厅读命中缓存；更新悬赏后缓存失效；锁与 DB 条件更新配合；Redis 停服时回源不崩 |
| T-164 | RabbitMQ + Outbox：各服务 outbox 表与 `OutboxDispatcher`（MQ 投递 + 内部接口调用）、交换机/队列/DLX、消费端 `processed_events` 幂等、重投端点；跨服务流程按 §5.4 接线 | Backend | L | T-161、T-112~T-118 | 提交交付/验收/裁决/注册跨服务最终一致 ≤5s；重复投递不重复结算/通知；死信可重投 |
| T-165 | Sentinel 流控与熔断降级：网关 `gw-flow`、服务 `flow`/`degrade`/热点规则、Feign 超时与 fallback、规则持久化 Nacos、`RATE_LIMITED`/`SERVICE_UNAVAILABLE`/`SERVICE_DEGRADED` 统一错误体 | Backend / DevOps | M | T-162、T-163 | 超阈值返回 429 + `Retry-After`；停一个下游服务时读接口降级/写接口快速失败；规则在 Nacos 生效 |
| T-166 | 微服务 Compose 与配置：`deploy/docker-compose.yml`（mysql、redis、rabbitmq、nacos、sentinel-dashboard 可选、gateway、4 服务、frontend）、每服务独立 DB/账号与 Flyway、卷 `bh_uploads` 只挂 `bh-trade`、健康检查 | DevOps | M | T-161、T-164 | 一条 `docker compose up -d` 起全栈；仅 gateway/frontend 暴露端口；健康检查全绿 |
| T-167 | CI 适配多模块：`plan-ci.mjs`/`run-unit-shard.mjs` 扫描 `backend/**/src/test/**`、分片按模块并行、报告合并与 E2E 经网关执行 | DevOps | M | T-161 | 6 分片覆盖全部模块测试；聚合报告完整；E2E 经 `:8080` 通过 |
