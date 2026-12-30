# 分支记录 — XZ-4

> 按 `docs/分支命名.md` §1.7 要求建立；本分支未获用户验收确认前不 commit / 不 push / 不开 PR / 不触发 CI（§1.6）。

## 1. 基本信息

| 字段 | 内容 |
|---|---|
| 分支 | `XZ-4`（XZ / 新增，对应提交 type `feat`） |
| 关联任务卡 | T-161（G4 后端骨架，切片 1/3） |
| Owner | 接手 G4 的开发 AI（Backend） |
| 开分支日期 | 2026-12-30 |
| 基于提交 | `673938f`（main 最新，PR #7 合并提交） |
| 状态 | 已合并（PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`，Squash；远端与本地分支已删除） |

## 2. 背景与目的

G4 Iteration 0 启动。T-161 规模 L（6 模块 + 网关 + Nacos/Redis/RabbitMQ 接入），按「一个 PR 可审查」拆 3 切片。本分支承接切片 1：Maven 多模块聚合 POM + `bh-common` 共享内核 + `bh-iam` 最小可启动服务 + ArchUnit 骨架规则，为后续业务切片（T-110/T-111/T-112…）与切片 2/3 奠基。

## 3. 规范核对与提交信息

- 冻结基线核对：模块划分/包结构/命名/版本基线严格按 `ARCHITECTURE.md` §1.2/§2.2/§2.3/§4；`domain` 纯 POJO（R1）、分层方向（R2/R5）、`@Transactional` 仅 application（R3）、shared 无业务（R7）以 ArchUnit 骨架测试落地。
- 计划提交信息（用户验收后才提交）：`feat(shared): 后端多模块骨架与共享内核（T-161 切片 1）`。
- 变更包：`fenzhi/changes/T-161-01-backend-skeleton.md`（批准闸门 §3.1.2）。

## 4. 变更内容

（已实施，逐文件如下；详见变更包 `fenzhi/changes/T-161-01-backend-skeleton.md` §3）

- 新增：`backend/pom.xml` — 聚合 + parent POM（Boot 4.2.1 parent；BOM：Spring Cloud 2026.0.1、SCA 2025.1.0.0；Java 21；ArchUnit 1.4.1 版本管理；模块清单 6 个）
- 新增：`backend/bh-common/pom.xml` + `src/main/java/com/bountyhub/shared/`：`error`（ErrorCode 接口 / CommonErrorCodes 通用码 / BizException 含 FieldErrorItem）、`web`（ApiResponse / PageResponse / ErrorResponse / GlobalExceptionHandler / TraceIdFilter @Component）、`time`（AppProperties / ClockConfig 含时钟覆盖 WARN）
- 新增：`backend/bh-common/src/test/java/...`：`SharedKernelRulesTest`（R7 两条）+ `GlobalExceptionHandlerTest`（3 条）
- 新增：`backend/bh-iam/pom.xml`（bh-common/web/actuator + spring-tx test + boot 插件）+ `IamApplication`（8081）+ `application.yml` + 四层 22 个空包 `.gitkeep`
- 新增：`backend/bh-iam/src/test/java/com/bountyhub/arch/LayerRulesTest.java`（R1/R2/R3/R5）+ `src/test/resources/archunit.properties`
- 新增：`backend/bh-gateway|bh-bounty|bh-trade|bh-support/pom.xml` ×4（模块占位，实现在切片 2/3）
- 修改：`docs/分支命名.md` §3/§4（XZ-4 登记）

## 5. 设计说明

- **版本基线落地**：Boot 4.2.1 / SC 2026.0.1 与基线一致；**分歧**：基线写 SCA `2026.0.0.0`，仓库中不存在（aliyun/central 均无），实际最新为 `2025.1.0.0`，其 parent 为 `spring-cloud-dependencies-parent:5.0.0`（即 SC 2026.0.x 线），与 Boot 4.2.1 配套，故采用之；已记 Handoff H-007 遗留项，待用户裁决后补 ADR/基线勘误。
- **统一响应与错误**：成功用 `ApiResponse{code,data,traceId}`、错误用 `ErrorResponse{code,message,fieldErrors,traceId}`（契约 §1 两者结构不同）；通用错误码在 `CommonErrorCodes`，BC 专属码后续在各 BC `ErrorCode` 枚举实现 `shared.error.ErrorCode` 接口。
- **时钟**：业务代码一律注入 `Clock`（`ClockConfig`）；`app.clock.override-now` 仅 `app.demo.clock-override-enabled=true` 生效并打 WARN（ADR-0009）。
- **TraceIdFilter**：`X-Request-Id` 透传或自生成 → MDC `traceId` + 响应头 `X-Trace-Id`（§11），`@Component` 由服务组件扫描装配。
- **ArchUnit**：R7 在 bh-common；R1/R2/R3/R5 在 bh-iam；空包阶段 `archunit.properties` 允许空 should（`failOnEmptyShould=false`），业务代码进入后违规即失败；R4/R6/R8–R10 随业务与切片 2/3 落地。

## 6. 影响范围与兼容性

仅新增文件；CI 后端 `static`/`unit` job 首次实跑（此前跳过）；`unit_report`/`e2e` 因无前端与 E2E 工程仍跳过。

## 7. 验证记录

（完整汇总见变更包 §5；关键结果如下）

- `mvn -f backend/pom.xml test`：**BUILD SUCCESS**（bh-common Tests run: 5, Failures: 0；bh-iam Tests run: 4, Failures: 0）。
- 启动验证：`mvn install` 后 `mvn -pl bh-iam spring-boot:run` 启动成功；`curl http://localhost:8081/actuator/health` → **200** `{"groups":["liveness","readiness"],"status":"UP"}`；响应头含 `X-Trace-Id`（自生成 32 位）；验证后服务已停止。
- 越权核对：`git status --porcelain` 仅允许写入路径文件。

## 8. 风险与回滚

- 风险：SCA 版本分歧（见 §5）；Boot 4.2 生态在 CI 环境的依赖拉取（首次全量下载）。
- 回滚：`git revert` 本分支合并提交（均为新增文件）。

## 9. 提交 / PR / 合并记录

- 用户 2026-12-30 验收通过（原话：「后端能启动的话验收当前分支」；验收时实测 `bh-iam` 启动 `/actuator/health` 200 UP）。
- 提交：`15bae5a` `feat(shared): 后端多模块骨架与共享内核（T-161 切片 1）`（Refs: T-161；含上轮遗留的 XZ-3 合并提交号回填）。
- PR：[#8](https://github.com/mowenwuzheng/bountyhub/pull/8)（标签 `size:exception`：骨架结构文件不可拆分，同 PR #3/#7 先例）。
- 合并提交：`afb9303`（Squash 合并至 main，分支已删除，本地已同步）。

## 10. 自查清单

- [x] 模块/包结构 100% 按 `ARCHITECTURE.md` §2.2/§2.3
- [x] `bh-common` 无业务规则与业务 DTO（R7 测试通过）
- [x] ArchUnit R1/R2/R3/R5/R7 骨架测试就位且通过
- [x] `bh-iam` 可启动，`/actuator/health` 200 UP
- [x] 无裸 `now()`（时间一律 `Clock`；`grep Instant.now()` 无业务代码命中）
- [x] 变更包全部勾完并附证据后才请求验收；PR 描述已引用变更包并注明批准信息
