# 通用完成定义（Definition of Done）

> 任何任务在 Orchestrator 标记 `done` 之前，必须逐条满足。Reviewer 与 QA 的报告都应引用本清单。

## 1. 产物

- [ ] 任务卡范围内要求的产物全部落盘到指定路径
- [ ] 有对应的 Handoff（`docs/handoffs/H-XXX-<slug>.md`），且已登记索引
- [ ] 变更包已创建（`fenzhi/changes/`），**已先输出全文并获用户明确批准（"执行"/"执行 change 包"/"批准"，记录时间与原话）**，且「开工前检查 / 实施步骤 / 验证汇总 / 收尾清单」全部勾选并附证据；PR 与 Handoff 已引用该路径
- [ ] 没有越权写入他人所有权的文件（`git diff --name-only` 核对）

## 2. 验证

- [ ] 任务卡列出的验证命令已真实执行，退出码为 0，输出摘要写入 Handoff
- [ ] 未验证项被明确列出，而不是省略
- [ ] 后端：`mvn verify` 通过（含 ArchUnit）；前端：`lint`、`format:check`、`test:unit`、`build` 通过（前端为 JavaScript，无 `type-check`）

## 3. 质量

- [ ] Reviewer 给出 APPROVE（所有 Blocker / Major 已关闭；Minor 已记录或有明确处理结论）
- [ ] QA 给出 PASS（对应验收标准全部通过，回归通过，无新增 Blocker / Major）
- [ ] 与 `openapi.yaml` 契约一致，无未同步的接口/字段/错误码变更
- [ ] 无新增硬编码密钥、无调试后门、无被注释掉的大段代码、无无主的 TODO/FIXME
- [ ] 文档与实现一致（字段/状态/规则变更已回写到对应文档或 Handoff）

## 4. 交付证据

- [ ] 看板上该任务状态为 `done`，附 QA 报告路径与关键证据
- [ ] 若发生过打回，bounce 计数准确，修复轮次可追溯
- [ ] 若改变了既有契约或架构决策，有对应 ADR / 契约变更 Handoff 并已通知受影响角色
