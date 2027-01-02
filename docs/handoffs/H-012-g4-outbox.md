# Handoff H-012-g4-outbox

| 字段 | 内容 |
|---|---|
| From（发起角色） | Backend（接手 G4 的开发 AI） |
| To（接收角色） | Orchestrator（转用户 / 后续 G4 Backend、T-116/T-117、T-164） |
| 任务 ID | T-105（Outbox 基础设施与服务持久化接入） |
| 日期 | 2027-01-02 |
| 状态 | 完成（待用户验收确认；验收前不 commit / 不 push / 不开 PR / 不触发 CI） |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | `XZ-9`（基于 `73ec441`，本地未提交；含 XZ-8 分支登记回填） |
| 变更包 | `fenzhi/changes/T-105-outbox.md`（已获用户批准，原话「执行」见其 §2.1） |
| 分支记录 | `fenzhi/XZ/XZ-9.md` |

## 1. 已完成内容

- **bh-common `event/` 包**（基线 §2.2）：`OutboxEventPO`/`OutboxEventMapper`（outbox_events，schema §5.6）、`OutboxWriter`（与业务同事务 append；`redispatchFailed()` 复位）、`OutboxEventHandler` 接口、`OutboxDispatcher`（1s 调度 `app.scheduler.outbox.interval-ms`、批量 ≤50、退避 5s→10s→…→5min、≥10 次 FAILED+last_error、单条失败不断批、无 handler 留 PENDING 不耗重试）、`OutboxConfig`（@EnableScheduling + MapperFactoryBean 显式注册 Mapper）。
- **4 服务持久化接入**：MP boot4 starter 3.5.19 + mysql-connector-j + flyway-core/mysql + **spring-boot-flyway**（Boot 4 拆分模块）+ starter-jdbc；数据源（ADR-0010 UTC 口径，`createDatabaseIfNotExist`）；Flyway `classpath:db/migration`（G3 迁移激活）；compose 数据源指向 mysql 容器。
- **redispatch 端点**：4 服务 `POST /api/v1/admin/jobs/outbox-redispatch`（X-User-Roles=ADMIN 校验，TODO(T-162) 正式化）。
- **R7 收窄**：SharedKernelRulesTest 的 MyBatis 禁令放行 `..shared.event..`（基线 §2.2 设计如此），其余业务中间件禁令不变。
- **单测**：bh-common 新增 9 例（H2 MySQL 模式）：同事务回滚、PUBLISHED、退避序列、10 次 FAILED、单条失败不断批、无 handler 不耗重试、redispatch 重投、退避边界、元数据。

## 2. 产物清单（Artifacts）

| 路径 | 类型 | 说明 |
|---|---|---|
| `project/backend/bh-common/**`（event 包 + 测试） | 新增 | Outbox 内核 |
| 4 × 服务 pom + `application.yml`/`application-compose.yml` | 修改 | 持久化接入 |
| 4 × `OutboxAdminController.java` | 新增 | redispatch 端点 |
| `deploy/docker-compose.yml`、`.env.example` | 修改 | MYSQL_PASSWORD 注入 |
| `docs/分支命名.md`、`fenzhi/XZ/XZ-9.md`、变更包 | 修改/新增 | 过程留痕（含 XZ-8 回填） |

## 3. 验证记录（真实执行）

| 验证项 | 方式 | 结果 |
|---|---|---|
| 单测 | `mvn -f project/backend/pom.xml test` | 全绿（bh-common 14 例含 Outbox 9 例 + 16 ArchUnit） |
| Flyway 迁移 | Compose 启动日志 + mysql 查询 | `Successfully applied 2 migrations to schema bh_iam`；4 库全部创建 |
| 种子落库 | mysql 查询 | 4 演示账号 ACTIVE / 6 分类 / 20 技能标签 / 4 条 INITIAL_GRANT 流水 |
| redispatch 端点 | curl 三态 | 无头 403 / MEMBER 403 / ADMIN 200 `{"code":"OK","data":0}` |
| 探活 | 经 Nginx `lb://` | 4 服务全 UP |
| 越权核对 | `git status --porcelain` | 仅允许写入路径 |

> **容器运行时四连坑（均解决）**——单测（本地 JVM 直跑）无法暴露，仅在容器 fat jar 中出现：①MP boot4 starter 不传递 spring-jdbc → 显式 starter-jdbc；②mybatis-spring 将 spring-tx 声明为 provided + 4 服务 pom 的 test 作用域 spring-tx 按 Maven 就近原则覆盖传递 → 移除 test 声明、bh-common 显式 compile；③Boot 4 fat jar 嵌套 lib jar 无法被 @Mapper 扫描穿透 → MapperFactoryBean 显式注册；④Boot 4 将 Flyway 自动配置拆为独立模块 spring-boot-flyway → 显式引入。经验已存 memory。

## 4. 下游必读

- **T-106（调度骨架）**：`@EnableScheduling` 已由 OutboxConfig 开启，其余任务直接加 `@Scheduled` 即可；间隔键 `app.scheduler.*`。
- **T-110+（业务卡）**：业务表 PO/Mapper 放各 BC `infrastructure/`（BOOT-INF/classes 可扫描，`@Mapper` 可用）；事件产生用 `OutboxWriter.append(...)`（在 application 层事务内调用）；真实 OutboxEventHandler 随 T-116/117 实现。
- **T-162**：redispatch 端点的 X-User-Roles 校验为骨架期临时口径，网关正式鉴权后复核。

## 5. 遗留与说明

1. 容器内无业务事件产生方（骨架无业务逻辑），Outbox 链路的 publish/退避/FAILED/重投由 H2 单测覆盖 + 端点实测；端到端事件流转随业务卡联调。
2. Flyway 对已迁移库幂等（R__seed 内容变更才重跑）；`createDatabaseIfNotExist` 仅开发口径。
3. `docs/task-board.md` / `handoffs/index.md` 由 Orchestrator 在用户验收后统一更新。

## 6. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2027-01-02 | T-105 交付（待用户验收确认后提交） |
