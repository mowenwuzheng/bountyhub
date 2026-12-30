# CG · 重构 / 架构变更分支记录

| 分支 | 目的 | 涉及文件 | 状态 |
| --- | --- | --- | --- |
| [CG-1](CG-1.md) | 按用户 2026-12-30 要求将后端架构由模块化单体修订为 Spring Cloud 微服务（网关 + 4 业务服务、独立库 + RabbitMQ + Outbox、Redis、Nacos + Sentinel），并重新冻结基线 | `docs/03-architecture/*`、`docs/04-process/*`、`docs/01-product/PRD.md`、`.agent/*` | 已解决（PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5)，与 XG-1 同 PR） |
