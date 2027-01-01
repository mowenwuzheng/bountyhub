# G4–G6 路线图与环节清单（Roadmap）

| 字段 | 内容 |
|---|---|
| 版本 | v1.0（2027-01-01，接手 G4 的开发 AI 整理；用户要求落档） |
| 日期 | 2027-01-01 |
| 输入 | `task-breakdown.md`（任务卡与 AC）、`ARCHITECTURE.md` v2.4、`ADR-0012/0013`、`docs/待处理问题.md`（R-017）、迭代排期 §7 |
| 说明 | 每张卡均走统一流程闸门：建分支登记 → 变更包（输出全文）→ 用户批准 → 实施（边做边勾证据）→ 自检 → 用户验收 → 提交/PR/CI 绿 → Squash 合并。本文件只列各环节具体内容，不重复流程。进度坐标随推进更新版本记录。 |

---

## 阶段一：Iteration 0 收尾（可启动 + 可演示骨架）

| # | 任务卡 | 细致内容 | 验证要点 |
|---|---|---|---|
| 1 | **T-102 前端骨架**（进行中） | `project/frontend/`：Vite + Vue 3 + JavaScript（`<script setup>`，无 TS）；`package.json`（dev/build/lint/format:check/test:unit + 锁文件）；`api/` Axios 实例（baseURL=/api/v1、解包/错误码提示/401 跳登录）；`components/`（StatusTag/EmptyState/ErrorState/PageHeader/ConfirmDialog/RoleGate）；`layouts/`（Public/Member/Admin）；`router/`（23 路由 + requiresAuth/roles 守卫）；`stores/`（auth/notice/meta）；`styles/tokens.css`（design-tokens 落地）；`utils/`（http/format/download）；`views/`（403/404 + 业务页占位）；`mocks/` | build/lint/test:unit 绿；守卫跳转正确；403 页可达；tokens 与 design-tokens 一致；CI 前端 job 首次实跑 |
| 2 | T-103 Compose 基础环境 | `deploy/docker-compose.yml`（mysql/redis/rabbitmq/nacos + 网关 + 4 服务 + frontend nginx）；Dockerfile ×2；Nginx 反代 /api→网关、`client_max_body_size 60m`、不暴露上传目录；卷 `bh_uploads` 只挂 bh-trade；`.env.example` | 一键起全栈 healthy；经 Nginx 探活 200；上传目录不可直达；空库自动迁移 + 种子可登录 |
| 3 | T-105 Outbox 基础设施 | `bh-common` `event/`：PO/Mapper、OutboxWriter（同事务）、OutboxDispatcher（1s 轮询/批量≤50/退避/≥10 次 FAILED）、OutboxEventHandler 接口、redispatch 端点（ADMIN） | 同事务落库；重试 10 次置 FAILED；重投不重复 |
| 4 | T-106 调度骨架 | 各服务 `scheduling` 包 + 3 个 `@Scheduled` 占位（间隔走配置键）；时钟覆盖接调度；手动触发端点（ADMIN） | 时钟覆盖开/关两态；非 ADMIN 403；`fixedDelay` 取配置值 |

## 阶段二：Iteration 1 业务闭环（注册 → 发布 → 大厅 → 申请 → 选定）

| # | 任务卡 | 细致内容 | 验证要点（AC 摘要） |
|---|---|---|---|
| 5 | T-117 信誉核心 | `bh-support` reputation BC：Profile/Record 聚合、ReputationPolicy（+10/+1、仲裁 100/1–99/0 档、逾期 −10、下限 0）、ReputationApi、事件处理器幂等 | 下限记实际变动；幂等重投不重复；完成数仅完成后 +1 |
| 6 | T-110 账户与认证 | `bh-iam`：User 聚合与行为、注册（调 bh-support 赠 1000 分 + 信誉 100，失败回滚）、登录（BCrypt、JWT HS256/24h）、JWT 过滤器每请求判 ACTIVE、资料接口、skill-tags | 注册即得 1000 分 + 流水；唯一大小写不敏感；弱口令 400/口令错 401/禁用 403 |
| 7 | T-111 账本核心 | ledger BC：账户与流水、5 类入账、幂等键流程（乐观锁重试 ≤3）、钱包查询 | 余额不足无流水；幂等一次；并发双扣一笔；守恒 |
| 8 | T-112 悬赏写侧与目录 | bounty BC：7 状态机全部行为、草稿 CRUD、发布冻结/取消退款（跨服务幂等补偿）、分类管理、BountyQueryApi（DRAFT 不入公共查询） | 发布窗口/停用分类/余额不足拒绝且状态不变；重复发布仅一次冻结 |
| 9 | T-113 申请与选定 | Application 聚合、申请校验、AssigneeSelectionService（同事务）、工作台三列表 | 唯一约束兜底；并发选定一人成功；仅本人数据 |
| 10 | 前端 T-140/141/142 | 登录注册（字段级校验）+ 布局菜单；大厅（筛选/排序/分页写 URL）+ 详情（viewer.* 驱动）；草稿 CRUD（发布二次确认）+ 工作台三 Tab | 四态齐全；与后端经网关真实联调 |

## 阶段三：Iteration 2 交付与仲裁闭环

| # | 任务卡 | 细致内容 | 验证要点 |
|---|---|---|---|
| 11 | T-114 交付与附件 | delivery BC：AttachmentStorage 端口 + 本地流式实现、AttachmentPolicy（白名单/魔数/净化/20MB/50MB）、暂存 ≤10 与 24h 过期、DeliveryRound 提交（0–5 原子绑定）、下载鉴权（双方/仲裁员只读/ADMIN 永不） | 魔数不符 415、0 字节 400、超限 413/409、非双方 404 |
| 12 | T-115 验收与驳回 | 验收（结算 + 事件）、驳回（重提重算 72h / 终局转 DISPUTED）、maxRevisions 边界 | 恰好一条 SETTLEMENT 两侧流水；重复验收 409；超时人工验收 409 |
| 13 | T-116 通知 | notice BC：13 类事件→通知映射、幂等去重、列表/未读数/已读 | 映射正确；重投不重复；失败不回滚业务 |
| 14 | T-118 争议仲裁 | dispute BC：聚合与陈述 ≤3/方、接单回避、裁决分账（floorDiv）、内部接口、403/404 规则 | ratio=33→330/670、0→退款 −5、100→+10/+1；并发接单一人 |
| 15 | 前端 T-143/144 | 交付工作区（P0：上传/0–5 提交/时间线/Blob 下载/二次确认/仲裁员只读）；钱包/通知中心/主页/设置 | 只读模式隐藏写操作；未读 30s 轮询清理 |

## 阶段四：Iteration 3 自动化 + 管理端 + 微服务化补全

| # | 任务卡 | 细致内容 | 验证要点 |
|---|---|---|---|
| 16 | T-119 | 管理后台后端：用户管理/仲裁员任免/概览聚合 | 自我禁用 409；非 ADMIN 403；概览与账本一致 |
| 17 | T-120 | 定时扫描接真实用例 + 附件清理（物理删除重试） | 三类扫描条件；DISPUTED 不自动验收；清理幂等 |
| 18 | T-121 | 只读装配下沉：他人主页/排行榜/详情 viewer | 他人主页无邮箱钱包；批量 UserBrief 无 N+1 |
| 19 | 前端 T-145/146/147 | 争议页/管理后台三页/排行榜 + 全站四态走查 | 对照 ui-spec.md 走查表 |
| 20 | T-162~165 | 网关正式化（**含修 R-017** lb:// 订阅 + JWT + CORS）、Redis 缓存锁、RabbitMQ+Outbox、Sentinel 流控熔断 | 最终一致 ≤5s；429/503 统一错误体；重复投递不重复结算 |
| 21 | T-166/167 | Compose 全栈 + CI 多模块分片 | 一条命令起全栈、健康检查全绿 |

## 阶段五：G5 验收（T-130~132）

- T-130：134 条 AC → 接口/E2E 用例映射矩阵（越权/并发/幂等/附件安全专项）。
- T-131：`project/tests/api`（REST Assured 多角色夹具）+ `project/tests/e2e`（Playwright ≤10 条核心旅程）。
- T-132：全量回归 + qa-report/bug-list；P0/P1 清零；Must AC 自动化覆盖 ≥90%。

## 阶段六：G6 交付（T-150~151）

- T-150：全新克隆一键启动验证、CI 收尾、README（演示账号仅本地提示）、deployment/runbook。
- T-151：final-report 交付索引、已知限制、5 条演示故事、演进说明（充值/对象存储）。

---

## 进度坐标（随推进更新）

```text
✅ G0–G3   立项/需求/架构/表结构（G3=PR #7）
✅ T-161   后端骨架 3 切片（PR #8/#10/#11，含 ADR-0013 目录迁移）
⬜ T-102   前端骨架            ← 当前
⬜ T-103/105/106  Compose/Outbox/调度
⬜ Iteration 1–3 业务闭环（含前端 T-140~147）
⬜ 微服务化增量 T-162~167（含修 R-017，见 docs/待处理问题.md）
⬜ G5/G6   验收/交付
```

## 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2027-01-01 | 首版：六阶段环节清单 + 进度坐标；随 XZ-7（T-102）分支提交 |
