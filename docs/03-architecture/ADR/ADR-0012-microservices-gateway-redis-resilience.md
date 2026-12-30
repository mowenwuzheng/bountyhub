# ADR-0012：由模块化单体演进为微服务——网关唯一入口、独立库 + RabbitMQ + Outbox、Redis、Nacos + Sentinel 熔断降级

- 状态：已接受（用户 2026-12-30 确认；取代 ADR-0001，修订 ADR-0004 / ADR-0006 / ADR-0009，保留 ADR-0002 / ADR-0003 / ADR-0005 / ADR-0007 / ADR-0008 / ADR-0010）
- 日期：2026-12-30
- 决策者：用户 + Architect
- 相关需求 / 任务：T-004（G2 架构）、T-011（架构修订）；NFR-01 / NFR-02 / NFR-08（高并发与可靠）；`ARCHITECTURE.md` v2.0

## 背景（Context）

原基线（ADR-0001）为**模块化单体 + 单库**，明确不引入 Redis / MQ / 微服务 / 注册中心，以控制课程/演示项目的运维成本。2026-12-30 用户明确提出新要求：

1. 使用**微服务**，采用**网关作为后端唯一入口**；
2. 加入 **Redis** 减少并发压力；
3. 采用**流量熔断与降级**，确保后续高并发场景下系统仍可正常运行。

这是对冻结基线（ADR-0011 / `ARCHITECTURE.md` v1.0）的**结构性变更**。按 §0 冻结规则，变更须走"用户提出 → 新 ADR → 用户确认 → 修订基线文档"的通道；用户已就服务拆分粒度、数据与一致性、组件栈、本次范围完成选择，确认如下决策。现状是 G3（表结构）与 G4（代码）尚未开始，此时调整架构没有存量代码迁移成本。

## 决策（Decision）

后端由"一个 Spring Boot 单体"演进为 **Spring Cloud 微服务体系**：

| # | 决策 | 内容 |
|---|---|---|
| 1 | **服务拆分** | 4 个业务服务 + 1 个网关：`bh-gateway`（Spring Cloud Gateway，唯一后端入口）、`bh-iam`（`iam`）、`bh-bounty`（`bounty`）、`bh-trade`（`delivery` + `dispute`）、`bh-support`（`ledger` + `reputation` + `notice`）；公共库 `bh-common`（原 `shared` 内核，jar 非部署单元） |
| 2 | **数据归属** | 每服务独立 database（同一 MySQL 8.4 LTS 实例、独立账号与库：`bh_iam` / `bh_bounty` / `bh_trade` / `bh_support`），只允许访问自己的库；`outbox_events` 表各服务自建 |
| 3 | **跨服务一致性** | 不引入 Seata/XA；服务内用本地事务 + 条件更新 + 幂等键；跨服务用**同步内部接口（编排）+ Outbox 本地消息表 → RabbitMQ + 幂等消费 + 重试/补偿/对账**，最终一致目标 ≤ 5 秒 |
| 4 | **Redis** | 只做加速与协调，不作事实源：热点缓存、分布式锁（Redisson）、幂等去重、短周期计数；Cache-Aside + TTL + 写后失效 |
| 5 | **网关** | 所有外部 `/api/v1/**` 只经 `bh-gateway`：路由（含路径顺序谓词）、JWT 前置校验、CORS、traceId 注入、Sentinel 网关流控、熔断降级统一错误体；业务服务不对外暴露端口 |
| 6 | **流控与熔断降级** | Sentinel（网关 + 各服务）：接口/路由级 QPS 与线程数限流、热点参数限流、慢调用/异常比例熔断、统一 `blockHandler`/`fallback` 错误体；规则持久化到 Nacos |
| 7 | **注册与配置** | Nacos 做注册中心与配置中心；Sentinel Dashboard 仅做控制台（local/demo 开启，规则持久化走 Nacos） |
| 8 | **认证适配** | JWT 仍由 `bh-iam` 签发；网关验签并查 `bh-iam` 获取 `{status, roles}`（Redis 缓存短 TTL + 变更事件失效），向下游透传 `X-User-Id` / `X-User-Roles` / `X-Request-Id`；各服务做二次校验（防绕过网关）；内部接口校验 `X-Internal-Token` |
| 9 | **只读装配** | 取消独立 `reporting` 模块：只读视图下沉到拥有主数据的服务（大厅/详情/工作台→`bh-bounty` 与 `bh-trade`；个人主页→`bh-iam` + `bh-support`；排行榜→`bh-support`；管理概览→`bh-iam` 聚合各服务统计） |
| 10 | **DIP 端口调整** | 原跨 BC 的 `iam.application.port.ActiveArbiterCasePort`（由 `dispute.infrastructure.acl` 实现）在微服务后取消：`bh-iam` 同步调用 `bh-trade` 内部接口并配置 Sentinel 熔断降级（不可用时保守拒绝撤销）；服务内 DIP（`AttachmentStorage`、`domain.repository`）保留 |

## 服务与 BC 归属

| 服务 | 包含的 BC（包） | 职责 | 独占数据库 | 是否对外暴露 |
|---|---|---|---|---|
| `bh-gateway` | —（基础设施） | 路由、JWT 校验、限流、熔断降级、统一错误、traceId | 无 | 是（唯一入口） |
| `bh-iam` | `iam`（`com.bountyhub.iam`） | 注册登录、JWT、资料、角色/仲裁员任命、用户管理、技能标签 | `bh_iam` | 否（仅内网） |
| `bh-bounty` | `bounty`（`com.bountyhub.bounty`） | 悬赏草稿/发布/取消、大厅与详情、申请、选定承接者、分类 | `bh_bounty` | 否 |
| `bh-trade` | `delivery`、`dispute`（`com.bountyhub.delivery`、`com.bountyhub.dispute`） | 交付轮次与附件、验收/驳回、终局驳回开争议、陈述、接单、裁决 | `bh_trade` | 否 |
| `bh-support` | `ledger`、`reputation`、`notice`（`com.bountyhub.ledger` 等） | 积分账户与流水、分账、信誉、通知、排行榜数据 | `bh_support` | 否 |

每个服务内部**仍保持 DDD 四层**（`interfaces → application → domain ← infrastructure`）、BC 包隔离与 ArchUnit R1–R8；新增 R9（服务间只经内部接口/MQ，禁止跨库与依赖他人服务实现）与 R10（只有网关对外）。

## 为什么这样选（备选对比）

| 决策点 | 选中 | 备选 | 为何不选备选 |
|---|---|---|---|
| 拆分粒度 | 4 业务服务 + 网关 | 7 个 BC 各一服务；3 个服务 | 7 个服务使部署/联调/跨服务调用最多，演示成本高；3 个服务把 `bounty+delivery+dispute` 揉成一个体量过大的 core，拆分意义弱 |
| 数据与一致性 | 独立库 + Outbox + RabbitMQ | 独立库 + RocketMQ 事务消息；共享单库 | RocketMQ 需额外 NameServer/Broker，且现有 Outbox 思路可复用；共享单库违背 database-per-service、数据库是单点，高并发与故障隔离打折 |
| 注册/熔断 | Nacos + Sentinel | Consul + Resilience4j；Eureka + Resilience4j | Sentinel 面向"流量"（QPS/线程数/热点/系统自适应）且带控制台可动态调规则，更贴合"流量熔断和降级"；Eureka 活跃度低且无配置中心 |
| 分布式事务 | 不引入 Seata/XA，最终一致 | Seata AT/TCC | 课程项目引入协调者成本高、演示可解释性差；业务状态机 + 幂等键 + 补偿已能覆盖 |

## Redis 用途与 Key 约定

| 用途 | 示例 Key | 说明 |
|---|---|---|
| 热点缓存 | `bh:bounty:list:{queryHash}`、`bh:bounty:detail:{id}`、`bh:iam:brief:{userId}`、`bh:support:leaderboard:top20`、`bh:iam:overview:admin` | Cache-Aside；TTL 30–300s + 随机抖动防雪崩；空值缓存 30s 防穿透；写后删除（延迟双删） |
| 分布式锁 | `bh:lock:bounty:publish:{bountyId}`、`bh:lock:dispute:accept:{disputeId}`、`bh:lock:attachment:quota:{bountyId}:{uploaderId}` | Redisson 可重入锁，带看门狗；配合数据库条件更新，锁只是性能优化不是正确性依赖 |
| 幂等去重 | `bh:idem:{idempotencyKey}` | 短期（24h）去重，与业务唯一约束/条件更新互为兜底 |
| 短周期计数 | `bh:count:bounty:apply:{bountyId}` 等 | 仅展示用，最终以 DB 为准 |
| 会话/黑名单 | 不使用 | JWT 无状态；禁用/角色变更经 `bh-iam` 状态 + 短 TTL 缓存生效 |

**禁止**：把 Redis 当账本或业务事实源；余额、状态、订单/悬赏最终态只以 MySQL 为准。

## 流控、熔断与降级策略（Sentinel）

| 位置 | 规则 | 被触发时的行为 |
|---|---|---|
| 网关路由/API 分组 | 大厅读接口较宽（如 100 QPS）、登录较严（如 5 QPS/IP）、写接口按接口设定；热点参数按 `userId`/`IP` 限流 | 返回 429 `RATE_LIMITED` + Retry-After（统一错误体） |
| 服务接口资源 | 按接口 QPS 与并发线程数限流；附件上传下载单独设低并发（线程隔离） | 429 `RATE_LIMITED` 或 503 `SERVICE_DEGRADED` |
| 服务间调用（Feign → Sentinel） | 慢调用比例 / 异常比例熔断；超时 connect 1s、read 2–3s | 读接口降级：返回 Redis 缓存快照（有界陈旧 ≤ 60s）或 `SERVICE_DEGRADED`；**写接口不伪装成功**，快速失败 503 `SERVICE_UNAVAILABLE`，由前端提示重试（幂等键保护）；通知/信誉等非关键后续转 MQ 重试 |
| 服务整体不可用 | 网关熔断（Sentinel 网关资源） | 快速返回 503 统一错误体，不堆积线程 |
| 数据库保护 | 缓存失效回源时并发受限（互斥重建 + 限流） | 防止缓存击穿打垮 MySQL |

## 跨服务一致性总则

1. **服务内**：本地事务 + 条件更新（`WHERE id=? AND status=? AND version=?`）+ 幂等键；受控跨 BC 本地事务（原 ADR-0006）**仅在同一个服务内**有效（`bh-bounty` 的 `Bounty`/`Application`/`Category`、`bh-trade` 的 `delivery`/`dispute`、`bh-support` 的 `ledger`/`reputation`/`notice`）。
2. **跨服务写**：优先"本地事务先落库 + 写 `outbox_events`"，事务后由 `OutboxDispatcher` 投递 RabbitMQ（交换机 `bh.<domain>.exchange`，队列按消费者命名，统一 DLX `bh.dlx` + 重试队列）；同步编排步骤（如"提交交付后更新悬赏状态"）由 Outbox 处理器幂等重试，失败退避并最终进死信，可经管理端点重投；必要时提供补偿动作（如冻结后退款/解冻）。
3. **幂等**：沿用 `domain-model.md` §7.2 幂等键，跨服务调用显式携带幂等键；消费端以 `event_id` 去重表 + 业务幂等键双保险。
4. **对外语义**：核心状态最终一致目标 ≤ 5 秒（与 PRD 通知/信誉延迟一致）；写接口在本地事务提交后即返回成功，跨服务推进由事件/重试完成，前端对短暂"同步中"状态可轮询刷新；绝不通过分布式事务锁跨服务资源。
5. **运维**：每服务提供 `/api/v1/admin/jobs/outbox-redispatch`（按服务路由）、`/actuator/health`；跨服务调用带 `X-Request-Id` 全链路透传 traceId。

> **组件版本基线**（2026-12-30 核查，详见 `ARCHITECTURE.md` v2.2 §1.2）：Spring Boot 4.2.x / Spring Cloud 2026.0.x / Spring Cloud Alibaba 2026.0.x、Nacos 3.3.x、Sentinel 1.8.10、Redis 8.12.x + Redisson 4.9.0、RabbitMQ 4.4.x、MySQL 8.4 LTS、Flyway 13.x、MyBatis-Plus 3.5.19、springdoc-openapi 3.3.x、JJWT 0.13.0；前端 Node 24 LTS + Vue 3.5 + Vite 8.3 + Pinia 4 + Vitest 5。

## 后果（Consequences）

- **正面**：服务边界清晰，可独立部署与扩容（大厅读多可只扩 `bh-bounty` 实例）；Redis 承担热点读；网关集中限流/熔断/降级，单服务故障不拖垮全站；微服务、网关、Redis、MQ、Sentinel 的完整工程实践适合课程演示。
- **负面 / 代价**：本地一键启动从"1 个后端"变为"4 服务 + 网关 + MySQL + Redis + RabbitMQ + Nacos + Sentinel（可选控制台）"，内存占用与排障复杂度上升（建议开发机 ≥ 16GB，演示可关闭 Sentinel Dashboard）；跨服务一致性由强一致变为最终一致，部分用例（提交交付、验收结算）断言需改为"最终态"并加入轮询/等待窗口；代码量与配置量增加（Feign 客户端、内部接口、MQ 收发、Sentinel 规则）。
- **约束**：不引入 Seata/XA、K8s、服务网格、分库分表；不把 Redis 当账本；不允许绕过网关直连业务服务；不允许跨库 SQL；服务内 DDD 分层与 BC 隔离继续由 ArchUnit 强制执行。

## G3/G4 与既有文档的适配影响

- 工程骨架：`backend/` 由单应用变为聚合 POM + `bh-common` / `bh-gateway` / `bh-iam` / `bh-bounty` / `bh-trade` / `bh-support`；CI 的 `plan-ci.mjs`、`run-unit-shard.mjs` 需按"多模块 + 每模块测试目录"适配（列入 G4 前置任务）。
- 契约：对外端点、请求/响应结构不变；新增网关错误码 `RATE_LIMITED`(429)、`SERVICE_UNAVAILABLE`(503)、`SERVICE_DEGRADED`(503) 写入 `contracts/api-contract.md` §3；内部接口与事件清单写入 `ARCHITECTURE.md` §5。
- 数据库（G3）：原单库 schema 拆为 4 个 database（表归属按"服务与 BC 归属"表）；各库自带 `outbox_events`；跨库不得建外键。
- 前端：仍只调 `/api/v1/**`（经 Nginx → 网关）；新增 429/503 与降级提示、`Retry-After` 处理、必要轮询。
- 任务拆分：`task-breakdown.md` 增加"微服务化增量任务"附录（网关、缓存/锁、Sentinel、MQ/Outbox relay、Nacos 配置、Compose），原任务按模块迁移验证命令。

## 遵循与验证

- ArchUnit R1–R10 在**每个服务模块**内独立执行；R9/R10 为微服务新增规则（见 `ARCHITECTURE.md` §4）。
- 评审：Reviewer 按 `.agent/checklists/ddd-backend-review.md`「H. 微服务与中间件」逐项核对（跨库、绕过网关、Feign 超时/降级、缓存 TTL、MQ 幂等、Sentinel 规则）。
- 可用性验证（G5/G6）：压测大厅读接口验证缓存与限流生效；停掉一个服务验证网关熔断与降级错误体；停 Redis 验证回源与限流保护；停 RabbitMQ 验证 Outbox 积压后恢复投递。
- 推翻：需用户明确要求并新增 ADR；本 ADR 状态改为"已取代"。

## 与既有 ADR 的关系

| ADR | 关系 |
|---|---|
| ADR-0001（模块化单体） | **被本 ADR 取代** |
| ADR-0004（JWT 认证） | **修订**：增加网关统一验签与角色缓存，服务二次校验，内部接口令牌 |
| ADR-0006（受控本地事务 + Outbox） | **修订**：受控本地事务仅限服务内；跨服务改为内部接口 + RabbitMQ 最终一致 |
| ADR-0009（定时任务/时钟/手动触发） | **修订**：任务按服务拆分，各自调度与手动触发 |
| ADR-0002 / 0003 / 0005 / 0007 / 0008 / 0010 / 0011 | 保留有效；ADR-0011 冻结基线由本 ADR 触发修订为 `ARCHITECTURE.md` v2.0 |
