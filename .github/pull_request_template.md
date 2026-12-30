<!--
分支名须为「拼音前缀-序号」（如 XZ-1 新增、XF-2 修复、WD-1 文档），并已在 docs/分支命名.md 登记；CI 会校验。
PR 标题须符合 Conventional Commits（docs/04-process/development-process.md §6），例如：feat(delivery): 交付提交支持 0–5 个附件
合并方式统一为 Squash Merge，PR 标题即最终提交标题。
CI 会校验：分支名 / 标题与每个提交的格式 / 描述中的 T-xxx / 有效 diff ≤ 400 行（超限需加 size:exception 标签并说明）/ 新增空白错误 / markdownlint / 仓库卫生。
-->

## 摘要
<!-- 1–3 句：做了什么、为什么 -->

## 关联
- 任务卡：T-xxx
- 需求：FR-xx / US-xx / AC-xx
- 契约/设计：api-contract.md #xx / ADR-xxxx / schema.md §x

## 变更类型
- [ ] feat  - [ ] fix  - [ ] refactor  - [ ] perf
- [ ] test  - [ ] docs - [ ] ci/build   - [ ] chore
- [ ] BREAKING CHANGE（必须说明影响与迁移）

## 改动说明
- 要点 1
- 要点 2
<!-- 设计取舍、权限/事务/并发/幂等影响、未做的范围 -->

## 影响范围与兼容性
<!-- 影响的模块/目录/接口/配置/数据；是否向后兼容、是否需要迁移；不涉及写“无” -->

## 验证
- 命令：`mvn -q verify` → 结果：通过（xx tests）
- 命令：`npm run lint && npm run type-check && npm run test:unit -- --run && npm run build` → 结果：通过
- 手工验证：<步骤 + 结果> / 截图

## 风险与回滚
- 风险：<无 / 具体风险>
- 回滚：<revert 本 PR 即可 / 需回滚迁移 Vx__xxx>

## 自查清单
- [ ] 代码遵循 §8 编码规范与既有分层（ArchUnit 通过）
- [ ] 新增/修改行为有对应测试（§9），缺陷修复含复现用例
- [ ] 契约、schema、ui-spec、设计文档已同步（如涉及）
- [ ] 无密钥、无构建产物、无无关改动
- [ ] 未绕过门禁（`--no-verify` / 跳过测试）
