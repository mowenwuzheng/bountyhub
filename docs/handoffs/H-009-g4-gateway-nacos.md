# Handoff H-009-g4-gateway-nacos

| 字段 | 内容 |
|---|---|
| From（发起角色） | Backend（接手 G4 的开发 AI） |
| To（接收角色） | Orchestrator（转用户 / 后续 G4 Backend、T-162、DevOps） |
| 任务 ID | T-161 切片 3/3（整卡收尾）+ 代码目录迁移（用户指令，ADR-0013） |
| 日期 | 2026-12-31 |
| 状态 | 完成（待用户验收确认；验收前不 commit / 不 push / 不开 PR / 不触发 CI） |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | `XZ-6`（基于 `a1c694b`，本地未提交） |
| 变更包 | `fenzhi/changes/T-161-03-gateway-nacos.md`（修订版 2，已获用户批准，原话「执行，先进行目录迁移再进行切片3」） |
| 分支记录 | `fenzhi/XZ/XZ-6.md` |

## 1. 已完成内容

- **目录迁移（ADR-0013）**：`backend/**` → `project/backend/**`（git mv）；映射规则 backend→project/backend、frontend→project/frontend（T-102）、tests→project/tests（T-131）；`scripts/`、`deploy/` 留根目录（用户确认）。基线同步：`ARCHITECTURE.md` v2.4（§2.1/§2.2/§2.4）、`schema.md`、`development-process.md` v1.13（§10.4）。CI 适配：`plan-ci.mjs`（探测/哈希/增量前缀）、`run-unit-shard.mjs`、`run-e2e.mjs`、`ci.yml`（3 处字面路径）。
- **bh-gateway 最小实现**（8080，WebFlux，不依赖 bh-common）：启动类、`TraceIdGlobalFilter`（X-Request-Id 透传/生成 → MDC/响应头 X-Trace-Id）、`UnifiedErrorWebHandler`（@Order(-2)，404/4xx/503 → `{code,message,traceId}` 无堆栈）、路由表（默认直连 8 条：4 探活 + iam/bounty/trade/support 前缀，含 admin 子前缀分发）。
- **Nacos 注册接入**：5 服务加 nacos-discovery；默认 profile 关闭 discovery（直跑能力不变）；`application-local.yml` 启用注册 + `ip: 127.0.0.1`（多网卡修复）。本地 Docker 单机 Nacos 3.3.1（容器 bh-nacos，NACOS_AUTH_ENABLE=false 本地演示口径）。
- 探活路由 `GET /api/v1/health/{svc}`（NFR-04 §11 口径），兼作转发验证探针。

## 2. 产物清单（Artifacts）

| 路径 | 类型 | 说明 |
|---|---|---|
| `project/backend/**`（迁移） | 迁移 | 全部后端代码新位置 |
| `docs/03-architecture/ADR/ADR-0013-*.md` | 新增 | 目录迁移决策 |
| `ARCHITECTURE.md` v2.4 / `schema.md` / `development-process.md` v1.13 | 修改 | 基线路径同步 |
| `scripts/ci/*.mjs` + `.github/workflows/ci.yml` | 修改 | CI 探测路径 → project/ |
| `project/backend/bh-gateway/**` | 新增 | 网关实现 |
| 4 服务 POM + `application-local.yml` | 修改/新增 | nacos 接入 |
| `docs/分支命名.md`、`fenzhi/XZ/XZ-6.md`、变更包 | 修改/新增 | 过程留痕 |

## 3. 验证记录（真实执行）

| 验证项 | 方式 | 结果 |
|---|---|---|
| 迁移后构建 | `mvn -f project/backend/pom.xml test` | TEST PASS（21 tests） |
| CI 探测 | `node scripts/ci/plan-ci.mjs` | 「工程探测：后端=有」，无 `backend/pom.xml` 残留 |
| 网关路由转发 | `curl localhost:8080/api/v1/health/{iam,bounty,trade,support}` | 均 `200 {"status":"UP"}` |
| Nacos 注册 | `GET /nacos/v3/admin/ns/instance/list` | bh-iam/bounty/trade/support = `127.0.0.1:808x healthy:true` |
| 统一错误体 | `curl /api/v1/not-exist` | `{"code":"NOT_FOUND","message":"资源不存在","traceId":...}` 无堆栈 |
| lint | markdownlint-cli2（4 个文档） | 0 issues |

## 4. 下游必读

- **T-162（网关正式实现）**：①补 `JwtGlobalFilter`/CORS/内部令牌；②解决 R-017（`lb://` 订阅返回空 ips，改直连 URI 兜底见 application-local.yml 注释）；③路由未命中时 traceId 为空需完善；④正式路由表按契约复核。
- **T-102（前端骨架）**：落位 `project/frontend/`（ADR-0013 映射）；dev 代理 `/api` → `http://localhost:8080`（网关）。
- **T-103/T-166（Compose）**：Nacos 容器参数（NACOS_AUTH_ENABLE 变量名、auth token 强制）已在本机实测，直接复用；服务注册需 `ip` 显式配置或网络模式对齐。

## 5. 遗留与说明

1. **R-017**：`lb://` 经 nacos-client 3.x gRPC 订阅返回 `init new ips(0)`（服务端 healthy 实例存在）——本切片以直连 URI 兜底，注册/路由/转发 AC 全部实测达成；lb 接入随 T-162。
2. 路由未命中时 traceId 为空（错误处理在路由判断前读取属性时序），随 T-162 完善。
3. 本地 Nacos 容器 `bh-nacos` 验收后可保留（下次演示直接 `docker start bh-nacos`）或 `docker rm -f bh-nacos` 清理；5 服务当前保持运行供用户查看（8080 探活可现场点验）。

## 6. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2026-12-31 | T-161 切片 3 + ADR-0013 目录迁移交付（待用户验收） |
