# 架构说明（ARCHITECTURE）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | v0.1（G2，架构师 Agent） |
| 日期 | 2026-12-29 |
| 任务 | T-004 |
| 输入 | `docs/01-product/PRD.md` v0.3、`user-stories.md` v0.3、`glossary.md`、`context-map.md`、`domain-model.md` |
| 附件文档 | `ADR/ADR-0001…0010`、`contracts/api-contract.md`（本轮为 Markdown 契约，OpenAPI YAML 按 R-003 暂不生成）、`task-breakdown.md` |
| 范围声明 | 本文档只描述**设计**；G3（表结构、Flyway）与 G4+（代码）不在本轮范围，未创建任何代码或非 Markdown 文件 |

---

## 1. 架构总览与技术栈

**形态**：前后端分离；后端为**模块化单体**（一个 Spring Boot 部署单元、一个 MySQL 库、7 个限界上下文的包级隔离）；前端为 Vue 3 SPA；Docker Compose 一键启动。**不引入** Redis、消息队列、微服务、注册中心、搜索引擎、CQRS/事件溯源、工作流引擎（ADR-0001）。

| 层 | 选型 | 版本基线 | 备注 |
|---|---|---|---|
| 语言/构建 | Java + Maven | Java 21（本机 JDK 23，`maven.compiler.release=21`）；Maven 3.9+ | Spring Boot 3.x（3.3+） |
| Web | Spring Web MVC + Validation | Spring Boot BOM 管理 | `jakarta.validation` 做入参校验 |
| 安全 | Spring Security 6 + JJWT | `io.jsonwebtoken:jjwt-*` 0.12.x | HS256，JWT 24h，无刷新令牌（ADR-0004） |
| 持久化 | MyBatis-Plus + MySQL 驱动 | MyBatis-Plus 3.5.x；MySQL 8.x | domain 纯 POJO，PO/Converter 在 infrastructure（ADR-0002） |
| 迁移 | Flyway | Flyway 10.x | 由 DBA 在 G3 提供脚本；应用启动自动迁移 |
| 接口文档 | springdoc-openapi（仅运行时文档 UI，可选） | 2.x | 契约以 `contracts/api-contract.md` 为准，后续可据此生成 YAML |
| 测试 | JUnit 5 + AssertJ + Mockito + ArchUnit；Testcontainers（可选） | — | 领域单测可脱离容器（Clock 注入） |
| 前端 | Vue 3 + TypeScript(strict) + Vite + Vue Router + Pinia + Element Plus + Axios | Vue 3.4+；Vite 5+；Element Plus 2.x；Vitest + Vue Test Utils；Playwright（QA 侧） | ESLint + Prettier |
| 部署 | Docker Compose（mysql + backend + frontend:nginx）；命名卷 `bh_uploads` 存附件 | — | 无 Redis |
| 外部依赖 | 无外部服务（无邮件/短信/支付/对象存储） | — | 本期积分仅演示 |

**依赖方向**：`interfaces → application → domain ← infrastructure`；`domain` 不依赖任何框架；BC 间只允许引用对方 `application.api` 包（见 §4）。

---

## 2. 运行拓扑与目录

```text
Browser (Vue SPA)
   │  HTTP /api/v1/**  (JWT Bearer)
   ▼
Nginx（frontend 容器；静态资源 + 反向代理 /api → backend:8080；client_max_body_size 60m）
   │
   ▼
backend:8080（Spring Boot 模块化单体；/actuator/health）
   │  JDBC                │ 文件流
   ▼                      ▼
mysql:3306           /data/uploads（命名卷 bh_uploads，Web 根外、非静态直出）
```

```text
backend/src/main/java/com/bountyhub/
├── BountyHubApplication.java
├── shared/                 # 技术共享内核（无业务规则）
│   ├── web/                # ApiResponse, PageResponse, GlobalExceptionHandler, TraceIdFilter
│   ├── error/              # ErrorCode, BizException, CommonErrorCodes
│   ├── auth/               # SecurityConfig, JwtService, TokenAuthenticationFilter, CurrentUser
│   ├── event/              # DomainEvent, OutboxWriter, OutboxDispatcher, OutboxEventHandler
│   └── time/               # ClockConfig, AppProperties
├── iam/  bounty/  delivery/  dispute/  ledger/  reputation/  notice/   # 7 个 BC，结构相同：
│   ├── interfaces/         # Controller, request/response DTO, Assembler（不做业务判断）
│   ├── application/        # 用例服务（@Transactional 在此）、api/（对外公开接口与 DTO）、port/（DIP 端口）
│   ├── domain/             # 聚合/值对象/领域服务/事件/仓储接口（纯 Java）
│   └── infrastructure/     # PO, Mapper, Converter, RepositoryImpl, acl（防腐适配）
├── reporting/              # 跨 BC 只读装配（interfaces + application query，无 domain/infrastructure 写模型）
└── scheduling/             # 定时任务触发 + 手动触发（调用各 BC 公开应用用例）

backend/src/main/resources/
├── application.yml / application-local.yml / application-test.yml（由 G4 建立）
├── db/migration/           # Flyway（由 DBA 在 G3 交付）
frontend/src/               # 目录约定见 §11
docs/                       # 本目录架构文档
```

---

## 3. 关键调用链示例（验收标准映射式）

**提交交付** `POST /api/v1/bounties/{bountyId}/deliveries`（FR-13、FR-32、FR-33）

```text
DeliveryController.submit
  → CurrentUser(id, roles) 由 TokenAuthenticationFilter 注入
  → DeliverySubmissionService.submit(actor, bountyId, cmd)   @Transactional
      ① bounty.api.getSnapshot(bountyId)             // 校验 IN_PROGRESS、actor == assigneeId、now < currentSubmitDeadlineAt
      ② attachmentPolicy.validateRefs(...)            // 数量≤5、归属/状态/过期、合计≤50MB
      ③ bounty.api.markSubmitted(bountyId, roundNo, now)   // CAS 条件更新悬赏 → PENDING_ACCEPTANCE
      ④ round = DeliveryRound.submit(...); roundRepo.save(round)   // 唯一 (bounty_id, round_no)
      ⑤ attachmentRepo.bindEach(attachmentIds, roundNo, now)        // CAS STAGED→BOUND
      ⑥ outbox.append(DeliverySubmitted{...})         // 同事务写 outbox
  → 200 { round, attachments? }（统一 ApiResponse 包装）
```

其他用例的编排顺序见 `domain-model.md` §7.3；适配层不做业务判断。

---

## 4. 分层规则与强制校验

**规则（G4 以 ArchUnit 测试落地）**

| # | 规则 | ArchUnit 表达要点 |
|---|---|---|
| R1 | `..domain..` 不得依赖 Spring / MyBatis / Jackson / jakarta.validation 等框架 | `noClasses().that().resideInAPackage("..domain..").should().dependOnClassesThat().resideInAnyPackage("org.springframework..","com.baomidou..","com.fasterxml..","jakarta..")` |
| R2 | 分层方向：`..interfaces..` 不依赖 `..infrastructure..`；`..domain..` 不依赖 `..application..`、`..interfaces..`、`..infrastructure..` | `layeredArchitecture()` 或 `noClasses()` 组合 |
| R3 | `@Transactional` 只出现在 `..application..` | `methods().that().areAnnotatedWith(Transactional.class).should().beDeclaredInClassesThat().resideInAPackage("..application..")` |
| R4 | BC 间仅允许访问对方 `..application.api..` | 对每对 BC：`noClasses().that().resideInAPackage("com.bountyhub.bounty..").should().dependOnClassesThat().resideInAnyPackage("com.bountyhub.ledger.domain..","com.bountyhub.ledger.infrastructure..","com.bountyhub.ledger.interfaces..","com.bountyhub.ledger.application..")` 且放行 `..application.api..`（按 `context-map.md` §5 依赖方向逐一编写；`iam.application.port` 允许被 `dispute.infrastructure` 实现） |
| R5 | Controller 不直接依赖 Mapper / Repository / PO | `noClasses().that().resideInAPackage("..interfaces..").should().dependOnClassesThat().resideInAnyPackage("..infrastructure..","..domain.repository..")` |
| R6 | 聚合根无 public setter、领域对象构造受控 | 评审 + 单测约束（构造器私有/包级、静态工厂） |
| R7 | `shared` 不依赖任何 BC | `noClasses().that().resideInAPackage("com.bountyhub.shared..").should().dependOnClassesThat().resideInAnyPackage("com.bountyhub.iam..","com.bountyhub.bounty..",…)` |

**对象边界**：Controller 只接收/返回 `interfaces.dto` 与 `shared.web` 结构；`application.api` 只使用原始类型/JDK 类型/record DTO；`infrastructure.po` 只在 infrastructure 内使用，由 `Converter` 转领域对象。禁止把 PO、领域聚合直接序列化给前端。

**跨 BC 同步事务的受控例外（ADR-0006）**：一个本地事务可修改多个 BC/聚合，但必须满足 ① 仅由"事务发起方应用服务"编排；② 跨 BC 只调用 `application.api`；③ 被调方的写操作自身幂等（幂等键/条件更新）；④ 在 `domain-model.md` §7.3 有登记。

---

## 5. 一致性、事务与 Outbox

| 关注点 | 方案 |
|---|---|
| 本地事务边界 | `application` 层用例服务方法标注 `@Transactional(rollbackFor = Exception.class)`；跨 BC 被调服务用 `Propagation.REQUIRED` 加入同一事务 |
| 聚合并发控制 | 状态迁移一律条件更新（`WHERE id=? AND status=? AND version=?`，影响行数 0 → 409）；`points_accounts` 用 `version` 乐观锁 + 应用服务重试 ≤ 3 次（退避 20–50ms）；客观并发冲突（如两人同时选定/接单/验收）只允许一个成功 |
| 唯一约束兜底 | `applications(bounty_id, applicant_id)`、`delivery_rounds(bounty_id, round_no)`、`disputes(bounty_id)`、`ledger_entries.idempotency_key`、`reputation_records.idempotency_key`、`notifications.dedupe_key`、`outbox_events.event_id` |
| 事务后副作用 | 写 `outbox_events` 与业务数据同事务 → `OutboxDispatcher` 轮询分发（进程内事件）→ `OutboxEventHandler` 实现（`notice`、`reputation`） |
| 投递语义 | **至少一次**；处理者以业务幂等键/唯一约束实现幂等（重复投递不重复加分、不重复通知） |
| 重试与退避 | 处理异常：`retry_count+1`、`available_at = now + backoff(retry)`（5s → 10s → 20s → … 上限 5 分钟）；`retry_count ≥ 10` → `FAILED` 并记 ERROR 日志（含 `event_id`/`event_type`）；管理员可 `POST /api/v1/admin/jobs/outbox-redispatch` 将 `FAILED` 复位为 `PENDING` |
| 用户可见延迟 | 通知/信誉/完成数在目标 ≤ 5 秒内一致（默认轮询 1 秒）；悬赏/账本/交付状态同事务即时一致 |
| Outbox 表字段 | `id, event_id(uuid, unique), event_type, aggregate_type, aggregate_id, payload(json), occurred_at, status(PENDING/PUBLISHED/FAILED), retry_count, available_at, created_at, published_at, last_error` |
| 分发实现约束 | `OutboxDispatcher` 位于 `shared.event`，只依赖 `OutboxEventHandler` 接口；单个事件逐个 handler 调用，任一失败则不置 `PUBLISHED`（已成功的 handler 幂等，重投安全） |

---

## 6. 定时任务、时钟与演示辅助

| 任务 | 默认间隔（配置键） | 行为 | 幂等保证 |
|---|---|---|---|
| 悬赏到期扫描 `BountyDeadlineScanner` | 30s（`app.scheduler.bounty-scan.interval-ms`，PRD 要求 ≤ 60s） | ① `OPEN` 且 `recruitDeadlineAt ≤ now` → `cancelExpiredRecruit`；② `IN_PROGRESS` 且 `currentSubmitDeadlineAt ≤ now` → `cancelOverdue`；③ `PENDING_ACCEPTANCE` 且 `acceptDeadlineAt ≤ now` → `autoAccept` | 每个悬赏走条件更新 + 账本幂等键；重复扫描无副作用 |
| 附件清理 `AttachmentCleanupJob` | 10 分钟（`app.scheduler.attachment-cleanup.interval-ms`，≤ 1 小时） | ① `STAGED` 且 `expiresAt ≤ now` → 置 `EXPIRED`；② 对 `status ∈ {DELETED, EXPIRED}` 且 `file_deleted_at IS NULL` 的记录重试删除物理文件，成功写 `file_deleted_at` | 状态迁移条件更新；文件删除幂等（不存在视为成功） |
| Outbox 分发 `OutboxDispatcher` | 1s（`app.scheduler.outbox.interval-ms`） | 拉取 `PENDING` 且 `available_at ≤ now`，按 `id` 升序批量 ≤ 50 | 事件级重投 + 处理者幂等 |

- **可注入时钟**：全系统通过 `java.time.Clock` Bean 取时（`app.clock` 配置：`override-now`（ISO-8601，如 `2026-12-31T00:00:00+08:00`；仅当 `app.demo.clock-override-enabled=true` 时生效，默认 false）。演示/测试 profile 可开启以推进到超时点（对应 PRD §6.8、AC-13-05）。
- **手动触发端点**（ADMIN，演示/运维用）：`POST /api/v1/admin/jobs/bounty-scan`、`/attachment-cleanup`、`/outbox-redispatch`；同步执行一次后返回处理计数。默认生产 profile 不关闭调度，但演示可配合时钟覆盖复现超时场景。
- 任务实现：`@Scheduled(fixedDelayString = "${...}")` 置于 `scheduling`；任务方法内**逐条**调用公开用例并 catch 单条异常记录日志，不因单条失败中断整批；集群单实例部署（Compose），不加分布式锁。

---

## 7. 认证与授权设计（ADR-0004）

| 项 | 设计 |
|---|---|
| 登录 | `POST /api/v1/auth/login`：查 `users`（用户名或邮箱？**仅用户名**，按 PRD"用户名或密码错误"）→ BCrypt 校验 → `ACTIVE` 才签发；否则 401 `AUTH_BAD_CREDENTIALS`；被禁用 403 `AUTH_ACCOUNT_DISABLED` |
| 令牌 | JWT HS256，`sub = userId`，`iat/exp`（24h），无角色声明（角色每请求查库，保证任命/撤销即时生效）；密钥 `app.security.jwt.secret` 来自环境变量 |
| 过滤器 | `TokenAuthenticationFilter`：解析并验签 → 查 `iam.api` 获取 `{status, roles}` → 禁用或不存在则 401 `AUTH_TOKEN_INVALID`/`AUTH_ACCOUNT_DISABLED`；成功则写入 `SecurityContext`（`CurrentUser`） |
| 401 vs 403 | 未登录/令牌无效或过期/账号被禁用 → 401；已登录但角色或资源归属不允许 → 403（例外：交付/附件/草稿等按 PRD 用 404 防枚举，见契约） |
| 路由级 | Spring Security：`/api/v1/auth/**`、`GET /api/v1/bounties/**`（公开读）、`GET /api/v1/categories`、`GET /api/v1/skill-tags`、`GET /api/v1/leaderboard`、`/actuator/health` 匿名；`/api/v1/admin/**` 需 `ADMIN`；其余需认证 |
| 资源级 | 在**应用服务内**校验归属（发布者/承接者/当事人/接单仲裁员/上传者），`DeliveryAccessPolicy` 与争议 `isParty` 为显式规则；Controller 与前端不承担安全边界 |
| 密码 | BCrypt cost 10；日志与响应永不输出 `passwordHash`；异常提示不回显账号是否存在 |
| 管理员种子 | `admin` / `mowen` 由 DBA 种子脚本直接写 BCrypt 哈希（不走注册复杂度校验），仅 local/demo profile 说明，正式环境必须改密（PRD §8） |
| CORS | 允许来源 `app.cors.allowed-origins`（本地默认 `http://localhost:5173`）；方法 GET/POST/PUT/DELETE/PATCH/OPTIONS；允许头 `Authorization, Content-Type, X-Request-Id`；Compose 下同源经 Nginx 反代可省略跨域 |
| 上传安全 | 见 §8；`spring.servlet.multipart.max-file-size=25MB`、`max-request-size=60MB`，超限由 `GlobalExceptionHandler` 映射为 `ATTACHMENT_TOO_LARGE`(413)；应用层再按 20MB 精确校验（恰好 20MB 允许） |
| 防护 | MyBatis 参数化（禁止 `${}` 拼接）、输出转义（前端默认转义，禁止 `v-html` 渲染用户输入）、错误响应不含堆栈、日志脱敏（邮箱脱敏、无 Token/密码） |

---

## 8. 附件存储设计与下载安全（ADR-0008）

- **端口**（`delivery.application.port.AttachmentStorage`）：`StoredKey store(InputStream in, long size); InputStream open(StoredKey key); void delete(StoredKey key); boolean exists(StoredKey key)`。
- **默认实现** `LocalFileAttachmentStorage`：根目录 `app.attachment.storage-dir`（默认 `/data/uploads`，Compose 挂命名卷）；`key = UUID`，落盘路径 `{root}/{key[0..1]}/{key}`；先写 `*.tmp` 再原子 `move`；上传/下载全程流式（8KB 缓冲），不把整文件载入堆。
- **Nginx**：不映射 `/data/uploads`；`location /api/` 反代 `http://backend:8080`（保留 `Authorization`、`X-Request-Id`）；`client_max_body_size 60m`；超时按上传 20MB 设 `proxy_read_timeout 60s`。
- **上传流程**：`POST /api/v1/bounties/{bountyId}/attachments`（multipart）→ 鉴权（承接者 + `IN_PROGRESS` + 未过本轮截止）→ 事务内锁定悬赏行并校验 `STAGED` 配额 ≤ 10 → 流式读入临时流同时计算魔数/大小/文件名净化（`AttachmentPolicy`）→ 落盘 → 保存 `DeliveryAttachment(STAGED, expiresAt=now+24h)` → 返回元数据（不含路径）。失败删除临时文件。
- **下载流程**：`GET /api/v1/attachments/{attachmentId}/download` → 鉴权（`DeliveryAccessPolicy`；无权或不存在统一 404，未登录 401）→ 取附件与 `storageKey` → `StreamingResponseBody` 流式输出，响应头：`Content-Type: application/octet-stream`、`Content-Disposition: attachment; filename*=UTF-8''<URL 编码展示名>`、`X-Content-Type-Options: nosniff`、`Cache-Control: private, no-store`、`Content-Length`；日志记录 `operatorId/attachmentId/bountyId/result/disputeId?/traceId`，不记路径与内容。
- **清理**：见 §6；物理删除失败保留 `file_deleted_at IS NULL` 下轮重试；`BOUND` 不清理。
- **对账（可选脚本/任务）**：比对 `delivery_attachments.storage_key` 与实际文件，孤儿/缺失仅记日志（PRD NFR-10）。

---

## 9. 接口约定摘要（详见 `contracts/api-contract.md`）

- 前缀 `/api/v1`；JSON 请求/响应；字段命名 `camelCase`；枚举值为 `UPPER_SNAKE` 字符串。
- 成功响应统一包装：`{ "code": "OK", "data": <payload>, "traceId": "<id>" }`；下载接口返回二进制流不包装。
- 错误响应：`{ "code": "<ERROR_CODE>", "message": "<中文提示>", "fieldErrors": [{"field":"title","message":"..."}], "traceId": "<id>" }`，HTTP 状态按契约 §3 映射（400/401/403/404/409/413/415/500）。
- 分页：请求 `page`（≥1，默认 1）、`size`（1–50，默认 10，超限 400 `VALIDATION_FAILED`）；响应 `data = { items, page, size, total }`。
- 时间：接口输出 ISO-8601 带偏移（`2026-12-29T22:00:00+08:00`）；输入接受带偏移 ISO-8601；服务端以 Asia/Shanghai 判断截止；DB 存 UTC（ADR-0010）。
- 错误码集中定义于各 BC 的 `ErrorCode` 枚举 + `shared.error.CommonErrorCodes`；**实现期不得临时新增**，变更走契约变更流程。
- 幂等策略：所有涉资金/状态流转写接口依赖业务幂等键（`domain-model.md` §7.2）与条件更新；重复请求返回 409 或幂等成功，不产生双侧副作用。

---

## 10. 前端架构约定

```text
frontend/src/
├── api/            # 按 BC 划分的请求模块（auth.ts, bounty.ts, delivery.ts, dispute.ts, ledger.ts, notice.ts, admin.ts, reporting.ts）
├── components/     # 通用组件：StatusTag, EmptyState, ErrorState, PageHeader, UploadPanel, ConfirmDialog, RoleGate
├── layouts/        # PublicLayout（顶栏）、MemberLayout（侧栏+顶栏）、AdminLayout
├── views/          # 页面（与 docs/02-design/page-flow.md 路由一一对应）
├── stores/         # auth（token/user）、notice（unreadCount）、meta（categories/skillTags 缓存）
├── router/         # 路由表 + 守卫（requiresAuth / roles / title）
├── styles/         # tokens.css（落地 design-tokens.md）、base.css
├── utils/          # http.ts（Axios 实例）、format.ts（时间/积分）、download.ts（带令牌下载）
└── mocks/          # 后端未就绪时的接口 mock（不得改契约迁就实现）
```

- **请求层**：Axios 实例统一加 `Authorization: Bearer`；响应拦截器解包 `data`、错误统一按 `code` 映射提示并附带 `traceId`（可复制用于排障）；401 → 清空登录态并跳转 `/login?redirect=`；404/403 按页面规范呈现。
- **路由守卫**：`meta.requiresAuth` 未登录 → `/login?redirect=`；`meta.roles` 不含当前角色 → `/403`；页面级 404 由接口返回 `*_NOT_FOUND` 或资源禁止访问时呈现 `NotFound` 视图（不泄露存在性）。
- **下载**：`utils/download.ts` 用 Axios `responseType: 'blob'` 带令牌请求，从 `Content-Disposition` 解析文件名后 `URL.createObjectURL` 触发 `<a download>`；**禁止**用裸 `<a href>` 指向接口（无法带 JWT）。
- **令牌存储**：`localStorage`（键 `bh_token`）；登出清空并 `router.push('/login')`（无服务端登出接口）。
- **状态**：`auth`（token、user、roles）；`notice`（未读数，进入通知中心/轮询刷新，间隔 30s，登出/401 停止）；其余页面状态本地维护，不进全局。
- **UI 规范**：严格按 `docs/02-design/ui-spec.md` 与 `design-tokens.md`（四态：空/加载/错误/无权限；状态标签"图标 + 文字"，不仅靠颜色）。

---

## 11. 可观测性与配置

| 项 | 约定 |
|---|---|
| 健康检查 | `GET /actuator/health`（匿名）；Compose healthcheck 使用之 |
| TraceId | `TraceIdFilter` 读 `X-Request-Id` 或生成 UUID，写入 MDC `traceId`、响应头 `X-Trace-Id` 与响应体 `traceId`；日志 pattern 含 `%X{traceId}` |
| 日志 | 结构化（时间、级别、traceId、logger、message、关键业务键如 `bountyId`/`attachmentId`/`eventId`）；不打印密码、Token、邮箱明文（脱敏 `a***@x.com`）、文件内容、存储绝对路径 |
| 配置项 | `app.security.jwt.secret`、`app.security.jwt.expire-hours=24`、`app.cors.allowed-origins`、`app.attachment.storage-dir`、`app.attachment.max-file-size=20MB`、`app.attachment.max-round-total=50MB`、`app.attachment.max-per-round=5`、`app.attachment.max-staged-per-bounty=10`、`app.attachment.staged-ttl-hours=24`、`app.scheduler.bounty-scan.interval-ms=30000`、`app.scheduler.attachment-cleanup.interval-ms=600000`、`app.scheduler.outbox.interval-ms=1000`、`app.clock.override-now`、`app.demo.clock-override-enabled=false`；全部可用环境变量覆盖，`.env.example` 列出（由 DevOps 在 G6 整理） |
| API 文档 | `springdoc` `/swagger-ui` 仅在 `local`/`demo` profile 开启（生产关闭）；契约以 Markdown 契约文档为准 |

---

## 12. 非功能需求落地对照

| NFR | 落地设计 |
|---|---|
| NFR-01 性能 | 分页上限 50；列表查询只查投影列、按索引覆盖（见 `domain-model.md` §8 索引线索）；上传/下载流式；`OutboxDispatcher` 批量 ≤ 50；无 N+1（跨 BC 昵称批量装配：`UserQueryApi.getBriefs(List<Long>)`） |
| NFR-02 一致性与可靠性 | 本地事务 + 条件更新 + 幂等键 + Outbox 重试（§5）；重启后 outbox 继续投递 |
| NFR-03 安全 | §7、§8；密码 BCrypt、JWT 24h、资源级授权、上传双校验、下载逐请求鉴权、CORS 白名单、错误不泄露内部细节 |
| NFR-04 可运维 | `/actuator/health`、traceId、环境变量配置、Flyway、Compose 一键启动、命名卷持久化附件 |
| NFR-05 兼容与可用 | 桌面优先 ≥1024px、Chrome/Edge、时间东八区、字段级错误、危险操作二次确认（`ui-spec.md`） |
| NFR-06 可测试性 | `Clock` 注入 + `app.clock.override-now`；扫描/清理/outbox 间隔可配；管理员手动触发端点；种子数据由 G3 提供 |
| NFR-07 可维护性 | §4 ArchUnit 规则；domain 纯 POJO；领域规则单测（目标行覆盖 ≥ 80%） |
| NFR-08 数据量 | 索引线索覆盖 1 万悬赏 / 5 万流水 / 3 万附件；附件容量 20–50GB 由卷承载 |
| NFR-09 隐私合规 | 公开接口不返回邮箱；日志脱敏；种子数据虚构；全站"演示性虚拟积分"声明 |
| NFR-10 附件存储 | `AttachmentStorage` 端口；流式；multipart 上限映射业务错误；`file_deleted_at` 支持对账与重试 |

---

## 13. 环境基线

| 环境 | 启动方式 | 说明 |
|---|---|---|
| 本地开发 | `mvn spring-boot:run`（`local` profile）+ `npm run dev`（Vite 5173，代理 `/api` → 8080）；MySQL 可用本机或 `docker compose up mysql` | `app.demo.clock-override-enabled=true` 可按需开启 |
| 测试 | 后端 `mvn test`（领域单测不启容器；切片测试用 Testcontainers MySQL 可选）；前端 `npm run test:unit`；QA 接口/E2E 在 Compose 或 test profile 执行 | 定时间隔可调小（如 1000ms） |
| Compose 运行 | `docker compose up -d`（mysql、backend、frontend）；第一次启动 Flyway 自动迁移 + 种子数据 | 附件卷 `bh_uploads`；`admin/mowen` 仅演示 |

---

## 14. 风险与待确认技术决策

**需用户确认的关键技术决策（G2 门禁项）**

| 编号 | 决策 | 说明 |
|---|---|---|
| D-15 | 后端采用**模块化单体 + 单库 + 受控跨 BC 本地事务 + Outbox 最终一致**（不引入 MQ/Redis/微服务） | ADR-0001/0006；如未来拆分服务，需重做跨 BC 一致性与事件基础设施 |
| D-16 | 持久化采用 **MyBatis-Plus + 手写 PO/Converter**，领域层纯 POJO（不用 JPA 注解领域对象） | ADR-0002 |
| D-17 | 认证为 **Spring Security + JWT（24h、仅 userId、每请求查库）**，无刷新令牌与登出接口 | ADR-0004；安全与实现复杂度折中 |
| D-18 | 新增 **3 个管理员手动触发端点**（`/api/v1/admin/jobs/bounty-scan`、`/attachment-cleanup`、`/outbox-redispatch`）与 `app.clock.override-now` 时钟覆盖开关（演示/测试 profile 使用） | ADR-0009；用于可复现演示超时处理与补偿投递，默认关闭时钟覆盖 |
| D-19 | 接口统一使用**响应包装 + 业务错误码字符串**，错误码表以 `contracts/api-contract.md` §3 为准 | ADR-0005；前端与 QA 依此断言 |
| D-20 | 积分流水按**每账户一条**（`SETTLEMENT:{bountyId}:publisher` 或 `:assignee`），`ARBITRATION_SETTLEMENT` 同理 | 需 PM 在术语表补充说明（`context-map.md` §10 N-02） |

**风险**

| 风险 | 影响 | 缓解 |
|---|---|---|
| 跨 BC 本地事务违反"一个事务一个聚合"的教条 | 评审/答辩被质疑 | ADR-0006 明确受控例外与边界；可行时后续改为"命令 + 幂等消费" |
| Outbox 轮询延迟导致通知/信誉短暂落后 | 演示时"刚验收但信誉未变" | 轮询 1s；演示脚本等待刷新；单条失败重试 |
| 附件下载经应用流式输出，大文件占连接 | 并发下载慢 | 20MB 上限 + 流式 + Nginx/连接超时配置；不做 CDN（PRD Out of Scope） |
| 时间相关规则难以手测 | 超时用例不稳定 | Clock 覆盖 + 管理端触发端点 + 种子数据 |
| 管理员账号 `admin/mowen` 弱口令 | 安全风险 | 仅 local/demo；README/登录页提示；NFR-03 要求正式环境改密 |
| 契约文档为 Markdown，后续生成 YAML 有偏差 | 实现漂移 | 契约字段以 `api-contract.md` 为准并在 G3/G4 入口由 Architect 转 YAML + 校验；G4 需先冻结契约 |
