# CG-1 · 架构变更：模块化单体 → Spring Cloud 微服务（网关 / 独立库 + RabbitMQ / Redis / Sentinel）

- 日期：2026-12-30
- 分支：`CG-1`（计划分支，**未单独切出**；改动与 XG-1 同工作区，随 PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5) 一并提交）
- 状态：用户 2026-12-30 验收通过；已随 PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5) 提交（仅架构文档 + ADR，未触碰任何 G3/G4 代码）
- 依据：用户 2026-12-30 指令（R-012）与四项选型确认；ADR-0012；`ARCHITECTURE.md` v2.0

## 背景与目的

用户要求：使用微服务、网关作为后端唯一入口、加入 Redis 减少并发压力、采用流量熔断与降级保障高并发。该需求与原冻结基线（ADR-0001 单体、不引入 Redis/MQ）冲突，按 §0 冻结通道由新 ADR 修订。用户选定：**4 业务服务 + 网关**、**每服务独立库 + RabbitMQ + Outbox**、**Nacos + Sentinel**、**本次只出架构文档 + ADR**。

## 变更内容

- 新增 `docs/03-architecture/ADR/ADR-0012-microservices-gateway-redis-resilience.md`：服务拆分、数据归属、一致性总则、Redis 用途与 Key、Sentinel 流控熔断降级策略、与既有 ADR 关系。
- `docs/03-architecture/ARCHITECTURE.md` → **v2.0**（重写为微服务基线并重新冻结）：§0 冻结、§1 服务清单/技术栈、§2 多模块目录与包结构、§3 提交交付调用链、§4 R1–R10（新增服务边界/唯一入口）、§4.1 跨服务不再用 DIP、§5 本地事务/Outbox+RabbitMQ/Redis/Sentinel 与跨服务写流程表、§6 任务按服务拆分、§7 网关验签、§8 附件归属 `bh-trade`、§9 新错误码、§10 前端 429/503 与轮询、§11 可观测性、§12–§14 更新。
- `context-map.md`：BC→服务归属、`reporting` 取消、DIP 端口改跨服务内部接口、依赖图与共享内核改为 `bh-common`。
- `domain-model.md`：§7.3 注明同事务仅服务内有效。
- `contracts/api-contract.md` → v0.2：新增 `RATE_LIMITED`(429)、`SERVICE_UNAVAILABLE`(503)、`SERVICE_DEGRADED`(503)。
- `task-breakdown.md`：顶部架构变更说明 + §9 微服务化增量任务（T-161~T-167，待 G4 前转正式任务卡）。
- `development-process.md` → v1.8：裁剪前提、§4.0 冻结基线 v2.0、§8.2 新增「服务边界与跨服务调用」「缓存与消息」、§10.4 G4 多模块与 CI 适配。
- `.agent/checklists/ddd-backend-review.md` 新增 §H 微服务与中间件 checklist；`.agent/README.md` 形态更新；`docs/01-product/PRD.md` v0.4（Out of Scope 移除"消息队列/微服务"）；`docs/task-board.md` R-012 / T-011。
- ADR 状态：ADR-0001 已取代；0004/0006/0009 标注经 ADR-0012 修订；0011 标注基线修订为 v2.0。
- 版本基线核查（2026-12-30）：`ARCHITECTURE.md` 升至 v2.2，按官方发布/支持时间线刷新 Spring Boot 4.2 / Spring Cloud 2026.0 / SCA 2026.0、Nacos 3.3、Sentinel 1.8.10、Redis 8.12 + Redisson 4.9、RabbitMQ 4.4、MySQL 8.4 LTS、Flyway 13、MyBatis-Plus 3.5.19、springdoc 3.3、JJWT 0.13、Maven 3.10；前端 Node 24 LTS / Vue 3.5 / Vite 8.3 / Router 5.4 / Pinia 4.1 / Element Plus 2.14 / Vitest 5 / Playwright 1.64。

## 影响与待办（G3/G4）

- G3：单库 schema 拆为 4 个 database（`bh_iam`/`bh_bounty`/`bh_trade`/`bh_support`），各库自带 `outbox_events` 与 Flyway；跨库不建外键。
- G4：Maven 多模块骨架、网关/Redis/Sentinel/Outbox+RabbitMQ 接入；`scripts/ci/run-unit-shard.mjs` 适配多模块；补 `contracts/internal-api.md`（内部接口与事件清单）。
- G6：`deploy/docker-compose.yml` 全栈编排与压测/降级演练。

## 验证

- `node scripts/ci/check-docs.mjs`、`markdownlint-cli2` 通过（见提交前校验）。
