# 接口契约（API Contract）— BountyHub v1

> 本轮按 R-003 仅以 Markdown 承载契约；OpenAPI YAML（`contracts/openapi.yaml`）待用户允许生成非 md 产物后由本文件无损转写并 lint（G3/G4 入场前置条件）。**字段、错误码、状态码以本文件为唯一事实源。**

| 字段 | 内容 |
|---|---|
| 版本 | v0.2（G2，架构师 Agent；2026-12-30 按 ADR-0012 增补网关/流控错误码） |
| 日期 | 2026-12-29 |
| 任务 | T-004 |
| 上游 | `PRD.md` v0.3、`user-stories.md` v0.3、`glossary.md`、`context-map.md`、`domain-model.md`、`ARCHITECTURE.md` |
| 下游 | Backend（Controller/DTO）、Frontend（`api/*.js` 模块 + JSDoc 注释）、QA（接口断言）、G3（查询/筛选索引依据） |

## 1. 通用约定

| 项 | 约定 |
|---|---|
| Base Path | `/api/v1`；请求/响应 `application/json; charset=UTF-8`（上传为 `multipart/form-data`，下载为二进制流） |
| 命名 | JSON 字段 `camelCase`；枚举值为 `UPPER_SNAKE_CASE` 字符串；路径参数为正整数 ID |
| 认证 | `Authorization: Bearer <JWT>`；未登录或令牌无效返回 401（公开接口可匿名访问） |
| 成功响应 | HTTP 2xx + `{ "code": "OK", "data": <payload 或 null>, "traceId": "<string>" }`；创建成功使用 **201**，其余 **200**；不使用 204 |
| 失败响应 | HTTP 4xx/5xx + `{ "code": "<ERROR_CODE>", "message": "<中文提示>", "fieldErrors"?: [{"field":"<camelCase 字段>","message":"<原因>"}], "traceId": "<string>" }`；响应头 `X-Trace-Id` 同值 |
| 分页请求 | `page`（默认 1，≥1 整数）、`size`（默认 10，1–50；越界 → 400 `VALIDATION_FAILED`） |
| 分页响应 | `data = { "items": [...], "page": 1, "size": 10, "total": 0 }` |
| 时间 | 响应为 ISO-8601 带偏移（`2026-12-29T22:00:00+08:00`）；请求接受任意合法偏移（归一为瞬间）；截止判断以服务端 Asia/Shanghai 为准：`now < deadline` 允许，`now ≥ deadline` 拒绝 |
| 积分/比例 | JSON number 整型；预算 50–10000；比例 0–100 |
| 幂等 | 涉资金/状态流转接口以业务幂等键 + 条件更新保证"恰好一次"（`domain-model.md` §7.2）；重复请求按各接口说明返回 409 或幂等成功 |
| 校验错误 | 一律 400 `VALIDATION_FAILED` + `fieldErrors`（细分业务码见 §3）；缺失/类型错误/JSON 解析失败同此 |
| 列表默认排序 | 无特殊说明时 `createdAt desc, id desc` |
| 传输安全 | 生产建议全站 HTTPS；本契约不定义 Cookie / CSRF（纯 Bearer） |

**通用错误（所有接口可能返回）**

| HTTP | code | 说明 |
|---|---|---|
| 400 | `VALIDATION_FAILED` | 参数/字段校验失败、分页越界、枚举非法、JSON 解析失败 |
| 401 | `UNAUTHENTICATED` | 未携带令牌或格式错误 |
| 401 | `AUTH_TOKEN_INVALID` | 令牌无效/过期/对应用户不存在 |
| 403 | `AUTH_ACCOUNT_DISABLED` | 账号已被禁用（登录与持令牌请求统一） |
| 403 | `FORBIDDEN` | 已登录但无权执行该操作 |
| 409 | `CONCURRENT_MODIFICATION` | 并发冲突（乐观锁/条件更新失败） |
| 500 | `INTERNAL_ERROR` | 未预期异常（不透出堆栈/SQL/路径） |

## 2. 枚举字典

| 枚举 | 取值 |
|---|---|
| `RoleCode` | `MEMBER`、`ARBITER`、`ADMIN` |
| `UserStatus` | `ACTIVE`、`DISABLED` |
| `BountyStatus` | `DRAFT`、`OPEN`、`IN_PROGRESS`、`PENDING_ACCEPTANCE`、`DISPUTED`、`COMPLETED`、`CANCELLED` |
| `ApplicationStatus` | `PENDING`、`SELECTED`、`NOT_SELECTED`、`CLOSED` |
| `DeliveryRoundStatus` | `SUBMITTED`、`ACCEPTED`、`REJECTED` |
| `AttachmentStatus` | `STAGED`、`BOUND`、`DELETED`、`EXPIRED` |
| `DisputeSource` | `ASSIGNEE_APPEAL`、`FINAL_REJECTION` |
| `DisputeStatus` | `PENDING`、`ARBITRATING`、`RESOLVED` |
| `LedgerEntryType` | `INITIAL_GRANT`、`ESCROW_FREEZE`、`ESCROW_REFUND`、`SETTLEMENT`、`ARBITRATION_SETTLEMENT` |
| `LedgerRefType` | `BOUNTY`、`DISPUTE`、`USER` |
| `NoticeType` | `APPLICATION_RECEIVED`、`APPLICATION_SELECTED`、`APPLICATION_NOT_SELECTED`、`BOUNTY_CANCELLED`、`DELIVERY_SUBMITTED`、`DELIVERY_ACCEPTED`、`DELIVERY_REJECTED`、`AUTO_ACCEPTED`、`BOUNTY_OVERDUE_CANCELLED`、`DISPUTE_OPENED`、`DISPUTE_STATEMENT_ADDED`、`DISPUTE_CLAIMED`、`DISPUTE_RESOLVED` |
| `BountySort` | `latest`（默认）、`budgetDesc`、`deliveryDeadlineAsc` |

## 3. 业务错误码表

| HTTP | code | 适用接口（示例） | 触发条件 |
|---|---|---|---|
| 400 | `VALIDATION_FAILED` | 全部 | 字段长度/格式/范围不合法，分页越界，枚举非法，`attachmentIds` 超过 5 个，`deadline` 顺序/窗口不合法 |
| 400 | `ATTACHMENT_EMPTY` | 上传附件 | 文件为 0 字节 |
| 400 | `ATTACHMENT_NAME_INVALID` | 上传附件 | 文件名净化后为空或超 120 字符（含路径/控制字符被清除后） |
| 400 | `ROUND_ATTACHMENTS_TOO_LARGE` | 提交交付 | 引用附件合计 > 50 MB（`fieldErrors: attachmentIds`） |
| 401 | `AUTH_BAD_CREDENTIALS` | 登录 | 用户名不存在或密码错误（统一提示"用户名或密码错误"） |
| 403 | `AUTH_ACCOUNT_DISABLED` | 登录/任意认证接口 | 账号 `DISABLED`（登录时先校验口令再判状态；令牌请求直接 403） |
| 409 | `ADMIN_CANNOT_DISABLE_SELF` | 禁用用户 | 管理员禁用自己 |
| 404 | `USER_NOT_FOUND` | 用户/管理接口 | 用户不存在 |
| 409 | `USERNAME_TAKEN` | 注册 | 用户名重复（大小写不敏感） |
| 409 | `EMAIL_TAKEN` | 注册 | 邮箱重复（大小写不敏感） |
| 409 | `ARBITER_HAS_ACTIVE_DISPUTE` | 撤销仲裁员 | 该用户名下仍有 `ARBITRATING` 争议 |
| 404 | `CATEGORY_NOT_FOUND` | 分类接口 | 分类不存在 |
| 409 | `CATEGORY_NAME_TAKEN` | 分类新增/编辑 | 名称重复 |
| 409 | `CATEGORY_DISABLED` | 草稿创建/编辑/发布 | 分类已停用 |
| 404 | `BOUNTY_NOT_FOUND` | 悬赏接口 | 悬赏不存在，或为**他人草稿**（统一 404 防枚举） |
| 409 | `BOUNTY_STATUS_INVALID` | 悬赏/交付/争议动作 | 当前状态不允许该动作（如非 `IN_PROGRESS` 提交、非 `PENDING_ACCEPTANCE` 验收、已 `DISPUTED` 验收） |
| 409 | `BOUNTY_TERMINAL` | 悬赏/交付/争议动作 | 悬赏已处于 `COMPLETED`/`CANCELLED`（终态不可变） |
| 409 | `BOUNTY_DEADLINE_PASSED` | 申请/选定/取消 | `now ≥ recruitDeadlineAt` |
| 409 | `BOUNTY_PUBLISH_WINDOW_INVALID` | 发布 | 发布时时间窗口不满足 `now+1h ≤ recruitDeadlineAt`、`recruitDeadlineAt < deliveryDeadlineAt ≤ now+30d` |
| 409 | `LEDGER_INSUFFICIENT_POINTS` | 发布悬赏 | 发布者可用积分 < 预算 |
| 409 | `REPUTATION_TOO_LOW` | 申请承接 | 当前信誉分 < 悬赏最低信誉要求 |
| 409 | `APPLICATION_DUPLICATED` | 申请承接 | 已对该悬赏提交过申请 |
| 404 | `APPLICATION_NOT_FOUND` | 选定承接者/申请详情 | 申请不存在或不属于该悬赏 |
| 409 | `APPLICATION_STATUS_INVALID` | 选定承接者 | 所选申请不是 `PENDING` |
| 409 | `SUBMIT_DEADLINE_PASSED` | 上传附件/提交交付 | `now ≥ currentSubmitDeadlineAt` |
| 409 | `ACCEPT_DEADLINE_PASSED` | 验收/驳回/提起仲裁 | `now ≥ acceptDeadlineAt` |
| 400 | `TOO_MANY_ATTACHMENTS` | 提交交付 | 引用附件超过 5 个 |
| 404 | `DELIVERY_NOT_FOUND` | 交付历史/提交交付 | 悬赏不存在；或调用方既非发布者/承接者、又不满足仲裁员只读条件（统一 404，不泄露） |
| 404 | `ATTACHMENT_NOT_FOUND` | 删除/下载/提交引用 | 附件不存在；或调用方无权（非上传者访问 `STAGED`、非双方且非授权仲裁员访问 `BOUND`）；或引用校验不通过（不存在/非本人/非本悬赏/已绑定/已过期/已删除） |
| 409 | `ATTACHMENT_STATE_INVALID` | 删除附件 | 上传者对非 `STAGED` 附件（如 `BOUND`/`DELETED`/`EXPIRED`）执行删除 |
| 409 | `ATTACHMENT_STAGED_LIMIT_EXCEEDED` | 上传附件 | 同一（悬赏, 上传者）`STAGED` 已达 10 个 |
| 413 | `ATTACHMENT_TOO_LARGE` | 上传附件 | 单文件 > 20 MB（恰好 20 MB 允许；multipart 超限同样映射到此码） |
| 415 | `ATTACHMENT_TYPE_NOT_ALLOWED` | 上传附件 | 扩展名不在白名单，或扩展名与魔数家族不一致 |
| 500 | `ATTACHMENT_FILE_MISSING` | 下载附件 | 元数据存在但物理文件缺失/存储不可用（不泄露路径） |
| 404 | `DISPUTE_NOT_FOUND` | 争议接口 | 争议不存在 |
| 409 | `DISPUTE_ALREADY_EXISTS` | 提起仲裁 | 该悬赏已有争议 |
| 403 | `ARBITER_CONFLICT_OF_INTEREST` | 仲裁员接单 | 仲裁员是该争议原告或被告（回避） |
| 409 | `DISPUTE_ALREADY_CLAIMED` | 仲裁员接单 | 并发接单失败，已被他人接单 |
| 409 | `DISPUTE_STATUS_INVALID` | 陈述/接单/裁决 | 当前状态不允许（如 `RESOLVED` 后陈述或二次裁决、`PENDING` 时裁决） |
| 409 | `DISPUTE_STATEMENT_LIMIT_EXCEEDED` | 追加陈述 | 该方已追加 3 条 |
| 404 | `NOTIFICATION_NOT_FOUND` | 标记已读 | 通知不存在 |
| 409 | `LEDGER_IDEMPOTENCY_CONFLICT` | 内部/发布 | 同幂等键但业务参数不一致（正常流程不应触发，预留对账） |
| 429 | `RATE_LIMITED` | 网关/Sentinel 限流 | 触发路由/接口/热点参数限流；响应头带 `Retry-After`（秒）；统一错误体 |
| 503 | `SERVICE_UNAVAILABLE` | 网关熔断 / 服务间调用 | 下游不可用或熔断；**写操作快速失败不伪装成功**，客户端携带幂等键重试 |
| 503 | `SERVICE_DEGRADED` | 降级返回 | 读接口降级（依赖熔断/缓存不可用时）；提示稍后重试 |

> 契约裁决（对齐 AC 中"以契约为准"）：① 提交交付引用非法附件（不存在/非本人/非本悬赏/已绑定/过期/已删除）→ **404 `ATTACHMENT_NOT_FOUND`**，数量 >5 → 400 `TOO_MANY_ATTACHMENTS`（`fieldErrors` 指向 `attachmentIds`）；两者均整单拒绝、无部分绑定。② 交付历史/附件下载对非授权者统一 **404**；争议详情对非授权已登录用户 **403**（AC-20-04、AC-18-06）。③ 管理员禁用自己 → 409。④ 登录：口令错误 401 `AUTH_BAD_CREDENTIALS`，口令正确但禁用 403 `AUTH_ACCOUNT_DISABLED`。

## 4. 公共数据结构

```text
UserBrief          { id: Long, nickname: String, avatarUrl: String|null }
CategoryView       { id, name, sortOrder, active, createdAt, updatedAt }
SkillTagView       { code, name }
SelfUserView       { id, username, email, nickname, bio, avatarUrl, skillTags: [SkillTagView], roles: [RoleCode], status, createdAt }
AdminUserView      { id, username, email, nickname, roles: [RoleCode], status, createdAt }
PublicUserView     { id, nickname, bio, avatarUrl, skillTags: [SkillTagView],
                     reputation: { score, completedAsAssignee, completedAsPublisher },
                     recentReputationRecords: [ReputationRecordView] /* ≤20，createdAt desc */ }
ReputationRecordView { id, delta: int, scoreAfter: int, reason: String, refType: "BOUNTY"|"DISPUTE"|null, refId: Long|null, createdAt }
BountyCard         { id, title, category: {id,name}, skillTags: [SkillTagView], budget, status,
                     publisher: UserBrief, recruitDeadlineAt, deliveryDeadlineAt, createdAt }
BountyDetailView   { id, title, description, category: {id,name}, skillTags: [SkillTagView], budget,
                     minReputation, maxRevisions, status,
                     publisher: { id, nickname, avatarUrl|null, reputation: {score, completedAsAssignee, completedAsPublisher} },
                     recruitDeadlineAt, deliveryDeadlineAt, currentSubmitDeadlineAt|null, acceptDeadlineAt|null,
                     assignee: UserBrief|null, submittedRounds: int, lastSubmittedAt: DateTime|null,
                     createdAt, updatedAt,
                     viewer: { role: "PUBLISHER"|"ASSIGNEE"|"NONE", canApply: bool,
                               myApplicationStatus: ApplicationStatus|null, canManageDelivery: bool } }
ApplicationView    { id, bountyId, applicant: UserBrief, note, status, createdAt }
AttachmentView     { id, bountyId, displayName, sizeBytes, mediaType, status: "STAGED", expiresAt, uploadedAt }
AttachmentMetaView { id, displayName, sizeBytes, mediaType, uploadedAt }   /* 不含存储 key/路径 */
DeliveryRoundView  { roundNo, summary, linkUrl|null, status: DeliveryRoundStatus,
                     submittedAt, acceptedAt|null, rejectedAt|null, rejectReason|null,
                     acceptDeadlineAt|null, attachments: [AttachmentMetaView] }
WalletView         { available, frozen, total }
LedgerEntryView    { id, entryType, availableDelta, frozenDelta, availableAfter, frozenAfter,
                     refType: LedgerRefType, refId: Long|null, remark: String|null, createdAt }
NotificationView   { id, type: NoticeType, title, content, link, read: bool, readAt|null, createdAt }
```

> `viewer` 字段由服务端计算（匿名请求时 `role="NONE"`、`myApplicationStatus=null`、`canApply=false`、`canManageDelivery=false`）；`viewer` 仅用于前端呈现，**不构成授权依据**（服务端每个写接口独立校验）。

## 5. 接口清单

| # | 方法 | 路径 | 用途 | 权限 | FR / US |
|---|---|---|---|---|---|
| 1 | POST | `/auth/register` | 注册（自动登录返回令牌） | 公开 | FR-01 / US-01 |
| 2 | POST | `/auth/login` | 登录 | 公开 | FR-01 / US-01 |
| 3 | GET | `/users/me` | 我的账号资料 | 登录 | FR-02 / US-02 |
| 4 | PUT | `/users/{userId}` | 编辑本人资料 | 本人 | FR-02 / US-02 |
| 5 | GET | `/users/{userId}` | 公开个人主页 | 公开 | FR-26 / US-21 |
| 6 | GET | `/users/{userId}/reputation-records` | 我的全部信誉记录（分页） | 本人 | FR-26 / US-21 |
| 7 | GET | `/skill-tags` | 预置技能标签 | 公开 | FR-05 / US-02、US-04 |
| 8 | GET | `/categories` | 启用中分类 | 公开 | FR-05 / US-03、US-04 |
| 9 | GET | `/admin/users` | 用户检索 | ADMIN | FR-04 / US-23 |
| 10 | POST | `/admin/users/{userId}/disable` | 禁用用户 | ADMIN | FR-04 / US-23 |
| 11 | POST | `/admin/users/{userId}/enable` | 启用用户 | ADMIN | FR-04 / US-23 |
| 12 | POST | `/admin/users/{userId}/arbiter-role` | 任命仲裁员 | ADMIN | FR-04 / US-23 |
| 13 | DELETE | `/admin/users/{userId}/arbiter-role` | 撤销仲裁员 | ADMIN | FR-04 / US-23 |
| 14 | GET | `/admin/categories` | 全部分类（含停用） | ADMIN | FR-05 / US-23 |
| 15 | POST | `/admin/categories` | 新增分类 | ADMIN | FR-05 / US-23 |
| 16 | PUT | `/admin/categories/{categoryId}` | 编辑分类名称/排序 | ADMIN | FR-05 / US-23 |
| 17 | POST | `/admin/categories/{categoryId}/disable` | 停用分类 | ADMIN | FR-05 / US-23 |
| 18 | POST | `/admin/categories/{categoryId}/enable` | 启用分类 | ADMIN | FR-05 / US-23 |
| 19 | GET | `/bounties` | 悬赏大厅（筛选/排序/分页） | 公开 | FR-11 / US-03 |
| 20 | GET | `/bounties/{bountyId}` | 悬赏详情（含公开摘要） | 公开（草稿仅发布者） | FR-11 / US-03 |
| 21 | POST | `/bounties` | 创建草稿 | 登录 | FR-06 / US-04 |
| 22 | PUT | `/bounties/{bountyId}` | 编辑草稿 | 发布者且 `DRAFT` | FR-06 / US-04 |
| 23 | DELETE | `/bounties/{bountyId}` | 删除草稿 | 发布者且 `DRAFT` | FR-06 / US-04 |
| 24 | POST | `/bounties/{bountyId}/publish` | 发布并冻结预算 | 发布者且 `DRAFT` | FR-07 / US-05 |
| 25 | POST | `/bounties/{bountyId}/cancel` | 取消招募中悬赏 | 发布者且 `OPEN` 未截止 | FR-08 / US-06 |
| 26 | POST | `/bounties/{bountyId}/applications` | 申请承接 | 登录成员 | FR-09 / US-08 |
| 27 | GET | `/bounties/{bountyId}/applications` | 查看该悬赏申请列表 | 发布者 | FR-09/FR-10 / US-09 |
| 28 | POST | `/bounties/{bountyId}/selection` | 选定承接者 | 发布者 | FR-10 / US-09 |
| 29 | POST | `/bounties/{bountyId}/attachments` | 上传交付附件（暂存） | 承接者 | FR-32 / US-26 |
| 30 | GET | `/bounties/{bountyId}/attachments` | 我的暂存附件列表 | 承接者（上传者） | FR-32 / US-26 |
| 31 | DELETE | `/attachments/{attachmentId}` | 删除暂存附件 | 上传者且 `STAGED` | FR-32 / US-26 |
| 32 | GET | `/attachments/{attachmentId}/download` | 下载附件（流） | 双方；争议 `ARBITRATING` 本案接单仲裁员只读 | FR-33 / US-27 |
| 33 | POST | `/bounties/{bountyId}/deliveries` | 提交交付（绑定 0–5 附件） | 承接者 | FR-13 / US-10 |
| 34 | GET | `/bounties/{bountyId}/deliveries` | 交付历史 | 双方；争议 `ARBITRATING` 本案接单仲裁员只读 | FR-17、FR-33 / US-27 |
| 35 | POST | `/bounties/{bountyId}/acceptance` | 验收通过 | 发布者 | FR-14 / US-11 |
| 36 | POST | `/bounties/{bountyId}/rejection` | 驳回（可重提或终局转仲裁） | 发布者 | FR-15 / US-12 |
| 37 | POST | `/bounties/{bountyId}/disputes` | 承接者提起仲裁 | 承接者 | FR-20 / US-16 |
| 38 | GET | `/me/bounties` | 我发布的 | 登录 | FR-12 / US-07 |
| 39 | GET | `/me/applications` | 我申请的 | 登录 | FR-12 / US-07 |
| 40 | GET | `/me/assigned-bounties` | 我承接的 | 登录 | FR-12 / US-07 |
| 41 | GET | `/me/wallet` | 我的钱包 | 登录 | FR-18 / US-14 |
| 42 | GET | `/me/ledger-entries` | 我的流水（可分类型） | 登录 | FR-18 / US-14 |
| 43 | GET | `/me/notifications` | 通知列表 | 登录 | FR-28 / US-22 |
| 44 | GET | `/me/notifications/unread-count` | 未读数 | 登录 | FR-28 / US-22 |
| 45 | POST | `/me/notifications/{notificationId}/read` | 单条标记已读（幂等） | 本人 | FR-28 / US-22 |
| 46 | POST | `/me/notifications/read-all` | 全部标记已读 | 本人 | FR-28 / US-22 |
| 47 | GET | `/disputes/mine` | 我的争议 | 登录 | FR-24 / US-20 |
| 48 | GET | `/disputes/queue` | 仲裁队列（ARBITER：全部 `PENDING` + 本人 `ARBITRATING`；ADMIN：全部） | ARBITER / ADMIN | FR-24 / US-20 |
| 49 | GET | `/disputes/{disputeId}` | 争议详情 | 当事人 / `PENDING` 时仲裁员 / 接单仲裁员（`ARBITRATING`、`RESOLVED`）/ ADMIN | FR-24 / US-20 |
| 50 | POST | `/disputes/{disputeId}/statements` | 追加陈述 | 当事人 | FR-21 / US-17 |
| 51 | POST | `/disputes/{disputeId}/claim` | 仲裁员接单 | ARBITER 且非当事人 | FR-22 / US-18 |
| 52 | POST | `/disputes/{disputeId}/ruling` | 裁决分账 | 接单仲裁员 | FR-23 / US-19 |
| 53 | GET | `/leaderboard` | 信誉排行榜 Top20 | 公开 | FR-27 / US-24 |
| 54 | GET | `/admin/overview` | 管理概览 | ADMIN | FR-29 / US-25 |
| 55 | POST | `/admin/jobs/bounty-scan` | 手动触发到期扫描 | ADMIN | FR-16 / US-13 |
| 56 | POST | `/admin/jobs/attachment-cleanup` | 手动触发附件清理 | ADMIN | FR-16 / FR-32 / US-26 |
| 57 | POST | `/admin/jobs/outbox-redispatch` | 复位 `FAILED` outbox 事件 | ADMIN | NFR-02（ADR-0009） |

> 说明：接口 55–57 为 ADR-0009 的演示/运维补充（需用户确认 D-18），不替代后台定时调度；接口 37 亦承载 §"终局驳回自动建争议"的对应查询（争议详情经 49 查询）。

## 6. 接口明细

### 6.1 账户与权限

**1 `POST /auth/register`** — 公开
- 请求：`{ "username": "string 3–20 [A-Za-z0-9_]", "email": "合法邮箱 ≤100", "password": "8–32 且含字母与数字" }`
- 响应 201：`{ "token": "<JWT>", "tokenType": "Bearer", "expiresAt": DateTime, "user": SelfUserView }`（注册即登录；新用户 `MEMBER`、可用 1000、冻结 0、信誉 100、`INITIAL_GRANT` 流水 1 条）
- 错误：400 `VALIDATION_FAILED`；409 `USERNAME_TAKEN` / `EMAIL_TAKEN`

**2 `POST /auth/login`** — 公开
- 请求：`{ "username", "password" }`
- 响应 200：`{ "token", "tokenType": "Bearer", "expiresAt", "user": SelfUserView }`
- 错误：400；401 `AUTH_BAD_CREDENTIALS`（统一"用户名或密码错误"）；403 `AUTH_ACCOUNT_DISABLED`

**3 `GET /users/me`** — 登录 → 200 `SelfUserView`

**4 `PUT /users/{userId}`** — 本人
- 请求：`{ "nickname": "1–30 必填", "bio": "≤200 可空", "avatarUrl": "http/https ≤500 或 null", "skillTags": ["预置标签编码 0–10 个，不重复"] }`
- 响应 200：`SelfUserView`；字段外字段（角色/积分/信誉/邮箱等）一律忽略
- 错误：400；403 `FORBIDDEN`（非本人；AC-02-04）；404 `USER_NOT_FOUND`

**5 `GET /users/{userId}`** — 公开 → 200 `PublicUserView`（不含邮箱/用户名/钱包）；错误 404 `USER_NOT_FOUND`

**6 `GET /users/{userId}/reputation-records?page=&size=`** — 本人
- 响应 200：分页 `ReputationRecordView`（`createdAt desc, id desc`）
- 错误：403 `FORBIDDEN`（非本人）；404 `USER_NOT_FOUND`

**7 `GET /skill-tags`** — 公开 → 200 `[SkillTagView]`（按 `sortOrder asc, code asc`）

**8 `GET /categories`** — 公开 → 200 `[CategoryView]`（仅启用，`sortOrder asc, id asc`）

### 6.2 管理后台

**9 `GET /admin/users?keyword=&role=&status=&page=&size=`** — ADMIN
- 过滤：`keyword`（匹配 username 或 nickname，LIKE，≤50）、`role`、`status`；响应分页 `AdminUserView`（`id asc`）

**10 `POST /admin/users/{userId}/disable`** — ADMIN → 200 `AdminUserView`；错误：404 `USER_NOT_FOUND`；409 `ADMIN_CANNOT_DISABLE_SELF`；重复禁用幂等成功。禁用后该用户既有令牌任意请求 → 403 `AUTH_ACCOUNT_DISABLED`

**11 `POST /admin/users/{userId}/enable`** — ADMIN → 200 `AdminUserView`；幂等
  
**12 `POST /admin/users/{userId}/arbiter-role`** — ADMIN → 200 `AdminUserView`；幂等（已具备则直接成功）

**13 `DELETE /admin/users/{userId}/arbiter-role`** — ADMIN → 200 `AdminUserView`（移除 `ARBITER`，保留 `MEMBER`）；错误：404；409 `ARBITER_HAS_ACTIVE_DISPUTE`（其名下存在 `ARBITRATING` 争议）；无 `ARBITER` 时幂等成功

**14 `GET /admin/categories`** — ADMIN → 200 `[CategoryView]`（含停用，`sortOrder asc, id asc`）

**15 `POST /admin/categories`** — ADMIN；请求 `{ "name": "2–20 必填", "sortOrder": "0–999 整数，默认 0" }` → 201 `CategoryView`；错误：400；409 `CATEGORY_NAME_TAKEN`

**16 `PUT /admin/categories/{categoryId}`** — ADMIN；请求同 15 → 200 `CategoryView`；错误：400；404 `CATEGORY_NOT_FOUND`；409 `CATEGORY_NAME_TAKEN`

**17/18 `POST /admin/categories/{categoryId}/disable`｜`/enable`** — ADMIN → 200 `CategoryView`（幂等）；错误 404 `CATEGORY_NOT_FOUND`。单独 `DELETE` 不提供（分类不可物理删除，FR-05）

### 6.3 悬赏

**19 `GET /bounties`** — 公开
- 查询参数：`status`（默认 `OPEN`；可选非 `DRAFT` 六态；传 `DRAFT` → 400）、`categoryId`、`skillTag`（单个编码）、`keyword`（≤50，标题/描述模糊）、`budgetMin`、`budgetMax`（50–10000，且 `min ≤ max`）、`sort`（`latest`/`budgetDesc`/`deliveryDeadlineAsc`）、`page`、`size`
- 语义：条件 AND；`latest = createdAt desc, id desc`；`budgetDesc = budget desc, id desc`；`deliveryDeadlineAsc = deliveryDeadlineAt asc, id asc`；无结果返回空 `items`
- 响应 200：分页 `BountyCard`（永不返回 `DRAFT`）

**20 `GET /bounties/{bountyId}`** — 公开（草稿仅发布者）
- 响应 200：`BountyDetailView`；公开摘要 `submittedRounds` + `lastSubmittedAt` 对所有可见；**不含**交付说明/链接/附件/驳回理由/争议信息
- 错误：404 `BOUNTY_NOT_FOUND`（不存在或他人草稿）

**21 `POST /bounties`** — 登录
- 请求：`{ title 5–60, description 20–2000, categoryId, skillTags 1–5, budget 50–10000, minReputation 0–150 默认 0, maxRevisions 0–3 默认 2, recruitDeadlineAt, deliveryDeadlineAt }`
- 校验：`now+1h ≤ recruitDeadlineAt`；`recruitDeadlineAt < deliveryDeadlineAt ≤ now+30d`；分类启用中（`409 CATEGORY_DISABLED`）；标签合法
- 响应 201：`BountyDetailView`（`status=DRAFT`，无账本流水）
- 错误：400 `VALIDATION_FAILED`；409 `CATEGORY_DISABLED`

**22 `PUT /bounties/{bountyId}`** — 发布者且 `DRAFT`；请求同 21 → 200 `BountyDetailView`；错误：400；403（他人非草稿资源）；404 `BOUNTY_NOT_FOUND`（不存在/他人草稿）；409 `BOUNTY_STATUS_INVALID` / `CATEGORY_DISABLED`

**23 `DELETE /bounties/{bountyId}`** — 发布者且 `DRAFT` → 200 `data=null`；错误同上；删除后再查 404

**24 `POST /bounties/{bountyId}/publish`** — 发布者且 `DRAFT`，无请求体
- 响应 200：`BountyDetailView`（`status=OPEN`）；同事务产生 `ESCROW_FREEZE`
- 错误：403；404；409 `BOUNTY_STATUS_INVALID`（含并发重复发布）/ `CATEGORY_DISABLED` / `BOUNTY_PUBLISH_WINDOW_INVALID` / `LEDGER_INSUFFICIENT_POINTS`

**25 `POST /bounties/{bountyId}/cancel`** — 发布者，无请求体
- 响应 200：`BountyDetailView`（`status=CANCELLED`）；`PENDING` 申请置 `CLOSED`；`ESCROW_REFUND`；通知经事件
- 错误：403；404；409 `BOUNTY_STATUS_INVALID`（非 `OPEN`）、`BOUNTY_DEADLINE_PASSED`（`OPEN` 但已到招募截止）

**26 `POST /bounties/{bountyId}/applications`** — 登录成员
- 请求：`{ "note": "20–500 字" }`
- 响应 201：`ApplicationView`（`status=PENDING`）
- 错误：400；403 `FORBIDDEN`（发布者申请自己的悬赏）；404 `BOUNTY_NOT_FOUND`（不存在/他人草稿）；409 `BOUNTY_STATUS_INVALID`、`BOUNTY_DEADLINE_PASSED`、`REPUTATION_TOO_LOW`、`APPLICATION_DUPLICATED`

**27 `GET /bounties/{bountyId}/applications?status=&page=&size=`** — 发布者
- 响应 200：分页 `ApplicationView`（`createdAt asc, id asc`）；错误：403（非发布者）；404（不存在/草稿场景）；`status` 传非法枚举 → 400

**28 `POST /bounties/{bountyId}/selection`** — 发布者
- 请求：`{ "applicationId": Long }`
- 响应 200：`BountyDetailView`（`status=IN_PROGRESS`、`assignee` 已填、`currentSubmitDeadlineAt = deliveryDeadlineAt`）；同悬赏其余 `PENDING` 申请 → `NOT_SELECTED`
- 错误：400；403；404 `APPLICATION_NOT_FOUND`（不存在/不属于该悬赏）；409 `BOUNTY_STATUS_INVALID`、`BOUNTY_DEADLINE_PASSED`、`APPLICATION_STATUS_INVALID`、`CONCURRENT_MODIFICATION`（并发选定仅一人成功）

### 6.4 交付、附件与验收

**29 `POST /bounties/{bountyId}/attachments`** — 承接者；`multipart/form-data`，字段 `file`（必填，单文件）
- 响应 201：`AttachmentView`（`status=STAGED`，`expiresAt = uploadedAt + 24h`）
- 错误：400 `ATTACHMENT_EMPTY` / `ATTACHMENT_NAME_INVALID` / `VALIDATION_FAILED`（缺 `file` 部件）；401；403 `FORBIDDEN`（非该悬赏承接者，含发布者/其他成员/ARBITER/ADMIN）；404 `BOUNTY_NOT_FOUND`；409 `BOUNTY_STATUS_INVALID`（非 `IN_PROGRESS`）、`SUBMIT_DEADLINE_PASSED`、`ATTACHMENT_STAGED_LIMIT_EXCEEDED`（=10）；413 `ATTACHMENT_TOO_LARGE`；415 `ATTACHMENT_TYPE_NOT_ALLOWED`

**30 `GET /bounties/{bountyId}/attachments?status=STAGED`** — 承接者（上传者）
- 响应 200：`[AttachmentView]`（`uploadedAt asc, id asc`）；`status` 缺省/仅 `STAGED`（其他值 → 400）
- 错误：403 `FORBIDDEN`（非承接者，发布者亦不可）；404 `BOUNTY_NOT_FOUND`

**31 `DELETE /attachments/{attachmentId}`** — 上传者且 `STAGED`
- 响应 200：`data=null`（`status=DELETED`，物理文件由清理任务删除）
- 错误：404 `ATTACHMENT_NOT_FOUND`（不存在/非上传者）；409 `ATTACHMENT_STATE_INVALID`（非 `STAGED`）

**32 `GET /attachments/{attachmentId}/download`** — 双方；或争议 `ARBITRATING` 且本人为 `arbiterId` 的 `BOUND` 附件（只读）
- 响应 200：二进制流，响应头：`Content-Type: application/octet-stream`、`Content-Disposition: attachment; filename*=UTF-8''<URL 编码 displayName>`、`X-Content-Type-Options: nosniff`、`Cache-Control: private, no-store`、`Content-Length`
- 错误：401 `UNAUTHENTICATED`/`AUTH_TOKEN_INVALID`；404 `ATTACHMENT_NOT_FOUND`（不存在/无权/`STAGED` 非上传者/`ADMIN`/未接单仲裁员/`RESOLVED` 后原仲裁员）；500 `ATTACHMENT_FILE_MISSING`

**33 `POST /bounties/{bountyId}/deliveries`** — 承接者
- 请求：`{ "summary": "10–1000 字必填", "linkUrl": "http/https ≤500 可选", "attachmentIds": [Long, 0–5 个] }`
- 响应 201：`DeliveryRoundView`（`roundNo = rejectionCount + 1`、`status=SUBMITTED`、`attachments` 为绑定后的元数据、`acceptDeadlineAt = submittedAt + 7d`）
- 原子性：轮次创建 + 附件绑定 + 悬赏状态迁移 + outbox 同事务；任一附件非法整单拒绝无部分绑定
- 错误：400 `VALIDATION_FAILED`（summary/link 不合法）、`TOO_MANY_ATTACHMENTS`（>5）、`ROUND_ATTACHMENTS_TOO_LARGE`（>50MB）；403 `FORBIDDEN`（非承接者）；404 `BOUNTY_NOT_FOUND`、`ATTACHMENT_NOT_FOUND`（引用不存在/非本人/非本悬赏/已绑定/过期/已删除）；409 `BOUNTY_STATUS_INVALID`、`SUBMIT_DEADLINE_PASSED`、`CONCURRENT_MODIFICATION`（并发重复提交）

**34 `GET /bounties/{bountyId}/deliveries`** — 双方；争议 `ARBITRATING` 本案接单仲裁员只读
- 响应 200：`{ "bountyId": Long, "accessMode": "PARTY"|"ARBITER_READONLY", "rounds": [DeliveryRoundView] }`，`rounds` 固定按 `roundNo` **升序**
- 错误：401；404 `DELIVERY_NOT_FOUND`（悬赏不存在，或调用方非发布者/承接者/授权仲裁员；含 `PENDING` 阶段仲裁员、`RESOLVED` 后原仲裁员、`ADMIN`）

**35 `POST /bounties/{bountyId}/acceptance`** — 发布者，无请求体
- 响应 200：`DeliveryRoundView`（`status=ACCEPTED`）；同事务 `SETTLEMENT` + 悬赏 `COMPLETED`（并发重复仅一次成功）
- 错误：403 `FORBIDDEN`；404 `DELIVERY_NOT_FOUND`/`BOUNTY_NOT_FOUND`；409 `BOUNTY_STATUS_INVALID`、`ACCEPT_DEADLINE_PASSED`、`CONCURRENT_MODIFICATION`

**36 `POST /bounties/{bountyId}/rejection`** — 发布者
- 请求：`{ "reason": "5–500 字必填" }`
- 响应 200：`{ "round": DeliveryRoundView /* status=REJECTED */, "rejectionCount": int, "finalRejection": bool, "bountyStatus": "IN_PROGRESS"|"DISPUTED", "disputeId": Long|null, "currentSubmitDeadlineAt": DateTime|null }`
- 语义：`finalRejection=false` 时 `currentSubmitDeadlineAt = max(deliveryDeadlineAt, rejectedAt + 72h)`；`true` 时自动创建争议（`FINAL_REJECTION`，`disputeId` 返回，通知双方）
- 错误：400；403；404；409 `BOUNTY_STATUS_INVALID`、`ACCEPT_DEADLINE_PASSED`、`CONCURRENT_MODIFICATION`

### 6.5 工作台与钱包

**38 `GET /me/bounties?status=&page=&size=`** — 登录 → 分页 `BountyCard` + `submittedRounds`（我发布的，全部状态；`createdAt desc, id desc`）

**39 `GET /me/applications?status=&page=&size=`** — 登录 → 分页 `MyApplicationView { id, note, status, createdAt, bounty: { id, title, status, budget, publisher: UserBrief, recruitDeadlineAt } }`（`createdAt desc`）

**40 `GET /me/assigned-bounties?page=&size=`** — 登录 → 分页 `{ id, title, status, budget, publisher: UserBrief, rejectionCount, currentSubmitDeadlineAt|null, acceptDeadlineAt|null, submittedRounds }`（`updatedAt desc, id desc`）

**41 `GET /me/wallet`** — 登录 → 200 `WalletView`（`total = available + frozen`）

**42 `GET /me/ledger-entries?type=&page=&size=`** — 登录 → 分页 `LedgerEntryView`（`createdAt desc, id desc`）；`type` 非法 → 400

### 6.6 通知

**43 `GET /me/notifications?unreadOnly=false&page=&size=`** — 登录 → 分页 `NotificationView`（`createdAt desc, id desc`），仅本人

**44 `GET /me/notifications/unread-count`** — 登录 → `{ "unreadCount": int }`

**45 `POST /me/notifications/{notificationId}/read`** — 登录 → 200 `{ "id", "read": true, "readAt": DateTime }`（幂等，已读重复调用返回首次 `readAt`）；404 `NOTIFICATION_NOT_FOUND`；403 `FORBIDDEN`（非本人通知，AC-22-05）

**46 `POST /me/notifications/read-all`** — 登录 → 200 `{ "updatedCount": int }`（仅本人未读，不影响他人）

### 6.7 争议仲裁

**37 `POST /bounties/{bountyId}/disputes`** — 承接者
- 请求：`{ "reason": "10–500 字", "evidenceUrl": "http/https ≤500 可选" }`
- 响应 201：`DisputeDetailView`（`source=ASSIGNEE_APPEAL`、`status=PENDING`；悬赏 → `DISPUTED`；通知发布者）
- 错误：400；403 `FORBIDDEN`；404 `BOUNTY_NOT_FOUND`；409 `BOUNTY_STATUS_INVALID`、`ACCEPT_DEADLINE_PASSED`、`DISPUTE_ALREADY_EXISTS`

**47 `GET /disputes/mine?status=&source=&page=&size=`** — 登录 → 分页 `DisputeCard { id, bountyId, bountyTitle, source, status, claimant: UserBrief, respondent: UserBrief, arbiter: UserBrief|null, ratio: int|null, role: "CLAIMANT"|"RESPONDENT", createdAt, claimedAt|null, resolvedAt|null }`（`createdAt desc, id desc`）

**48 `GET /disputes/queue?status=&source=&page=&size=`** — ARBITER / ADMIN
- ARBITER：`PENDING` 全部 + 分配给本人 `ARBITRATING`（忽略 `status` 参数中的其他取值——传 `RESOLVED` 返回空集）；ADMIN：全部状态，可用 `status`/`source` 过滤
- 响应 200：分页 `DisputeCard`（`role` 字段对仲裁员/管理员固定 `null`）；非 ARBITER/ADMIN → 403 `FORBIDDEN`

**49 `GET /disputes/{disputeId}`** — 访问规则：当事人（原告/被告）；`PENDING` 时任意 ARBITER；`ARBITRATING`/`RESOLVED` 时仅接单仲裁员；ADMIN 始终可看
- 响应 200：`DisputeDetailView { id, bountyId, bounty: { id, title, budget, status }, source, status, claimant: UserBrief, respondent: UserBrief, arbiter: UserBrief|null, initialReason, initialEvidenceUrl|null, statements: [{ id, author: UserBrief, authorRole: "CLAIMANT"|"RESPONDENT", content, evidenceUrl|null, createdAt }] (createdAt asc, id asc), ratio|null, rulingReason|null, claimedAt|null, resolvedAt|null, createdAt, viewer: { canAddStatement, canClaim, canRule, canReadDelivery } }`
- **不内嵌**交付说明/链接/附件/下载入口；`canReadDelivery` 仅在 `ARBITRATING` 且 `viewer==arbiterId` 时为 true（前端据此显示"查看交付内容"入口）
- 错误：403 `FORBIDDEN`（非当事人普通成员 AC-20-04；非接单仲裁员查看 `ARBITRATING`/`RESOLVED` AC-18-06）；404 `DISPUTE_NOT_FOUND`；401

**50 `POST /disputes/{disputeId}/statements`** — 当事人
- 请求：`{ "content": "5–500 字", "evidenceUrl": "http/https ≤500 可选" }`
- 响应 201：`StatementView`（`id, author, authorRole, content, evidenceUrl, createdAt`）；通知对方 + 已接单仲裁员（事件）
- 错误：400；403（非当事人）；404；409 `DISPUTE_STATUS_INVALID`（`RESOLVED`）、`DISPUTE_STATEMENT_LIMIT_EXCEEDED`（该方已 3 条）

**51 `POST /disputes/{disputeId}/claim`** — ARBITER
- 无请求体；响应 200：`DisputeDetailView`（`status=ARBITRATING`、`arbiter=本人`、`claimedAt`）
- 错误：403 `FORBIDDEN`（非 ARBITER，含 ADMIN 无 ARBITER 角色）、`ARBITER_CONFLICT_OF_INTEREST`（回避：本人为原告/被告 AC-18-03）；404；409 `DISPUTE_ALREADY_CLAIMED`（并发接单失败）、`DISPUTE_STATUS_INVALID`

**52 `POST /disputes/{disputeId}/ruling`** — 接单仲裁员
- 请求：`{ "ratio": "0–100 整数", "reason": "10–500 字" }`
- 响应 200：`DisputeDetailView`（`status=RESOLVED`、`ratio`、`rulingReason`、`resolvedAt`）
- 副作用（同事务）：裁决分账流水（`ARBITRATION_SETTLEMENT` 承接者侧/发布者侧）；悬赏 `COMPLETED`(`ratio≥1`) 或 `CANCELLED`(`ratio=0`)；事件 `DisputeResolved` → 通知双方 + 信誉
- 错误：400；403（非接单仲裁员，含其他仲裁员/管理员/当事人）；404；409 `DISPUTE_STATUS_INVALID`（非 `ARBITRATING`/已 `RESOLVED`）、`CONCURRENT_MODIFICATION`

### 6.8 排行、概览与运维触发

**53 `GET /leaderboard`** — 公开 → 200 `{ "items": [{ "rank": 1, "user": { id, nickname, avatarUrl|null }, "score": int, "completedAsAssignee": int }] }`（≤20，仅 `ACTIVE` 用户；`score desc, completedAsAssignee desc, id asc`）

**54 `GET /admin/overview`** — ADMIN → 200 `{ "userCount", "bountyCounts": { DRAFT, OPEN, IN_PROGRESS, PENDING_ACCEPTANCE, DISPUTED, COMPLETED, CANCELLED }, "disputeCounts": { PENDING, ARBITRATING, RESOLVED }, "frozenPointsTotal", "grantedPointsTotal" }`

**55–57 手动触发** — ADMIN，无请求体或空体 → 200：
- `bounty-scan`：`{ "processed": int, "succeeded": int, "failed": int }`
- `attachment-cleanup`：`{ "expiredCount": int, "filesDeleted": int, "filesFailed": int }`
- `outbox-redispatch`：`{ "requeued": int }`

## 7. 交付附件专项规则（摘要，完整规则见 PRD §6.9）

1. **上传可选**：允许 0 个附件提交交付；引用 1–5 个时不重复、须为本人上传、本悬赏、`STAGED`、未过期。
2. **不泄露**：任何响应不含 `storageKey`、存储路径、物理 URL；`AttachmentView`/`AttachmentMetaView` 字段固定。
3. **下载鉴权矩阵**（401 未登录；404 其他一切拒绝；200 成功）：`STAGED` → 仅上传者；`BOUND` → 发布者、承接者、以及"争议 `ARBITRATING` 且 `arbiterId == 当前用户` 且具有 `ARBITER` 角色"（只读）；`ADMIN` 永不。
4. **格式白名单与魔数家族**见 `domain-model.md` §4.3；`txt/md` 要求无 NUL 且合法 UTF-8。
5. **配额错误**：单文件 > 20MB → 413；非白名单/魔数不符 → 415；0 字节 → 400 `ATTACHMENT_EMPTY`；展示名净化后非法 → 400 `ATTACHMENT_NAME_INVALID`；`STAGED` 满 10 → 409；单轮引用 > 5 → 400 `TOO_MANY_ATTACHMENTS`；单轮引用合计 > 50MB → 400 `ROUND_ATTACHMENTS_TOO_LARGE`。

## 8. 需求追踪矩阵（US → 端点）

| US | 端点 |
|---|---|
| US-01 注册登录与初始权益 | 1、2 |
| US-02 个人资料管理 | 3、4、7 |
| US-03 浏览与筛选悬赏大厅 | 19、20、8、7 |
| US-04 创建/编辑/删除草稿 | 21、22、23、7、8 |
| US-05 发布悬赏并冻结积分 | 24、3、41 |
| US-06 取消招募中悬赏 | 25、3 |
| US-07 我的工作台 | 38、39、40 |
| US-08 申请承接 | 26 |
| US-09 选定承接者 | 27、28、20 |
| US-10 提交交付 | 33、30、34 |
| US-11 验收通过 | 35、34 |
| US-12 驳回交付与终局驳回转仲裁 | 36、34、49 |
| US-13 定时自动验收与逾期取消 | 55、56（系统调度为主）、20、34、40 |
| US-14 钱包与流水 | 41、42 |
| US-15 账本一致性与幂等 | 24、25、35、36、52、41、42（断言载体） |
| US-16 承接者提起仲裁 | 37、49 |
| US-17 争议举证 | 50、49 |
| US-18 仲裁员接单与回避 | 48、49、51 |
| US-19 仲裁裁决与分账 | 52、49、41 |
| US-20 争议查看权限 | 47、48、49、34、32 |
| US-21 信誉变动与个人主页 | 5、6、53 |
| US-22 站内通知 | 43、44、45、46 |
| US-23 后台分类与用户管理 | 9–18、8、14 |
| US-24 信誉排行榜 | 53 |
| US-25 管理概览 | 54 |
| US-26 上传交付附件（暂存） | 29、30、31、32、56 |
| US-27 查看与下载交付内容 | 34、32、33 |

## 9. 契约冻结与变更流程

- 本文件 v0.1 随 G2 交付；**G3/G4 开始前**由 Architect 转写为 `contracts/openapi.yaml` 并用 lint 校验，两者不一致以本文件语义为准并即时修正。
- 契约冻结后：Backend 不得私增/改字段或错误码；Frontend 只按契约编写类型与请求；QA 依契约断言。
- 变更须由 Architect 修改本文件（及 YAML）+ 记录变更条目 + 写 Handoff 同时通知 Backend、Frontend、QA（必要时 PM/UX）。变更记录见下表。

| 版本 | 日期 | 变更 | 依据 |
|---|---|---|---|
| v0.1 | 2026-12-29 | G2 初稿：57 个端点、错误码表、枚举字典、US 追踪矩阵 | T-004 / H-004 |
| v0.2 | 2026-12-30 | 按 ADR-0012 增补网关/流控错误码 `RATE_LIMITED`(429)、`SERVICE_UNAVAILABLE`(503)、`SERVICE_DEGRADED`(503)；对外端点与请求/响应结构不变（微服务化经网关路由，契约透明） | T-011 / ADR-0012 |
