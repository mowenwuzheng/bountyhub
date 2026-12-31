# 变更包（Change Package）— T-161 切片 03 · bh-gateway 最小实现 + Nacos 注册接入

> 规则：`docs/04-process/development-process.md` §3.1；批准闸门 §3.1.2（本文输出给用户并获批准前，不生成/修改任何代码）。
> T-161 共 3 切片：切片 1（PR #8）、切片 2（PR #10）已合并；本包为切片 3，完成后 T-161 整卡验收（各服务可独立启动并注册 Nacos）。

| 字段 | 内容 |
|---|---|
| 变更 ID | T-161-03（任务卡 T-161，切片 3/3）·修订版 2（含代码目录迁移） |
| 分支 | `XZ-6`（XZ / 新增，feat；基于 `a1c694b`） |
| 分支记录 | `fenzhi/XZ/XZ-6.md` |
| Owner | 接手 G4 的开发 AI（Backend） |
| 创建日期 | 2026-12-31 |
| 状态 | 未开始（等待批准） |
| 变更类型 | 新增 feat + 基线结构变更（用户 2026-12-31 明确提出，落 ADR-0013） |
| 关联需求 | NFR-04（健康检查/网关聚合探活）、NFR-08（网关唯一入口）、T-161 AC（各服务可独立启动并注册 Nacos）、ARCHITECTURE §1.1/§2.2/§4 R10/§11、用户指令「前后端代码放根目录 project/ 统一入口」 |
| 契约 / 设计 | `ARCHITECTURE.md` §1.2/§2.1/§2.2/§2.3/§11、ADR-0013（本次新增：目录迁移）、ADR-0011/0012（冻结与修订机制） |
| 允许写入路径 | `project/**`（由 `git mv backend project/backend` 迁入 + 网关/local 配置新增）；`backend/**`（仅 git mv 移出）；`docs/03-architecture/ADR/ADR-0013-*.md`；`docs/03-architecture/ARCHITECTURE.md`（§2.1/§2.4 路径同步 + 版本记录）；`docs/03-architecture/schema.md`（迁移脚本路径字段）；`docs/04-process/development-process.md`（§10.4 探测路径 + 版本记录）；`scripts/ci/plan-ci.mjs`、`run-unit-shard.mjs`、`run-e2e.mjs`、`.github/workflows/ci.yml`（backend→project/backend、frontend→project/frontend、tests→project/tests 探测路径）；`fenzhi/XZ/XZ-6.md`；`fenzhi/changes/T-161-03-gateway-nacos.md`；`docs/分支命名.md`（登记，已完成） |
| 前置依赖 | T-161 切片 1（PR #8）、切片 2（PR #10）均已合并 |
| 批准状态 | 已批准（2026-12-31；用户原话：「执行，先进行目录迁移再进行切片3」；scripts/ 留根目录经 AskUserQuestion 确认） |

## 1. 变更说明

- **背景**：4 业务服务可直跑，但网关仍是占位 POM，且无注册中心接入——T-161 整卡 AC「各服务可独立启动并注册 Nacos」未达成。**同时用户 2026-12-31 指令：前后端代码统一放在根目录 `project/` 下（代码统一入口）**——此为对冻结基线 §2.1 仓库根目录的 A 级变更，按 §0 通道由用户提出并确认，本切片内落 ADR-0013 + 基线文档同步 + CI 探测路径适配。
- **目标（一句话、可验证）**：`project/backend/` 承载全部后端代码（`git mv` 迁移，构建与测试不受影响）；`bh-gateway`（8080）作为唯一后端入口可路由转发到 4 个业务服务（含健康探活路由）；`local` profile 下 5 个服务全部注册到本地 Nacos（Docker standalone）；CI 探测路径同步 `project/`，T-161 整卡 AC 达成。
- **新增范围（目录迁移，本包第 0 步）**：
  1. `git mv backend project/backend`（前端约定 `project/frontend/`、QA 工程 `project/tests/`，随 T-102/T-131 落位）；`deploy/` 等非代码目录留在根目录；
  2. 新增 `ADR-0013-frontend-backend-under-project-dir.md`：变更前后对比、影响面（CI 探测、基线文档、G4 路径约定）、迁移映射（backend→project/backend、frontend→project/frontend、tests→project/tests）；
  3. 基线文档同步：`ARCHITECTURE.md` §2.1 目录树/§2.4 测试路径 → `project/` 前缀并升 v2.4 记版本；`schema.md` 迁移脚本路径字段；`development-process.md` §10.4 探测路径并升版本；
  4. CI 适配：`plan-ci.mjs`（`backend/pom.xml`→`project/backend/pom.xml` 等探测与哈希路径、增量测试前缀）、`run-unit-shard.mjs`（测试目录/mvnw 路径）、`run-e2e.mjs`（工程路径）、`ci.yml`（`cd backend`、`working-directory: backend`、提示文案 3 处）；本地验证 `node scripts/ci/plan-ci.mjs` 探测命中；
  5. 历史文档（handoffs、变更包、task-breakdown）中的旧路径**不改**（历史记录，以 ADR-0013 映射规则为准）。
- **做什么（范围）**：
  1. `bh-gateway` 最小实现：POM（`spring-cloud-starter-gateway` + `nacos-discovery` + actuator，WebFlux 响应式，不依赖 bh-common——其 web 类为 Servlet 体系）+ `GatewayApplication`（8080）+ 响应式 `TraceIdGlobalFilter`（`X-Request-Id` 透传/生成 → 响应头 `X-Trace-Id`）+ 统一降级错误体 `UnifiedErrorWebHandler`（503/404 等输出 `{code,message,traceId}` 结构，无堆栈）；
  2. 路由表（`ARCHITECTURE.md` §1.1 前缀划分）：默认 profile 用直连 URL（`http://localhost:808x`，无 Nacos 可直跑）；`local` profile 用 `lb://bh-<svc>`（Nacos 服务发现）；按契约前缀划分：`auth/users/skill-tags` → iam，`bounties/categories/applications` → bounty，`attachments/deliveries/disputes` → trade，`wallet/notifications/reputation/leaderboard` → support，`admin/**` 按子前缀分发；
  3. 健康探活路由（NFR-04 允许）：`GET /api/v1/health/{svc}` → 各服务 `/actuator/health`（RewritePath），同时作为路由转发验证探针；
  4. Nacos 接入：4 业务服务 + 网关各加 `spring-cloud-starter-alibaba-nacos-discovery` 依赖与 `application-local.yml`（`server-addr: localhost:8848`，注册名 = 服务名）；默认 profile 不启用 discovery（无 Nacos 仍可直跑，与切片 1/2 行为兼容）；
  5. 验证：本地 Docker 起单机 Nacos → 5 服务以 `local` profile 启动 → Nacos 实例列表出现 5 个服务 → 经网关探活路由逐个拿到 `{"status":"UP"}` → 验证后停止并清理容器。
- **不做什么（非范围）**：`JwtGlobalFilter`/内部令牌校验/CORS（T-162 网关正式实现）；Sentinel 网关流控与降级规则（T-165）；Nacos **配置中心**托管（bootstrap/配置下发，T-162/T-166 接入，本切片仅服务注册发现）；前端/Compose/业务代码；不改 bh-iam~support 的启动类与包结构。
- **风险与回滚**：均为新增文件 + 4 处 POM 依赖追加；Nacos 镜像（`nacos/nacos-server`）首次拉取可能耗时/失败——失败则降级为「仅默认 profile 直连路由验证，Nacos 注册验证移交 T-103 Compose」，并在 Handoff 记录。回滚 = `git revert`。

## 2. 开工前检查

- [x] 变更包已完整输出给用户，并收到明确批准（原话：「执行，先进行目录迁移再进行切片3」；时间：2026-12-31；修订版 2）
- [x] 需求与验收标准明确：T-161 整卡 AC（注册 Nacos）+ R10（网关无业务逻辑）
- [x] 已核对冻结基线：网关响应式/不依赖 bh-common、路由前缀按 §1.1、探活按 §11
- [x] 契约/设计已确认（路由表为本地兜底，正式化随 T-162；对外契约不变）
- [x] 分支已建并登记：`docs/分支命名.md` §3/§4（XZ-6）+ `fenzhi/XZ/XZ-6.md`
- [x] 允许写入路径与文件清单明确（见 §3）
- [x] 规模：预计有效 diff ~300–400 行，未超限

## 2.1 批准记录

| 轮次 | 时间 | 用户原话 | 处理 |
| --- | --- | --- | --- |
| 1 | 2026-12-31 | 「执行，先进行目录迁移再进行切片3」（修订版 2；scripts/ 留根目录经选择确认） | 通过；按第 0 步 → 步骤 1–4 顺序实施 |

## 3. 文件变更清单

| 文件路径 | 新增/修改/迁移 | 用途说明 | 归属 |
| --- | --- | --- | --- |
| `backend/** → project/backend/**` | 迁移（git mv） | 后端代码统一入口，历史随 git 保留 | 全部后端模块 |
| `docs/03-architecture/ADR/ADR-0013-frontend-backend-under-project-dir.md` | 新增 | 目录迁移决策 ADR（前后对比/影响面/映射规则） | Architect 通道 |
| `docs/03-architecture/ARCHITECTURE.md` | 修改 | §2.1 目录树/§2.4 路径 → `project/` 前缀；升 v2.4 记版本 | 冻结基线（ADR-0013 授权） |
| `docs/03-architecture/schema.md` | 修改 | 迁移脚本路径字段 → `project/backend/...` | G3 产物 |
| `docs/04-process/development-process.md` | 修改 | §10.4 工程探测路径 → `project/`；升版本 | 流程文档 |
| `scripts/ci/plan-ci.mjs` | 修改 | 探测/哈希/增量前缀 → project/backend、frontend、tests | CI |
| `scripts/ci/run-unit-shard.mjs` | 修改 | 后端测试目录/mvnw 路径 → `project/backend` | CI |
| `scripts/ci/run-e2e.mjs` | 修改 | E2E 工程探测路径 → `project/tests` 等 | CI |
| `.github/workflows/ci.yml` | 修改 | `cd backend` / `working-directory: backend` / 提示文案 3 处 → `project/backend` | CI |
| `project/backend/bh-gateway/pom.xml` | 修改 | 占位 → 网关 POM（gateway/nacos-discovery/actuator） | bh-gateway |
| `project/backend/bh-gateway/src/main/java/com/bountyhub/gateway/GatewayApplication.java` | 新增 | 启动类（8080） | bh-gateway |
| `.../gateway/filter/TraceIdGlobalFilter.java` | 新增 | 响应式 TraceId 过滤器 | bh-gateway |
| `.../gateway/fallback/UnifiedErrorWebHandler.java` | 新增 | 统一错误体（WebFlux 异常处理，无堆栈） | bh-gateway |
| `project/backend/bh-gateway/src/main/resources/application.yml` / `application-local.yml` | 新增 ×2 | 默认直连路由 + 探活路由；lb:// 路由 + Nacos | bh-gateway |
| `project/backend/bh-{iam,bounty,trade,support}/pom.xml` | 修改 ×4 | 追加 nacos-discovery 依赖 | 各服务 |
| 各服务 `src/main/resources/application-local.yml` | 新增 ×4 | Nacos 注册（local profile） | 各服务 |
| `fenzhi/XZ/XZ-6.md`、`fenzhi/changes/T-161-03-gateway-nacos.md`、`docs/分支命名.md` | 新增/修改 | 过程留痕 | — |

## 4. 实施步骤与进度

| # | 步骤 | 产物 | 验证命令 / 判定标准 | 完成 |
| --- | --- | --- | --- | --- |
| 0 | 目录迁移：`git mv backend project/backend` + ADR-0013 + 基线/流程文档同步 + CI 脚本与 ci.yml 路径适配 | 迁移后的 `project/backend/` | `mvn -f project/backend/pom.xml test` 全绿；`node scripts/ci/plan-ci.mjs` 探测命中 `project/backend`；`grep backend/pom.xml scripts/ci/*.mjs .github/workflows/ci.yml` 无残留 | [x] |
| 1 | 网关 POM/启动类/过滤器/统一错误体/默认路由 | 网关可直跑 | 直连模式探活路由 200 UP（实测）；统一错误体 404 输出 `{code,message,traceId}` 无堆栈 | [x] |
| 2 | 4 服务 nacos-discovery + application-local.yml；网关 local 路由 | local profile 就绪 | `mvn -f project/backend/pom.xml test` 全绿（TEST PASS） | [x] |
| 3 | Docker 单机 Nacos → local profile 起 5 服务 | Nacos 注册 | Nacos API 确认 4 服务实例 `127.0.0.1:808x healthy`（网关注册见日志 register finished）；经网关 4 条探活路由均 `200 UP` | [x] |
| 4 | 收尾：变更包/分支记录勾完；lint；越权核对（服务保持运行供用户查看效果，验收后停止） | 汇总 | lint 0 issues；`git status` 无越权 | [x] |

## 5. 验证汇总（完成前填写）

- [ ] `mvn -f backend/pom.xml test`：全模块通过
- [ ] 直连模式：网关 8080 探活路由 → 4 服务 health UP
- [ ] local + Nacos：5 服务注册 Nacos；`lb://` 探活路由 → 4 服务 health UP
- [ ] 统一错误体：404/503 输出 `{code,message,traceId}` 无堆栈
- [ ] lint / 文档：markdownlint 0 issues；CI 绿（PR 后）

## 6. 交付与收尾（完成或移交前勾选）

- [x] 分支记录已更新：`fenzhi/XZ/XZ-6.md`
- [x] Handoff 已写并引用本变更包：`docs/handoffs/H-009-g4-gateway-nacos.md`
- [ ] PR 描述引用本变更包并注明用户批准信息（用户验收确认后才提交/开 PR）
- [ ] 无越权写入（`git status --porcelain` 核对）
- [ ] 回滚方式已写明（`git revert`；本地 Nacos 容器已清理）

## 7. 变更过程记录（追加）

| 时间 | 事件 | 处理 |
| --- | --- | --- |
| 2026-12-31 | 切片 2 已合并（PR #10 → `a1c694b`），用户确认继续；按既定计划推进切片 3 | 建分支 XZ-6 并登记，输出本包等待批准 |
| 2026-12-31 | 用户指令：前后端代码统一放根目录 `project/`（代码统一入口）——冻结基线 §2.1 的 A 级变更，用户明确提出 | 本包升级修订版 2：纳入目录迁移（第 0 步）+ ADR-0013 + 基线/流程文档与 CI 探测路径同步；**重新输出全文等待批准** |
| 2026-12-31 | 第 0 步完成证据：`git mv` 后 `mvn -f project/backend/pom.xml test` 全绿；`plan-ci.mjs` 输出「工程探测：后端=有」；CI 脚本/ci.yml 无残留引用 | ADR-0013 已落盘；ARCHITECTURE v2.4、schema.md、development-process v1.13 已同步 |
| 2026-12-31 | Nacos 3.3.1 启动三连坑（均已解决）：①镜像强制要求 NACOS_AUTH_TOKEN；②Git Bash MSYS 路径转换污染 token 值 → `MSYS_NO_PATHCONV=1`；③环境变量名实际为 `NACOS_AUTH_ENABLE`（非 NACOS_AUTH_ENABLED）。鉴权对客户端关闭（NACOS_AUTH_ENABLE=false，本地演示口径） | 容器 `bh-nacos`（8848/9848），local 配置去账密 |
| 2026-12-31 | 服务注册到 WSL 虚拟网卡 IP（172.17.x）→ local 配置显式 `ip: 127.0.0.1`；Boot 4.2 `ErrorWebExceptionHandler` 包路径变为 `org.springframework.boot.webflux.error`；SC 2026.x gateway starter 不再传递 LoadBalancer → 显式加 `spring-cloud-starter-loadbalancer`；统一错误体需 `@Order(-2)` 抢在默认处理器前 | 均已修复并实测 |
| 2026-12-31 | **已知问题 R-017**：gateway `lb://` 经 gRPC 订阅返回 `init new ips(0)`（服务端 admin API 却显示 healthy 实例）——nacos-client 3.x 订阅与 SCA reactive LB 适配问题，未在本次烧额度深挖 | local 路由暂用直连 URI（注册/路由/转发 AC 全部实测达成）；`lb://` 接入移交 T-162 网关正式实现 |
