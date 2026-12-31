# 架构说明（ARCHITECTURE）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | **v2.4（微服务架构基线，2026-12-31 经 ADR-0013 修订 §2.1/§2.2/§2.4：前后端代码收纳至根目录 `project/` 下，DDD 结构约定不变）**；v2.3 前端语言定为 Vue 3 + JavaScript（2026-12-30）；v2.0 微服务化重新冻结（见 §0） |
| 日期 | 2026-12-29（初版）／2026-12-30（v2.0 微服务化） |
| 任务 | T-004（G2 架构）、T-011（微服务架构修订） |
| 输入 | `docs/01-product/PRD.md`、`user-stories.md`、`glossary.md`、`context-map.md`、`domain-model.md`、用户 2026-12-30 微服务要求 |
| 附件文档 | `ADR/ADR-0001…0012`（ADR-0001 已被 ADR-0012 取代；ADR-0011 为基线冻结）、`contracts/api-contract.md`、`task-breakdown.md` |
| 冻结状态 | **已冻结（2026-12-30，v2.0）**：本文件连同 `context-map.md`、`domain-model.md`、`ADR-0001…0012`、`contracts/api-contract.md` 为唯一架构基线；除用户明确要求的"重构/架构变更"任务（新 ADR + 用户确认）外，任何分支不得修改（见 §0） |
| 范围声明 | 本文档只描述**设计**；G3（表结构、Flyway）与 G4+（代码）不在本轮范围，未创建任何业务代码 |

---

## 0. 架构基线冻结（最高优先级，2026-12-30 起）

> 规则来源：用户指令（2026-12-30）；决策记录 `ADR/ADR-0011-architecture-baseline-freeze.md`（冻结机制）与 `ADR/ADR-0012-microservices-gateway-redis-resilience.md`（本次微服务化修订）。

- **统一以当前为准**：DDD 与微服务在 CSDN、GitHub 等公开资料中存在多种流派与差异（按 BC 分包 vs 按聚合分包、四层 vs `controller/service/repository`、JPA vs 纯 POJO + MyBatis-Plus、模块化单体 vs 微服务、同步 vs 事件、是否 CQRS/事件溯源等）。本项目以**本文 v2.0 为唯一基线**，其他资料写法仅作参考，**不得作为修改依据**。
- **冻结范围**：§1 服务拆分与技术栈、`context-map.md` 的 BC 划分/服务归属/包名、§2.1–§2.4 目录与包结构、§4 / §4.1 规则 R1–R10、§5 事务/Outbox/缓存/降级约定、§6 调度、§7 认证授权、§8 附件、§9 接口约定、§10 前端约定。
- **唯一修改通道**：仅当用户明确提出架构或重构变更时，在 `CG`（重构）分支上按 `development-process.md` §4.1 与 §12.6 **A 级变更**执行：写新 ADR（变更前后 + 影响面）→ **用户确认** → 修订本文件（升版本 + 版本记录）与关联文档 → 再改实现。本次微服务化即按此通道由 ADR-0012 落地。
- **禁止行为**：`XZ` / `XF` / `XG` / `CS` / `YH` / `WD` 等分支不得修改冻结内容（`WD` 仅允许勘误，不改语义与结构）；不得因为"检索到更先进/不同的写法"或"实现时觉得别扭"自行更换结构、挪包、放宽规则或新增例外；不得先改代码再补文档。
- **实现期分歧处理**：G3–G6 与后续接手方若认为某处应改，**[必须]** 按当前基线实现，并把分歧记入 `docs/task-board.md` Inbox 的 `R-xxx` 或 Handoff 交 Architect，由用户裁决；未走通道的架构改动视为违规，评审直接驳回。
- **校验**：ArchUnit R1–R10 为机械门禁（每服务模块内执行）；Reviewer 按 `.agent/checklists/ddd-backend-review.md` 核对；`scripts/ci/plan-ci.mjs` 的工程探测路径（`backend/pom.xml`、`frontend/package.json`、`tests/e2e/`）与本文件 §2 一致。

---

## 1. 架构总览与技术栈

**形态**：前后端分离；后端为 **Spring Cloud 微服务**：**4 个业务服务 + 1 个网关**（`bh-gateway` 为唯一后端入口），每服务独立 database（同一 MySQL 8.4 LTS 实例、独立库与账号）；**Redis** 做缓存/分布式锁/幂等去重/计数；**RabbitMQ** 做跨服务事件与最终一致（Outbox 投递）；**Nacos** 做注册与配置中心；**Sentinel** 做流控、熔断与降级；前端 Vue 3 SPA；Docker Compose 一键启动。**不引入** Seata/XA、Kubernetes、服务网格、分库分表、CQRS/事件溯源、工作流引擎（ADR-0012）。

### 1.1 服务清单与 BC 归属

| 服务 | 模块目录 | 包含的 BC（包名） | 职责 | 独占库 | 对外 |
|---|---|---|---|---|---|
| `bh-gateway` | `backend/bh-gateway` | —（基础设施） | 唯一入口：路由、JWT 前置校验、CORS、traceId、Sentinel 网关限流、熔断降级、统一错误体 | 无 | **是**（唯一） |
| `bh-iam` | `backend/bh-iam` | `iam`（`com.bountyhub.iam`） | 注册登录、JWT 签发、资料、角色/仲裁员任命与撤销、管理员用户管理、技能标签 | `bh_iam` | 否（内网） |
| `bh-bounty` | `backend/bh-bounty` | `bounty`（`com.bountyhub.bounty`） | 悬赏草稿/发布/取消、大厅检索与详情、申请、选定承接者、分类管理 | `bh_bounty` | 否 |
| `bh-trade` | `backend/bh-trade` | `delivery`、`dispute`（`com.bountyhub.delivery`、`com.bountyhub.dispute`） | 交付轮次与附件、提交/验收/驳回、终局驳回开争议、陈述、接单、裁决 | `bh_trade` | 否 |
| `bh-support` | `backend/bh-support` | `ledger`、`reputation`、`notice`（`com.bountyhub.ledger` 等） | 积分账户与流水、冻结/结算/分账、信誉分与流水、站内通知、排行榜数据 | `bh_support` | 否 |
| 公共库 | `backend/bh-common` | 原 `shared`（`com.bountyhub.shared`） | 技术共享内核（web/error/auth/event/time/redis/sentinel 适配），jar 非部署单元，不含业务规则 | — | — |

- **服务内仍按 DDD 四层与 BC 包隔离**：`bh-trade` 内的 `delivery`、`dispute` 与 `bh-support` 内的 `ledger`、`reputation`、`notice` 各自保留 `interfaces / application / domain / infrastructure` 四层与独立表，只是可同事务（同库）协作（§5）。
- **原 `reporting` 只读装配取消**：只读视图下沉到拥有主数据的服务——大厅/详情/工作台 → `bh-bounty` 与 `bh-trade`；个人主页 → `bh-iam`（资料）+ `bh-support`（信誉）；排行榜 → `bh-support`；管理概览 → `bh-iam` 聚合各服务统计接口。

### 1.2 技术栈

| 层 | 选型 | 版本基线 | 备注 |
|---|---|---|---|
| 语言/构建 | Java + Maven 多模块 | Java 21 LTS（`maven.compiler.release=21`；本机 JDK 23）。可选升至 Java 25 LTS（Boot 4.2 支持 JDK 17–27）。**Maven 3.10.x**（当前 3.10.3；3.9.16 为上一稳定线；Maven 4.0 仍为 `4.0.0-rc-7` 未 GA，不使用） | 聚合 POM `backend/pom.xml`，模块 `bh-common` / `bh-gateway` / `bh-iam` / `bh-bounty` / `bh-trade` / `bh-support` |
| 微服务框架 | Spring Boot 4 + Spring Cloud（Gateway、OpenFeign、LoadBalancer、Sentinel） | **Spring Boot 4.2.x**（当前 4.2.1，2026-11 GA，OSS 支持至 2027-12）；**Spring Cloud 2026.0.x**（Paddington，当前 2026.0.1，基于 Boot 4.2.1）；**Spring Cloud Alibaba 2026.0.x**（`2026.0.0.0`，对应 Spring Cloud 2026.0.x / Boot 4.2.x，最低 JDK 17） | 版本由父 POM / BOM 统一管理；Boot 4.2 支持 JDK 17–27，本项目仍以 Java 21 编译（本机 JDK 23）。**Spring Boot 3.x OSS 支持已于 2026-06 结束，不再使用**（3.5.12 为末版） |
| 网关 | Spring Cloud Gateway（响应式） | 随 Spring Cloud BOM | 唯一后端入口；`/api/v1/**` 路由（注意顺序谓词）；不写业务逻辑 |
| 注册/配置 | Nacos（注册中心 + 配置中心） | **Nacos 3.3.x**（当前 3.3.1，2026-11-27；2.x 为维护分支，新项目用 3.x） | 配置 dataId `bh-<svc>-<profile>.yml`；Sentinel 规则持久化到 Nacos |
| 流量治理 | Sentinel（网关流控 + 服务资源限流/熔断/降级） | **Sentinel 1.8.10**（2026-05-21，1.8.x 仍是主线；2.0 仅有旧 alpha 不作基线）；Dashboard 同版本 1.8.10 | Dashboard 仅 local/demo 开启 |
| 服务调用 | OpenFeign（默认 LoadBalancer）+ 超时/重试/Sentinel 包装 | 随 Spring Cloud 2026.0.x BOM（OpenFeign 5.1.x） | connect 1s、read 2–3s；只读 GET 可重试，写操作以幂等键保护 |
| 缓存/协调 | Redis 8 + Spring Data Redis + Redisson | **Redis 8.12.x**（当前 8.12.2，2026-12-08；Redis 7.x 已落后一代）；**Redisson 4.9.0**（2026-12-10，官方适配 Boot 4.2 / Spring Data Redis 4.2；用 `redisson-spring-boot-starter`） | 缓存、分布式锁、幂等去重、短周期计数；**不作事实源** |
| 消息 | RabbitMQ 4 + Spring AMQP | **RabbitMQ 4.4.x**（当前 4.4.0，2026-10-20；3.12 社区支持已于 2024-02 结束）；Spring AMQP 随 Boot 4.2 BOM | 跨服务事件/最终一致；DLX + 重试队列；消费幂等；可选仲裁队列延迟/重试（4.3+）能力 |
| Web/安全 | Spring Web MVC + Validation；Spring Security + JJWT | Spring Security 随 Boot 4.2 BOM（7.x）；**JJWT 0.13.0**（当前；含 `jjwt-bom`，0.12.x 已落后） | JWT HS256、24h、无刷新令牌（ADR-0004，经 ADR-0012 修订：网关统一验签） |
| 持久化 | MyBatis-Plus + MySQL + Flyway | **MyBatis-Plus 3.5.19**（2026-11-30；3.5.18.1+ 适配 Boot 4）；**MySQL 8.4 LTS**（当前 8.4.13；8.0 已于 2026-04 EOL；可选 9.7 LTS）；**Flyway 13.x**（当前 13.15，随 Boot BOM 管理；10.x 已过时） | domain 纯 POJO，PO/Converter 在 infrastructure；每服务独立库（ADR-0002 保留） |
| 接口文档 | springdoc-openapi（仅 local/demo 可选） | **springdoc-openapi 3.3.x**（当前 3.3.1，2026-12-23；Boot 4 用 3.x，2.x 仅适配 Boot 3） | 契约以 `contracts/api-contract.md` 为准 |
| 测试 | JUnit + AssertJ + Mockito + ArchUnit；Testcontainers（可选） | 由 Boot 4.2 BOM 管理（JUnit 6 / Testcontainers 2 线；父 POM 锁定版本） | 每服务模块独立测试；领域单测不启 Spring |
| 前端 | **Vue 3 + JavaScript（不使用 TypeScript）** + Vite + Vue Router + Pinia + Element Plus + Axios；Vitest + Vue Test Utils；Playwright（E2E） | **Node 24 LTS**（或 26 Active LTS；22 已进入维护期）；**Vue 3.5.x**（3.5.44，3.6 仍 RC）；**Vite 8.3.x**（8.3.4，Rolldown）；**Vue Router 5.4.x**、**Pinia 4.1.x**、**Element Plus 2.14.x**、**Vitest 5.0.x**、**Playwright 1.64.x**；ESLint + Prettier；**无 TypeScript、无 `vue-tsc`、无 `type-check`** | 仍只调 `/api/v1/**`（经 Nginx → 网关） |
| 部署 | Docker Compose：mysql、redis、rabbitmq、nacos、sentinel-dashboard（可选）、gateway、iam、bounty、trade、support、frontend:nginx；命名卷 `bh_uploads` | — | 仅 gateway 与 frontend 暴露端口 |

**依赖方向**：服务内 `interfaces → application → domain ← infrastructure`；`domain` 不依赖任何框架；服务间只经对方内网接口（`/internal/**`）或 RabbitMQ 事件（§4 R9/R10）。

> 版本核查时间：**2026-12-30**（依据官方发布/支持时间线）；父 POM 与锁文件在 G4 建骨架时锁定为当时最新补丁，升级走依赖变更流程（`development-process.md` §8.2）。

---

## 2. 运行拓扑与目录

```text
Browser (Vue SPA)
   │  HTTP /api/v1/**  (JWT Bearer)
   ▼
Nginx（frontend 容器：静态资源 + 反向代理 /api → bh-gateway:8080；client_max_body_size 60m）
   ▼
bh-gateway（唯一后端入口：路由 / JWT 校验 / CORS / traceId / Sentinel 限流 / 熔断降级）
   ├──▶ bh-iam:8081 ──▶ MySQL bh_iam
   ├──▶ bh-bounty:8082 ──▶ MySQL bh_bounty
   ├──▶ bh-trade:8083 ──▶ MySQL bh_trade ──▶ /data/uploads（卷 bh_uploads）
   └──▶ bh-support:8084 ──▶ MySQL bh_support
           │ 服务间：Feign /internal/**（内网）   │ 异步：RabbitMQ（Outbox 投递）
           ▼                                        ▼
        Nacos（注册/配置）                  Redis（缓存/锁/幂等/计数）+ Sentinel 规则
```

### 2.1 仓库根目录

```text
bountyhub/
├── .agent/                 # AI 多角色岗位说明、评审清单、模板、工作流
├── .github/                # workflows/ci.yml、pull_request_template.md
├── docs/                   # 产品/设计/架构/流程/任务/交接文档
├── fenzhi/                 # 分支过程记录与产物：fenzhi/<前缀>/<分支名>.md、fenzhi/ui-prototype/
├── scripts/ci/             # review.mjs、check-docs.mjs、plan-ci.mjs、run-unit-shard.mjs、merge-unit-reports.mjs、run-e2e.mjs（DevOps 设施，留根目录）
├── project/                # 应用代码统一入口（ADR-0013，2026-12-31）
│   ├── backend/            # Maven 聚合工程（§2.2）
│   ├── frontend/           # Vue 3 SPA（§10）
│   └── tests/              # QA：api/（REST Assured）、e2e/（Playwright）
├── deploy/                 # docker-compose.yml、nginx.conf、.env.example、nacos/ 与 sentinel/ 导出配置（G6 建立）
└── README.md               # 项目总览与启动说明（G6 整理）
```

> 现状（2026-12-31）：仓库已有 `.agent/`、`.github/`、`docs/`、`fenzhi/`、`scripts/`、`project/backend/`（ADR-0013 迁移）；`project/frontend/`、`project/tests/`、`deploy/` 由 G4/G6 按本结构创建。
> CI 约定：`project/backend/pom.xml`（聚合）、`project/frontend/package.json`、`project/tests/e2e/` 为工程探测点；单元测试文件按 `project/backend/**/src/test/**/*Test(s).java` 与 `project/frontend/**/*.(test|spec).(js|jsx|mjs|cjs)` 识别。
> 依据：`ADR/ADR-0013`（代码目录迁移；映射规则 backend→project/backend、frontend→project/frontend、tests→project/tests；scripts/deploy 留根目录）。

### 2.2 后端工程结构（`project/backend/`，ADR-0013）

```text
project/backend/
├── pom.xml                         # 聚合 POM：<modules> 列出下述 6 个模块；管理依赖与插件版本
├── bh-common/                      # 公共库（jar）：shared 内核
│   └── src/main/java/com/bountyhub/shared/
│       ├── web/                    # ApiResponse, PageResponse, GlobalExceptionHandler, TraceIdFilter
│       ├── error/                  # ErrorCode, BizException, CommonErrorCodes
│       ├── auth/                   # JWT 工具、CurrentUser、用户上下文透传（X-User-Id / X-User-Roles）
│       ├── event/                  # DomainEvent, OutboxWriter, OutboxDispatcher, OutboxEventHandler, MQ 发布封装
│       ├── redis/                  # Redis 模板配置、缓存 Key 规范、分布式锁、幂等去重
│       ├── sentinel/               # blockHandler / fallback 统一错误包装、Feign Sentinel 适配
│       └── time/                   # ClockConfig, AppProperties
├── bh-gateway/                     # Spring Cloud Gateway（响应式，非 Servlet）：
│   └── src/main/java/com/bountyhub/gateway/
│       ├── filter/                 # JwtGlobalFilter（验签 + 查 iam 状态/角色缓存）、TraceIdFilter、InternalToken 隔离
│       ├── config/                 # 路由表（Nacos 配置 + 本地兜底）、CORS、Sentinel 网关规则加载
│       └── fallback/               # 熔断/降级/限流统一错误响应（ApiResponse 结构）
├── bh-iam/                         # BC iam：src/main/java/com/bountyhub/iam/{interfaces,application,domain,infrastructure}
├── bh-bounty/                      # BC bounty：com.bountyhub.bounty.{四层}
├── bh-trade/                       # BC delivery + dispute：com.bountyhub.delivery.*、com.bountyhub.dispute.*（各自四层）
└── bh-support/                     # BC ledger + reputation + notice：各自四层
```

每个业务服务模块内（`bh-iam` / `bh-bounty` / `bh-trade` / `bh-support`）另有：

```text
src/main/
├── java/com/bountyhub/...           # 四层 + 内部接口与 Feign 客户端（§2.3）
└── resources/
    ├── bootstrap.yml / application.yml / application-<profile>.yml   # 服务名、端口、Nacos、Redis、RabbitMQ、Sentinel、数据源
    ├── mapper/<bc>/XxxMapper.xml    # MyBatis-Plus 复杂 SQL（简单 CRUD 用 BaseMapper）
    └── db/migration/                # 本服务 Flyway 脚本（G3 交付；每库独立迁移历史）
```

### 2.3 服务内包结构（以 `bh-bounty` 的 `bounty` BC 为例，其余 BC 相同）

```text
com.bountyhub.bounty/
├── interfaces/                         # 适配层：只做参数绑定、校验与响应封装，不含业务判断
│   ├── controller/                     # BountyController、CategoryController（对外 /api/v1）
│   ├── internal/                       # 内部接口（/internal/**）：供其他服务 Feign 调用（如 BountyStateInternalController）
│   ├── dto/                            # CreateBountyRequest、BountyDetailResponse（jakarta.validation）
│   └── assembler/                      # BountyAssembler：DTO ↔ 用例入参/出参
├── application/                        # 应用层：用例编排与事务边界（@Transactional 只在此层）
│   ├── service/                        # BountyApplicationService
│   ├── command/                        # CreateBountyCommand 等（record）
│   ├── query/                          # BountyQueryService 只读查询（列表/详情/工作台）
│   ├── api/                            # 同服务内对外公开接口：BountyStateApi 等
│   │   └── dto/                        # BountySnapshot、BountyBrief（原始类型/JDK 类型/record）
│   └── port/                           # DIP 端口（本 BC 定义、他处实现；仅服务内）
├── domain/                             # 领域层：纯 Java，不依赖 Spring/MyBatis/Jackson/jakarta.validation
│   ├── model/                          # 聚合根与实体：Bounty、Application、Category；值对象 BountyTitle、Points…
│   ├── service/                        # 领域服务：AssigneeSelectionService
│   ├── policy/                         # 无状态策略
│   ├── event/                          # 领域事件：BountyPublished、DeliveryAccepted…
│   └── repository/                     # 仓储接口（实现放 infrastructure）
└── infrastructure/                     # 基础设施层：技术实现与持久化
    ├── po/  mapper/  converter/  repository/    # PO / Mapper / PO↔领域 / 仓储实现
    ├── client/                         # Feign 客户端（调用其他服务 /internal/**，配 Sentinel fallback）
    ├── mq/                             # RabbitMQ 生产者/消费者/幂等去重（本服务 owner 的事件）
    ├── acl/                            # 防腐层：他 BC 端口实现、外部适配
    └── storage/                        # 技术能力实现（如 LocalFileAttachmentStorage）
```

**各层对象与命名约定**（沿用 v1.0，新增内部接口与 Feign 约定）

| 层 | 允许出现 | 禁止出现 | 命名基线 |
| --- | --- | --- | --- |
| `interfaces` | Controller、`internal` 内部接口、DTO、Assembler | 业务判断、Mapper/Repository/PO 引用（R5） | `XxxController`、`XxxInternalController`、`XxxRequest`/`XxxResponse`、`XxxAssembler` |
| `application` | 用例服务、命令/查询对象、`api`、`port`、`@Transactional` | 领域规则细节、直接操作 PO | `XxxApplicationService`、`XxxCommand`、`XxxQueryService`、`XxxStateApi`/`XxxQueryApi`、`XxxPort` |
| `domain` | 聚合根/实体/值对象、领域服务、策略、领域事件、仓储接口 | 框架注解、`@Transactional`、Spring Bean、反向依赖 | `Xxx`（聚合根）、`XxxRepository`、`XxxService`、`XxxPolicy`、`XxxEvent` |
| `infrastructure` | PO、Mapper、Converter、Repository 实现、Feign 客户端、MQ 收发、`acl`、`storage` | 业务规则、被 interfaces 直接引用（R2） | `XxxPO`、`XxxMapper`、`XxxConverter`、`XxxRepositoryImpl`、`XxxClient`（Feign）、`XxxListener`/`XxxPublisher`、`XxxAcl`、`XxxStorage` |

- 包组织固定为 `com.bountyhub.<bc>.{interfaces|application|domain|infrastructure}`；服务与 BC 的对应见 §1.1；`bh-common` 只放技术能力，不放业务规则与业务 DTO。
- 内部接口统一 `/internal/**` 前缀，仅内网可达，须校验 `X-Internal-Token`；DTO 只用原始类型/JDK 类型/`record`，禁止暴露领域对象、PO、Mapper。

### 2.4 测试目录与命名（与 CI 分片/增量识别对接）

```text
project/backend/bh-bounty/src/test/java/com/bountyhub/
├── arch/LayerRulesTest.java                  # ArchUnit 校验 R1–R10（每服务模块各一份）
├── bounty/domain/BountyTest.java             # 领域单测：不启 Spring 容器，注入固定 Clock
├── bounty/application/BountyApplicationServiceTest.java   # 用例测试：Mockito 隔离仓储/端口/Feign 客户端
└── bounty/infrastructure/BountyRepositoryImplTest.java    # 可选：条件更新/唯一约束用 Testcontainers MySQL
project/backend/bh-gateway/src/test/java/com/bountyhub/gateway/    # 路由断言、JWT 过滤器、降级响应单测
frontend/src/                               # 与源码同目录（*.spec.js / *.test.js）或 __tests__
tests/e2e/                                  # Playwright：playwright.config.js + *.spec.js，独立 package.json
tests/api/                                  # REST Assured 接口测试（QA 维护，经网关打 /api/v1）
```

- 后端测试类名以 `Test` / `Tests` 结尾（Surefire 识别），包路径与 `main` 镜像；CI 增量识别规则为 `backend/**/src/test/**/*Test(s).java` 与 `frontend/**/*.(test|spec).(js|jsx|mjs|cjs)`（`development-process.md` §10.4；`run-unit-shard.mjs` 需在 G4 前适配多模块目录）。
- 命名约定：`XxxTest` 对应 `Xxx`；聚合行为测试放 `domain` 包，编排与事务边界测试放 `application` 包；接口/E2E 不替代领域单测（目标行覆盖 ≥ 80%，NFR-07）。

---

## 3. 关键调用链示例（验收标准映射式）

**提交交付** `POST /api/v1/bounties/{bountyId}/deliveries`（FR-13、FR-32、FR-33）

```text
bh-gateway
  ├─ JwtGlobalFilter：验签 → 查 bh-iam（Redis 缓存的 status/roles，TTL ≤ 30s）→ 注入 X-User-Id / X-User-Roles / X-Request-Id
  ├─ Sentinel 网关资源（路由级限流）→ 路由到 bh-trade
  ▼
bh-trade  DeliverySubmissionService.submit(actor, bountyId, cmd)   @Transactional
  ① attachmentPolicy.validateRefs(...)             // 本服务库：数量≤5、归属/状态/过期、合计≤50MB
  ② round = DeliveryRound.submit(...); roundRepo.save(round)   // 本服务库；唯一 (bounty_id, round_no)
  ③ attachmentRepo.bindEach(attachmentIds, roundNo, now)        // CAS STAGED→BOUND（失败整单回滚，无部分绑定）
  ④ outbox.append(DeliverySubmitted{...}); outbox.append(BountyMarkSubmitted{...})  // 同事务写 outbox
  → 200 { round, attachments? }
事务提交后 OutboxDispatcher（轮询 1s）→ RabbitMQ / 幂等重试：
  ├─ BountyMarkSubmitted → 调用 bh-bounty 内部接口 POST /internal/bounties/{id}/mark-submitted
  │    幂等键 DELIVERY_SUBMITTED:{bountyId}:{roundNo}；CAS IN_PROGRESS→PENDING_ACCEPTANCE；失败退避重试（Sentinel 熔断 + 降级为待重试）
  └─ DeliverySubmitted → bh-support（通知）、bh-bounty（缓存失效）
```

其他用例的编排顺序与幂等键见 `domain-model.md` §7.3 / §7.2 与 §5.4；适配层不做业务判断。写接口返回成功后，跨服务状态推进允许 ≤5 秒最终一致（§5）。

---

## 4. 分层规则与强制校验

**规则（G4 在每个服务模块以 ArchUnit 测试落地）**

| # | 规则 | ArchUnit 表达要点 |
|---|---|---|
| R1 | `..domain..` 不得依赖 Spring / MyBatis / Jackson / jakarta.validation 等框架 | `noClasses().that().resideInAPackage("..domain..").should().dependOnClassesThat().resideInAnyPackage("org.springframework..","com.baomidou..","com.fasterxml..","jakarta..","org.apache.ibatis..")` |
| R2 | 分层方向：`..interfaces..` 不依赖 `..infrastructure..`；`..domain..` 不依赖 `..application..`、`..interfaces..`、`..infrastructure..` | `layeredArchitecture()` 或 `noClasses()` 组合 |
| R3 | `@Transactional` 只出现在 `..application..` | `methods().that().areAnnotatedWith(Transactional.class).should().beDeclaredInClassesThat().resideInAPackage("..application..")` |
| R4 | 同一服务内 BC 间仅允许访问对方 `..application.api..` | 对同服务模块内每对 BC：`noClasses().that().resideInAPackage("com.bountyhub.delivery..").should().dependOnClassesThat().resideInAnyPackage("com.bountyhub.dispute.domain..", …)` 且放行 `..application.api..`（按 `context-map.md` §5 方向编写；§4.1 已登记 DIP 端口按 R8 放行） |
| R5 | `interfaces` 不直接依赖 Mapper / Repository / PO | `noClasses().that().resideInAPackage("..interfaces..").should().dependOnClassesThat().resideInAnyPackage("..infrastructure..","..domain.repository..")` |
| R6 | 聚合根无 public setter、领域对象构造受控 | 评审 + 单测约束（构造器私有/包级、静态工厂） |
| R7 | `..shared..` 不依赖任何 BC 实现 | `noClasses().that().resideInAPackage("com.bountyhub.shared..").should().dependOnClassesThat().resideInAnyPackage("com.bountyhub.iam..","com.bountyhub.bounty..",…)` |
| R8 | 依赖与 R1–R7 冲突时 **[必须]** 用接口做依赖反转（DIP），不得直接引用、放宽规则或静态工具类绕过 | 消费方在 `..application.port..`（或 `..domain.repository..`）定义接口；同服务内提供方在 `..infrastructure.acl..` / `..infrastructure.storage..` 实现并登记 `context-map.md` §5；见 §4.1 |
| R9 | **服务边界**：服务间只能经对方 `/internal/**` 内部接口（Feign 客户端 + `record` DTO）或 RabbitMQ 事件通信；禁止跨服务直连他人数据库、禁止跨库 SQL、禁止依赖其他服务模块的类/jar | 跨模块直接访问的类不在 classpath，编译期即阻断；`..infrastructure.client..` 是唯一允许出现 Feign 客户端的地方；ArchUnit 兜底同模块内跨 BC 引用 |
| R10 | **唯一入口**：只有 `bh-gateway` 对外暴露端口；业务服务 `controller` 只处理 `/api/v1/**`（由网关转发），内部接口只处理 `/internal/**`（校验 `X-Internal-Token`）；业务逻辑不得写进网关 | 评审 + 网关模块测试（只含 filter/config/fallback，无业务 `service`）；各服务 `SecurityConfig` 要求内部接口必须携带内部令牌 |

**对象边界**：Controller 只接收/返回 `interfaces.dto` 与 `shared.web` 结构；`application.api` 只使用原始类型/JDK 类型/record DTO；`infrastructure.po` 只在 infrastructure 内使用，由 `Converter` 转领域对象；禁止把 PO、领域聚合直接序列化给前端或跨服务传输。

**跨 BC 同步事务的受控例外（ADR-0006，经 ADR-0012 限定）**：一个本地事务可修改多个 BC/聚合，但**仅限同一服务内**（同库），且必须满足 ① 仅由"事务发起方应用服务"编排；② 跨 BC 只调用 `application.api`；③ 被调方写操作自身幂等（幂等键/条件更新）；④ 在 `domain-model.md` §7.3 有登记。**跨服务不允许本地事务，统一走 §5 的 Outbox/MQ 或同步内部接口 + 幂等补偿。**

### 4.1 依赖冲突时的依赖反转（DIP，规则 R8）

**触发条件**：某条必须存在的依赖若直接引用会与 R1–R7 冲突——如循环依赖、领域层需要技术能力（持久化、文件存储）、核心逻辑需要可替换外部实现。此时 **[必须]** 用接口反转：**不得**直接 import 对方 `domain`/`infrastructure`，**不得**放宽 ArchUnit，**不得**用静态工具类绕过。

**判定顺序**：① 调整领域边界 → ② 领域事件（Outbox/MQ）→ ③ 同服务内调 `application.api`；跨服务调 `/internal/**`（Feign + Sentinel 降级）→ ④ 仍冲突才用 DIP 端口（仅服务内）。

**落地步骤（五步，缺一不可）**

1. **消费方定义接口**：放 `application.port`（外部能力）或 `domain.repository`（持久化）；命名 `XxxPort` / `XxxRepository`；参数/返回值只用原始类型、JDK 类型或本 BC 的 record，禁止出现提供方领域对象、PO、Mapper。
2. **提供方实现**：跨 BC 端口实现在提供方 `infrastructure.acl`，技术能力放 `infrastructure.storage`；实现类可调用提供方自身 domain/application/mapper。
3. **装配**：Spring 构造器注入按接口类型注入；同一端口只允许一个生效实现（确需 `@Primary` 时在 PR 说明）。
4. **登记**：每个 DIP 端口 **[必须]** 在 `context-map.md` §5 集成表登记（关系类型写 `DIP 端口`，写明是否同事务）；未登记不允许存在，G4 新增须 PR 说明并由 Architect 复核。
5. **校验**：ArchUnit 只对已登记端口放行 `implements`，并断言实现唯一；消费方不得反向依赖实现类。

**注意**：**跨服务边界不再使用 DIP 端口**——微服务后服务间不存在编译期依赖，统一用 `/internal/**` 内部接口（配 Sentinel 熔断降级）+ RabbitMQ 事件；原跨 BC 的 `iam → dispute` 端口已在 ADR-0012 中取消，改为 `bh-iam` 调 `bh-trade` 内部接口（不可用时保守拒绝撤销仲裁员）。

**当前已登记的 DIP 端口（均服务内）**

| 端口（定义方） | 实现方 | 解决的冲突 | 说明 |
| --- | --- | --- | --- |
| `delivery.application.port.AttachmentStorage` | `delivery.infrastructure.storage.LocalFileAttachmentStorage` | 领域/应用不应依赖文件系统实现，且未来可替换为对象存储 | ADR-0008、NFR-10（`bh-trade` 内） |
| `<bc>.domain.repository.XxxRepository` | `<bc>.infrastructure.repository.XxxRepositoryImpl` | `domain` 不得依赖 MyBatis/PO | R2、ADR-0002（所有 BC 通用） |

**禁止**：把 DIP 端口当作绕过 BC 边界读写他人数据的后门；端口实现只能操作本 BC/本服务拥有的表；也不得用 DIP 端口替代 Outbox/MQ 去做跨服务副作用。

---

## 5. 一致性、事务、缓存与消息

### 5.1 服务内（强一致）

| 关注点 | 方案 |
|---|---|
| 本地事务边界 | `application` 层用例服务方法 `@Transactional(rollbackFor = Exception.class)`；同服务内跨 BC 被调服务 `Propagation.REQUIRED` 加入同一事务（仅限 §4 受控例外登记的场景） |
| 并发控制 | 状态迁移一律条件更新（`WHERE id=? AND status=? AND version=?`，影响行数 0 → 409）；`points_accounts` 用 `version` 乐观锁 + 应用服务重试 ≤ 3 次（退避 20–50ms）；客观并发冲突（两人同时选定/接单/验收）只允许一个成功 |
| 唯一约束兜底 | `applications(bounty_id, applicant_id)`、`delivery_rounds(bounty_id, round_no)`、`disputes(bounty_id)`、`ledger_entries.idempotency_key`、`reputation_records.idempotency_key`、`notifications.dedupe_key`、各库 `outbox_events.event_id` |
| 幂等键 | 沿用 `domain-model.md` §7.2；跨服务调用显式携带幂等键（请求头 `X-Idempotency-Key` 或参数），消费端以 `event_id` 去重表 + 业务幂等键双保险 |

### 5.2 跨服务（最终一致：Outbox → RabbitMQ + 幂等 + 补偿）

| 关注点 | 方案 |
|---|---|
| 基本原则 | 不引入 Seata/XA；服务内先落库 + 写 `outbox_events`（与业务数据同事务）→ `OutboxDispatcher` 投递 RabbitMQ / 调用目标服务 `/internal/**`；失败退避重试；目标服务以条件更新 + 幂等键保证重复安全 |
| 交换机与队列 | 交换机 `bh.<domain>.exchange`（topic/direct）；队列按消费者命名 `bh.<target>.<event>`；统一死信 `bh.dlx` + 重试队列（TTL 退避）；超过上限进死信并记 ERROR 日志（含 `event_id`/`event_type`） |
| 投递语义 | **至少一次**；消费端幂等（去重表 `processed_events(consumer, event_id)` + 业务唯一约束/条件更新）；重复投递不重复加分、不重复通知 |
| 重试与补偿 | 重试退避 5s→10s→20s→…上限 5 分钟；`retry_count ≥ 10` 置 `FAILED`，可经 `/api/v1/admin/jobs/outbox-redispatch`（按服务）复位重投；资金类提供显式补偿动作（解冻/退款幂等），对账任务比对积分总额与流水 |
| 用户可见延迟 | 跨服务核心状态推进目标 ≤ 5 秒（轮询 1s）；写接口在本地事务提交后返回成功，前端对"同步中"状态可轮询刷新（§10） |
| Outbox 表字段 | `id, event_id(uuid, unique), event_type, aggregate_type, aggregate_id, payload(json), occurred_at, status(PENDING/PUBLISHED/FAILED), retry_count, available_at, created_at, published_at, last_error`（每服务各自库一张） |
| 分发实现 | `OutboxDispatcher`（`bh-common`）只依赖 `OutboxEventHandler` 接口；每服务自定义处理器：调用其他服务内部接口（Feign + Sentinel）或发布 MQ；单个事件失败不置 `PUBLISHED`，已成功处理器幂等 |

### 5.3 Redis 策略（缓存 / 锁 / 幂等 / 计数）

| 用途 | Key 规范 | 策略 |
|---|---|---|
| 热点缓存 | `bh:<svc>:<domain>:<key>`，如 `bh:bounty:list:{queryHash}`、`bh:bounty:detail:{id}`、`bh:iam:brief:{userId}`、`bh:support:leaderboard:top20`、`bh:iam:overview:admin` | Cache-Aside；TTL 30–300s + 随机抖动；空值缓存 30s；写后删除（延迟双删）；热点可选 Caffeine 本地缓存（短 TTL） |
| 分布式锁 | `bh:lock:<domain>:<bizKey>`，如 `bh:lock:bounty:publish:{bountyId}`、`bh:lock:dispute:accept:{disputeId}`、`bh:lock:attachment:quota:{bountyId}:{uploaderId}` | Redisson 可重入锁（看门狗）；仅作性能优化，正确性由 DB 条件更新/唯一约束保证 |
| 幂等去重 | `bh:idem:{idempotencyKey}` | 24h TTL；与业务唯一约束互为兜底 |
| 短周期计数 | `bh:count:<domain>:<bizKey>` | 仅展示用（如申请人数角标），最终以 DB 为准 |
| 缓存击穿保护 | 互斥重建（锁）+ 逻辑过期或单飞；回源并发受 Sentinel 线程数限制 | 防止缓存失效瞬间打垮 MySQL |
| 禁用 | Redis 不得存余额/状态/账本等事实数据；不使用 Redis 会话 | JWT 无状态（ADR-0004） |

### 5.4 跨服务写流程与一致性

| 流程 | 发起服务 | 步骤（本地 → 跨服务） | 幂等键 / 补偿 |
|---|---|---|---|
| 注册账号（赠 1000 分 + 初始化信誉） | `bh-iam` | 校验 → 同步调 `bh-support` 内部接口 `grantInitial` + `initProfile` → 成功再提交本地 `User` 事务；任一步失败整体失败，不留半初始化账号 | `INITIAL_GRANT:{userId}`、`REPUTATION_INIT:{userId}`；失败按幂等键安全重试（Sentinel 降级为 503 提示重试） |
| 发布悬赏（冻结积分） | `bh-bounty` | 校验 → 同步调 `bh-support` `freeze` → 成功后本地 `Bounty.publish` 提交 + outbox；若本地提交失败触发 `unfreeze` 补偿（幂等） | `FREEZE:{bountyId}` / `UNFREEZE:{bountyId}`；余额不足返回 `LEDGER_INSUFFICIENT_POINTS` 状态不变 |
| 取消悬赏（退款） | `bh-bounty` | 本地 `Bounty.cancel` + outbox → 事务后调 `bh-support` `refund`（重试） | `REFUND:{bountyId}`；取消状态即时可见，退款 ≤5s 到账 |
| 选定承接者 | `bh-bounty` | 纯本地事务（`Bounty` + `Application` + `Category` 同库）：`Bounty.selectAssignee`、目标 `select`、其余 `notSelected` | 同服务内，不加分布式锁；DB 条件更新保证只成功一次 |
| 提交交付 | `bh-trade` | 本地写轮次 + 绑定附件（事务）+ outbox → 事务后调 `bh-bounty` `markSubmitted`（CAS `IN_PROGRESS→PENDING_ACCEPTANCE`）；并发 `DeliverySubmitted` 事件 | `DELIVERY_SUBMITTED:{bountyId}:{roundNo}`；失败退避重试，悬赏状态 ≤5s 切换 |
| 验收通过（人工/自动） | `bh-trade` | 本地轮次 `ACCEPTED` + outbox → 调 `bh-bounty` `acceptDelivery` → 调 `bh-support` `settle`（分账，发布者/承接者两条流水）→ 事件（信誉 +10/+1、通知） | `SETTLEMENT:{bountyId}:publisher/assignee`、`ACCEPT_DELIVERY:{bountyId}:{roundNo}`；重复验收 409 或幂等成功，只结算一次 |
| 驳回（可重提 / 终局） | `bh-trade` | 本地轮次 `REJECTED` + outbox → 调 `bh-bounty` `rejectDelivery`；终局时同服务内 `dispute` 创建争议（同库本地事务）+ `bounty` 状态 `DISPUTED` | `REJECT_DELIVERY:{bountyId}:{roundNo}`；终局开争议由 `disputes(bounty_id)` 唯一约束兜底 |
| 承接者提起仲裁 | `bh-trade` | 调 `bh-bounty` `enterDispute`（CAS `PENDING_ACCEPTANCE→DISPUTED`）→ 本地创建 `Dispute` + outbox | `ENTER_DISPUTE:{bountyId}`；重复提起唯一约束/条件更新拒绝 |
| 仲裁裁决 | `bh-trade` | 本地 `Dispute.rule`（`RESOLVED`、比例、理由）+ outbox → 调 `bh-bounty` `completeByRuling/cancelByRuling` → 调 `bh-support` `applyRuling`（分账；`ratio=0` 退款 1000、承接者信誉 −5；`ratio=100` 承接者 +10/+1）→ 事件 | `ARBITRATION_SETTLEMENT:{disputeId}:publisher/assignee`、`RULING_BOUNTY:{disputeId}`；重复裁决 409 |
| 撤销仲裁员 | `bh-iam` | 同步调 `bh-trade` 内部接口查在办 `ARBITRATING` 争议；有则抛 `ARBITER_HAS_ACTIVE_DISPUTE`；服务不可用（熔断/超时）→ **保守拒绝** 503，不盲目撤销 | 只读校验；无补偿；Sentinel fallback 返回拒绝语义 |
| 信誉 / 通知 | `bh-support` | 消费事件（`DeliveryAccepted`、`DeliveryRejectedFinal`、`DeliveryOverdue`、`DisputeRuled`…）更新信誉/写通知；失败重试、幂等 | `REPUTATION:{eventKey}`、`notifications.dedupe_key`；失败不影响主流程 |

> 共享数据库的旧约束（跨 BC 同事务）仅在服务边界内成立；跨服务步骤均为"本地提交后推进 + 幂等重试"，对外语义见 §5.2 "用户可见延迟"。

### 5.5 流控、熔断与降级（Sentinel + 网关）

| 位置 / 场景 | 规则 | 被触发行为 |
|---|---|---|
| 网关路由/API 分组 | 大厅读接口较宽（如 100 QPS）；登录 5 QPS/IP；写接口按接口设限；参数热点按 `userId`/IP | 429 `RATE_LIMITED` + `Retry-After`（统一错误体） |
| 服务接口资源 | 接口级 QPS、并发线程数；附件上传下载单独低并发（线程隔离） | 429 `RATE_LIMITED` 或 503 `SERVICE_DEGRADED` |
| 服务间 Feign 调用 | 慢调用比例 / 异常比例熔断；超时 connect 1s / read 2–3s | 读接口降级：返回 Redis 缓存快照（≤60s 陈旧）或 `SERVICE_DEGRADED`；**写接口不伪装成功**，快速失败 503 `SERVICE_UNAVAILABLE`，提示重试（幂等键保护）；非关键后续转 MQ 重试 |
| 下游服务整体不可用 | 网关熔断，快速失败 | 503 统一错误体，不堆积线程 |
| Sentinel 规则管理 | 本地兜底规则（配置文件）+ 动态规则持久化 Nacos（`flow`/`degrade`/`gw-flow`） | Dashboard 仅 local/demo；生产以 Nacos 为准 |

---

## 6. 定时任务、时钟与演示辅助

| 任务 | 归属服务 | 默认间隔（配置键） | 行为 | 幂等保证 |
|---|---|---|---|---|
| 悬赏到期扫描 `BountyDeadlineScanner` | `bh-bounty` | 30s（`app.scheduler.bounty-scan.interval-ms`，PRD 要求 ≤ 60s） | ① `OPEN` 且 `recruitDeadlineAt ≤ now` → `cancelExpiredRecruit`；② `IN_PROGRESS` 且 `currentSubmitDeadlineAt ≤ now` → `cancelOverdue`；③ `PENDING_ACCEPTANCE` 且 `acceptDeadlineAt ≤ now` → `autoAccept` | 条件更新 + 账本幂等键；重复扫描无副作用（取消/退款走 Outbox 重试） |
| 附件清理 `AttachmentCleanupJob` | `bh-trade` | 10 分钟（`app.scheduler.attachment-cleanup.interval-ms`） | ① `STAGED` 且 `expiresAt ≤ now` → `EXPIRED`；② `DELETED/EXPIRED` 且 `file_deleted_at IS NULL` 重试删除物理文件 | 条件更新；文件删除幂等（不存在视为成功） |
| Outbox 分发 `OutboxDispatcher` | 每个服务各自 | 1s（`app.scheduler.outbox.interval-ms`） | 拉取本服务 `PENDING` 且 `available_at ≤ now`，按 `id` 升序批量 ≤ 50，投递 MQ 或调内部接口 | 事件级重投 + 处理器幂等 |

- **可注入时钟**：各服务通过 `java.time.Clock` Bean 取时（`app.clock.override-now`，仅当 `app.demo.clock-override-enabled=true` 时生效，默认 false）；演示/测试 profile 可开启以推进到超时点。
- **手动触发端点**（ADMIN，经网关路由到对应服务）：`POST /api/v1/admin/jobs/bounty-scan`（`bh-bounty`）、`/attachment-cleanup`（`bh-trade`）、`/outbox-redispatch`（各服务各自提供，网关按路由分发）。
- 任务实现：`@Scheduled(fixedDelayString = "${...}")` 置于对应服务的 `scheduling` 包；逐条调用用例并 catch 单条异常，不因单条失败中断整批；单实例部署（Compose）不加分布式锁（多实例前需引入 ShedLock，属后续变更）。

---

## 7. 认证与授权设计（ADR-0004，经 ADR-0012 修订）

| 项 | 设计 |
|---|---|
| 登录 | `POST /api/v1/auth/login` → 网关路由到 `bh-iam`：查 `users`（**仅用户名**）→ BCrypt 校验 → `ACTIVE` 才签发；否则 401 `AUTH_BAD_CREDENTIALS`；被禁用 403 `AUTH_ACCOUNT_DISABLED`；登录接口 5 QPS/IP 限流 |
| 令牌 | JWT HS256，`sub = userId`，`iat/exp`（24h），无角色声明；密钥 `app.security.jwt.secret`（Nacos 加密配置/环境变量） |
| 网关校验 | `JwtGlobalFilter`：解析验签 → 取 `{status, roles}`（先查 Redis `bh:iam:auth:{userId}`，TTL ≤ 30s；未命中调 `bh-iam /internal/auth/{userId}` 并回填；角色/禁用变更事件删除缓存）→ 禁用/不存在 401 `AUTH_TOKEN_INVALID` / `AUTH_ACCOUNT_DISABLED` → 注入 `X-User-Id`、`X-User-Roles`、`X-Request-Id` 转发下游 |
| 服务二次校验 | 业务服务不信任外网直连（实际不可达）：仍用 `TokenAuthenticationFilter` 验签（或校验内部签名头）并校验 `X-User-Id` 与 JWT 一致，写入 `SecurityContext`（`CurrentUser`）——防绕过网关的纵深防御 |
| 401 vs 403 | 未登录/令牌无效或过期/账号被禁用 → 401；已登录但角色或资源归属不允许 → 403（交付/附件/草稿等按 PRD 用 404 防枚举） |
| 路由级 | 网关路由白名单：`/api/v1/auth/**`、`GET /api/v1/bounties/**`（公开读）等按契约公开读放行；`/api/v1/admin/**` 需 `ADMIN`；其余需认证；`/internal/**` 网关**不路由**，仅内网可达并要求 `X-Internal-Token` |
| 资源级 | 在**应用服务内**校验归属（发布者/承接者/当事人/接单仲裁员/上传者）；`DeliveryAccessPolicy` 与争议 `isParty` 为显式规则；Controller 与前端不承担安全边界 |
| 密码 | BCrypt cost 10；日志与响应永不输出 `passwordHash`；错误提示不回显账号是否存在 |
| 管理员种子 | `admin` / `mowen` 由 G3 种子脚本写 BCrypt 哈希（不走注册复杂度校验），仅 local/demo profile 说明（PRD §8） |
| CORS | 由**网关**统一处理（`app.cors.allowed-origins`，本地默认 `http://localhost:5173`）；Compose 同源经 Nginx 反代可省略跨域；服务端不再各自配 CORS |
| 上传安全 | 见 §8；网关与 `bh-trade` 均限制 multipart：`max-file-size=25MB`、`max-request-size=60MB`，超限映射 `ATTACHMENT_TOO_LARGE`(413)；应用层按 20MB 精确校验（恰好 20MB 允许） |
| 防护 | MyBatis 参数化（禁止 `${}` 拼接）、前端默认转义（禁止 `v-html` 渲染用户输入）、错误不暴露堆栈、日志脱敏（邮箱 `a***@x.com`、无 Token/密码）、内部接口令牌不落日志 |

---

## 8. 附件存储设计与下载安全（ADR-0008）

- **归属**：附件与交付同属 `bh-trade`（`delivery` BC）；卷 `bh_uploads` 只挂载到 `bh-trade` 容器 `/data/uploads`，其他服务不接触文件。
- **端口**（`delivery.application.port.AttachmentStorage`）：`StoredKey store(InputStream in, long size); InputStream open(StoredKey key); void delete(StoredKey key); boolean exists(StoredKey key)`。
- **默认实现** `LocalFileAttachmentStorage`：根目录 `app.attachment.storage-dir`（默认 `/data/uploads`）；`key = UUID`，路径 `{root}/{key[0..1]}/{key}`；先写 `*.tmp` 再原子 `move`；上传/下载全程流式（8KB 缓冲），不把整文件载入堆。
- **Nginx**：不映射 `/data/uploads`；`location /api/` 反代 `http://bh-gateway:8080`（保留 `Authorization`、`X-Request-Id`）；`client_max_body_size 60m`；`proxy_read_timeout 60s`。
- **网关**：路由到 `bh-trade`；对 multipart 限制请求体上限（≥60MB）并透传流式；上传/下载路由在 Sentinel 中单独低并发限流、线程隔离，避免大文件拖垮其他接口。
- **上传流程**：`POST /api/v1/bounties/{bountyId}/attachments`（multipart）→ 网关鉴权 → `bh-trade` 鉴权（承接者 + `IN_PROGRESS` + 未过本轮截止）→ 校验 `STAGED` 配额 ≤ 10（`bh:lock:attachment:quota:*` 防并发超额）→ 流式读入临时流同时计算魔数/大小/文件名净化（`AttachmentPolicy`）→ 落盘 → 保存 `DeliveryAttachment(STAGED, expiresAt=now+24h)` → 返回元数据（不含路径）。失败删除临时文件。
- **下载流程**：`GET /api/v1/attachments/{attachmentId}/download` → 网关鉴权 → `bh-trade` 鉴权（`DeliveryAccessPolicy`；无权或不存在统一 404，未登录 401；仲裁员只读授权依赖 `dispute` 状态，服务内查询）→ `StreamingResponseBody` 流式输出，响应头：`Content-Type: application/octet-stream`、`Content-Disposition: attachment; filename*=UTF-8''<URL 编码展示名>`、`X-Content-Type-Options: nosniff`、`Cache-Control: private, no-store`、`Content-Length`；日志记录 `operatorId/attachmentId/bountyId/result/disputeId?/traceId`，不记路径与内容。
- **清理**：见 §6（`bh-trade` 本地任务）；物理删除失败保留 `file_deleted_at IS NULL` 下轮重试；`BOUND` 不清理。
- **对账（可选）**：比对 `delivery_attachments.storage_key` 与实际文件，孤儿/缺失仅记日志（PRD NFR-10）。

---

## 9. 接口约定摘要（详见 `contracts/api-contract.md`）

- 外部前缀 `/api/v1`（经网关）；JSON 请求/响应；字段命名 `camelCase`；枚举值为 `UPPER_SNAKE` 字符串。内部接口前缀 `/internal`，仅内网可达，不写入对外契约，但同样使用统一响应包装与错误码。
- 成功响应统一包装：`{ "code": "OK", "data": <payload>, "traceId": "<id>" }`；下载接口返回二进制流不包装。
- 错误响应：`{ "code": "<ERROR_CODE>", "message": "<中文提示>", "fieldErrors": [{"field":"title","message":"..."}], "traceId": "<id>" }`，HTTP 状态按契约 §3 映射（400/401/403/404/409/413/415/429/500/503）。
- **网关/流控新增错误码（ADR-0012）**：`RATE_LIMITED`(429，被 Sentinel 限流，响应头带 `Retry-After`)、`SERVICE_UNAVAILABLE`(503，下游熔断/不可用/写操作快速失败)、`SERVICE_DEGRADED`(503，降级返回，如读接口缓存不可用)；三者同样带 `traceId`，由网关或服务统一 `blockHandler/fallback` 输出。
- 分页：请求 `page`（≥1，默认 1）、`size`（1–50，默认 10，超限 400 `VALIDATION_FAILED`）；响应 `data = { items, page, size, total }`。
- 时间：接口输出 ISO-8601 带偏移（`2026-12-29T22:00:00+08:00`）；输入接受带偏移 ISO-8601；服务端以 Asia/Shanghai 判断截止；DB 存 UTC（ADR-0010）。
- 错误码集中定义于各 BC 的 `ErrorCode` 枚举 + `shared.error.CommonErrorCodes`；**实现期不得临时新增**，变更走契约变更流程。
- 幂等策略：涉资金/状态流转的写接口依赖业务幂等键（`domain-model.md` §7.2）+ 条件更新 + （跨服务）去重表；重复请求返回 409 或幂等成功，不产生双侧副作用。

---

## 10. 前端架构约定

```text
frontend/src/
├── api/            # 按业务域划分的请求模块（auth.js, bounty.js, delivery.js, dispute.js, ledger.js, notice.js, admin.js, reporting.js）
├── components/     # 通用组件：StatusTag, EmptyState, ErrorState, PageHeader, UploadPanel, ConfirmDialog, RoleGate
├── layouts/        # PublicLayout（顶栏）、MemberLayout（侧栏+顶栏）、AdminLayout
├── views/          # 页面（与 docs/02-design/page-flow.md 路由一一对应）
├── stores/         # auth（token/user）、notice（unreadCount）、meta（categories/skillTags 缓存）
├── router/         # 路由表 + 守卫（requiresAuth / roles / title）
├── styles/         # tokens.css（落地 design-tokens.md）、base.css
├── utils/          # http.js（Axios 实例）、format.js（时间/积分）、download.js（带令牌下载）
└── mocks/          # 后端未就绪时的接口 mock（不得改契约迁就实现）
```

- **请求层**：Axios 实例 `baseURL=/api/v1`（经 Nginx → 网关）；统一加 `Authorization: Bearer`；响应拦截器解包 `data`、错误按 `code` 映射提示并附 `traceId`；401 → 清空登录态并跳 `/login?redirect=`；404/403 按页面规范呈现；**429 读取 `Retry-After` 自动退避/提示稍后重试**；**503（`SERVICE_UNAVAILABLE`/`SERVICE_DEGRADED`）展示"服务繁忙，请稍后重试"并提供重试按钮**，不误报为"提交失败却实际成功"。
- **最终一致处理**：提交交付、验收、裁决等跨服务推进的页面，写成功后可轮询详情/列表接口（间隔 1–2s，最多 5 次）或允许用户手动刷新，以反映 ≤5s 的最终状态（§5.2）；轮询不做无限等待。
- **路由守卫**：`meta.requiresAuth` 未登录 → `/login?redirect=`；`meta.roles` 不含当前角色 → `/403`；页面级 404 由接口返回 `*_NOT_FOUND` 或资源禁止访问时呈现 `NotFound` 视图（不泄露存在性）。
- **语言**：Vue 3 + **JavaScript（ES2022+），不使用 TypeScript**：源码为 `.js` / `.vue`，**所有单文件组件的 `<script>` 部分一律使用 `<script setup>` 语法糖**（不写 `lang="ts"`；不写 `export default { setup() {} }` / 选项式 API）；**禁止** TS 类型语法（类型标注、`interface`、`enum`、`as`、`@ts-ignore` 等）；不引入 `vue-tsc`，`package.json` 不设 `type-check`；接口数据结构以 `contracts/api-contract.md` 为准，可用 JSDoc 注释辅助；ESLint + Prettier 统一风格；构建工具为 Vite 8（`vite.config.js`）。
- **下载**：`utils/download.js` 用 Axios `responseType: 'blob'` 带令牌请求，从 `Content-Disposition` 解析文件名后 `URL.createObjectURL` 触发 `<a download>`；**禁止**用裸 `<a href>` 指向接口（无法带 JWT）。
- **令牌存储**：`localStorage`（键 `bh_token`）；登出清空并 `router.push('/login')`（无服务端登出接口）。
- **状态**：`auth`（token、user、roles）；`notice`（未读数，进入通知中心/轮询刷新，间隔 30s，登出/401 停止）；其余页面状态本地维护，不进全局。
- **UI 规范**：严格按 `docs/02-design/ui-spec.md` 与 `design-tokens.md`（四态：空/加载/错误/无权限；状态标签"图标 + 文字"，不仅靠颜色）。

---

## 11. 可观测性与配置

| 项 | 约定 |
|---|---|
| 健康检查 | 每个服务 `GET /actuator/health`（含 db/redis/rabbit 健康指示）；网关经路由聚合健康（或各服务直连内网探活）；匿名仅限内网与 Compose healthcheck |
| TraceId | `X-Request-Id` 由网关 `TraceIdFilter` 生成或透传，经 Feign / MQ header 全链路传播；每个服务写 MDC `traceId`、响应头 `X-Trace-Id` 与响应体 `traceId`；日志 pattern 含 `%X{traceId}`；MQ 消息属性携带 `traceId` |
| 日志 | 结构化（时间、级别、traceId、服务名、logger、message、关键业务键如 `bountyId`/`attachmentId`/`eventId`）；不打印密码、Token、邮箱明文、文件内容、存储路径 |
| 配置项 | 公共：`app.internal.token`、`app.security.jwt.secret`、`app.security.jwt.expire-hours=24`、`app.cors.allowed-origins`、`app.clock.override-now`、`app.demo.clock-override-enabled=false`；`bh-iam`：`app.auth.login-rate-limit`；`bh-bounty`/`bh-trade`/`bh-support`：`app.attachment.*`（`storage-dir`、`max-file-size=20MB`、`max-round-total=50MB`、`max-per-round=5`、`max-staged-per-bounty=10`、`staged-ttl-hours=24`）、`app.scheduler.*`、`app.redis.ttl.*`；服务端口 `server.port`（8081–8084）、网关 8080；Nacos 配置 dataId `bh-<svc>-<profile>.yml`；敏感项可环境变量覆盖，`.env.example` 由 G6 整理 |
| API 文档 | `springdoc` `/swagger-ui` 仅 local/demo 对各服务开启（生产关闭）；对外契约以 `contracts/api-contract.md` 为准 |
| Sentinel | 规则类型：`flow`（QPS/线程数）、`degrade`（慢调用/异常比例/异常数）、`gw-flow`（网关路由/API 分组）、热点参数；规则持久化 Nacos（`sentinel/` 命名空间或配置）；Dashboard 仅 local/demo |

---

## 12. 非功能需求落地对照

| NFR | 落地设计 |
|---|---|
| NFR-01 性能 | Redis 缓存大厅/详情/分类/用户 brief/排行榜/概览（TTL 30–300s）；分页上限 50；列表只查投影列并命中索引；上传/下载流式；跨服务批量查询（`UserQueryApi.getBriefs`/内部批量接口，避免 N+1）；`OutboxDispatcher` 批量 ≤ 50；网关 + Sentinel 限流保护下游 |
| NFR-02 一致性与可靠性 | 服务内本地事务 + 条件更新 + 幂等键；跨服务 Outbox + RabbitMQ 至少一次 + 消费幂等 + 重试/死信/补偿 + 对账（§5）；目标 ≤5s 最终一致；Redis 故障时回源 DB 并限流 |
| NFR-03 安全 | §7、§8；网关统一验签 + 服务二次校验；内部接口令牌与内网隔离；密码 BCrypt、JWT 24h、资源级授权、上传双校验、下载逐请求鉴权、CORS 白名单、错误不泄露内部细节 |
| NFR-04 可运维 | 每服务 `/actuator/health`；traceId 全链路；Nacos 集中配置；Flyway 每库独立迁移；Compose 一键启动；命名卷 `bh_uploads`；运维触发端点 |
| NFR-05 兼容与可用 | 桌面优先 ≥1024px、Chrome/Edge、时间东八区、字段级错误、危险操作二次确认；429/503 友好提示与重试 |
| NFR-06 可测试性 | `Clock` 注入 + `app.clock.override-now`；各服务任务间隔可配；管理员手动触发端点；种子数据由 G3 提供；Sentinel 规则可在测试 profile 关闭或设高阈值 |
| NFR-07 可维护性 | 每服务 ArchUnit R1–R10；domain 纯 POJO；服务边界与 DTO 约束；领域规则单测（目标行覆盖 ≥ 80%） |
| NFR-08 数据量与高并发 | 索引线索覆盖 1 万悬赏 / 5 万流水 / 3 万附件；`bh-bounty`（读多）与 `bh-trade`（IO 重）可独立扩容实例（无状态服务 + 无会话）；Redis 承接热点读；Sentinel 在超载时把流量挡在网关 |
| NFR-09 隐私合规 | 公开接口不返回邮箱；日志脱敏；种子数据虚构；全站"演示性虚拟积分"声明；Redis 缓存不落敏感字段 |
| NFR-10 附件存储 | `AttachmentStorage` 端口（`bh-trade`）；流式；multipart 上限映射业务错误；`file_deleted_at` 支持对账与重试；卷只挂 `bh-trade` |

---

## 13. 环境基线

| 环境 | 启动方式 | 说明 |
|---|---|---|
| 本地开发 | `docker compose -f deploy/docker-compose.yml up -d mysql redis rabbitmq nacos`（基础设施）→ 各服务 `mvn -pl bh-<svc> spring-boot:run`（local profile）+ `npm run dev`（Vite 5173，代理 `/api` → `http://localhost:8080` 网关）；也可整体 `docker compose up -d` | `app.demo.clock-override-enabled=true` 按需开启；Sentinel Dashboard 可选 |
| 测试 | 后端 `mvn test`（全模块，领域单测不启容器；集成/切片用 Testcontainers MySQL/Redis 可选）；前端 `npm run test:unit`；QA 接口/E2E 在 Compose 或 test profile 执行（经网关 :8080） | 定时间隔可调小（如 1000ms）；测试 profile 可将 Sentinel 规则放宽 |
| Compose 运行 | `docker compose up -d`：`mysql`、`redis`、`rabbitmq`、`nacos`、`sentinel-dashboard`（可选）、`bh-gateway`、`bh-iam`、`bh-bounty`、`bh-trade`、`bh-support`、`frontend(nginx)` | 首次启动 Flyway 自动迁移 4 个库 + 种子数据；卷 `bh_uploads` 仅挂 `bh-trade`；仅 `gateway`(8080) 与 `frontend`(80) 暴露端口；`admin/mowen` 仅演示；建议开发机内存 ≥ 16GB，低配可关闭 Sentinel Dashboard 且不启 E2E |

---

## 14. 风险与待确认技术决策

**关键技术决策**

| 编号 | 决策 | 说明 |
|---|---|---|
| D-15 | 原"模块化单体 + 单库 + 无 Redis/MQ/微服务" | **已由 D-21 取代**（ADR-0012） |
| D-16 | 持久化 **MyBatis-Plus + 手写 PO/Converter**，领域纯 POJO（不用 JPA） | ADR-0002（保留） |
| D-17 | 认证 **Spring Security + JWT（24h、仅 userId）**；微服务后由网关统一验签、角色由 iam 状态 + 短 TTL 缓存 | ADR-0004（经 ADR-0012 修订） |
| D-18 | 管理员手动触发端点 + `app.clock.override-now` 时钟覆盖 | ADR-0009（经 ADR-0012 修订为按服务触发） |
| D-19 | 接口统一响应包装 + 业务错误码；新增 `RATE_LIMITED`(429)、`SERVICE_UNAVAILABLE`/`SERVICE_DEGRADED`(503) | ADR-0005 + ADR-0012；写入契约 §3 |
| D-20 | 积分流水按每账户一条（`SETTLEMENT:{bountyId}:publisher/assignee`、`ARBITRATION_SETTLEMENT` 同理） | 保留；跨服务后仍由 `bh-support` 单点记账 |
| D-21 | 后端改为 **Spring Cloud 微服务**：4 业务服务（`bh-iam`/`bh-bounty`/`bh-trade`/`bh-support`）+ `bh-gateway` 唯一入口 + `bh-common` 公共库；服务内保持 DDD 四层与 BC 隔离 | ADR-0012；用户 2026-12-30 确认 |
| D-22 | 数据 **每服务独立 database**（同 MySQL 实例、独立账号）；跨服务 **Outbox + RabbitMQ + 幂等 + 补偿 + 对账** 最终一致（≤5s），不引入 Seata/XA；同步编排用 `/internal/**` + Sentinel 熔断 | ADR-0012 |
| D-23 | 中间件：**Redis**（缓存/分布式锁/幂等去重/计数，不作事实源）+ **Nacos**（注册/配置）+ **Sentinel**（网关与服务限流、熔断、降级，规则持久化 Nacos） | ADR-0012 |
| D-24 | 取消跨 BC 的 `ActiveArbiterCasePort` DIP 端口，改为 `bh-iam` 同步调 `bh-trade` 内部接口，不可用时保守拒绝撤销；服务内 DIP（`AttachmentStorage`、`repository`）保留 | ADR-0012、§4.1 |

**风险**

| 风险 | 影响 | 缓解 |
|---|---|---|
| 组件增多（网关 + 4 服务 + Redis + RabbitMQ + Nacos + Sentinel），本地资源与运维复杂度上升 | 开发机卡顿、启动慢、排障难 | Compose 一键启动与健康检查；Nacos 集中配置；低配环境关闭 Sentinel Dashboard；启动顺序与端口文档化（§13）；建议内存 ≥ 16GB |
| 跨服务最终一致导致点击后短暂"没变化" | 演示/验收时被误判为失败 | 关键流程 ≤5s 轮询刷新（§10）；接口返回明确状态；写成功不等于跨服务步骤立即完成；`OutboxDispatcher` 1s 轮询 + 立即触发一次 |
| 消息重复/积压/死信 | 重复加分/通知，或业务延迟 | 至少一次 + 消费幂等（去重表 + 幂等键）；DLX 与重试队列；死信可重投（管理端点）；Outbox 状态可查 |
| 同步调用链变长（网关 → 服务 → 服务）放大故障 | 雪崩、线程耗尽 | Feign 超时（connect 1s / read 2–3s）+ Sentinel 熔断降级；写接口不降级伪装成功；读接口退回缓存；网关限流 |
| Redis 单点/故障 | 缓存不可用、锁不可用 | 缓存 Miss 回源 DB（互斥重建 + 限流保护）；锁只是性能优化，正确性依赖 DB 条件更新；Compose 单实例只用于演示，生产需主从/集群（超出本期） |
| 跨库无外键、数据归属靠纪律 | 脏数据、误查他人库 | 账号权限隔离（每服务独立 DB 账号）；只允许访问自己的库；ArchUnit R9 + 评审 + 代码评审清单 §H |
| 网关成为单点 | 全站不可用 | Compose 单实例演示；健康检查自动重启；无状态设计可后续多实例 + Nginx 上游负载均衡（超出本期） |
| 时间相关规则难以手测 | 超时用例不稳定 | Clock 覆盖 + 各服务管理触发端点 + 种子数据 |
| 管理员账号 `admin/mowen` 弱口令 | 安全风险 | 仅 local/demo；登录页提示；正式环境必须改密（NFR-03） |
| 契约文档为 Markdown，内部接口/事件清单尚未单独成文 | 实现漂移 | 对外以 `api-contract.md` 为准；内部接口与事件在 §5.4 与 `context-map.md` §7 收敛，G4 前由 Architect 补 `contracts/internal-api.md` 并在评审校验 |
