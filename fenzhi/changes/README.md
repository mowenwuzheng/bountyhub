# fenzhi/changes/ · 变更包（Change Package）

本目录存放**每个任务卡 / 可独立验收切片的变更包**：生成或修改代码前先创建，实施过程中逐项勾选，完成后归档保留。

## 命名与存放

| 场景 | 文件名 | 示例 |
| --- | --- | --- |
| 一张任务卡一个变更 | `T-XXX-<slug>.md` | `T-161-微服务多模块骨架.md` |
| 同一任务卡拆多个切片 | `T-XXX-NN-<slug>.md` | `T-161-01-聚合pom.md` |
| 无任务卡的文档/配置/脚本改动 | `R-xxx-<slug>.md` | `R-013-变更包机制.md` |

- 模板：`.agent/templates/change-package.md`（复制后填写，标题改成本变更名称）。
- 规则来源：`docs/04-process/development-process.md` §3.1。
- **批准闸门**：变更包建好后，**先把内容完整输出给用户并停止操作**，等用户明确回复「执行」/「执行 change 包」/「批准」等同义确认后，才能在「批准记录」写上时间与原话并开始按包执行；未获批准不得生成/修改代码或改文件。
- 历史包不删除；完成后在文件头状态写 `已完成` 并保留勾选与证据（后续复盘、回滚查证用）。

## 与其他记录的分工

| 文档 | 回答的问题 | 何时写 |
| --- | --- | --- |
| 任务卡 `docs/task-board.md` / `.agent/templates/task-card.md` | 做什么、验收标准是什么、谁负责 | 派发前 |
| **变更包** `fenzhi/changes/*.md` | **这次准备怎么改、改哪些文件、分几步、每步做到哪了** | **生成代码前创建，边做边勾** |
| 分支记录 `fenzhi/<前缀>/<分支名>.md` | 这条分支为什么开、遇到什么问题、验收/PR 状态 | 开分支时建，问题发生后回填 |
| Handoff `docs/handoffs/H-xxx-*.md` | 交给下一位角色时完成了什么、证据与下一步 | 移交前 |

## 变更包索引

| 变更包 | 分支 | 任务 / 需求 | 状态 | 备注 |
| --- | --- | --- | --- | --- |
| [T-006-g3-db-schema.md](T-006-g3-db-schema.md) | `XZ-3` | T-006（G3 表结构与四服务 Flyway 迁移） | 已完成（PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7)） | 用户批准原话「执行，mysql数据库账号密码为：root/mowen；」；合并提交 `673938f` |
| [T-161-01-backend-skeleton.md](T-161-01-backend-skeleton.md) | `XZ-4` | T-161 切片 1/3（后端多模块骨架与共享内核） | 已完成（PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8)） | 用户批准原话「执行」；合并提交 `afb9303`；切片 2/3 另起分支 |
