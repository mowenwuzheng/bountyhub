# ADR-0011：冻结 DDD 架构基线——以当前 `ARCHITECTURE.md` 为准，除重构外不得修改

- 状态：已接受（用户 2026-12-30 确认）
- 日期：2026-12-30
- 决策者：用户 + Architect
- 相关需求 / 任务：T-004（G2 架构设计）；`ARCHITECTURE.md` v1.0（2026-12-30 经 ADR-0012 微服务化修订为 v2.0/v2.1，冻结机制继续有效；F1 技术栈版本基线已更新为 Spring Boot 4.2.x / Spring Cloud 2026.0.x / Spring Cloud Alibaba 2026.0.x）

## 背景（Context）

本项目为「Vue 3 + Spring Boot 3 + DDD」中型项目。G2 阶段检索了 CSDN、GitHub、Claude Code 文档等公开资料上的 DDD 实践，发现同一套「四层 DDD」在不同资料里的落地方式差异很大，例如：

- 分包方式：按限界上下文分包（`com.bountyhub.<bc>.<layer>`）vs 按聚合分包 vs 先按层再按 BC；
- 四层命名：`interfaces / application / domain / infrastructure` vs `controller / service / repository / entity`（Controller-Service-Repository 伪分层）；
- 端口位置：消费方 `application.port` 定义 vs 提供方 `api` 直接暴露 vs 抽取独立 `api` 模块；
- 持久化：JPA 注解领域对象 vs 领域纯 POJO + MyBatis-Plus + PO/Converter；
- 一致性：一事务一聚合 + 域事件 vs 受控跨聚合本地事务 + Outbox；是否引入 CQRS / 事件溯源 / Redis / MQ；
- 领域服务、策略、仓储接口、DTO/Assembler 的包名与放置位置各说不一。

G2 已按检索结果与项目约束选定一种并写入 `ARCHITECTURE.md`、`context-map.md`、`domain-model.md` 与 `ADR-0001…0010`。若后续接手方（人或 AI）再检索到别的写法就"按更好的来"，会导致：文档反复改、实现风格漂移、ArchUnit 与评审失去稳定基准、已完成任务返工。

## 决策（Decision）

自 2026-12-30 起，**冻结当前 DDD 架构基线**：以 `docs/03-architecture/ARCHITECTURE.md` v1.0（§0–§14）连同 `context-map.md`、`domain-model.md`、`ADR-0001…0011`、`contracts/api-contract.md` 为**唯一事实源**。公开资料中的其他 DDD 流派与写法仅作参考，**不得作为修改架构的理由**；除用户明确要求的"重构代码"任务外，任何分支、任何角色不得修改架构。

## 冻结内容（不可变清单）

| 编号 | 冻结内容 | 出处 |
|---|---|---|
| F1 | 架构形态与技术栈：模块化单体 + 单库 MySQL 8 + Outbox；不引入 Redis / MQ / 微服务 / CQRS / 事件溯源；Java 21 + Spring Boot 3 + MyBatis-Plus + Flyway；Vue 3 + JavaScript（不使用 TypeScript，经用户 2026-12-30 指令更新）+ Vite + Element Plus + Pinia | `ARCHITECTURE.md` §1、ADR-0001/0002 |
| F2 | 7 个限界上下文与只读模块：`iam`、`bounty`、`delivery`、`dispute`、`ledger`、`reputation`、`notice` + `reporting` + `scheduling`；包前缀 `com.bountyhub.<bc>`；BC 间依赖方向 | `context-map.md` §4–§5 |
| F3 | 目录与包结构：仓库根目录、后端 DDD 目录、单 BC 四层子包、测试目录与命名 | `ARCHITECTURE.md` §2.1–§2.4 |
| F4 | 分层依赖规则 R1–R8（含 R8 依赖反转 DIP 及登记要求） | `ARCHITECTURE.md` §4、§4.1 |
| F5 | 一致性、事务与 Outbox 方案及受控跨 BC 例外清单 | `ARCHITECTURE.md` §5、`domain-model.md` §7、ADR-0006/0007 |
| F6 | 认证授权（JWT 24h、每请求查库）、附件存储与下载安全、接口响应包装与错误码契约 | `ARCHITECTURE.md` §7–§9、ADR-0004/0005/0008 |
| F7 | 前端目录与状态/请求约定 | `ARCHITECTURE.md` §10 |
| F8 | 定时任务、可注入时钟、测试分层与 CI 工程探测路径 | `ARCHITECTURE.md` §6、§2.4、`development-process.md` §10.4 |

## 允许修改架构的唯一通道

1. **触发**：仅当用户明确提出"重构代码"类任务时；使用 `CG`（重构）分支。
2. **流程**：按 `development-process.md` §4.1 与 §12.6 **A 级变更**——写新的 ADR（给出变更前后、动机、影响面：文档/契约/数据/测试/CI/迁移/回滚）→ **用户确认** → 同步修订 `ARCHITECTURE.md`（升版本并记版本记录）、`context-map.md` / `domain-model.md` / 任务卡 → 再改实现。
3. **除此之外一律禁止**：新功能（`XZ`）、修复（`XF`）、流水线/配置修改（`XG`）、测试（`CS`）、优化（`YH`）、文档（`WD`）等分支都不得改冻结内容；`WD` 只允许勘误（错字、坏链、不改变语义与结构的说明补充）。
4. **实现期冲突处理**：G3–G6 或后续接手方若认为某处应改（例如更倾向 JPA、想把端口挪位置、想按聚合分包），**[必须]** 保持当前基线实现，并把分歧记入 `R-xxx`（`docs/task-board.md` Inbox）或 Handoff 交给 Architect，由用户裁决；不得"先改了再说"。

## 备选方案对比（Alternatives）

| 方案 | 优点 | 缺点 | 为何不选 |
|---|---|---|---|
| A（选中）冻结当前基线，仅重构通道可改 | 唯一基准；G3–G6 与换 AI 接手零歧义；评审与 ArchUnit 有稳定依据；避免被检索到的不同流派反复拉扯 | 已知的局部不优雅（如跨 BC 受控本地事务、MyBatis-Plus 手写 Converter）需等到重构才改 | — |
| B 每次按最新检索 / 最佳实践演进 | 灵活、可追新 | 同一项目并存多种风格；文档与任务反复返工；评审无客观基准；换接手方极易漂移 | 与"让下一个人能接着干"的裁剪原则冲突 |
| C 只冻结包结构，分层规则可放宽 | 折中 | 规则可变等于没有规则，ArchUnit 门禁失效，边界测试失去意义 | 半冻结无法杜绝风格漂移 |

## 后果（Consequences）

- **正面**：架构只有一个基准版本（`ARCHITECTURE.md` v1.0）；G3–G6 与后续 AI 接手可直接按 §2 目录与 §4 规则施工；检索到不同资料时不再产生"要不要改"的讨论成本。
- **负面 / 代价**：冻结期内不接受"更先进的 DDD 写法"（CQRS、事件溯源、JPA、按聚合分包等），这些只能在重构时整体评估；技术选型（无 Redis/MQ、MyBatis-Plus）短期不变。
- **约束**：冻结不等于永不演进——演进必须走"重构任务 + ADR + 用户确认"的正式通道并保留迁移与回滚方案。

## 遵循与验证

- **评审**：Reviewer / Architect 在 PR 评审中核对是否触碰 F1–F8；未走 A 级变更而修改冻结内容 → 直接驳回（`review.mjs` 的 diff 规则之外的人工检查项，已写入 `.agent/checklists/ddd-backend-review.md` 与 `development-process.md` §4.0）。
- **机械门禁**：ArchUnit R1–R8；CI `plan-ci.mjs` 以 `backend/pom.xml`、`frontend/package.json`、`tests/e2e/` 作为工程探测路径，路径变更即触发架构文档同步；`context-map.md` §5 的 `DIP 端口` 登记表作为 R4/R8 的放行白名单。
- **推翻**：需用户明确指示重构并重写本 ADR；本 ADR 状态改为"已取代"。
