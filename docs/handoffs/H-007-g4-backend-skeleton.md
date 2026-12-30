# Handoff H-007-g4-backend-skeleton

| 字段 | 内容 |
|---|---|
| From（发起角色） | Backend（接手 G4 的开发 AI） |
| To（接收角色） | Orchestrator（转用户 / 后续 G4 Backend、DevOps） |
| 任务 ID | T-161（G4 后端骨架）切片 1/3 |
| 日期 | 2026-12-30 |
| 状态 | 切片 1 已完成并合并（用户验收通过；PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`） |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | `XZ-4`（基于 `673938f`，已合并 `afb9303`，分支已删除） |
| 变更包 | `fenzhi/changes/T-161-01-backend-skeleton.md`（已获用户批准，批准原话「执行」见其 §2.1） |
| 分支记录 | `fenzhi/XZ/XZ-4.md` |

## 1. 已完成内容

- **Maven 多模块骨架**：聚合 POM `backend/pom.xml`（parent = Spring Boot 4.2.1；BOM = Spring Cloud 2026.0.1 + Spring Cloud Alibaba；`maven.compiler.release=21`），模块 `bh-common` / `bh-gateway` / `bh-iam` / `bh-bounty` / `bh-trade` / `bh-support`（后 4 个本切片为占位 POM，实现于切片 2/3）。
- **`bh-common` 共享内核**（无业务依赖，R7 测试锁定）：`error`（`ErrorCode` 接口、`CommonErrorCodes` 通用错误码、`BizException` 含字段错误 record）、`web`（`ApiResponse{code,data,traceId}`、`PageResponse{items,page,size,total}`、`ErrorResponse{code,message,fieldErrors,traceId}`、`GlobalExceptionHandler`、`TraceIdFilter`）、`time`（`AppProperties`、`ClockConfig`：业务取时一律注入 `Clock`，`app.clock.override-now` 仅 `app.demo.clock-override-enabled=true` 生效并 WARN）。
- **`bh-iam` 最小可启动服务**：`IamApplication`（8081，扫描 `com.bountyhub` 装配 shared）+ `application.yml` + DDD 四层 22 个包占位；本切片不接 DB/Nacos/Redis/RabbitMQ（后续切片与业务卡接入）。
- **ArchUnit 骨架**：`SharedKernelRulesTest`（R7：shared 不依赖任何 BC、不引入 MyBatis/Redis/AMQ/Sentinel）；`LayerRulesTest`（R1 domain 无框架、R2 分层方向、R3 `@Transactional` 仅 application、R5 interfaces 不依赖 infrastructure/domain.repository）；空包阶段 `archunit.properties` `failOnEmptyShould=false`，业务代码进入后违规即失败。R4/R6/R8–R10 随业务切片与切片 2/3 落地。

## 2. 产物清单（Artifacts）

| 路径 | 类型 | 说明 |
|---|---|---|
| `backend/pom.xml` | 新增 | 聚合 + parent POM |
| `backend/bh-common/**` | 新增 | 共享内核 10 个 Java + 2 个测试 + POM |
| `backend/bh-iam/**` | 新增 | 最小启动服务 + LayerRulesTest + archunit.properties + 四层空包 |
| `backend/{bh-gateway,bh-bounty,bh-trade,bh-support}/pom.xml` | 新增 ×4 | 模块占位 |
| `docs/分支命名.md` | 修改 | XZ-4 登记 |
| `fenzhi/XZ/XZ-4.md`、`fenzhi/changes/T-161-01-backend-skeleton.md` | 新增 | 分支记录与变更包（逐项勾选含证据） |
| `docs/task-board.md`、`docs/handoffs/index.md` | 待 Orchestrator 更新 | G4 启动与 T-161 进度、H-007 登记 |

## 3. 验证记录（真实执行）

| 验证项 | 命令 / 方式 | 结果 |
|---|---|---|
| POM 结构 | `mvn -f backend/pom.xml validate` | 通过 |
| 全模块测试 | `mvn -f backend/pom.xml test` | BUILD SUCCESS（bh-common 5 tests；bh-iam 4 ArchUnit rules） |
| 服务启动 | `mvn install` 后 `mvn -pl bh-iam spring-boot:run` | 启动成功，验证后已停止 |
| 健康检查 | `curl http://localhost:8081/actuator/health` | 200 `{"groups":[...],"status":"UP"}` |
| TraceId | `curl -D -` 响应头 | `X-Trace-Id: aa5e7f63…`（自生成） |
| 错误响应结构 | `GlobalExceptionHandlerTest` | code/message/fieldErrors/traceId 断言通过；500 不泄露内部细节 |
| 无裸 now() | `grep Instant.now()/LocalDateTime.now()` 业务代码 | 无命中 |

## 4. 下游必读

- **Backend（切片 2/3 与业务切片）**：新服务照 `bh-iam` 模式接入（bh-common 依赖 + 启动类 + `scanBasePackages="com.bountyhub"`）；错误码在各 BC 实现 `shared.error.ErrorCode`；取时一律注入 `Clock`；T-110 起业务切片的 ArchUnit 规则自动生效。
- **DevOps（T-103/T-166）**：服务端口 8081–8084、网关 8080（`application.yml` 已占位）；`bh-common` 需先 `mvn install` 或随 reactor 构建。
- **QA（T-130/T-131）**：错误响应结构断言样例见 `GlobalExceptionHandlerTest`（429/503 错误码已收录待网关接线）。

## 5. 遗留与说明（需用户/Orchestrator 关注）

1. **SCA 版本分歧**：冻结基线 §1.2 写 Spring Cloud Alibaba `2026.0.0.0`，该版本在仓库中不存在（aliyun/central 查证）；已采用可解析的最新配套版本 **`2025.1.0.0`**（parent = `spring-cloud-dependencies-parent:5.0.0`，即 SC 2026.0.x 线，与 Boot 4.2.1 配套）。按 §0 实现期分歧通道记录，待用户裁决后：或修订 `ARCHITECTURE.md` §1.2 版本基线（A 级变更），或确认维持本写法。
2. T-161 整卡验收（各服务可启动并注册 Nacos、网关路由）在切片 2/3 完成；本切片 `bh-iam` 未接 Nacos（本地 `application.yml` 直跑）。
3. `docs/task-board.md` / `handoffs/index.md` 由 Orchestrator 在用户验收后统一更新。

## 6. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2026-12-30 | T-161 切片 1 交付（变更包已获用户批准；待用户验收确认后提交） |
| v1.1 | 2026-12-30 | 补全验收与合并记录：用户验收通过，PR #8 Squash 合并为 `afb9303`，XZ-4 分支删除；遗留项 3（task-board / handoffs 索引）已在 WD-4 回填 |
