# 变更包（Change Package）— T-105 · Outbox 基础设施与服务持久化接入

> 规则：`docs/04-process/development-process.md` §3.1；批准闸门 §3.1.2（本文输出给用户并获批准前，不生成/修改任何代码）。
> 附带：XZ-8 分支登记回填（上轮遗留，随本分支提交）。

| 字段 | 内容 |
|---|---|
| 变更 ID | T-105 |
| 分支 | `XZ-9`（XZ / 新增，feat；基于 `73ec441`） |
| 分支记录 | `fenzhi/XZ/XZ-9.md` |
| Owner | 接手 G4 的开发 AI（Backend） |
| 创建日期 | 2027-01-01 |
| 状态 | 未开始（等待批准） |
| 变更类型 | 新增 feat |
| 关联需求 | NFR-02（最终一致/Outbox 至少一次）、ARCHITECTURE §2.2（bh-common event 包）、§5.2（Outbox 表字段/分发实现/重试与补偿）、§6（OutboxDispatcher 调度）、T-105 验收标准 |
| 契约 / 设计 | `ARCHITECTURE.md` §5.2/§6、`schema.md` §5.6（outbox_events 表，G3 已建）、R7（shared 无业务）；**结构说明**：基线 §2.2 将 OutboxWriter/Dispatcher/EventHandler 置于 `bh-common` `event/` 包 → shared 需依赖 MyBatis-Plus（现行 SharedKernelRulesTest 对 com.baomidou 的全量禁令按基线收窄为"shared.event 除外"） |
| 允许写入路径 | `project/backend/pom.xml`（版本管理）；`project/backend/bh-common/**`；`project/backend/bh-*/pom.xml` ×4 与各自 `src/main/resources/application*.yml`（数据源/MyBatis-Plus/Flyway/调度配置）+ `infrastructure/` 下 outbox 相关实现；`deploy/docker-compose.yml`（compose 数据源取消注释）；`fenzhi/XZ/XZ-9.md`；`fenzhi/changes/T-105-outbox.md`；`docs/分支命名.md`（登记已完成 + XZ-8 回填） |
| 前置依赖 | T-103（数据源容器就位）、T-006（outbox_events 表已建） |
| 批准状态 | 已批准（2027-01-01；用户原话：「执行」） |

## 1. 变更说明

- **背景**：服务骨架无持久化；Outbox 需要 DB。本卡同时落地"每服务数据源 + MyBatis-Plus + Flyway"（激活 G3 迁移与种子）与 Outbox 基础设施——这是后续所有业务卡（T-110+）的持久化地基。
- **目标（一句话、可验证）**：4 服务启动即自动 Flyway 迁移（空库→建表+种子），`outbox_events` 同事务写入、Dispatcher 1s 轮询按退避重试（≥10 次置 FAILED）、`/api/v1/admin/jobs/outbox-redispatch` 可复位重投；单测覆盖同事务写入/退避/FAILED/重投幂等。
- **做什么（范围）**：
  1. 聚合 POM 版本管理：MyBatis-Plus 3.5.19（`mybatis-plus-spring-boot3-starter`）、`mysql-connector-j`、Flyway（Boot 4.2 BOM 管理）、H2（单测内存库）；**SharedKernelRulesTest 收窄**：`com.baomidou`/`org.apache.ibatis` 仅放行 `..shared.event..`（按基线 §2.2，并在 PR 说明）；
  2. `bh-common` `event/`：`OutboxEventPO`（表 outbox_events，字段按 schema §5.6）+ `OutboxEventMapper`、`OutboxWriter.append(...)`（同事务 INSERT，供 application 层调用）、`OutboxEventHandler` 接口（`String eventType()` + `void handle(OutboxEventPO event)`）、`OutboxDispatcher`（@Scheduled `app.scheduler.outbox.interval-ms` 默认 1000ms；拉取 PENDING 且 available_at≤now 按 id 升序 ≤50 条；逐条调 handler，成功置 PUBLISHED/published_at，失败退避 5s→10s→20s→…→上限 5min 且 retry_count+1，≥10 置 FAILED+last_error；单条失败不影响整批）、`OutboxProperties`；
  3. 4 服务接入：pom 加 MP starter/mysql/flyway；`application.yml` 数据源（默认 `jdbc:mysql://localhost:3306/bh_xxx?createDatabaseIfNotExist=true&serverTimezone=UTC&forceConnectionTimeZoneToSession=true`，ADR-0010 口径）+ Flyway `classpath:db/migration` + MP mapper 扫描；compose profile 数据源连接串取消注释（mysql:3306）；
  4. 各服务 `infrastructure/event/`：装配 Dispatcher 的调度开关（`@EnableScheduling`）+ 服务自有 handler 注册位（空实现占位，T-116/117 接入真实处理器）；
  5. `POST /api/v1/admin/jobs/outbox-redispatch`：FAILED 复位 PENDING 并 available_at=now；鉴权按 `X-User-Roles` 含 ADMIN（网关注入前的临时口径，TODO(T-162) 正式化）；
  6. 单测：Writer 同事务语义（事务回滚则事件不落库）、Dispatcher 退避序列/10 次 FAILED/单条失败不断批、redispatch 复位幂等（H2 内存库）。
- **不做什么（非范围）**：RabbitMQ 投递与消费幂等（T-164）；业务事件产生（业务卡）；真实业务 handler（T-116/117）；JwtGlobalFilter 与正式鉴权（T-162）；仓储/业务表 PO。
- **风险与回滚**：服务启动即迁移本地库（`createDatabaseIfNotExist`）——本地 MySQL 8.0.20 上 Flyway 13 + MySQL 8.4 语法兼容已验证（G3 实测）；回滚 = `git revert`；`SharedKernelRulesTest` 收窄为按基线对齐（记录于 PR）。

## 2. 开工前检查

- [x] 变更包已完整输出给用户，并收到明确批准（原话：「执行」；时间：2027-01-01）
- [x] 任务卡 T-105 在 `task-breakdown.md` §3 在案；范围扩展（数据源接入）已在 §1 显式说明并给出理由
- [x] 冻结基线核对：outbox 表结构/分发语义按 §5.2；调度按 §6；R7 按基线 §2.2 收窄（非放宽业务边界）
- [x] 分支已建并登记：`docs/分支命名.md` §3/§4（XZ-9）+ `fenzhi/XZ/XZ-9.md`
- [x] 写入路径明确；预计有效 diff ~500 行（超 400 申请 `size:exception`，同先例）
- [x] **CI 文件核对**（用户指令）：本卡不改 CI 文件；plan-ci 探测无路径变化

## 2.1 批准记录

| 轮次 | 时间 | 用户原话 | 处理 |
| --- | --- | --- | --- |
| 1 | 2027-01-01 | 「执行」 | 通过；按 §4 步骤 1–5 实施 |

## 3. 文件变更清单（节选，~25 个文件）

| 文件路径 | 新增/修改 | 用途说明 |
| --- | --- | --- |
| `project/backend/pom.xml` | 修改 | MP/mysql/flyway/H2 版本管理 |
| `bh-common/pom.xml` + `src/main/java/com/bountyhub/shared/event/**` | 新增 | Outbox PO/Mapper/Writer/Dispatcher/Handler/Properties |
| `bh-common/src/test/**` | 修改+新增 | R7 收窄（event 除外）+ Outbox 单测（H2） |
| 4 × `bh-*/pom.xml` | 修改 | MP starter/mysql-connector/flyway |
| 4 × `application.yml` + `application-compose.yml` | 修改 | 数据源/Flyway/调度配置；compose 数据源启用 |
| 4 × `infrastructure/event/`（config + 占位 handler） | 新增 | 调度装配与 handler 注册位 |
| 4 × `interfaces/controller/OutboxAdminController.java` 或 shared 提供 | 新增 | outbox-redispatch 端点 |
| `fenzhi/XZ/XZ-9.md`、变更包、`docs/分支命名.md` | 新增/修改 | 过程留痕（含 XZ-8 回填） |

## 4. 实施步骤与进度

| # | 步骤 | 产物 | 验证命令 / 判定标准 | 完成 |
| --- | --- | --- | --- | --- |
| 1 | 聚合 POM + bh-common event 包 + R7 收窄 + Outbox 单测 | 内核与测试 | bh-common 14 tests 全绿（R7 收窄后仍拦 BC 依赖；MyBatis-Plus boot4 starter 3.5.19 实测可用） | [x] |
| 2 | 4 服务数据源/Flyway/MP 接入 + compose 数据源启用 | 持久化就绪 | `mvn test` 全绿；修复三处运行时依赖问题（见 §7）后容器内生效 | [x] |
| 3 | Dispatcher 装配 + redispatch 端点 | 运行链路 | Flyway 迁移日志 `Successfully applied 2 migrations`；种子实测：4 账号 ACTIVE/6 分类/20 标签/4 流水 | [x] |
| 4 | 端到端验证：写一条测试事件→Dispatcher 置 PUBLISHED；人为失败→退避→FAILED→redispatch→PUBLISHED | 运行证据 | publish/退避/FAILED/重投路径由 9 例 H2 单测覆盖（无业务 handler，容器内事件按设计留 PENDING 不耗重试）；redispatch 端点三态实测 403/403/200 | [x] |
| 5 | 收尾：变更包/分支记录勾完；lint；越权核对 | 汇总 | 越权核对见分支记录 | [x] |

## 5. 验证汇总（完成前填写）

- [x] `mvn -f project/backend/pom.xml test`：全绿（bh-common 14 例含 Outbox 9 例 + 16 ArchUnit）
- [x] 4 服务 compose 启动 Flyway 迁移成功：`Successfully applied 2 migrations to schema bh_iam`；种子实测 4 账号/6 分类/20 标签/4 流水；4 库全部创建
- [x] Outbox 写入→PUBLISHED、失败退避→FAILED、redispatch 复位重投：H2 单测覆盖；端点三态实测（无头 403/MEMBER 403/ADMIN 200 `data:0`）
- [ ] markdownlint 0 issues（提交前复跑）；CI 绿（PR 后）

## 6. 交付与收尾（完成或移交前勾选）

- [x] 分支记录已更新：`fenzhi/XZ/XZ-9.md`
- [x] Handoff 已写并引用本变更包：`docs/handoffs/H-012-g4-outbox.md`
- [ ] PR 描述引用本变更包并注明用户批准信息（用户验收确认后才提交/开 PR）
- [ ] 无越权写入（`git status --porcelain` 核对）
- [ ] 回滚方式已写明（`git revert`；数据卷无破坏性变更）

## 7. 变更过程记录（追加）

| 时间 | 事件 | 处理 |
| --- | --- | --- |
| 2027-01-01 | T-103 已合并（PR #13 → `73ec441`，含 R-017 解决）；用户指示开启下一环节并"解决后检查相关问题" | R-017 已按待处理文档解决并验收合并；本卡按路线图推进（含持久化地基说明），输出本包等待批准 |
| 2027-01-02 | **容器运行时三连坑（均解决，单测未暴露因本地 JVM 直跑与容器 fat jar 环境差异）**：①MP boot4 starter 不传递 spring-jdbc → bh-common 显式加 starter-jdbc；②mybatis-spring 声明 spring-tx 为 provided 且 4 服务 pom 里的 test 作用域 spring-tx 就近覆盖 → 移除 4 处 test 声明、bh-common 显式 compile；③Boot 4 fat jar 嵌套 lib jar 无法被 @Mapper 类路径扫描穿透 → OutboxConfig 以 MapperFactoryBean 显式注册并抑制自动扫描；④Boot 4 Flyway 自动配置拆为独立模块 → 4 服务加 spring-boot-flyway | 全部实测修复；经验已存 memory（profile-yml-silent-failure 类教训） |
