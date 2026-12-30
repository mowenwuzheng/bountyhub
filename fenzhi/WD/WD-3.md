# WD-3 · 文档调整：变更包批准闸门 + 前端改用 Vue + JavaScript（不用 TS）

- 日期：2026-12-30
- 分支：`WD-3`（基于 `main` `318fcc3`）
- 状态：用户 2026-12-30 验收通过；已提交 PR [#6](https://github.com/mowenwuzheng/bountyhub/pull/6)，Squash 合并
- 依据：用户 2026-12-30 指令（R-014）

## 改动

1. **变更包批准闸门**：生成变更包后必须先输出变更包内容并停止操作，等待用户"执行 / 执行 change 包 / 批准"等明确答复后才能按变更包执行；写入 `development-process.md` §3.1（3.1.2）、变更包模板（批准记录）、`fenzhi/changes/README.md`、`.agent/workflow.md`、`done-gate.md`。
2. **前端改为 Vue 3 + JavaScript，不使用 TypeScript，且组件 `<script>` 部分一律使用 `<script setup>` 语法糖**：`ARCHITECTURE.md` v2.3、`development-process.md` v1.12（§8.3/§10）、`task-breakdown.md`、`api-contract.md`、`ui-spec.md`、`project-brief.md`、`.agent/*`（README / frontend-dev / qa-engineer / reviewer / devops-engineer / team.yaml / task-card）、`done-gate.md`、`ci.yml`（移除 type-check 步骤）同步。
