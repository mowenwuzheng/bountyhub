# 分支记录 — XZ-6

> 按 `docs/分支命名.md` §1.7 要求建立；本分支未获用户验收确认前不 commit / 不 push / 不开 PR / 不触发 CI（§1.6）。

## 1. 基本信息

| 字段 | 内容 |
|---|---|
| 分支 | `XZ-6`（XZ / 新增，feat） |
| 关联任务卡 | T-161（切片 3/3，整卡收尾）+ 用户指令的代码目录迁移（ADR-0013） |
| Owner | 接手 G4 的开发 AI（Backend） |
| 开分支日期 | 2026-12-31 |
| 基于提交 | `a1c694b`（main 最新） |
| 状态 | 进行中（实施完成，待用户验收确认） |

## 2. 背景与目的

切片 1/2 已合并。本分支完成 ①代码目录迁移（`backend/` → `project/backend/`，用户 2026-12-31 指令，ADR-0013）②切片 3：`bh-gateway` 最小实现 + 5 服务 Nacos 注册接入，达成 T-161 整卡 AC。

## 3. 规范核对与提交信息

- 冻结基线：§2.1 目录结构经 ADR-0013 修订（用户提出 + ADR-0013 + 基线 v2.4 同步）；网关 WebFlux 不依赖 bh-common（R10）；路由前缀按 §1.1；探活按 §11。
- 计划提交信息（用户验收后）：`feat(gateway): 代码目录迁移与网关/Nacos 接入（T-161 切片 3）`。
- 变更包：`fenzhi/changes/T-161-03-gateway-nacos.md`（修订版 2，已获用户批准）。

## 4. 变更内容

- 迁移：`backend/**` → `project/backend/**`（git mv，历史保留）；ADR-0013；ARCHITECTURE v2.4（§2.1/§2.2/§2.4）、schema.md、development-process v1.13（§10.4）路径同步；CI 适配（plan-ci.mjs/run-unit-shard.mjs/run-e2e.mjs/ci.yml 3 处）
- 新增：`bh-gateway` POM（gateway + loadbalancer + nacos-discovery + actuator）、GatewayApplication（8080）、TraceIdGlobalFilter、UnifiedErrorWebHandler（@Order(-2)）、application.yml（默认直连路由 8 条）/application-local.yml
- 修改：4 业务服务 POM 加 nacos-discovery；各服务 application.yml 默认关闭 discovery、新增 application-local.yml（启用注册 + `ip: 127.0.0.1`）
- 过程留痕：本文件、变更包、分支登记

## 5. 设计说明

- 网关为 WebFlux（不引 bh-common Servlet 体系）；Boot 4.2 错误处理器接口在 `org.springframework.boot.webflux.error`，自定义处理器需 `@Order(-2)`。
- SC 2026.x gateway starter 不再传递 LoadBalancer，`lb://` 需显式 `spring-cloud-starter-loadbalancer`。
- Nacos 3.3.1 镜像：强制 NACOS_AUTH_TOKEN；生效变量名为 `NACOS_AUTH_ENABLE`；本机演示关闭鉴权（NACOS_AUTH_ENABLE=false）。
- 服务注册显式 `ip: 127.0.0.1`（本机 WSL/Hyper-V 多网卡默认注册到 172.17.x，主机侧不可达）。
- **已知问题 R-017**：`lb://` gRPC 订阅返回空 ips（服务端实例 healthy 存在）——local 路由暂直连，T-162 处理。

## 6. 影响范围与兼容性

默认 profile 行为不变（直连可跑）；local profile 为 Nacos 演示模式。CI 探测路径随 ADR-0013 更新（本分支 CI 将首次在 `project/backend` 下实跑）。

## 7. 验证记录

- `mvn -f project/backend/pom.xml test`：TEST PASS（21 tests）
- 网关探活（经 8080 直连 URI）：iam/bounty/trade/support 均 `200 {"status":"UP"}`
- Nacos 注册：admin API 确认 4 服务 `127.0.0.1:808x healthy`；网关日志 register finished
- 统一错误体：404 → `{code,message,traceId}` 无堆栈（路由未命中 traceId 为空，T-162 完善）
- markdownlint / 越权核对：0 issues / 无越权（收尾核对随验收提交一并执行）

## 8. 风险与回滚

- 风险：R-017（lb:// 订阅空）遗留至 T-162；Nacos 容器为本地演示资源。
- 回滚：`git revert` 本分支合并提交；`docker rm -f bh-nacos` 清理。

## 9. 提交 / PR / 合并记录

- 用户 2027-01-01 验收通过（原话：「将这个问题写入待处理文档，等候后续我说修复，然后验收当前分支」；R-017 已登记 `docs/待处理问题.md`）。
- 提交：`9a8089b` `feat(gateway): 代码目录迁移与网关/Nacos 接入（T-161 切片 3）`（Refs: T-161）。
- PR：[#11](https://github.com/mowenwuzheng/bountyhub/pull/11)（标签 `size:exception`；首次运行因标签时序 review 误判，重开 PR 后新运行全绿）。
- 合并提交：`e14f3f1`（Squash 合并至 main，分支已删除，本地已同步）。

## 10. 自查清单

- [x] 网关无业务逻辑（R10）；不依赖 bh-common
- [x] 默认 profile 直连可跑；local 注册 Nacos 成功、路由转发实测 UP
- [x] 统一错误体无堆栈、含 traceId（路由未命中为空，T-162 完善）
- [x] 服务运行供用户查看效果；验收后停止（Nacos 容器保留至验收）
- [x] 变更包全部勾完并附证据后才请求验收（仅 PR 描述一项留待验收后）
