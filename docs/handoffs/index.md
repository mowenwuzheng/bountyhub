# Handoff 索引（Handoff Index）

> 由 Orchestrator 维护。每次交接一个文件：`docs/handoffs/H-XXX-<slug>.md`，模板见 `.agent/templates/handoff.md`。

| 编号 | 任务 ID | From → To | 日期 | 状态 | 文件 |
|---|---|---|---|---|---|
| H-001 | T-002 | Product Manager → Orchestrator（转用户） | 2026-12-29 | 完成（G1 v0.1 初稿历史快照） | [H-001-g1-requirements-draft.md](H-001-g1-requirements-draft.md) |
| H-002 | T-002（R-004 修订） | Product Manager → Orchestrator（转用户） | 2026-12-29 | 完成（G1 v0.2 交付附件修订，历史过程稿） | [H-002-g1-delivery-attachment-revision.md](H-002-g1-delivery-attachment-revision.md) |
| H-003 | T-002 / T-003（R-005 定稿） | Product Manager → Orchestrator（转用户） | 2026-12-29 | 完成（G1 v0.3 定稿与用户确认记录；G1 已关闭） | [H-003-g1-confirmation-and-v0-3.md](H-003-g1-confirmation-and-v0-3.md) |
| H-004 | T-004 | Architect → Orchestrator（转用户 / 后续 G3 DBA、G4 Backend/Frontend/QA） | 2026-12-29 | 完成（G2 架构与领域设计，仅 md；D-15~D-20 待用户确认） | [H-004-g2-architecture-design.md](H-004-g2-architecture-design.md) |
| H-005 | T-005 | UI/UX Designer → Orchestrator（转用户 / 后续 G4 Frontend、QA） | 2026-12-29 | 完成（G2 页面流程与 UI 规范，仅 md；UX-Q1~Q4 待确认） | [H-005-g2-ux-design.md](H-005-g2-ux-design.md) |
| H-006 | T-006 | 接手 G3 的 DBA → Orchestrator / G4 Backend | 2026-12-30 | 完成（G3 `schema.md` + 四服务 Flyway 迁移；PR #7 → `673938f`） | [H-006-g3-schema.md](H-006-g3-schema.md) |
| H-007 | T-161（切片 1/3） | 接手 G4 的 Backend → Orchestrator / 后续切片与 DevOps | 2026-12-30 | 完成（后端多模块骨架 + `bh-common` + `bh-iam`；PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`；遗留 SCA 版本分歧待用户裁决） | [H-007-g4-backend-skeleton.md](H-007-g4-backend-skeleton.md) |
