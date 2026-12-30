# ADR-0009：定时任务与可注入时钟（含管理员手动触发端点）

- 状态：已接受（待用户确认，见 ARCHITECTURE §14 D-18）；**2026-12-30 经 ADR-0012 修订**：任务按服务归属拆分，各服务独立调度与手动触发
- 日期：2026-12-29
- 决策者：Architect
- 相关需求 / 任务：FR-16、NFR-06、AC-13-01~05；T-004

## 背景（Context）

系统需在到点后自动取消/自动验收/清理附件（FR-16），且 QA 与演示需要**可复现地**验证超时逻辑，不必真实等待数小时/数天（AC-13-05："将时钟/任务间隔配置为可控值…推进到超时点并触发任务"）。截止时间在发布时校验为"相对当前时刻的未来窗口"，因此单纯把种子数据时间改到过去不适用于所有场景。

## 决策（Decision）

- 全部时间获取通过注入的 `java.time.Clock` Bean（禁止 `Instant.now()`/`LocalDateTime.now()` 直调，评审/静态检查约束）；领域方法接收 `now` 参数以保持可测。
- 配置：`app.scheduler.*.interval-ms` 控制三个任务的 `fixedDelay`；测试 profile 可设极小值（如 1000ms）。
- 演示/测试用时钟覆盖：`app.demo.clock-override-enabled=true` 时 `app.clock.override-now`（ISO-8601 带偏移）生效，`Clock` 返回固定时刻；默认关闭（生产不生效）。仅为演示/测试手段，不提供公开 API 修改。
- 管理员手动触发端点（需 `ADMIN`）：`POST /api/v1/admin/jobs/bounty-scan`、`POST /api/v1/admin/jobs/attachment-cleanup`、`POST /api/v1/admin/jobs/outbox-redispatch`；同步执行一次并返回计数（`{processed, succeeded, failed}`）。
- 任务实现位于 `scheduling`（调用各 BC 公开应用用例，逐条 catch 异常）；`@Scheduled` 线程池保持默认单线程，避免扫描与 outbox 相互抢占超过 1s 轮询目标（outbox 单独可配置调度线程）。

## 备选方案对比（Alternatives）

| 方案 | 优点 | 缺点 | 为何不选 |
|---|---|---|---|
| A（选中）Clock 注入 + 配置覆盖 + 管理端触发 | 黑盒可复现；无生产后门（默认关闭 + ADMIN） | 多 3 个管理端点；时钟覆盖需重启生效 | — |
| B 只靠种子数据预置过期数据 | 无需额外端点 | 无法验证"发布→到期"的完整链路；种子与约束打架 | 覆盖不全 |
| C Quartz/xxl-job 等调度框架 | 可视化、集群调度 | 引入中间件/额外表，违背 ADR-0001 | 过度设计 |
| D 测试用真实等待（如 2 小时窗口） | 最真实 | QA/演示不可行 | 不选 |

## 后果（Consequences）

- 正面：超时链路可确定性测试与演示（配合 5 条演示故事第 3 条）；补偿投递可运维。
- 负面：新增 3 个端点需写入契约并与前端管理端解耦（不要求 UI 暴露，但演示可 curl 调用）；时钟覆盖被误开会影响生产语义 → 默认关闭 + 启动日志告警。
- 约束：`override-now` 开启时启动日志 WARN；手动触发端点仅 ADMIN，写审计日志。

## 遵循与验证

- 测试：设 `override-now` 推进到截止后调用扫描用例/端点，断言状态迁移、账本、事件与通知；重跑幂等。
- 评审：检查代码中无裸 `now()` 调用（grep 规则）。
