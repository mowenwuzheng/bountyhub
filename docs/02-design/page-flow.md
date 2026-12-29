# 页面流程与路由地图（Page Flow）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | v0.1（G2，界面/交互设计 Agent） |
| 日期 | 2026-12-29 |
| 任务 | T-005 |
| 输入 | `docs/01-product/PRD.md` v0.3、`user-stories.md` v0.3、`glossary.md`、`docs/03-architecture/context-map.md`、`domain-model.md`、`contracts/api-contract.md`、`docs/00-inbox/role-names-zh.md` |
| 范围 | 只产出 Markdown（R-003）；设计令牌以 `design-tokens.md` 承载（原 `design-tokens.json` 待用户允许非 md 产物后由其转写） |

## 1. 页面清单（路由表）

> 访问列：`公开` = 无需登录；`登录` = 需 `MEMBER` 及以上；`角色` = 需指定角色（`ARBITER`/`ADMIN`）；`本人` = 登录且资源归属本人。优先级：P0（Must 主路径）/P1（Must 辅助）/P2（Should）。

| # | 页面名 | 路由 | 布局 | 访问 | 关联 US / FR | 优先级 |
|---|---|---|---|---|---|---|
| N1 | 悬赏大厅（首页 `/` 重定向至此） | `/bounties` | PublicLayout | 公开 | US-03 / FR-11 | P0 |
| N2 | 悬赏详情 | `/bounties/:bountyId` | PublicLayout | 公开（草稿仅发布者，否则 404 视图） | US-03、US-05、US-06、US-08、US-09 / FR-11 | P0 |
| N3 | 个人主页（公开） | `/users/:userId` | PublicLayout | 公开 | US-21 / FR-26 | P1 |
| N4 | 信誉排行榜 | `/leaderboard` | PublicLayout | 公开 | US-24 / FR-27（Should） | P2 |
| L1 | 登录 | `/login` | 极简居中布局 | 公开（已登录访问则回跳） | US-01 / FR-01 | P0 |
| L2 | 注册 | `/register` | 极简居中布局 | 公开 | US-01 / FR-01 | P0 |
| M1 | 工作台 · 我发布的 | `/dashboard/published` | MemberLayout | 登录 | US-07 / FR-12 | P0 |
| M2 | 工作台 · 我申请的 | `/dashboard/applied` | MemberLayout | 登录 | US-07 / FR-12 | P0 |
| M3 | 工作台 · 我承接的 | `/dashboard/assigned` | MemberLayout | 登录 | US-07 / FR-12 | P0 |
| M4 | 创建悬赏草稿 | `/bounties/new` | MemberLayout | 登录 | US-04、US-05 / FR-06 | P0 |
| M5 | 编辑悬赏草稿 | `/bounties/:bountyId/edit` | MemberLayout | 本人且 `DRAFT`（否则 403/404 视图） | US-04 / FR-06 | P0 |
| M6 | **交付工作区**（含附件上传/提交/历史/下载/验收/驳回/仲裁员只读） | `/bounties/:bountyId/delivery` | MemberLayout | 双方（发布者/承接者）；争议 `ARBITRATING` 本案接单仲裁员（只读）；其他 → 404 视图 | US-10、US-11、US-12、US-26、US-27 / FR-13、14、15、17、32、33 | P0 |
| M7 | 钱包与流水 | `/wallet` | MemberLayout | 登录（仅本人） | US-14、US-15 / FR-18、FR-19 | P0 |
| M8 | 通知中心 | `/notifications` | MemberLayout | 登录（仅本人） | US-22 / FR-28 | P0 |
| M9 | 我的争议 | `/disputes` | MemberLayout | 登录（仅本人为当事人的争议） | US-20 / FR-24 | P0 |
| M10 | 争议详情（陈述/接单/裁决/查看交付入口） | `/disputes/:disputeId` | MemberLayout | 当事人 / `PENDING` 时任意仲裁员 / 接单仲裁员 / ADMIN；其他 403 视图 | US-16、US-17、US-18、US-19、US-20 / FR-20~24 | P0 |
| M11 | 仲裁队列 | `/disputes/queue` | MemberLayout | `ARBITER` 或 `ADMIN`（其他 403 视图） | US-18、US-20 / FR-24 | P0 |
| M12 | 个人设置（资料编辑） | `/settings/profile` | MemberLayout | 登录（仅本人） | US-02 / FR-02 | P1 |
| A1 | 管理概览 | `/admin/overview` | AdminLayout | `ADMIN` | US-25 / FR-29（Should） | P2 |
| A2 | 分类管理 | `/admin/categories` | AdminLayout | `ADMIN` | US-23 / FR-05 | P1 |
| A3 | 用户管理 | `/admin/users` | AdminLayout | `ADMIN` | US-23 / FR-04 | P1 |
| E1 | 403 无权限 | `/403` | 极简/随布局 | 公开 | FR-03 | P0 |
| E2 | 404 未找到 | `/404` 及 `*` 兜底 | 极简/随布局 | 公开 | FR-03、FR-11 | P0 |

> 共 23 个路由（N1–N4 4 个、L1–L2 2 个、M1–M12 12 个、A1–A3 3 个、E1–E2 2 个，含 2 个异常页）。表单/确认类交互使用弹窗或抽屉，不单独占路由：驳回弹窗、验收确认、裁决弹窗、申请承接弹窗、选定确认、分类新增/编辑弹窗、取消悬赏确认、通知下拉。

## 2. 布局与全局导航

```text
PublicLayout（游客 + 已登录均可用）
├── 顶栏：Logo「BountyHub」｜悬赏大厅｜排行榜｜（已登录）工作台 / 发布悬赏 / 通知铃铛(未读数) / 头像菜单（个人主页·钱包·设置·退出）
│                                         （未登录）登录 / 注册
└── 内容区（max-width 1200px 居中，页边距 24px）
     └── 页面 N1–N4（页脚：虚拟积分声明 + 版本）

MemberLayout（需登录，继承 Public 顶栏 + 左侧栏）
├── 左侧栏（240px）：工作台（我发布的/我申请的/我承接的）｜钱包｜通知（未读角标）｜我的争议｜（ARBITER：仲裁队列）｜（ADMIN：管理后台）
└── 内容区：页面 M1–M12

AdminLayout（需 ADMIN，左侧栏：概览｜分类管理｜用户管理；顶部返回前台）
└── 内容区：页面 A1–A3

极简布局：L1 / L2（居中卡片）；E1 / E2（居中插画 + 说明 + 返回按钮）
```

**角色可见菜单**

| 菜单 | 游客 | `MEMBER` | `ARBITER` | `ADMIN` |
|---|---|---|---|---|
| 悬赏大厅 / 排行榜 | ✓ | ✓ | ✓ | ✓ |
| 工作台 / 发布悬赏 | — | ✓ | ✓ | ✓ |
| 钱包 / 通知 / 我的争议 | — | ✓ | ✓ | ✓ |
| 仲裁队列 | — | — | ✓ | ✓ |
| 管理后台（概览/分类/用户） | — | — | — | ✓ |

> 前端菜单隐藏仅为体验；服务端仍是唯一授权边界（PRD FR-03）。`ADMIN` 未兼任 `ARBITER` 时不显示"仲裁队列"中的接单/裁决操作（按钮不显示，直接调接口返回 403）。

## 3. 路由守卫与异常处理

| 场景 | 行为 |
|---|---|
| 未登录访问 `meta.requiresAuth` 页面 | `router.push({ name: 'login', query: { redirect: to.fullPath } })`；登录成功后回跳 `redirect`（仅允许站内相对路径） |
| 已登录访问 `/login`、`/register` | 重定向 `/bounties` |
| 角色不足（`meta.roles` 不含当前角色） | 跳 `/403`，显示"当前账号无权访问该页面" |
| 页面接口返回 `403 FORBIDDEN` / `ARBITER_CONFLICT_OF_INTEREST` 等 | 顶部错误提示（取 `message`，附 `traceId` 可复制）；不自动跳转 |
| 页面接口返回 `404 *_NOT_FOUND` 或 `DELIVERY_NOT_FOUND`（如交付工作区对非双方、他人草稿、争议已不可见） | 渲染 E2 视图（"内容不存在或你无权查看"），不区分不存在与无权 |
| 令牌失效（401） | 清空 `auth` 存储 → 跳 `/login?redirect=`，提示"登录已失效，请重新登录" |
| 账号被禁用（403 `AUTH_ACCOUNT_DISABLED`） | 清空登录态 → 跳 `/login`，提示"账号已被禁用" |
| 路由不存在 | 渲染 E2（`*` 兜底） |
| 争议已 `RESOLVED` 后原接单仲裁员进入 `/bounties/:id/delivery` | 接口返回 404 `DELIVERY_NOT_FOUND` → 渲染 E2；争议详情页 `viewer.canReadDelivery=false` 不再显示入口 |

## 4. 核心用户流程

### 4.1 发布悬赏（US-04、US-05、US-06）

```mermaid
flowchart LR
    A[工作台/顶栏：发布悬赏] --> B[M4 创建草稿]
    B --> C{保存草稿}
    C -->|成功| D[跳 M5 或 M1，提示“草稿已保存”]
    C -->|字段错误| B2[字段级错误提示，保留输入]
    D --> E{从 M1/M5 进入编辑}
    E --> F[发布悬赏：二次确认弹窗<br/>展示预算与“冻结预算”说明]
    F -->|确认| G{接口结果}
    G -->|200| H[跳 N2 详情，状态=招募中<br/>提示“已发布并冻结预算”]
    G -->|409 LEDGER_INSUFFICIENT_POINTS| G1[提示可用积分不足，草稿保持 DRAFT]
    G -->|409 CATEGORY_DISABLED / BOUNTY_PUBLISH_WINDOW_INVALID| G2[定位到对应字段并提示原因]
    H --> I[发布者可在 N2 取消招募：二次确认]
    I -->|确认| J[状态=已取消，提示“已全额退回冻结积分”]
```

### 4.2 申请与选定（US-08、US-09）

```mermaid
sequenceDiagram
    actor A as 贡献者
    actor P as 发布者
    participant S as SPA
    A->>S: 打开 N2 详情，点击“申请承接”
    S->>S: 弹窗填写申请说明（20–500 字，实时计数）
    S->>API: POST /bounties/{id}/applications
    API-->>S: 201（成功） / 409 REPUTATION_TOO_LOW / APPLICATION_DUPLICATED / BOUNTY_DEADLINE_PASSED 等
    S-->>A: 成功提示“申请已提交”，按钮变为“已申请 · 待处理”
    Note over P: 通知铃铛出现未读（收到新申请）
    P->>S: 进入 N2 或 M1，打开“查看申请”
    S->>API: GET /bounties/{id}/applications
    P->>S: 点击某申请“选定为承接者” → 二次确认（说明落选者将自动落选）
    S->>API: POST /bounties/{id}/selection
    API-->>S: 200（IN_PROGRESS） / 409 CONCURRENT_MODIFICATION
    S-->>P: 成功提示“已选定，悬赏进入进行中”，页面刷新为进行中状态
```

### 4.3 交付、上传、驳回与验收（US-10、US-11、US-12、US-26、US-27）

```mermaid
flowchart TB
    A[承接者：M3 我承接的 → 进入 M6 交付工作区] --> B[上传附件区（可选，0–5 个）]
    B --> B1[选择文件 → 前端校验类型/大小 → 上传进度<br/>成功进入“待绑定附件”列表；可删除暂存]
    B1 --> B2[失败：按 code 展示 ATTACHMENT_TOO_LARGE / TYPE_NOT_ALLOWED / NAME_INVALID / STAGED_LIMIT_EXCEEDED]
    B2 --> B1
    A --> C[填写交付说明（10–1000 字，必填）+ 可选链接 + 勾选待绑定附件（0–5）]
    C --> D{提交交付}
    D -->|201| E[历史时间线新增第 N 轮（待验收）<br/>提示“已提交，等待发布者验收”；上传区隐藏]
    D -->|404 ATTACHMENT_NOT_FOUND / 400| D1[整单失败提示，附件仍为待绑定，输入保留]
    D1 --> C
    E --> F[发布者：通知/工作台/M6 查看第 N 轮]
    F --> G[下载附件（带令牌 blob 下载）]
    F --> H{发布者决定}
    H -->|验收通过| H1[二次确认：不可撤销，将全额结算给承接者]
    H1 -->|确认| I[时间线该轮变为“已验收”，悬赏“已完成”<br/>发布者视图转为终态只读]
    H -->|驳回| H2[弹窗填写驳回理由 5–500 字]
    H2 -->|确认| J{结果}
    J -->|finalRejection=false| J1[提示“已驳回，承接者可修改后重新提交”<br/>悬赏回到“进行中”，承接者看到新截止时间]
    J -->|finalRejection=true| J2[提示“已终局驳回，自动进入争议仲裁”<br/>显示“查看争议”跳 M10]
    J1 --> B
```

### 4.4 超时自动处理（US-13，演示辅助）

```text
管理员/演示脚本：POST /admin/jobs/bounty-scan（可配合 app.clock.override-now）→
  · OPEN 到招募截止 → CANCELLED（发布者/申请者收到“悬赏取消”通知）
  · IN_PROGRESS 过本轮交付截止 → CANCELLED（双方收到“逾期未交付自动取消”通知）
  · PENDING_ACCEPTANCE 过验收截止且无争议 → COMPLETED（双方收到“自动验收通过”通知）
页面表现：用户刷新 N2 / M1–M3 / M6 时状态已为终态；无专门页面；通知点击跳回 N2 显示结果。
```

### 4.5 争议：提起 → 举证 → 接单 → 只读下载 → 裁决（US-16、US-17、US-18、US-19、US-20、US-27）

```mermaid
sequenceDiagram
    actor C as 承接者
    actor R as 发布者
    actor J as 仲裁员
    participant S as SPA
    participant API as 后端

    C->>S: M6 点击“申请仲裁”（或在 M6/N2 看到终局驳回）
    S->>API: POST /bounties/{id}/disputes
    API-->>S: 201 DisputeDetailView（PENDING）
    S-->>C: 跳转 M10 争议详情，提示“已提交仲裁”
    R->>S: 收到通知 → M10 查看并“追加陈述”
    S->>API: POST /disputes/{id}/statements
    Note over J: 通知/仲裁队列出现 PENDING 争议
    J->>S: M11 仲裁队列 → 打开 M10（PENDING 可看详情）
    J->>S: 点击“接单” → 二次确认
    S->>API: POST /disputes/{id}/claim
    API-->>S: 200 ARBITRATING（arbiter=本人）
    Note over J: M10 显示“查看交付内容（只读）”入口（canReadDelivery=true）
    J->>S: 进入 M6 只读模式：可看交付历史、下载已绑定附件；无上传/提交/验收按钮
    J->>S: 回到 M10 点击“裁决”：填写分账比例 0–100 与理由，实时预览双方金额
    S->>S: 二次确认（不可撤销、不可重裁）
    S->>API: POST /disputes/{id}/ruling
    API-->>S: 200 RESOLVED
    Note over C,R: 双方收到“仲裁已裁决”通知，M3/M7 显示分账结果
    Note over J: 详情显示“已裁决”，canReadDelivery=false；再访问 M6 得 404 视图
```

### 4.6 通知跳转（US-22）

- 通知类型 → 跳转：申请/选定/取消/交付/验收/驳回/自动验收/逾期取消 → `/bounties/{bountyId}`（交付提交/验收类可由用户自行点“进入交付工作区”）；争议类 → `/disputes/{disputeId}`。
- 点击通知：若未读先调 `POST /me/notifications/{id}/read`（失败不阻塞跳转），再跳转；未读数同步减 1。
- 未读数轮询：登录后每 30s 调 `GET /me/notifications/unread-count`；进入 `/notifications` 时立即刷新。

## 5. 页面跳转关系（关键入口/出口）

| 来源 | 触发 | 去向 |
|---|---|---|
| 顶栏 / 工作台空态 | 发布悬赏 | `/bounties/new` |
| M1 我发布的 | 编辑（仅 `DRAFT`） | `/bounties/:id/edit` |
| M1 / N2（发布者） | 查看申请（弹窗内选定） | 停留并刷新 N2 / M1 |
| M1–M3 / N2 | 打开悬赏 | `/bounties/:id`；双方可再进 `/bounties/:id/delivery` |
| M2 我申请的 | 查看悬赏 | `/bounties/:id`（`DRAFT` 不存在） |
| M3 我承接的 | 进入交付工作区 / 提交交付 / 重新提交 | `/bounties/:id/delivery` |
| N2 / M6 | 查看对方主页（发布者/承接者/仲裁员昵称） | `/users/:id` |
| M6 终局驳回提示 / 通知 / M9 | 查看争议 | `/disputes/:id` |
| M10 争议详情（接单仲裁员 `ARBITRATING`） | 查看交付内容（只读） | `/bounties/:id/delivery`（`accessMode=ARBITER_READONLY`） |
| M10 / 通知 | 返回列表 | `/disputes` 或 `/disputes/queue` |
| 任意 401 | 重新登录 | `/login?redirect=<当前路径>` |
| 任意 403 / 404 | 返回 | `/bounties`（首页）或浏览器后退可用时后退 |

> **无孤儿页面**：每个 P0/P1 页面均可从顶栏/侧栏/列表/通知到达；N4 排行榜从顶栏到达；A1–A3 从 AdminLayout 侧栏到达；M12 从头像菜单到达。

## 6. 与契约的字段/枚举对齐

| 页面使用 | 来源 | 说明 |
|---|---|---|
| 状态标签与筛选枚举 | 契约 §2 | `BountyStatus`、`ApplicationStatus`、`DeliveryRoundStatus`、`DisputeStatus`、`AttachmentStatus`、`NoticeType`、`LedgerEntryType` |
| "可申请/可进入交付"等按钮状态 | `BountyDetailView.viewer` | 前端不自行推导权限，按 `viewer.canApply/myApplicationStatus/canManageDelivery/role` 呈现 |
| 争议操作权限 | `DisputeDetailView.viewer` | `canAddStatement`/`canClaim`/`canRule`/`canReadDelivery` |
| 错误提示 | 契约 §3 `code` + `message` | 展示 `message`，附可复制 `traceId`；`fieldErrors` 映射到对应表单项 |
| 时间/积分显示 | 契约 §1 | 时间 `YYYY-MM-DD HH:mm`（东八区）；积分整数后加"积分"或纯数字列头标注 |

## 7. Open Questions（已写 Handoff H-005 给 PM / Architect）

| 编号 | 问题 | 当前处理（假设） | 需谁确认 |
|---|---|---|---|
| UX-Q1 | 交付轮次状态中文文案（`SUBMITTED` 建议"待验收"） | 前端按 `待验收/已验收/已驳回` 展示，图标 + 文字 | PM（术语表补 N-01） |
| UX-Q2 | 争议详情是否展示"悬赏公开摘要"（标题/预算/状态） | 是：仅展示 `bounty` 摘要，不含交付内容 | PM 确认（PRD 已倾向包含悬赏摘要） |
| UX-Q3 | 管理员是否需要在管理端触发扫描（演示用） | 管理概览页提供"运维操作"折叠区（按钮调用 55–57，需 ADMIN），默认收起 | Architect/用户（D-18） |
| UX-Q4 | 仲裁队列对 `ARBITER` 是否可查看自己已裁决的案件 | 按契约：队列不含，仅详情可查；列表需另行从通知/我的争议（当事人视角）进入 | Architect/PM 确认 |
