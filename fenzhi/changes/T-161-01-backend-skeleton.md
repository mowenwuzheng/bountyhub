# 变更包（Change Package）— T-161 切片 01 · Maven 多模块骨架：聚合 POM + bh-common 内核 + bh-iam 最小启动 + ArchUnit 骨架

> 规则：`docs/04-process/development-process.md` §3.1；批准闸门 §3.1.2（本文输出给用户并获批准前，不生成/修改任何代码）。
> T-161 规模 L，按「一个 PR 可审查」拆为 3 个切片（各自分支 + 变更包）：本包为切片 1。

| 字段 | 内容 |
|---|---|
| 变更 ID | T-161-01（任务卡 T-161，切片 1/3） |
| 分支 | `XZ-4`（XZ / 新增，feat；基于 `673938f`） |
| 分支记录 | `fenzhi/XZ/XZ-4.md` |
| Owner | 接手 G4 的开发 AI（Backend） |
| 创建日期 | 2026-12-30 |
| 状态 | 已完成（切片 1/3 已合并 PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`） |
| 变更类型 | 新增 feat |
| 关联需求 | NFR-04（健康检查）、NFR-07（domain 纯 POJO / ArchUnit）、ARCHITECTURE §4/§11、T-101 验收标准（错误响应结构、无裸 `now()`） |
| 契约 / 设计 | `ARCHITECTURE.md` §1.2（Boot 4.2.x / SC 2026.0.x / Java 21 / Maven 3.10.x 基线）、§2.2（backend 目录与模块清单）、§2.3（包结构与命名）、§4（R1–R10）、§9（统一响应/错误码）；`api-contract.md` §1/§3 |
| 允许写入路径 | `backend/pom.xml`；`backend/bh-common/**`；`backend/bh-iam/**`；`backend/bh-bounty/pom.xml`、`backend/bh-trade/pom.xml`、`backend/bh-support/pom.xml`、`backend/bh-gateway/pom.xml`（仅空骨架 POM，`<packaging>pom</packaging>` 占位）；`fenzhi/XZ/XZ-4.md`；`fenzhi/changes/T-161-01-backend-skeleton.md`；`docs/分支命名.md`（登记，已完成） |
| 前置依赖 | T-004（`done`）、T-006（G3 迁移，`done`，PR #7） |
| 批准状态 | 已批准（2026-12-30；用户原话：「执行」） |

## 1. 变更说明

- **背景 / 要解决的问题**：G4 启动，仓库尚无 Maven 工程；T-161 整卡验收（6 模块可启动注册 Nacos + ArchUnit R1–R10 就位）无法在一个可审查 PR 内完成，按切片推进。本切片先立骨架与共享内核，并以 `bh-iam` 作为第一个可启动的参考服务。
- **目标（一句话、可验证）**：`backend/` 下聚合 POM 管理 6 个模块；`bh-common` 提供统一响应/错误码/全局异常/TraceId/Clock 且无业务依赖；`bh-iam` 可 `mvn spring-boot:run` 启动且 `/actuator/health` 返回 200 UP；ArchUnit 骨架规则（R1/R2/R3/R5/R7）测试通过。
- **做什么（范围）**：
  1. 聚合 POM `backend/pom.xml`：parent 继承 Spring Boot 4.2.1 + Spring Cloud 2026.0.1 BOM + Spring Cloud Alibaba 2026.0.0.0 BOM；`maven.compiler.release=21`；模块 `bh-common` / `bh-gateway` / `bh-iam` / `bh-bounty` / `bh-trade` / `bh-support`（后 4 个本切片仅空骨架 POM）；
  2. `bh-common`（jar）：`error`（`ErrorCode` 枚举骨架 + `BizException` + `CommonErrorCodes`）、`web`（`ApiResponse` / `PageResponse` / `GlobalExceptionHandler` / `TraceIdFilter`）、`time`（`ClockConfig` + `AppProperties`）；不含任何业务规则与业务 DTO（R7）；
  3. `bh-iam` 最小启动：`IamApplication` + `application.yml`（端口 8081、`app.*` 配置键占位、actuator 暴露 health）+ 空四层包 `.gitkeep`；不接 DB/Nacos/Redis/RabbitMQ（本切片仅 web + actuator，MyBatis-Plus/Nacos 在后续切片与业务卡接入）；
  4. ArchUnit 骨架测试：`bh-common` 的 `SharedKernelRulesTest`（R7：shared 不依赖 BC 包）；`bh-iam` 的 `LayerRulesTest`（R1 domain 无框架依赖、R2 分层方向、R3 `@Transactional` 仅 application、R5 interfaces 不依赖 infrastructure/Mapper/PO）——当前代码量小，规则先就位，后续业务切片自动约束；
  5. `CommonErrorCodes` 按 `api-contract.md` §3 收录通用错误码（`OK`/`VALIDATION_FAILED`/`UNAUTHORIZED`/`FORBIDDEN`/`NOT_FOUND`/`CONCURRENT_MODIFICATION`/`INTERNAL_ERROR`/`RATE_LIMITED`/`SERVICE_UNAVAILABLE`/`SERVICE_DEGRADED` 等），业务错误码（`AUTH_*`、`BOUNTY_*` 等）在各 BC 的 `ErrorCode` 收录，本切片先建骨架。
- **不做什么（非范围）**：`bh-bounty`/`bh-trade`/`bh-support`/`bh-gateway` 仅占位 POM（切片 2/3）；Nacos/Sentinel/Redis/RabbitMQ/MyBatis-Plus/Feign 接入；JWT/登录注册（T-110）；前端骨架（T-102，另分支）；Compose（T-103）；无 `target/` 入库（`.gitignore` 已含）。
- **风险与回滚**：均为新增文件，回滚 = `git revert`；版本基线（Boot 4.2.1 / SC 2026.0.1 / SCA 2026.0.0.0）为冻结基线 §1.2，若本地/CI 拉取不到再按依赖变更流程处理并记录。

## 2. 开工前检查

- [x] 变更包已完整输出给用户，并收到明确批准（原话：「执行」；时间：2026-12-30）
- [x] 需求与验收标准明确：T-161 在 `task-breakdown.md` §9 在案；本切片验收 = 目标句 + ArchUnit 规则测试通过
- [x] 已核对冻结基线 `ARCHITECTURE.md` §0/§1.2/§2.2/§2.3/§4：模块划分、包结构、版本基线均按基线，不自创结构
- [x] 契约/设计已确认（G2 `done`；错误码/响应结构以 `api-contract.md` §1/§3 为准）
- [x] 分支已建并登记：`docs/分支命名.md` §3/§4（XZ-4）+ `fenzhi/XZ/XZ-4.md`
- [x] 允许写入路径与文件清单明确（见 §3）
- [x] 规模：预计有效 diff ~500–600 行（Java 骨架样板多，超出 400 行时在 PR 描述说明并申请 `size:exception`，同 PR #3/#7 先例）

## 2.1 批准记录

| 轮次 | 时间 | 用户原话 | 处理 |
| --- | --- | --- | --- |
| 1 | 2026-12-30 | 「执行」 | 通过；实施中补登：`shared.web` 新增 `ErrorResponse.java`（错误响应与成功响应结构不同，GlobalExceptionHandler 需要），见 §7 |

## 3. 文件变更清单

| 文件路径 | 新增/修改 | 用途说明 | 归属 |
| --- | --- | --- | --- |
| `backend/pom.xml` | 新增 | 聚合 + parent POM：BOM 管理、Java 21、插件版本 | 根 |
| `backend/bh-common/pom.xml` | 新增 | 公共库 POM（仅 spring-web/validation/actuator 依赖，无业务） | bh-common |
| `backend/bh-iam/pom.xml` | 新增 | 服务 POM（web/actuator + bh-common + ArchUnit 测试依赖） | bh-iam |
| `backend/bh-bounty/pom.xml` / `bh-trade` / `bh-support` / `bh-gateway` | 新增 ×4 | 空骨架 POM（parent 指回聚合，暂仅编译占位） | 各模块 |
| `bh-common/src/main/java/com/bountyhub/shared/error/ErrorCode.java` | 新增 | 错误码接口（code + httpStatus） | shared.error |
| `.../shared/error/CommonErrorCodes.java` | 新增 | 通用错误码枚举（契约 §3 通用部分） | shared.error |
| `.../shared/error/BizException.java` | 新增 | 业务异常（errorCode/message/fieldErrors） | shared.error |
| `.../shared/web/ApiResponse.java` | 新增 | `{code,data,traceId}` 统一响应 | shared.web |
| `.../shared/web/PageResponse.java` | 新增 | `{items,page,size,total}` 分页 | shared.web |
| `.../shared/web/GlobalExceptionHandler.java` | 新增 | 统一异常 → 错误响应（无堆栈、含 traceId） | shared.web |
| `.../shared/web/ErrorResponse.java` | 新增 | 错误响应体 record（`code/message/fieldErrors/traceId`，契约 §1；成功响应用 ApiResponse，两者结构不同） | shared.web |
| `.../shared/web/TraceIdFilter.java` | 新增 | `X-Request-Id` 透传 + MDC | shared.web |
| `.../shared/time/ClockConfig.java` | 新增 | `Clock` Bean + `app.clock.override-now` 覆盖（ADR-0009） | shared.time |
| `.../shared/time/AppProperties.java` | 新增 | `app.*` 公共配置绑定 | shared.time |
| `bh-common/src/test/java/com/bountyhub/shared/arch/SharedKernelRulesTest.java` | 新增 | R7：shared 不依赖任何 BC | 测试 |
| `bh-iam/src/main/java/com/bountyhub/iam/IamApplication.java` | 新增 | 启动类（8081） | bh-iam |
| `bh-iam/src/main/resources/application.yml` | 新增 | 端口/应用名/actuator/app.* 占位 | bh-iam |
| `bh-iam/src/test/java/com/bountyhub/arch/LayerRulesTest.java` | 新增 | R1/R2/R3/R5 骨架规则 | 测试 |
| 四层空包 `.gitkeep`（interfaces/application/domain/infrastructure 及子包） | 新增 | 包结构占位 | bh-iam |
| `fenzhi/XZ/XZ-4.md`、`fenzhi/changes/T-161-01-backend-skeleton.md`、`docs/分支命名.md` | 新增/修改 | 过程留痕 | — |

## 4. 实施步骤与进度

| # | 步骤 | 产物 | 验证命令 / 判定标准 | 完成 |
| --- | --- | --- | --- | --- |
| 1 | 聚合 POM + 6 模块 POM | 5 个 pom.xml + 4 个占位 | `mvn -q -f backend/pom.xml validate` 通过，模块齐全 | [x] |
| 2 | bh-common 内核（error/web/time）+ R7 测试 | 10 个 Java + 2 测试 | `mvn -q -pl bh-common test` 通过（5 tests） | [x] |
| 3 | bh-iam 最小启动 + LayerRulesTest | 启动类/yml/测试/22 个空包 | `mvn -q -pl bh-iam test` 通过（ArchUnit 4 rules） | [x] |
| 4 | 启动验证：`bh-iam` 起服务，`/actuator/health` 200 UP；验证后停掉 | 运行证据 | `curl -s localhost:8081/actuator/health` = `{"groups":["liveness","readiness"],"status":"UP"}`，http_code=200；响应头 `X-Trace-Id` 已生成 | [x] |
| 5 | 全量验证 + 收尾：`mvn -q -f backend/pom.xml test` 全绿；变更包/分支记录勾完 | 汇总 | 全模块 test 通过（BUILD SUCCESS）；`git status` 无越权 | [x] |

## 5. 验证汇总（完成前填写）

- [x] `mvn -q -f backend/pom.xml test`：BUILD SUCCESS（bh-common 5 tests：R7 两条 + 异常处理 3 条；bh-iam 4 ArchUnit rules；bootstrap 空包规则已配置 `archRule.failOnEmptyShould=false`，业务代码进入后自动生效）
- [x] `curl localhost:8081/actuator/health`：200 `{"groups":["liveness","readiness"],"status":"UP"}`（mvn install 后 `mvn -pl bh-iam spring-boot:run`，验证后已停止）
- [x] 错误响应结构抽查：`GlobalExceptionHandlerTest` 断言 code/message/fieldErrors/traceId、500 不泄露内部细节（3 tests）
- [x] TraceId：响应头 `X-Trace-Id: aa5e7f63…` 已生成（curl -D 实测）
- [x] lint / 文档：markdownlint（改动 md）0 issues（提交前复跑）
- [x] CI：`ci-required` 绿（PR #8 实测：deps 48s / static 14s / unit 1–6 各 11–14s / unit-report 10s 全 pass，e2e 因暂无前端与 E2E 工程跳过，整轮约 3 分 20 秒）

## 6. 交付与收尾（完成或移交前勾选）

- [x] 分支记录已更新：`fenzhi/XZ/XZ-4.md`
- [x] Handoff 已写并引用本变更包：`docs/handoffs/H-007-g4-backend-skeleton.md`
- [x] PR 描述引用本变更包并注明用户批准信息（PR #8 已引用，批准原话「执行」）
- [x] 无越权写入（`git status --porcelain` 核对）
- [x] 回滚方式已写明（`git revert`）

## 7. 变更过程记录（追加）

| 时间 | 事件 | 处理 |
| --- | --- | --- |
| 2026-12-30 | T-161 拆 3 切片；本包为切片 1（骨架 + 内核 + iam 参考服务）；切片 2 = 其余 3 服务镜像化，切片 3 = 网关 + Nacos/Sentinel 接入（完成 T-161 整卡验收） | 建分支 XZ-4 并登记，输出本包等待批准 |
| 2026-12-30 | 用户批准（「执行」）；实施中在 `shared.web` 补 `ErrorResponse.java`（错误响应与成功响应结构不同，处理器的返回体需要） | 已补登 §3 文件清单，属包内自然组成，未超出批准范围 |
| 2026-12-30 | SCA BOM `2026.0.0.0`（冻结基线 §1.2）在仓库中不存在；查证最新可用为 `2025.1.0.0`，基于 spring-cloud-dependencies-parent 5.0.0（SC 2026.0.x 线），与 Boot 4.2.1 配套 | 采用 `2025.1.0.0` 并在 POM 注释说明；记入 Handoff H-007 与看板 R-xxx 待用户裁决（§0 实现期分歧通道） |
