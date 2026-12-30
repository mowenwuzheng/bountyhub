# 领域模型（Domain Model）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | v0.1（G2，架构师 Agent） |
| 日期 | 2026-12-29 |
| 任务 | T-004 |
| 输入 | `PRD.md` v0.3、`user-stories.md` v0.3、`glossary.md` v0.3、`context-map.md` |
| 约定 | 领域对象为纯 POJO（不依赖 Spring/JPA/MyBatis/Jackson）；聚合根私有构造 + 静态工厂；无 public setter；行为方法表达业务意图（`publish()`/`claim()`/`bind()`）；表中"FR-xx"为不变量来源 |

---

## 1. 战术构件总览

| BC | 聚合根 | 内部实体 | 值对象 | 领域服务 / 策略 | 仓储接口（定义于 domain） |
|---|---|---|---|---|---|
| `iam` | `User`；`SkillTag`（只读预置） | — | `Username`、`Email`、`PasswordHash`、`Nickname`、`Bio`、`SkillTagCodes`、`RoleCode` | `ProfilePolicy`（标签校验）、`PasswordPolicy` | `UserRepository`、`SkillTagRepository` |
| `bounty` | `Bounty`、`Application`、`Category` | — | `Budget`、`MinReputation`、`MaxRevisions`、`SkillTagCodes`、`TimeWindow`、`BountyTitle`、`BountyDescription`、`Deadline` | `AssigneeSelectionService`、`BountyDraftPolicy`、`PublishWindowPolicy`、`RejectCountPolicy` | `BountyRepository`、`ApplicationRepository`、`CategoryRepository` |
| `delivery` | `DeliveryRound`、`DeliveryAttachment` | — | `DeliverySummary`、`DeliveryLink`、`RejectReason`、`DisplayFileName`、`FileSize`、`StoredKey`、`ContentDigest` | `AttachmentPolicy`（白名单/魔数/大小/展示名）、`StagedQuotaPolicy`、`DeliveryAccessPolicy` | `DeliveryRoundRepository`、`DeliveryAttachmentRepository` |
| `dispute` | `Dispute` | `Statement`（≤6 条） | `DisputeReason`、`StatementContent`、`EvidenceLink`、`RulingRatio`、`RulingReason`、`DisputeSource` | `RulingPolicy`（比例边界与终态映射） | `DisputeRepository` |
| `ledger` | `PointsAccount` | `LedgerEntry`（只增，按仓储追加） | `Points`（long，≥0）、`LedgerEntryType`、`IdempotencyKey`、`LedgerRef`（type+id） | `LedgerPostingPolicy`（幂等判定与流水组装） | `PointsAccountRepository`、`LedgerEntryRepository` |
| `reputation` | `ReputationProfile` | `ReputationRecord`（只增） | `ReputationScore`（int，≥0）、`ReputationDelta`、`ReputationReason` | `ReputationPolicy`（事件 → 变动清单） | `ReputationProfileRepository`、`ReputationRecordRepository` |
| `notice` | `Notification` | — | `NoticeType`、`NoticeTitle`、`NoticeContent`、`JumpLink`、`DedupeKey` | `NoticeFactory`（事件 → 通知清单） | `NotificationRepository` |

---

## 2. `iam` 身份与访问

### 2.1 聚合 `User`

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `Long` | 用户 ID |
| `username` | `Username` | 3–20 位字母/数字/下划线；唯一（不区分大小写） |
| `email` | `Email` | 合法邮箱，≤100；唯一（不区分大小写）；**仅在本人接口返回** |
| `passwordHash` | `PasswordHash` | BCrypt(cost ≥ 10)；不可变，无修改密码用例（本期不做找回/改密） |
| `nickname` | `Nickname` | 1–30 字；默认 = username |
| `bio` | `Bio` | ≤200 字 |
| `avatarUrl` | `String?` | 可选，http/https ≤500 |
| `skillTags` | `SkillTagCodes` | 0–10 个预置标签编码，去重 |
| `status` | `UserStatus` | `ACTIVE` / `DISABLED` |
| `roles` | `Set<RoleCode>` | 注册即含 `MEMBER`；可叠加 `ARBITER`、`ADMIN`；**始终保留 `MEMBER`** |
| `version` | `int` | 乐观锁 |

**行为方法**

| 方法 | 规则 / 不变量 | FR |
|---|---|---|
| `static register(username, email, rawPassword, encoder)` | 校验格式；`roles = {MEMBER}`、`status = ACTIVE`、`nickname = username` | FR-01 |
| `changeProfile(nickname, bio, avatarUrl, skillTags)` | 仅改资料；角色/积分/信誉/用户名/邮箱不在入参（DTO 白名单） | FR-02 |
| `disable(actorId)` | `actorId != id`（不可禁用自己）；→ `DISABLED` | FR-04 |
| `enable()` | → `ACTIVE` | FR-04 |
| `grantArbiter()` | 幂等：已含 `ARBITER` 不报错 | FR-04 |
| `revokeArbiter(activeCaseChecker)` | 移除 `ARBITER`；应用服务先调用 `ActiveArbiterCasePort`，存在 `ARBITRATING` 争议则抛 `ARBITER_HAS_ACTIVE_DISPUTE` | FR-04 |
| `isActive()` / `hasRole(role)` | 认证过滤与授权判定 | FR-03 |

**不变量**：用户名/邮箱唯一（数据库唯一索引 + 应用校验，大小写归一化后比较）；`ADMIN` 不自动含 `ARBITER`；被禁用用户不可登录且既有令牌失效（认证过滤器每请求校验 `status`）。

### 2.2 `SkillTag`（只读预置）
`{code, name, sortOrder}`，约 20 个，系统预置、不支持后台增删（FR-05）。

> 资料页的信誉分/完成数、排行榜、管理概览由 `reporting` 装配，不在 `iam` 聚合内。

---

## 3. `bounty` 悬赏与招募

### 3.1 聚合 `Bounty`

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `Long` | 悬赏 ID |
| `publisherId` | `Long` | 发布者 |
| `title` / `description` | `BountyTitle`(5–60) / `BountyDescription`(20–2000) | |
| `categoryId` | `Long` | 必须为启用中分类（发布时复核） |
| `skillTags` | `SkillTagCodes` | 1–5 个、不重复、来自预置表 |
| `budget` | `Budget` | 整数 50–10000 |
| `minReputation` | `MinReputation` | 0–150，默认 0 |
| `maxRevisions` | `MaxRevisions` | 0–3，默认 2 |
| `recruitDeadlineAt` / `deliveryDeadlineAt` | `Instant` | 发布时窗口校验（§3.3） |
| `status` | `BountyStatus` | 7 状态，见 §3.2 |
| `assigneeId` | `Long?` | 选定后写入，仅一次 |
| `rejectionCount` | `int` | 累计驳回次数，选定承接者时置 0 |
| `currentSubmitDeadlineAt` | `Instant?` | 选定/驳回后重算 |
| `acceptDeadlineAt` | `Instant?` | 提交成功时 `submittedAt + 7d`；回到 `IN_PROGRESS` 时清空 |
| `submittedRounds` | `int` | 已提交轮次总数（公开摘要"交付轮次数"） |
| `lastSubmittedAt` | `Instant?` | 最近一次提交时间（公开摘要） |
| `createdAt` / `updatedAt` / `version` | | 乐观锁 + 条件更新 |

**状态机（与 PRD §6.1 一致）**

```mermaid
stateDiagram-v2
    [*] --> DRAFT: createDraft
    DRAFT --> OPEN: publish(now, categoryActive)  // 冻结预算在应用服务完成
    DRAFT --> [*]: deleteDraft
    OPEN --> IN_PROGRESS: selectAssignee(now, applicantId)
    OPEN --> CANCELLED: cancelByPublisher(now) / cancelExpiredRecruit(now)
    IN_PROGRESS --> PENDING_ACCEPTANCE: markSubmitted(roundNo, now, acceptDeadlineAt)
    IN_PROGRESS --> CANCELLED: cancelOverdue(now)
    PENDING_ACCEPTANCE --> COMPLETED: acceptDelivery(now, MANUAL/AUTO)
    PENDING_ACCEPTANCE --> IN_PROGRESS: rejectDelivery(now) [rejectionCount+1 ≤ maxRevisions]
    PENDING_ACCEPTANCE --> DISPUTED: rejectDelivery(now) [终局] / enterDispute(now)
    DISPUTED --> COMPLETED: applyRuling(ratio ≥ 1)
    DISPUTED --> CANCELLED: applyRuling(ratio = 0)
    COMPLETED --> [*]
    CANCELLED --> [*]
```

| 状态 | 允许行为 | 非法迁移错误码 |
|---|---|---|
| `DRAFT` | `updateDraft`、`deleteDraft`、`publish` | `BOUNTY_STATUS_INVALID` |
| `OPEN` | `selectAssignee`、`cancelByPublisher`、`cancelExpiredRecruit` | 同上 |
| `IN_PROGRESS` | `markSubmitted`、`cancelOverdue` | 同上 |
| `PENDING_ACCEPTANCE` | `acceptDelivery`、`rejectDelivery`、`enterDispute` | 同上 |
| `DISPUTED` | `applyRuling` | 同上 |
| `COMPLETED` / `CANCELLED` | 无（终态 `BOUNTY_TERMINAL`） | `BOUNTY_TERMINAL` |

**行为方法与不变量**

| 方法 | 前置条件 / 计算规则 | 不变量 | FR |
|---|---|---|---|
| `createDraft(...)` / `updateDraft(...)` | 字段合法；`updateDraft` 仅 `DRAFT`；草稿保存与发布都校验 `now+1h ≤ recruitDeadlineAt`、`recruitDeadlineAt < deliveryDeadlineAt`、`deliveryDeadlineAt ≤ now+30d` | 草稿不冻结积分、不出现在公共查询 | FR-06 |
| `publish(now, categoryActive)` | `DRAFT`；`categoryActive == true`；重算时间窗口（相对 `now`）；`recruitDeadlineAt > now + 1h`、`deliveryDeadlineAt > recruitDeadlineAt`、`deliveryDeadlineAt ≤ now + 30d`；→ `OPEN` | 发布后核心字段不可改 | FR-07 |
| `cancelByPublisher(now)` | `OPEN` 且 `now < recruitDeadlineAt`；→ `CANCELLED` | 不可逆；不扣信誉 | FR-08 |
| `cancelExpiredRecruit(now)` | `OPEN` 且 `now ≥ recruitDeadlineAt`；→ `CANCELLED` | — | FR-16 |
| `cancelOverdue(now)` | `IN_PROGRESS` 且 `now ≥ currentSubmitDeadlineAt`；→ `CANCELLED` | — | FR-16 |
| `selectAssignee(applicationId, applicantId, now)` | `OPEN` 且 `now < recruitDeadlineAt`；→ `IN_PROGRESS`、`assigneeId`、`rejectionCount=0`、`currentSubmitDeadlineAt = deliveryDeadlineAt` | 只能选定一次；`assigneeId != publisherId` | FR-10 |
| `markSubmitted(roundNo, now, acceptDeadlineAt)` | `IN_PROGRESS`；`roundNo == rejectionCount + 1`；`now < currentSubmitDeadlineAt`；→ `PENDING_ACCEPTANCE`；`acceptDeadlineAt = now + 7d`；`submittedRounds + 1`；`lastSubmittedAt = now` | 每轮仅一次提交（轮次表唯一约束兜底） | FR-13 |
| `acceptDelivery(now, mode)` | `PENDING_ACCEPTANCE`；`MANUAL` 需 `now < acceptDeadlineAt`，`AUTO` 需 `now ≥ acceptDeadlineAt`；→ `COMPLETED` | 终态不可再迁移；结算只发生一次 | FR-14、FR-16 |
| `rejectDelivery(now)` | `PENDING_ACCEPTANCE` 且 `now < acceptDeadlineAt`；`rejectionCount+1`：若 `≤ maxRevisions` → `IN_PROGRESS`、`currentSubmitDeadlineAt = max(deliveryDeadlineAt, now + 72h)`、`acceptDeadlineAt = null`，返回 `CONTINUE`；否则 → `DISPUTED`，返回 `FINAL` | 驳回次数单调 +1；终局仅一次 | FR-15 |
| `enterDispute(now)` | `PENDING_ACCEPTANCE` 且 `now < acceptDeadlineAt`；→ `DISPUTED` | 与 `acceptDelivery` 互斥（同一 `version` 条件更新） | FR-20 |
| `applyRuling(ratio)` | `DISPUTED`；`ratio == 0 → CANCELLED`，`1 ≤ ratio ≤ 100 → COMPLETED` | 终态后再不可迁移 | FR-23 |

> 并发策略：所有迁移用 `UPDATE ... WHERE id=? AND status=? AND version=?`（CAS），影响行数为 0 → `CONCURRENT_MODIFICATION`（409）或 `BOUNTY_STATUS_INVALID`；业务层先读后写仅用于错误提示，**最终以条件更新为准**。

### 3.2 聚合 `Application`

`{id, bountyId, applicantId, note(20–500), status(PENDING|SELECTED|NOT_SELECTED|CLOSED), createdAt, updatedAt}`；唯一约束 `(bounty_id, applicant_id)`。

| 方法 | 规则 | FR |
|---|---|---|
| `apply(bounty, applicant, applicantReputation, now)` | 工厂：`bounty.status == OPEN`、`now < recruitDeadlineAt`、`applicantId != publisherId`、`applicantReputation ≥ bounty.minReputation`、未申请过（应用校验 + 唯一约束）；→ `PENDING` | FR-09 |
| `select()` / `notSelect()` / `close()` | 仅 `PENDING` 可迁移（`SELECTED`/`NOT_SELECTED`/`CLOSED` 为终态） | FR-10、FR-08、FR-16 |

### 3.3 领域服务

- **`PublishWindowPolicy`**（纯函数）：`validate(recruitDeadlineAt, deliveryDeadlineAt, now)`；规则见 `Bounty.publish`。
- **`AssigneeSelectionService`**：同事务内加载 `Bounty` + 目标 `Application` + 同悬赏其余 `PENDING` 申请；调用 `bounty.selectAssignee(...)`、`target.select()`、其余 `notSelect()`；用于把"同一 BC 内跨聚合"的选中逻辑收口在一处（见 `ADR-0006` 受控例外）。
- **`BountyDraftPolicy`**：标签 ∈ 预置表且 1–5 不重复、分类启用（发布时）、数值区间。
- **`RejectCountPolicy`**（纯函数）：`decide(rejectionCountAfter, maxRevisions) → CONTINUE | FINAL`。

### 3.4 聚合 `Category`

`{id, name(2–20, 唯一), sortOrder(0–999), active, createdAt, updatedAt}`；行为 `rename`、`changeSortOrder`、`disable`、`enable`；**不可物理删除**（FR-05）。停用不影响历史悬赏展示分类名（查询按 ID 关联展示名称）。

### 3.5 仓储接口
`BountyRepository`（`findById`、`findByIdForUpdate`、`save`、`updateWithVersion`、`deleteDraft`、公共/工作台查询）、`ApplicationRepository`（`findById`、`findByBountyAndApplicant`、`listPendingByBounty`、`save`、批量 `closePending`）、`CategoryRepository`。

---

## 4. `delivery` 交付与验收

### 4.1 聚合 `DeliveryRound`

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` / `bountyId` / `roundNo` | `Long` / `Long` / `int` | 唯一约束 `(bounty_id, round_no)` |
| `assigneeId` | `Long` | 提交人（承接者） |
| `summary` | `DeliverySummary` | 10–1000 字，必填 |
| `linkUrl` | `DeliveryLink?` | 可选，http/https ≤500 |
| `status` | `RoundStatus` | `SUBMITTED`（待验收）→ `ACCEPTED` / `REJECTED` |
| `submittedAt` | `Instant` | |
| `acceptedAt` / `rejectedAt` | `Instant?` | |
| `rejectReason` | `RejectReason?` | 5–500 字；仅 `REJECTED` 有 |
| `version` | `int` | |

**行为**：`submit(bountyId, roundNo, assigneeId, summary, linkUrl, now)`（工厂）；`accept(now)`（仅 `SUBMITTED`）；`reject(reason, now)`（仅 `SUBMITTED`）；状态迁移为条件更新，重复验收/驳回返回 409。

> 轮次状态命名 `SUBMITTED` 为 G2 新增（见 `context-map.md` §10 N-01），语义等价 PRD 的"当前提交"。

### 4.2 聚合 `DeliveryAttachment`

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `Long` | |
| `bountyId` / `uploaderId` | `Long` | 上传者必须为该悬赏承接者 |
| `roundNo` | `int?` | 绑定后写入 |
| `displayName` | `DisplayFileName` | 净化后 1–120 字符（去路径/控制字符/首尾空白） |
| `sizeBytes` | `long` | 1 B – 20 MB |
| `mediaType` | `String` | 由扩展名白名单推导（不信任请求头） |
| `storageKey` | `StoredKey` | 随机不透明 key（UUID），**不含原文件名** |
| `sha256` | `String?` | 可选，用于对账（非必需） |
| `status` | `AttachmentStatus` | `STAGED → BOUND`；`STAGED → DELETED / EXPIRED` |
| `expiresAt` | `Instant` | 上传时刻 + 24h |
| `uploadedAt` / `boundAt` / `fileDeletedAt` | `Instant?` | `fileDeletedAt` 为物理文件删除成功时间（清理重试用） |
| `version` | `int` | |

**状态机**

```mermaid
stateDiagram-v2
    [*] --> STAGED: stage(...)
    STAGED --> BOUND: bind(roundNo, now)
    STAGED --> DELETED: deleteByUploader(now)
    STAGED --> EXPIRED: expire(now) [now ≥ expiresAt]
    DELETED --> DELETED: markFileDeleted(now)  // 物理清理可重试
    EXPIRED --> EXPIRED: markFileDeleted(now)
    BOUND --> [*]
```

**方法与不变量**：`stage` 校验由 `AttachmentPolicy` 完成（扩展名白名单 + 魔数家族一致 + 大小 + 展示名）；`bind` 仅 `STAGED`、未过期，写入 `roundNo`，`BOUND` 后不可删改/跨轮复用；`deleteByUploader` 仅 `STAGED`；`expire` 仅 `STAGED`；`BOUND` 附件在悬赏终态后仍保留。

### 4.3 领域策略

- **`AttachmentPolicy`**（纯函数，规则来源 PRD §6.2/§6.9）
  - 扩展名白名单：`pdf, doc, docx, ppt, pptx, xls, xlsx, txt, md, png, jpg, jpeg, webp, zip`。
  - 魔数家族：`pdf → %PDF-`；`doc/ppt/xls → OLE(D0CF11E0A1B11AE1)`；`docx/pptx/xlsx/zip → ZIP(504B0304)`；`png → 89504E470D0A1A0A`；`jpg/jpeg → FFD8FF`；`webp → RIFF....WEBP`；`txt/md → 无 NUL 字节且 UTF-8 可解码`。扩展名与魔数家族不一致 → `ATTACHMENT_TYPE_NOT_ALLOWED`。
  - 大小：0 字节或 > 20 MB → `ATTACHMENT_TOO_LARGE`（0 字节可用 `ATTACHMENT_EMPTY`，契约统一按 400 字段错误亦可，见契约 §4）；单轮引用附件合计 > 50 MB → `ROUND_ATTACHMENTS_TOO_LARGE`；引用 > 5 个 → `TOO_MANY_ATTACHMENTS`。
  - 展示名：去路径（取最后一段）+ 去控制字符 + 截断至 120 字符；净化后为空 → `ATTACHMENT_NAME_INVALID`。
- **`StagedQuotaPolicy`**：同一 `(bountyId, uploaderId)` 的 `STAGED` 数量 ≤ 10；上传用例对悬赏聚合行加锁后再计数，避免并发超额。
- **`DeliveryAccessPolicy`**（返回 `ALLOW | DENY_AS_NOT_FOUND | DENY_FORBIDDEN`）

| 动作 | 发布者 | 承接者（上传者） | 仲裁员 | ADMIN | 其他登录用户 | 游客 |
|---|---|---|---|---|---|---|
| 上传/删除 `STAGED`、提交交付 | 403 | 允许（需 `IN_PROGRESS` 且未过本轮截止） | 403 | 403 | 403 | 401 |
| 查看交付历史 | 允许 | 允许 | 仅"争议 `ARBITRATING` 且本人为 `arbiterId`"时允许（只读）；否则 **404** | **404** | **404** | 401 |
| 下载 `STAGED` | 404 | 允许 | 404 | 404 | 404 | 401 |
| 下载 `BOUND` | 允许（任意状态，含终态） | 允许 | 仅上述只读条件 | 404 | 404 | 401 |

> 仲裁员判定通过 `dispute.api.getArbiterAccess(bountyId)`：`{requiredArbiterId, disputeStatus}`；`ALLOW` 条件 = 调用者拥有 `ARBITER` 角色 ∧ `arbiterId == 调用者` ∧ `disputeStatus == ARBITRATING`。`ADMIN` 无任何旁路。

### 4.4 仓储接口
`DeliveryRoundRepository`（`findByBounty`、`findByBountyAndRoundNo`、`save`、`updateStatusWithVersion`）、`DeliveryAttachmentRepository`（`findById`、`listStaged(bountyId, uploaderId)`、`listByBounty`、`listExpiredStaged(now)`、`listPendingFileCleanup()`、`save`、条件更新 `bind/delete/expire`）。

---

## 5. `dispute` 争议仲裁

### 5.1 聚合 `Dispute`（含内部实体 `Statement`）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` / `bountyId` | `Long` | `bounty_id` **唯一**（每悬赏最多 1 个争议） |
| `source` | `DisputeSource` | `ASSIGNEE_APPEAL` / `FINAL_REJECTION` |
| `claimantId` / `respondentId` | `Long` | 原告=承接者；被告=发布者 |
| `initialReason` | `DisputeReason` | 10–500 字；终局驳回取最后一次驳回理由 |
| `initialEvidenceUrl` | `EvidenceLink?` | 可选，http/https ≤500 |
| `status` | `DisputeStatus` | `PENDING → ARBITRATING → RESOLVED` |
| `arbiterId` / `claimedAt` | `Long?` / `Instant?` | 接单写入，不可覆盖 |
| `ratio` / `rulingReason` / `resolvedAt` | `RulingRatio?` / `RulingReason?` / `Instant?` | 裁决写入，不可修改 |
| `statements` | `List<Statement>` | 内部实体，随聚合加载（≤6 条） |
| `createdAt` / `version` | | |

**`Statement`**：`{id, authorId, authorRole(CLAIMANT|RESPONDENT), content(5–500), evidenceUrl?, createdAt}`；每人（按 `authorId`/角色）最多追加 3 条，不含初始理由。

**状态机**

```mermaid
stateDiagram-v2
    [*] --> PENDING: open(...)
    PENDING --> ARBITRATING: claim(arbiterId, now)
    ARBITRATING --> RESOLVED: rule(arbiterId, ratio, reason, now)
```

| 方法 | 规则 | FR |
|---|---|---|
| `open(bountyId, source, claimantId, respondentId, reason, evidenceUrl, now)` | 工厂；`claimantId != respondentId`；→ `PENDING`、`arbiterId = null` | FR-20 |
| `addStatement(authorId, content, url, now)` | 状态 ∈ {`PENDING`,`ARBITRATING`}；`authorId ∈ {claimantId, respondentId}`；该方已有 ≤ 2 条（追加第 4 条拒绝） | FR-21 |
| `claim(arbiterId, now)` | 状态 `PENDING` 且 `arbiterId == null` 且 `arbiterId ∉ {claimantId, respondentId}`；→ `ARBITRATING`、`claimedAt = now` | FR-22 |
| `rule(arbiterId, ratio, reason, now)` | 状态 `ARBITRATING` 且 `arbiterId == this.arbiterId` 且 `ratio ∈ [0,100]` 且理由合法；→ `RESOLVED`，写入 `ratio/rulingReason/resolvedAt` | FR-23 |
| `isParty(userId)` | `userId ∈ {claimantId, respondentId}` | FR-24 |

**不变量**：`bounty_id` 唯一；`RESOLVED` 后不可追加陈述、不可重新裁决、`arbiterId` 不可变；并发接单用条件更新 `WHERE id=? AND status='PENDING' AND arbiter_id IS NULL`，仅一人成功（其余 `DISPUTE_ALREADY_CLAIMED` 409）；并发裁决同理（`DISPUTE_STATUS_INVALID` 409）。

**`RulingPolicy`**（纯函数）：`share(budget, ratio) = floor(budget * ratio / 100)`；`refund = budget - share`；`bountyTerminal = ratio == 0 ? CANCELLED : COMPLETED`。

### 5.2 仓储接口
`DisputeRepository`（`findById`、`findByBountyId`、`save`、条件更新 `claim`/`resolve`、分页查询：我的争议 / 仲裁队列 / 计数、`existsArbitratingCaseOf(arbiterId)`、`countByStatus`）。

---

## 6. `ledger` 积分账本

### 6.1 聚合 `PointsAccount` 与只增记录 `LedgerEntry`

**`PointsAccount`**

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` / `userId` | `Long` | `user_id` 唯一 |
| `available` | `long` | ≥ 0 |
| `frozen` | `long` | ≥ 0 |
| `version` | `int` | 乐观锁（冲突时应用服务重试 ≤ 3 次） |

**`LedgerEntry`（只增不改，按仓储追加）**：`{id, accountId, userId, entryType, availableDelta, frozenDelta, availableAfter, frozenAfter, actionKey, idempotencyKey, refType(BOUNTY|DISPUTE|USER), refId, remark, createdAt}`；`idempotency_key` 全局唯一；`action_key` 为业务动作键（同一动作产生多条流水时相同，如 `SETTLEMENT:{bountyId}`）。

**账户行为（每方法返回生成的 `LedgerEntry`）**

| 方法 | 校验 | 流水类型 | 幂等键（示例） | FR |
|---|---|---|---|---|
| `grantInitial(amount, key)` | `amount > 0` | `INITIAL_GRANT`（available +amount） | `INITIAL_GRANT:{userId}` | FR-01、FR-19 |
| `freeze(amount, ref, key)` | `available ≥ amount`，否则 `LEDGER_INSUFFICIENT_POINTS` | `ESCROW_FREEZE`（available −, frozen +） | `ESCROW_FREEZE:{bountyId}` | FR-07、FR-19 |
| `refundFrozen(amount, ref, key)` | `frozen ≥ amount` | `ESCROW_REFUND`（frozen −, available +） | `ESCROW_REFUND:{bountyId}` | FR-08、FR-16 |
| `releaseFrozen(frozenRelease, availableCredit, ref, key)` | `frozen ≥ frozenRelease`，`availableCredit ≥ 0` | `SETTLEMENT`（发布者侧：frozen −budget，available +0）或 `ARBITRATION_SETTLEMENT`（发布者侧：frozen −budget，available +refund） | `SETTLEMENT:{bountyId}:publisher` / `DISPUTE_RULING:{disputeId}:publisher` | FR-14、FR-23 |
| `receive(amount, type, ref, key)` | `amount ≥ 0`（0 也记一条，便于对账） | `SETTLEMENT`（承接者侧：available +budget）或 `ARBITRATION_SETTLEMENT`（承接者侧：available +share） | `SETTLEMENT:{bountyId}:assignee` / `DISPUTE_RULING:{disputeId}:assignee` | FR-14、FR-23 |

> **每个受影响账户一条流水**（`SETTLEMENT` 通常 2 条：发布者侧 + 承接者侧，同一 `action_key`；`ratio=0` 时承接者侧 `available_delta = 0` 仍记录一条，符合 PRD §6.4 "金额为 0 的一侧可只记冻结释放/不记可用变化"）。`INITIAL_GRANT` 仅 1 条（新用户自身账户）。
> **演进预留**：`LedgerEntryType` 为可扩展枚举/字符串，未来新增 `RECHARGE` 仅增加一种入账方法（如 `recharge(orderId, amount, key)`）与守恒基准，不改动冻结/退款/结算/幂等逻辑（PRD §6.4、§15）。

**幂等执行流程（`PointsLedgerService`）**：① 以 `idempotencyKey` 查 `LedgerEntryRepository`，已存在 → 比对 `actionKey/entryType/金额` 一致则直接返回既有结果（幂等成功），不一致抛 `LEDGER_IDEMPOTENCY_CONFLICT`；② 否则加载账户（乐观锁）、执行账户行为、保存账户与流水；③ 并发插入触发唯一键冲突 → 捕获后回查并按 ① 返回。
**不变量**：账户 `available ≥ 0`、`frozen ≥ 0`；`Σ(available+frozen) = Σ(INITIAL_GRANT)`（本期）；任一悬赏 `ESCROW_FREEZE` 至多 1 次、其终态后冻结对应金额清零（由调用方流程 + 幂等键共同保证）。

### 6.2 仓储接口
`PointsAccountRepository`（`findByUserId`、`save`、`findByUserIdForUpdate`）、`LedgerEntryRepository`（`findByIdempotencyKey`、`append`、分页按用户/类型、`sumInitialGrant`、`sumFrozen`）。

---

## 7. 跨聚合 / 跨 BC 流程、事件与幂等键

### 7.1 事件 → 处理者（`OutboxEventHandler`）

| 事件 | `notice`（`NoticeFactory` 生成通知） | `reputation`（`ReputationPolicy`） |
|---|---|---|
| `ApplicationSubmitted` | 发布者：收到新申请 | — |
| `AssigneeSelected` | 入选者：申请被选中；落选者：申请未被选中 | — |
| `BountyCancelled(PUBLISHER_CANCELLED / RECRUIT_EXPIRED)` | 发布者 + 当时 `PENDING` 申请者：悬赏取消 | — |
| `BountyCancelled(OVERDUE)` | 发布者 + 承接者：逾期未交付自动取消 | 承接者 −10（`BOUNTY_OVERDUE:{bountyId}:assignee`） |
| `DeliverySubmitted` | 发布者：收到交付提交 | — |
| `DeliveryAccepted(MANUAL)` | 承接者：交付被验收通过 | 承接者 +10、发布者 +1（`SETTLEMENT:{bountyId}:assignee/publisher`）；完成数各 +1 |
| `DeliveryAccepted(AUTO)` | 发布者、承接者：自动验收通过 | 承接者 +10、发布者 +1（`AUTO_SETTLEMENT:{bountyId}:assignee/publisher`）；完成数各 +1 |
| `DeliveryRejected` | 承接者：交付被驳回（`finalRejection=true` 时文案说明已转争议） | — |
| `DisputeOpened(ASSIGNEE_APPEAL)` | 被告（发布者）：争议已创建 | — |
| `DisputeOpened(FINAL_REJECTION)` | 原告 + 被告：争议已创建 | — |
| `DisputeStatementAdded` | 对方当事人 + 已接单仲裁员（如有） | — |
| `DisputeClaimed` | 原告、被告：仲裁员已接单 | — |
| `DisputeResolved` | 原告、被告：仲裁已裁决 | ratio=100 → +10/+1 且完成数各 +1；1–99 → 承接者 `+floor(ratio/10)`（为 0 不记）、发布者 +1，完成数各 +1；ratio=0 → 承接者 −5、发布者 0，不计完成数（键均 `DISPUTE_RULING:{disputeId}:assignee/publisher`） |

### 7.2 幂等键总表

| 用途 | 幂等键 | 唯一载体 |
|---|---|---|
| 注册赠予 | `INITIAL_GRANT:{userId}` | `ledger_entries.idempotency_key` |
| 发布冻结 | `ESCROW_FREEZE:{bountyId}` | 同上 |
| 取消/到期/逾期退款 | `ESCROW_REFUND:{bountyId}` | 同上 |
| 验收结算（人工/自动共用） | `SETTLEMENT:{bountyId}:assignee` / `:publisher`（`action_key = SETTLEMENT:{bountyId}`） | 同上 |
| 仲裁分账 | `DISPUTE_RULING:{disputeId}:assignee` / `:publisher`（`action_key = DISPUTE_RULING:{disputeId}`） | 同上 |
| 信誉：人工验收 | `SETTLEMENT:{bountyId}:assignee` / `:publisher` | `reputation_records.idempotency_key` |
| 信誉：自动验收 | `AUTO_SETTLEMENT:{bountyId}:assignee` / `:publisher` | 同上 |
| 信誉：仲裁 | `DISPUTE_RULING:{disputeId}:assignee` / `:publisher` | 同上 |
| 信誉：逾期取消 | `BOUNTY_OVERDUE:{bountyId}:assignee` | 同上 |
| 通知去重 | `{eventId}:{recipientId}:{noticeType}` | `notifications.dedupe_key` 唯一 |
| 申请唯一 | — | `applications(bounty_id, applicant_id)` 唯一 |
| 轮次唯一 | — | `delivery_rounds(bounty_id, round_no)` 唯一 |
| 争议唯一 | — | `disputes(bounty_id)` 唯一 |

### 7.3 跨 BC 用例编排顺序（同一本地事务，事务后写 outbox）

> 微服务化后（ADR-0012 / `ARCHITECTURE.md` v2.0）：本小节"同一本地事务"仅适用于**同一服务内**的 BC 组合；跨服务流程改为同步内部接口 + Outbox/RabbitMQ 最终一致，步骤、发起服务与幂等键见 `ARCHITECTURE.md` §5.4（服务与 BC 归属见 §1.1）。

```text
[发布悬赏] BountyCommandService.publish(actor, bountyId)
  ① 加载草稿、校验归属与前置条件（DRAFT、字段、分类启用、时间窗口）
  ② ledger.api.freezeEscrow(ESCROW_FREEZE:{bountyId}, publisherId, budget)
  ③ bounty.publish(now)  // CAS: status DRAFT→OPEN
  ④ 任一步异常 → 整体回滚
[提交交付] DeliverySubmissionService.submit(actor, bountyId, summary, link, attachmentIds)
  ① 加载 BountySnapshot；校验 actor == assigneeId、status==IN_PROGRESS、now < currentSubmitDeadlineAt
  ② 校验附件（属于本人/本悬赏/STAGED/未过期；数量≤5；合计≤50MB）
  ③ bounty.api.markSubmitted(bountyId, roundNo=rejectionCount+1, now)  // CAS IN_PROGRESS→PENDING_ACCEPTANCE
  ④ 保存 DeliveryRound（唯一约束兜底并发）
  ⑤ 逐/批条件更新附件 STAGED→BOUND（写 roundNo）；失败抛异常整体回滚
  ⑥ outbox: DeliverySubmitted
[验收通过] DeliveryReviewService.accept(actor, bountyId)
  ① 校验 publisher、PENDING_ACCEPTANCE、now < acceptDeadlineAt
  ② bounty.api.acceptDelivery(bountyId, MANUAL, now)  // → COMPLETED（CAS）
  ③ 当前轮 DeliveryRound.accept(now)
  ④ ledger.api.settle(budget, publisherId, assigneeId, SETTLEMENT:{bountyId})
  ⑤ outbox: DeliveryAccepted(MANUAL)
[驳回] DeliveryReviewService.reject(actor, bountyId, reason)
  ① 校验 publisher、PENDING_ACCEPTANCE、now < acceptDeadlineAt、reason 合法
  ② bounty.api.rejectDelivery(bountyId, now) → {outcome: CONTINUE|FINAL, rejectionCount}
  ③ 当前轮 DeliveryRound.reject(reason, now)
  ④ 若 FINAL：dispute.api.openFromFinalRejection(bountyId, claimant=assignee, respondent=publisher, reason, now)
  ⑤ outbox: DeliveryRejected(finalRejection=?); 若 FINAL 同时 DisputeOpened(FINAL_REJECTION)
[裁决] DisputeRulingService.rule(actor, disputeId, ratio, reason)
  ① 校验 actor 拥有 ARBITER、为 arbiterId、dispute ARBITRATING、参数合法
  ② dispute.rule(actor, ratio, reason, now)  // CAS → RESOLVED
  ③ bounty.api.applyRuling(bountyId, ratio)  // DISPUTED→COMPLETED/CANCELLED（CAS）
  ④ ledger.api.applyRuling(disputeId, budget, publisherId, assigneeId, share, refund, ratio)
  ⑤ outbox: DisputeResolved
```

### 7.4 只读视图（不建模为聚合）

大厅列表/详情、工作台三列表、交付历史装配、仲裁队列、我的争议、通知列表、钱包/流水查询、排行榜 Top20、管理概览——均为 `*QueryService`（只读 mapper/DTO），不进聚合、不写事务；跨 BC 公开字段（昵称/信誉分）由 `reporting` 组装。

---

## 8. 逻辑表清单（供 G3 DBA 参考，**非最终物理设计**）

| BC | 逻辑表 | 关键唯一约束 / 索引线索 |
|---|---|---|
| `iam` | `users`、`user_roles`、`user_skill_tags`、`skill_tags` | `users.username`（大小写不敏感唯一，如 `lower(username)` 函数索引或归一化列）、`users.email`、`user_roles(user_id, role_code)` 主键 |
| `bounty` | `categories`、`bounties`、`bounty_skill_tags`、`applications` | `applications(bounty_id, applicant_id)` 唯一；`bounties(status, recruit_deadline_at)`、`bounties(status, current_submit_deadline_at)`、`bounties(status, accept_deadline_at)`、`bounties(publisher_id, status)`、`bounties(assignee_id, status)`、`bounties(status, created_at)` |
| `delivery` | `delivery_rounds`、`delivery_attachments` | `delivery_rounds(bounty_id, round_no)` 唯一；`delivery_attachments(status, expires_at)`、`(bounty_id, uploader_id, status)` |
| `dispute` | `disputes`、`dispute_statements` | `disputes(bounty_id)` 唯一；`(status, created_at)`、`(arbiter_id, status)`、`(claimant_id)`、`(respondent_id)` |
| `ledger` | `points_accounts`、`ledger_entries` | `points_accounts(user_id)` 唯一；`ledger_entries.idempotency_key` 唯一；`(account_id, created_at)`、`(ref_type, ref_id)` |
| `reputation` | `reputation_profiles`、`reputation_records` | `reputation_profiles(user_id)` 唯一；`reputation_records.idempotency_key` 唯一；`(user_id, created_at)` |
| `notice` | `notifications` | `notifications.dedupe_key` 唯一；`(recipient_id, read_flag, created_at)` |
| `shared` | `outbox_events` | `event_id` 唯一；`(status, available_at, id)` |

> 表命名、字段类型、索引与 Flyway 脚本由 DBA 在 G3 定稿；`G3 及之后不在本轮范围`（用户 2026-12-29 指令）。
