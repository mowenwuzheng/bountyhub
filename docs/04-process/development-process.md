# 开发流程规定（Development Process）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | v1.0 |
| 日期 | 2026-12-29 |
| 适用 | G3 数据模型、G4 迭代开发、G5 验收、G6 交付（由接手的开发 AI / 开发者执行） |
| 与现有文档的关系 | 配套 `.agent/workflow.md`（阶段、角色、门禁）与 `.agent/README.md`（协作铁律）。workflow 回答“**什么阶段、谁负责、产出什么**”；本文件回答“**工程动作怎么做、做到什么程度算合规**” |
| 制定方式 | 检索 GitHub 官方文档、Google 工程实践、Vue 官方风格指南、阿里巴巴 Java 开发手册、SemVer/Keep a Changelog、CSDN 研发流程文章、DORA 报告等公开资料后裁剪而成；每条规则后的 `S1`–`S19` 指向 §15 来源；标注“本项目/裁剪”处为结合 BountyHub 现状的落地决定，非直接照搬 |
| 约束 | 本轮仅产出本 Markdown；文内模板（PR、缺陷单、发布检查单等）先以代码块给出，待 G4 建仓库后再落到 `.github/`、`CHANGELOG.md` 等实际位置 |

> 规则强度：**[必须]** = 违反需走 §12.6 例外登记；**[应当]** = 默认遵守，偏离需在 PR 描述写明理由；**[建议]** = 推荐做法。

---

## 1. 制定依据与裁剪原则

1. **来源结构**：GitHub 官方 GitHub Flow `S1`、Microsoft Learn 的 GitHub Flow 解读 `S2`、Trunk-Based Development 中文站 `S3`、Google Code Review 指南 `S4`、Conventional Commits `S7`、阿里巴巴 Java 开发手册 `S8`、Vue 官方风格指南 `S9`、SemVer 2.0.0 `S10`、Keep a Changelog `S11`、测试金字塔 `S13`、DORA 2024 `S14`、CSDN 小团队研发流程与缺陷分级 `S6`/`S17`、基线变更控制（CCB 简化）`S15`、DoD 实践 `S16`、CI/CD 门禁标准 `S12`、NMPA 软件开发过程规范 `S18`、CSDN 前端项目流程 `S19`。
2. **裁剪原则** `S6`：流程要“让下一个人能接着干，且不需要问原作者”；只保留能减少返工和救火的环节。BountyHub 是**微服务（4 业务服务 + 网关）+ 每服务独立库 + Redis/RabbitMQ/Nacos/Sentinel + 课程/演示规模**（见 `ARCHITECTURE.md` §1、`ADR-0012`），因此：
   - **保留**：短分支 + PR + 独立评审、契约先行、自动化测试与 CI 门禁、DoD、缺陷分级、语义化版本与回滚方案、文档随代码。
   - **裁剪**：Git Flow 双主干（`S3` 明确反对长期分支）、灰度/金丝雀/功能开关平台、多环境 K8s、正式 CCB 会议、独立 SRE 值班（详见 §14）。
3. **优先级**：用户确认的 `PRD`、`contracts/api-contract.md`、`ARCHITECTURE.md`、ADR、`domain-model.md` > 本文件 > 个人编码习惯。发现冲突时按 §12.6 提变更，不按习惯执行。
4. **与角色/阶段门禁的衔接**：本文件的“关口”是 `.agent/workflow.md` G3–G6 门禁在工程层的展开；`Reviewer`、`QA`、`Architect` 的职责与打回（bounce）规则仍以 `.agent/roles/*.md` 与 `workflow.md` 为准。

---

## 2. 七道关口与角色

| # | 关口 | 关键产出 | 通过标准 | 对应阶段 | 主责角色 |
|---|---|---|---|---|---|
| 1 | 任务准入（DoR） | 任务卡（T-xxx） | 有 FR/US/AC、验收标准、验证命令、允许写入路径、依赖 | G3/G4 | Orchestrator、Architect |
| 2 | 设计 | ADR / 契约变更记录 / 表设计 | 关键取舍留痕；契约先于实现；设计评审通过 | G2/G3 | Architect、DBA |
| 3 | 编码 | 可运行代码 + 单测 | 本地编译、单测通过；严格按契约与规范 | G4 | Backend / Frontend Dev |
| 4 | 自检 | 自查记录（PR 描述内） | 对照 §8/§9/§10 与 DoD 清单逐项确认 | G4 | 作者 |
| 5 | 评审 | 评审意见 + 结论 | 至少 1 名 Reviewer `APPROVE`；Blocker 全部关闭 | G4 | Reviewer（独立于作者） |
| 6 | 测试与门禁 | 测试报告 / CI 结果 | CI 全绿；独立 QA 验证通过（PASS） | G4/G5 | QA、CI |
| 7 | 发布与复盘 | 版本 tag、CHANGELOG、回滚说明、复盘记录 | 发布检查清单通过；冒烟通过；P0/P1 清零 | G6 | DevOps、Orchestrator |

```mermaid
flowchart LR
    A[任务卡 T-xxx<br/>DoR 检查] --> B[设计: ADR / 契约<br/>先契约后代码]
    B --> C[短分支<br/>拼音前缀+序号: XZ-1 / XF-1 / WD-1]
    C --> D[编码 + 单测<br/>本地自检]
    D --> E[提交<br/>Conventional Commits]
    E --> F[PR + CI<br/>lint / 类型 / 测试 / 构建]
    F --> G{Reviewer 评审}
    G -->|Blocker / 改| D
    G -->|APPROVE + CI 绿| H[Squash 合并 main<br/>删除分支]
    H --> I[QA 验证 / 集成回归]
    I -->|FAIL| D
    I -->|PASS| J[发布检查清单<br/>tag + CHANGELOG + 冒烟]
    J --> K[复盘: DORA 四指标<br/>+ 三问]
```

---

## 3. 任务准入（Definition of Ready）

**[必须]** 开工前任务卡须包含以下字段（对应 `.agent/templates/task-card.md` 与 `docs/03-architecture/task-breakdown.md`）：

| 字段 | 要求 |
|---|---|
| 任务 ID | `T-xxx`，与 `docs/task-board.md` 一致 |
| 目标 | 一句话、可验证（例：“承接者可上传 ≤5 个附件并随交付一次性绑定”） |
| 关联需求 | FR-xx / US-xx / AC-xx（至少一个 AC，否则无法判定完成） |
| 契约与设计引用 | 涉及的端点编号（`api-contract.md` §5/§6）、领域模型章节、ADR |
| 依赖 | 前置任务 ID；未 `done` 不得开工（`workflow.md` G4 并行规则） |
| 允许写入 | 仅该角色所有权路径；不得跨角色改文件 |
| 验收标准 | 3–6 条可检查条目（测试命令、行为断言） |
| 验证命令 | 本地可执行命令（如 `mvn -q -pl backend -Dtest=DeliveryRoundTest test`） |
| 变更包 | 开工前在 `fenzhi/changes/` 创建 `T-XXX-<slug>.md`（模板 `.agent/templates/change-package.md`，规则见 §3.1）；无变更包不得开始生成代码 |
| 规模 | 单卡工作量 ≤ 2 天；超过则拆卡或标 L 并在 `workflow.md` 迭代中拆片 `S6` |

**[必须]** 规模超过“一个 PR 可审查”范围（§7.1）的大卡，先拆成可独立合并的小切片；**禁止“大爆炸式”一次性提交** `S3`/`S4`。

### 3.1 变更包（Change Package）— 代码生成前的强制前置、批准闸门与逐项勾选

3.1.1 **[必须] 先建包**：任何**生成或修改代码**（含 SQL 迁移、构建脚本、前端组件）之前，作者必须按 `.agent/templates/change-package.md` 在 `fenzhi/changes/` 创建变更包：`T-XXX-<slug>.md`（同卡多切片用 `T-XXX-NN-<slug>.md`；无任务卡的改动/脚本/流程调整用 `R-xxx-<slug>.md`）。变更包未创建，或「开工前检查」未全部勾选，**禁止开始写代码**；Orchestrator 派发与 Reviewer 评审都应先核对变更包是否存在。

3.1.2 **[必须] 先输出、等批准、再执行（批准闸门，2026-12-30 起）**：生成变更包（并填好变更说明 / 开工前检查 / 文件变更清单 / 实施步骤）之后，**必须先把变更包内容完整输出给用户，然后停止操作**，等待用户的明确答复——例如「执行」「执行 change 包」「批准」或同义确认。**在收到批准之前，不得开始任何生成/修改代码、改文件或执行实施命令**（只读检查除外）；也不得"边等边做"。收到批准后，在变更包的「批准记录」填写批准时间与用户原话，再按变更包步骤逐项实施；若用户提出修改，则先改包、重新输出全文、再次等待批准。用户回复与变更包无关的内容时，视为未批准，继续保持停止。

3.1.3 **[必须] 变更包必含内容**：
- 基本信息（变更 ID、分支、分支记录路径、Owner、关联需求/AC、契约与 ADR 引用、允许写入路径、前置依赖、**批准状态**）；
- 变更说明（背景、可验证目标、做什么、不做什么、风险与回滚）；
- **开工前检查清单**（DoR、冻结基线核对、契约/设计已确认、分支已登记、允许写入路径、规模 ≤ 400 行、**已输出并获用户批准（原话/时间）**）；
- **文件变更清单**（新增/修改/删除，逐文件写用途与所属模块/层）；
- **分步实施清单**（每一步可独立验证，写清产物与验证命令/判定标准）；
- 验证汇总、交付收尾清单（分支记录、Handoff、PR、回滚方式）、变更过程记录。

3.1.4 **[必须] 边做边勾、留证据**：每完成一个步骤，**立即**把该步骤的 `[ ]` 改为 `[x]`，并写入证据（执行的命令与结果/退出码、测试类名、产物路径）。**禁止**全部做完后一次性补勾；未完成步骤保持 `[ ]`，不得提前勾选；范围或步骤变化时，**先更新变更包**（修改实施清单并在 §7 变更过程记录写明原因），再继续实施；若变化超出已批准范围，需重新输出变更包并再次取得批准。

3.1.5 **[必须] 与交付物联动**：PR 描述与 Handoff 必须引用变更包路径并注明用户批准信息（时间与原话）；进入 `in_review` 前，变更包的「实施步骤」「验证汇总」「收尾清单」必须全部勾完；`.agent/checklists/done-gate.md` 将其作为 `done` 的必备项——变更包未获批、未勾完或缺少验证证据，不得标 `in_review` / `done`。

3.1.6 **[允许的简化]**：C 级轻微改动（错别字、注释、格式，不含任何代码逻辑或结构变动）可不建变更包，但 PR 描述须写明"无代码变更，无需变更包"；涉及代码的新增（XZ）、修复（XF）、重构（CG）、配置/流水线（XG）、测试（CS）与数据库迁移**一律不得简化**。若用户对某次改动提出"先输出再确认"的要求，无论大小一律遵守。

3.1.7 **与其它记录的分工**（不得互相替代）：任务卡写"做什么/验收标准"；**变更包写"这次怎么改、改哪些文件、分几步、做到哪了、用户是否已批准"**；分支记录 `fenzhi/<前缀>/<分支名>.md` 写"分支目的/问题/验收状态"；Handoff 写"交接内容与证据"。索引见 `fenzhi/changes/README.md`。

---

## 4. 设计阶段与 ADR

4.0 **[必须] 架构基线冻结（ADR-0011 / ADR-0012，2026-12-30 起）**：`ARCHITECTURE.md` v2.0（微服务基线，经 ADR-0012 修订并重新冻结）为唯一架构基线（连同 `context-map.md`、`domain-model.md`、`ADR-0001…0011`、`contracts/api-contract.md`）。公开资料中的 DDD 写法存在流派差异（按 BC 分包 / 按聚合分包、四层 vs Controller-Service-Repository、JPA vs 纯 POJO + MyBatis-Plus、端口位置、CQRS/事件溯源/Redis/MQ 等），**一律以当前基线为准，不得因检索到不同做法而修改架构**。仅当用户明确提出"重构代码"任务时，使用 `CG` 分支并按 §12.6 **A 级变更**（新 ADR + 用户确认 + 同步文档）修改 §1/§2/§4/§10 等冻结内容（§0、ADR-0012 与 ADR-0011 冻结机制）；其余分支（`XZ`/`XF`/`XG`/`CS`/`YH`/`WD`）不得改动冻结内容，`WD` 仅限勘误。实现期有分歧：按基线实现并记 `R-xxx`/Handoff 交用户裁决，不得先改后补。

4.1 **[必须]** 以下任一情形必须写 ADR（放 `docs/03-architecture/ADR/`，编号递增，模板 `.agent/templates/adr.md`）并评审：
- 引入或替换依赖/框架/中间件（含测试、构建、CI 工具）；
- 新增跨 BC 同步调用或改变事务/一致性方案（涉及 `ADR-0006` 例外清单）；
- 改变持久化方案、索引策略或数据迁移方式；
- 新增/修改公开端点且影响认证、授权、幂等或附件访问边界；
- 偏离既有规范或本文件某条 `[必须]` 规则（作为例外记录）。

4.2 **[必须]** 契约先行：任何影响请求/响应/错误码/枚举/权限字段的改动，先改 `docs/03-architecture/contracts/api-contract.md` 并写变更记录，再改实现；**[禁止]** 先写代码再倒推契约 `S6`（“接口约定在编码前完成，否则联调期集体阻塞”）。

4.3 **[必须]** 不兼容变更（字段删除、语义改变、错误码改名、状态枚举增删）需：`BREAKING CHANGE` 说明 + 影响评估（前端/后端/QA/迁移）+ 用户或 Architect 确认；同步更新契约版本、DTO、`ui-spec.md`（如影响界面）、测试与 `CHANGELOG.md`（发布时）。

4.4 **[应当]** 表结构变更以 `domain-model.md` §8 与 DBA 产出的 `schema.md` 为准；破坏性 DDL 采用“扩展—迁移—收缩”两阶段，不与应用改动同版本强耦合，保证旧镜像可在回滚时运行。

---

## 5. 分支与版本控制

5.1 **[必须]** 采用 **GitHub Flow 简化模型** `S1`/`S2`：`main` 始终可发布，所有改动经短生命周期分支 + PR 合并；`main` 不设 `develop` 平行主干，不采用 Git Flow 的多条长期分支 `S3`。发布从 `main` 打 tag（§12）。

5.2 **[必须]** 分支命名（2026-12-30 起）：`<拼音前缀>-<序号>`，全部大写，如 `XZ-1`（新增第 1 次）、`XF-2`（修复第 2 次）、`WD-1`（文档第 1 次）。前缀与提交 type 一一对应：`XZ` 新增(feat)、`XF` 修复(fix)、`CG` 重构(refactor)、`WD` 文档(docs)、`XG` 修改(ci/chore)、`CS` 测试(test)、`YH` 优化(perf)、`GJ` 构建(build)、`CI` 流水线(ci)、`GS` 格式(style)、`ZX` 杂项(chore)、`GH` 回滚(revert)。序号按前缀独立从 1 递增、永不复用；**CI `review` 任务强制校验 PR 来源分支名**。完整规则、编号水位、分支登记与问题记录见 **`docs/分支命名.md`**（唯一事实源）。

5.2.1 **[必须]** 每次开分支时，先在 `docs/分支命名.md` §4 登记一行（状态 `进行中`）并更新 §3 编号水位；同时按 2026-12-30 新规在 `fenzhi/<前缀>/<分支名>.md` 建立分支过程记录，该分支的过程与产出内容统一放在 `fenzhi/` 下（如 `fenzhi/ui-prototype/`），不再放仓库根目录；若 `fenzhi/` 下尚无对应需求 / 分支类型的前缀目录，直接自行新建对应目录与记录文件即可（详见 `docs/分支命名.md` §1.7 与 `fenzhi/README.md`）；分支上遇到的每个问题解决后，回填 §5「问题与解决记录」并把 §4 状态改为 `已解决（PR #n）`；放弃的分支改 `已放弃`、编号保留。分支不再携带任务号，任务可追溯性由 PR 描述中的 `T-xxx` 与 `docs/分支命名.md` §4「关联任务卡」列保证。

5.2.2 **[必须]** 用户验收闸门（2026-12-30 起）：分支上的改动在**用户明确确认「本次任务分支结束 / 验收通过」之前，只保留在本地工作区与本地分支，不执行 `git commit`、不 `git push`、不开 PR、不触发 CI**（推送即触发 CI，故一并禁止）。用户确认后再按 §5.2.1 登记回填、§6 提交、§7 开 PR 走门禁；§5.2.1 的分支登记行与 §5 问题记录可先写在本地，随首次提交一并推送。用户明确要求“不用提交”时，即使改动已完成也不得自行提交。

5.3 **[必须]** 分支生命周期：目标 ≤ 2–3 天 `S2`/`S3`；超过 3 天未合并应拆小或每日 rebase；一个分支只做一件事，**[禁止]** 把格式化/重构与功能混在同一分支 `S4`（“把格式化作为单独 CL 先提交”）。

5.4 **[必须]** 同步与历史：从最新 `main` 切出；每日 `git fetch origin && git rebase origin/main`；**[禁止]** 向 `main` 直接 push（有托管平台则开启分支保护，见 §10.3）；**[禁止]** 对共享分支 `git push --force`（仅自己的未合并分支可 `--force-with-lease`）；禁止重写 `main` 历史 `S1`。

5.5 **[必须]** 合并策略：**Squash Merge**，PR 标题即最终提交标题（Conventional Commits，§6），合并后删除分支 `S1`/`S3`。合并前本地分支已与 `main` 同步且 CI 绿。

5.6 **[必须]** 禁止入库：`target/`、`node_modules/`、`dist/`、`build/`、`.env`、`*.log`、上传文件/附件目录、IDE 私有配置、大二进制与密钥文件；G4 初始化仓库时先提交 `.gitignore` 并验证 `git status` 干净。演示配置只写 `.env.example`。

---

## 6. 提交规范（Conventional Commits 1.0.0）

6.1 **[必须]** 格式 `S7`：

```text
<type>(<scope>): <subject>

<body: 为什么改 + 改了什么，可多段>

<footer: Refs / BREAKING CHANGE>
```

| 项 | 规则 |
|---|---|
| `type` | 必填，取 `feat`（新功能）/ `fix`（缺陷修复）/ `docs`（文档）/ `style`（仅格式）/ `refactor`（重构不改行为）/ `perf`（性能）/ `test`（测试）/ `build`（构建或依赖）/ `ci`（CI 配置）/ `chore`（杂项）/ `revert`（回滚）；`feat`/`fix` 分别对应 SemVer 的 MINOR/PATCH `S7`/`S10` |
| `scope` | 可选；用模块或限界上下文名：`iam` `bounty` `delivery` `dispute` `ledger` `reputation` `notice` `reporting` `shared` `frontend` `docs` `ci` `deps` `db` |
| `subject` | 英文半角冒号 + 一个空格；中文祈使短句，≤ 50 字符，句末不加句号 `S7` |
| `body` | 空行后书写；说明动机、方案、影响面；一次提交只做一件事 |
| `footer` | `Refs: T-114`；破坏性变更必须写 `BREAKING CHANGE: <影响与迁移方式>`，或用 `feat(api)!:` 标记 `S7` |
| 禁止 | “update”“修改一下”“fix bug”等无信息标题；中文冒号 `：`；type 与内容不符（如源码改动用了 `docs`）；把密钥/生成产物/无关改动一起提交 |

6.2 正反例：

```text
feat(delivery): 交付提交支持 0–5 个附件一次性绑定

- 新增 STAGED 附件绑定逻辑与 5 个上限校验
- 附件失效时整单失败并返回 ATTACHMENT_NOT_FOUND

Refs: T-114
```

```text
fix(ledger): 修复仲裁 0% 比例下承接者扣分未生效

BREAKING CHANGE: 无（仅行为修正）
Refs: T-118
```

反例：`update`、`feat：新增功能`、`fix: 修改了一些问题`（无信息）、`docs: 顺便改了后端代码`（type 不符）。

6.3 **[必须]** 提交前至少通过受影响模块的编译与相关单测（本地失败不得提交到远端）；提交粒度按逻辑单元，不按“下班前全部推一次” `S1`。

---

## 7. Pull Request 与代码评审

### 7.1 PR 规则

- **[必须]** 一个 PR 对应一张任务卡（或卡内一个可独立验收的切片）；PR 描述必须关联 `T-xxx` 与 `FR/US`。
- **[必须]** 规模：有效 diff ≤ 400 行（不含迁移脚本、生成代码、锁文件、测试夹具）`S6`/`S3`；超过则拆。拆不动时在描述说明原因并优先拆出重构类前置 PR。
- **[应当]** 尽早开 Draft PR 获取反馈；推送即触发 CI `S1`/`S3`。**开 PR 前必须已取得 §5.2.2 的用户验收确认**（未确认前只保留本地改动）。
- **[必须]** UI 变更附变更前后截图或要点说明；数据库迁移附回滚说明与迁移验证结果；接口变更附契约变更链接。
- **[必须]** PR 描述必须包含真实执行过的验证命令与结果；未执行的项写“未执行 + 原因”，**[禁止]** 虚报测试或评审结果。

### 7.2 PR 模板（G4 落 `.github/pull_request_template.md`，本轮不生成文件）

```markdown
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

## 验证
- 命令：`mvn -q verify` → 结果：通过（xx tests）
- 命令：`npm run lint && npm run format:check && npm run test:unit -- --run && npm run build` → 结果：通过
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
```

### 7.3 评审规则

- **[必须]** 作者不得自审通过；至少 1 名 Reviewer 给出 `APPROVE`；后端改动由 Reviewer 按 `.agent/checklists/ddd-backend-review.md` 核对分层与 DDD 规则。
- **[必须]** 评审关注顺序（Google 八项）`S4`：**设计 → 功能/正确性 → 复杂度（能否更简单、是否过度设计）→ 测试（正确且设计良好）→ 命名 → 注释（解释 why 而非 what）→ 风格（以风格指南为准）→ 文档**；另加本项目专项：权限与越权（404/403）、事务边界、幂等键、并发、错误码、日志脱敏、附件安全（§8.1、§8.2、§8.3 与 §8.4）。
- **[必须]** 评审时效：**首轮响应 ≤ 1 个工作日**（AI 角色下一轮内完成）；作者收到意见后及时回复或推送修订，PR 更新后重新评审受影响部分。
- **[应当]** 评论分级并在开头标注：`[Blocker]`（必须改，否则不合并）、`[Major]`（应改，需说明或修复）、`[Minor]`（建议改）、`Nit:`（可忽略的润色，Google 用 `Nit:` 标记非必需意见 `S4`）。评论须给出依据与可执行建议，不写“感觉不好”。
- **[必须]** 评审标准：以技术事实与项目文档为准，不以个人喜好为准；只要变更**确实提升代码健康度**即应倾向于批准，不要求完美 `S4`/`S5`；**[禁止]** 以“LGTM”式走过场批准，也 **[禁止]** 因风格偏好阻塞功能合入。
- **[必须]** 分歧处理 `S4`：先按文档依据在 PR 内讨论 → 仍不一致升级 Architect 或用户裁决并记录结论；**[禁止]** 让 PR 长期悬置无人裁决。
- **[必须]** 合并条件：CI 全绿 + ≥ 1 `APPROVE` + 无未关闭 `[Blocker]` + PR 与最终 diff 一致 + 文档/CHANGELOG 已按 §12 更新。
- **[必须]** 打回计入 `bounce +1`（`.agent/workflow.md` G4）；同一任务累计 `bounce ≥ 3` 立即升级用户，不继续循环。

---

## 8. 编码规范

### 8.1 通用底线（前后端共同）

- **[必须]** 命名自解释；不缩写到歧义；不用 `a`/`b`/`tmp`/`data1` 之类变量名（测试夹具除外且需语义化）`S6`/`S8`。
- **[必须]** 不吞异常：捕获后要么处理、要么带上下文重新抛出，禁止空 `catch {}` `S8`。
- **[必须]** 不留注释掉的大段代码与调试输出（`System.out`、`console.log`）；`TODO`/`FIXME` 必须带任务号 `TODO(T-114): ...` `S6`。
- **[必须]** 不硬编码密钥、口令、令牌、私有地址、演示账号口令（`admin/mowen` 只允许出现在种子数据脚本与文档，不得写入业务代码与测试外的配置）；环境值走配置或 `.env`（`.env` 不入库）`S8`/`S12`。
- **[必须]** 日志与错误响应不泄露敏感信息：密码、JWT、邮箱/手机脱敏、内部堆栈不透传给前端 `S8`。
- **[必须]** 改动范围与 PR 声明一致；顺手重构须单独 PR 或先在描述中声明；不夹带无关格式化 `S4`。
- **[应当]** 遵循 DRY/KISS/YAGNI：解决当前问题，不为臆测的未来需求过度设计 `S4`/`S8`。

### 8.2 后端（Java 21 + Spring Boot 4.2 + MyBatis-Plus，DDD 分层）

| 主题 | 规则 | 依据 |
|---|---|---|
| 分层与依赖 | `domain` 为纯 POJO：不得出现 Spring/MyBatis/Jackson/Jakarta 注解与导入；`application` 只依赖 `domain` 的仓储接口与 `api`/`port`；`interfaces` 只做协议适配；`infrastructure` 放 PO/Mapper/Converter/ACL/Feign/MQ；ArchUnit R1–R10 作为构建期门禁（`ARCHITECTURE.md` §4）。**[必须]** 需要依赖但会与 R1–R7 冲突时（成环、领域需技术能力），按 R8 用接口做依赖反转：消费方 `application.port` 定义接口、提供方 `infrastructure.acl`/`storage` 实现，并在 `context-map.md` §5 登记，不得直接引用或放宽规则（`ARCHITECTURE.md` §4.1） | `ARCHITECTURE.md` §4/§4.1、`context-map.md` §5、`S8` 工程结构 |
| BC 隔离 | 跨 BC 只能调用对方 `api` 端口或接收 Outbox 事件，**[必须]** 禁止 import 其他 BC 的 `infrastructure`/`domain` 内部类与 Mapper；`shared` 不放业务规则 | `context-map.md` §6、`ADR-0001` |
| 服务边界与跨服务调用 | 微服务（ADR-0012）：服务间只能经 `/internal/**` 内部接口（Feign，放 `infrastructure.client`，配超时 + Sentinel 降级）或 RabbitMQ 事件；**[必须]** 禁止跨服务访问他人数据库/跨库 SQL、禁止依赖其他服务模块的类；`/internal/**` 网关不路由且须校验 `X-Internal-Token`；跨服务一致性走 Outbox + 幂等 + 补偿，不引入 Seata/XA（`ARCHITECTURE.md` §4 R9/R10、§5） | `ARCHITECTURE.md` §4/§5、`ADR-0012` |
| 缓存与消息 | Redis 只做缓存/锁/幂等/计数，**[必须]** 不得存余额、状态等事实数据；Key 规范 `bh:<svc>:<domain>:<key>`、必须设 TTL；缓存写后失效；RabbitMQ 消费必须幂等（`processed_events` + 业务幂等键），交换机/队列/DLX 统一命名；限流/熔断/降级规则持久化 Nacos | `ARCHITECTURE.md` §5.2/§5.3/§5.5、`ADR-0012` |
| 命名 | 类 `UpperCamelCase`；方法/变量 `lowerCamelCase`；常量 `UPPER_SNAKE_CASE`；包名全小写；测试类以被测类名开头、`Test` 结尾；POJO 布尔字段不加 `is` 前缀 | `S8` 命名风格 |
| 异常与错误码 | 业务失败抛项目自定义业务异常（携带契约 §3 的 `errorCode`、`message`、可选 `fieldErrors`），由 `shared` 的全局处理器统一输出 `{code, message, fieldErrors?, traceId}`；**[必须]** 错误码不得在实现中自造或改名；内部异常不得原样暴露 | `api-contract.md` §1/§3、`S8` 异常日志 |
| 日志 | 使用 SLF4J 占位符 `{}`，禁止字符串拼接日志；异常日志同时含上下文与堆栈；级别使用恰当（`error` 仅系统级错误）；`traceId` 入日志 MDC | `S8` 日志规约 |
| 时间与数值 | 注入 `java.time.Clock`，**[必须]** 禁止业务代码直接 `Instant.now()`/`LocalDateTime.now()`/`System.currentTimeMillis()`；存储 UTC、输出 `+08:00`；积分与比例用整型，禁止 `float`/`double`，分账用 `floorDiv` | `ADR-0009`/`ADR-0010`、`S8` 日期时间 |
| 事务 | `@Transactional` 只在 `application` 服务；边界与 `ADR-0006` 例外清单一致；事务内不做远程/文件 IO（附件上传在事务外完成，提交时只做绑定与状态变更）；同类自调用不生效需注意代理边界 | `ADR-0006` |
| 并发与幂等 | 状态迁移用 CAS 条件更新；账户用 `version` 乐观锁且重试 ≤ 3 次；写操作必须落幂等键（见 `domain-model.md` §7.2）；唯一约束作为最后防线 | `ADR-0007` |
| 持久化 | MyBatis-Plus 只出现在 `infrastructure`；SQL 参数一律 `#{}`，**[必须]** 禁止 `${}` 拼接用户输入；不 `SELECT *` 映射业务 DTO；索引与查询必须命中 `schema.md` 约定，新增查询条件需评估索引 | `S8` MySQL 规约、`domain-model.md` §8 |
| API/DTO | 路径、请求/响应字段、状态码、错误码严格按契约；接口层 DTO 不得复用 PO 或领域对象；统一返回包装由 `shared` 提供；分页参数默认 10、最大 50 | `api-contract.md` §1/§6 |
| 配置 | 配置键统一 `app.*`（`app.clock.override-now`、`app.demo.clock-override-enabled`、`app.upload.*` 等）；`app.demo.*` 默认关闭；管理端点仅 `ADMIN` 且受配置开关约束 | `ARCHITECTURE.md` §11、`ADR-0009` |
| 依赖 | 版本由父 POM/BOM 统一管理；**[必须]** 禁止 `LATEST`/`RELEASE`/动态版本；新增依赖需 ADR（§4.1）并评估许可证与漏洞 | `S3`、`S12` |

### 8.3 前端（Vue 3 + JavaScript（不使用 TypeScript）+ Vite + Element Plus + Pinia）

| 主题 | 规则 | 依据 |
|---|---|---|
| 组件写法 | **`<script>` 部分一律使用 `<script setup>` 语法糖**（纯 JavaScript，不写 `lang="ts"`；不写 `export default { setup() {} }`、不用选项式 API）；组件名始终多个单词 PascalCase（根组件 `App` 除外）；SFC 文件名统一 PascalCase；每个组件单独文件 | `S9` 优先级 A/B |
| 语言与数据结构 | 前端使用 **Vue 3 + JavaScript（ES2022+），不使用 TypeScript**：源文件为 `.js`/`.vue`，**`<script>` 部分一律使用 `<script setup>` 语法糖**（不写 `lang="ts"`，不写 `export default`/`setup()` 选项式组件），不引入 `vue-tsc`、不设 `type-check` 脚本；**[必须]** 禁止在 `.js`/`.vue` 中出现 TS 类型语法（`: string`、`interface`、`as`、`@ts-ignore` 等）；props/emits 用 JS 默认值或 JSDoc 注释说明结构；接口数据结构以 `api-contract.md` 为准，可在 `api/` 用 JSDoc 注释辅助阅读 | `ARCHITECTURE.md` §10、`api-contract.md` |
| 模板 | `v-for` 必须带 `key`；不在同一元素混用 `v-if` 与 `v-for`；组件标签在 SFC 中用 PascalCase；样式加 `scoped` 或用 BEM 类前缀 | `S9` 优先级 A/B |
| 目录与调用 | 按 `ARCHITECTURE.md` §10：`api/` 统一封装请求，组件/页面不直接调 axios；`stores/` 仅放跨页会话/用户/未读数；`utils/` 放纯函数；`mocks/` 只用于接口未就绪时 | `ARCHITECTURE.md` §10 |
| 权限与路由 | 按钮/入口按服务端 `viewer.*` 字段渲染，**[必须]** 前端不自行推导权限；401 清空登录态并跳登录；403 → `/403`；`*_NOT_FOUND`/`DELIVERY_NOT_FOUND` → 404 视图且不区分不存在与无权；`meta.requiresAuth`/`roles` 守卫与 `page-flow.md` §3 一致 | `page-flow.md` §3、`api-contract.md` §4 |
| 下载 | 统一 `utils/download.js`（fetch Blob + 解析 `Content-Disposition` 文件名 + `URL.revokeObjectURL`）；**[必须]** 禁止 `<a href="/api/...">` 裸链下载 | `ARCHITECTURE.md` §10、`ui-spec.md` §1 |
| 样式 | 仅引用 `--bh-*` 令牌（`design-tokens.md`），**[必须]** 禁止在 `tokens.css` 之外硬编码颜色；状态必须“图标 + 文字 + 语义色”，不得只靠颜色 | `design-tokens.md` §5 |
| 表单与错误 | 校验规则与文案按 `ui-spec.md` 各页“字段与校验”；失焦 + 提交双校验；错误显示在字段下，`fieldErrors` 映射到字段；提交按钮 loading 防重复 | `ui-spec.md` §1、`S19` |
| 时间与数值 | 统一格式化 `YYYY-MM-DD HH:mm`（东八区）、积分整数、空值 `—`；不散落 `toLocaleString` 等临时写法 | `ui-spec.md` §1 |
| 会话与轮询 | `localStorage` 只存 `bh_token` 与用户摘要；未读数 30s 轮询并在组件卸载时清理定时器；不在 `store` 外存放令牌副本 | `ARCHITECTURE.md` §10 |
| 枚举与文案 | 状态枚举与中文文案映射集中在一处（按 `design-tokens.md` §1.3 与 `api-contract.md` §2），禁止各页面各写一套 | `api-contract.md` §2、`design-tokens.md` §1.3 |

### 8.4 数据库迁移（与 G3/DBA 衔接）

- **[必须]** 迁移文件命名 `V{序号}__{描述}.sql`（Flyway），已合并/已发布的脚本禁止修改，只能新增。
- **[必须]** 所有结构变更附回滚说明；破坏性变更（删列/改类型/收缩约束）必须两阶段并保证回滚镜像可运行（§4.4）。
- **[必须]** 不写存储过程/触发器承载业务逻辑 `workflow.md` G3；种子数据（含 `admin/mowen` 的 BCrypt 值）可重复执行（幂等）。

---

## 9. 测试规范

### 9.1 分层与占比目标（测试金字塔 `S13`）

| 层级 | 工具（本项目） | 数量占比目标 | 运行时机 | 关注点 |
|---|---|---|---|---|
| 单元测试 | JUnit（Boot 4.2 BOM 版本）+ AssertJ + Mockito（后端 domain/application）；Vitest（前端 utils/composables/stores/组件） | 60–75% | 每次提交 / PR | 业务规则、不变量、边界、状态机非法迁移；毫秒级、无网络无数据库 |
| 集成测试 | Spring Boot Test + 真实 MySQL 8.4 LTS（Testcontainers 或 Compose 临时库）+ Flyway；前端组件 + MSW/`mocks` | 20–30% | 每个 PR | 仓储实现、事务边界、迁移、API 契约（状态码/错误码/鉴权）、Mapper SQL |
| 端到端 | Playwright（仅核心用户旅程，≤ 10 条） | 5–10% | 合并到 main 后 / 发布前 / 每日 | 注册→发布→申请→选定→交付上传→验收；争议提起→接单→只读下载→裁决 |

> 说明：70/20/10 只是 Google 测试博客提出的“初步猜测”，不是硬性配比；原则是“能下沉就下沉”，避免倒金字塔（大量缓慢脆弱的 E2E）`S13`。

### 9.2 单元测试规则

- **[必须]** 遵守 AIR：自动化、独立（不依赖执行顺序、不互相调用）、可重复（不受外部环境影响）`S8`。
- **[必须]** 覆盖 BCDE：边界值、正确输入预期、按设计文档、错误输入/异常流程 `S8`。
- **[应当]** AAA 结构（Arrange–Act–Assert）；一个测试只验证一个行为；测试名描述业务行为（如 `reject_should_be_final_when_revision_limit_exhausted`）。
- **[必须]** `domain` 测试不启 Spring 容器；`application` 测试 mock 仓储/端口；不 mock 被测对象自身。
- **[必须]** 时间相关测试使用 `Clock.fixed(...)` 注入，不依赖真实当前时间；随机/并发测试固定种子或使用可控屏障，不做不确定断言。

### 9.3 必测清单（BountyHub 专项，对应 `domain-model.md` §7 与契约）

- **状态机**：`Bounty`、`DeliveryRound`、`DeliveryAttachment`、`Dispute`、`Application` 的每一条非法迁移都必须被拒绝并返回契约错误码。
- **不变量**：终态悬赏冻结为 0；余额/冻结不为负；`STAGED` ≤ 10；单轮附件 ≤ 5、合计 ≤ 50MB、单文件 ≤ 20MB；送审轮次 ≤ `maxRevisions + 1`；陈述每方 ≤ 3 条；确认结算/裁决幂等。
- **幂等与并发**：同幂等键重复调用只生效一次；两笔并发发布/冻结仅一笔成功；CAS 状态迁移在并发下仅一个成功；乐观锁重试上限 3 次后失败语义。
- **权限矩阵**：游客 / 其他登录用户 / 发布者 / 承接者 / 未接单仲裁员 / 接单仲裁员 / ADMIN 对交付、附件下载、争议详情、管理端点的 200/403/404 断言；重点：非双方与失效后仲裁员下载返回 404、ADMIN 永不可下载附件、争议详情不泄露交付内容。
- **附件**：白名单/魔数（伪装扩展名被拒）、空文件、超限、非法文件名、过期 `STAGED` 清理、引用失效附件整单失败 `ATTACHMENT_NOT_FOUND`。
- **账本与事件**：`Σ(available + frozen)` 守恒；Outbox 至少一次投递、幂等消费、连续 10 次失败转 `FAILED`、管理员重派可恢复。
- **前端**：表单校验边界与文案、错误码→提示映射、`viewer` 驱动按钮/入口显隐、401/403/404 分支、Blob 下载、状态标签映射、未读数轮询清理。

### 9.4 覆盖率与测试数据

- **[应当]** 覆盖率目标：`domain` + `application` 行覆盖率 ≥ 80%，全项目 ≥ 70%（接近 `S8` “语句覆盖 70%、核心模块 100%”的折中）；PR 附覆盖率摘要；不为凑数写无断言测试，不达标的 PR 需说明原因。
- **[必须]** 测试数据自建自清理（事务回滚或 `@Sql` 清理）；不依赖生产/演示库数据；集成测试不共享状态。
- **[必须]** 缺陷回归：修复缺陷先补一条能复现失败的测试（红），再修到绿 `S6`；缺陷关闭时同步检查/补充用例 `S17`。

---

## 10. CI 质量门禁

### 10.1 门禁表（`S12` 的分栈检查在本项目的落地）

| 次序 | 后端（Maven 3.10，Java 21） | 前端（npm，Node 24 LTS） | 何时运行 | 失败处理 |
|---|---|---|---|---|
| 1 | 编译 + 静态检查：`mvn -q -DskipTests compile`（Checkstyle/Spotless 规则随骨架确定） | `npm run lint`、`npm run format:check`（ESLint + Prettier；**前端为 JavaScript，不设类型检查步骤**） | 每次 push / PR | 修复后重推 |
| 2 | 测试：`mvn -q verify`（单测 + 集成 + ArchUnit R1–R10） | `npm run test:unit -- --run` | 同上 | 同上 |
| 3 | 构建：`mvn -q -DskipTests package` | `npm run build` | 同上 | 同上 |
| 4 | 依赖漏洞提示（[建议]，非阻断）：`mvn org.owasp:dependency-check-maven:check` 或 `mvn dependency:tree` 人工审阅 | `npm audit --audit-level=high`（[建议]，非阻断） | 同上 / 每周 | 记录并排期升级，高危阻断由用户裁决 |

> 具体脚本名以 G4 骨架实际 `pom.xml` / `package.json` 为准；允许使用 wrapper（`mvnw`、`npm ci`），CI 必须用锁文件安装（`npm ci`，不修改 `package-lock.json`）`S12`。

### 10.2 本地与 CI 对齐

- **[必须]** PR 前在本地执行与 CI 等价的命令并在 PR 描述贴结果；**禁止**以“只在我机器上能跑”为理由合并 `S12`（本地命令与流水线对齐）。
- **[应当]** 推送前做一次 `git diff --cached --check`（空白错误）与 `git status` 核对文件清单。

### 10.3 流水线与分支保护规则

- **[必须]** 有托管平台时：`main` 开启分支保护——禁止直接 push、要求 PR、要求 required status checks（至少包含后端测试 + 前端 lint/类型/测试/构建）、要求 ≥ 1 个 approve、合并后自动删除分支 `S1`/`S12`。
- **[必须]** required check 只勾选**一个聚合 job**（如 `ci-required`，依赖各子 job 且对 `failure`/`cancelled` 失败；被跳过的 job 在平台规则下可能按成功/中性处理，单独勾选有被静默放过风险）`S12`。
- **[必须]** GitHub Actions 安全 `S12`：所有 `uses:` 固定到完整 commit SHA（至少固定大版本并定期更新）；顶层 `permissions: contents: read`，按需在 job 提升；不在 `pull_request_target` 中检出/执行不可信代码；Secrets 不入库、不回显；缓存 key 以锁文件哈希为输入且区分 PR/发布前缀。
- **[必须]** 主干红（main 构建或测试失败）优先级最高：立即修复或 revert 该提交；**[禁止]** 在红主干上继续合并新功能；**[禁止]** 删除/禁用测试、加 `@Disabled`、`--no-verify`、`continue-on-error` 等方式绕过门禁（紧急事项按 §12.5 登记并由用户批准）。
- **[应当]** 并发推送时取消旧运行（`concurrency` 组），节约额度 `S12`。

### 10.4 已落地流水线（2026-12-30 优化，`.github/workflows/ci.yml`）

**流水线阶段**：`review` / `docs` 与 `changes` 并行 → `deps` 依赖缓存判断 → `static` 静态检查 + `unit` 单元测试 6 分片并行 → `unit_report` 合并 6 份单元测试报告 → `e2e` 端到端测试 → `ci-required` 聚合门禁。**单测（含 6 分片与合并）全部通过后才执行 E2E**。

| Job | 检查内容 | 本地等价命令 |
|---|---|---|
| `review` | PR 标题与每个提交的 Conventional Commits 格式（§6）；PR 描述含 `T-xxx`；有效 diff ≤ 400 行（超出需 `size:exception` 标签并在描述说明）；`git diff --check`；PR 来源分支前缀含 `XG`（修改） | `node scripts/ci/review.mjs`（读取 `GITHUB_EVENT_NAME`/`GITHUB_EVENT_PATH`） |
| `docs` | markdownlint-cli2（`.markdownlint-cli2.jsonc`）；代码围栏成对且 mermaid 非空；冲突标记；禁止入库路径；单文件 > 2 MB；密钥特征 | `npx --yes markdownlint-cli2@0.25.0`；`node scripts/ci/check-docs.mjs` |
| `changes` | 探测 `backend/pom.xml` / `frontend/package.json` / E2E 工程；计算后端（全部 `pom.xml`）、前端（`package.json` + 锁文件）、E2E 的依赖哈希；PR 相对 base 计算新增/修改的单元测试文件（增量测试清单）；判断是否需要 E2E | `node scripts/ci/plan-ci.mjs`（环境变量 `EVENT_NAME`、`BASE_SHA`） |
| `deps` | **依赖变化判断与缓存**：以依赖文件精确哈希作为缓存 key（`actions/cache/restore` 不设回退前缀）。命中=依赖未变化，直接恢复 `~/.m2/repository` / `frontend/node_modules` / `tests/e2e/node_modules` 并跳过下载；未命中=依赖新增或变化（或首次运行），重新下载全部依赖（`mvn dependency:go-offline` / `npm ci`）后保存新缓存 | 手工删除对应缓存目录后重新执行 `mvn dependency:go-offline` 或 `npm ci`；本地 CI 用 `act`（可选） |
| `static` | 后端 `mvn -B -ntp -DskipTests compile`；前端 `lint` / `format:check` / `build`（缺失脚本跳过；前端为 JavaScript 不跑 `type-check`）；工程不存在自动跳过 | `cd backend && mvn -B -DskipTests compile`；`cd frontend && npm run lint …` |
| `unit`（matrix 6 分片） | **单元测试 = 基线回归 + 增量测试**：当前所有单元测试文件与 base 对比，未改动的原有测试=基线回归（保证修改前基础功能无影响），本分支新增/修改的测试=增量测试；两者合并后按 6 分片并行：后端按测试类大小贪心均衡分到 6 组并以 `mvn test -Dtest=<本分片类>` 执行；前端以 `vitest --shard=N/6 --reporter=junit` 执行。每片产出 JUnit XML 并上传 `unit-report-N` | `SHARD_INDEX=N TOTAL_SHARDS=6 BACKEND_PRESENT=true FRONTEND_PRESENT=true INCREMENTAL_TEST_FILES='[...]' REPORT_DIR=reports/unit/shard-N node scripts/ci/run-unit-shard.mjs` |
| `unit_report` | 下载 6 份分片报告，解析全部 JUnit XML 合并为**一份** `merged-unit-report.xml` 与可读摘要 `merged-unit-report.md`（含各分片测试数/失败数/耗时/基线-增量文件数），上传 `unit-report-merged`；存在失败用例时阻断 | `node scripts/ci/merge-unit-reports.mjs --input reports/unit --out-dir reports/merged` |
| `e2e` | 在 `unit_report` 通过后执行；优先 `tests/e2e/`，其次 `frontend/` 或根目录的 Playwright 配置/`test:e2e` 脚本；缓存 `~/.cache/ms-playwright`（按 E2E 依赖哈希，变更时才重装浏览器）；上传 `e2e-report`；无 E2E 工程或仅文档变更时跳过 | `REPORT_DIR=reports/e2e node scripts/ci/run-e2e.mjs` |
| `ci-required` | 聚合门禁：`review`/`docs`/`changes`/`deps`/`static`/`unit`/`unit_report`/`e2e` 任一 `failure`/`cancelled` 即失败，`skipped` 视为通过；**唯一被分支保护要求的检查** | — |

- **增量与基线口径**：PR 相对 base 的 diff 中，测试目录（`backend/src/test/**/*Test(s).java`、`frontend/**/*.(test|spec).(js|jsx|mjs|cjs)`）新增/修改的文件记为增量测试，其余当前测试文件为基线回归；两类互斥且并集=全量测试，都纳入 6 分片执行，既保证旧功能回归，又明确覆盖新功能/修改功能。push 到 `main` 与 `workflow_dispatch` 为全量运行（增量清单清空，全部按基线执行）。测试文件本身与实现同样重要：新功能/修改功能须同步新增或更新对应单元测试，否则增量清单为空。
- **缓存加速**：缓存 key 使用依赖文件内容哈希，不使用 `restore-keys` 回退——依赖一变即缓存未命中并全量重装，符合“依赖未变拉缓存、依赖变化全量重下”的要求；PR 与 `main` 的缓存作用域按 GitHub 规则隔离，首次 `main` 运行会重建一次缓存。
- **报告合并**：分片脚本始终产出占位 XML 以保证 6 份报告齐全；`merge-unit-reports.mjs` 聚合 `testsuites/testsuite` 的 tests/failures/errors/skipped/time，生成单个 JUnit XML 与 Markdown 摘要写入 Step Summary，并作为 artifact `unit-report-merged` 保存 7 天。
- **安全**：顶层 `permissions: contents: read`；`uses:` 全部固定到完整 commit SHA——`actions/checkout` v7.0.1（`3d3c42e`）、`actions/setup-node` v7.2.0（`8fccf151`）、`actions/setup-java` v6.3.0（`d1374f8a`）、`actions/cache/restore|save` v4（`0057852b`）、`actions/upload-artifact` v4（`ea165f8d`）、`actions/download-artifact` v4（`d3f86a10`）；升级时同步修改 SHA 与注释版本号。
- **触发**：`push` 到 `main`、指向 `main` 的 `pull_request`、`workflow_dispatch`；PR 运行时由 `concurrency` 取消旧运行。
- **强制门禁（GitHub Rulesets `protect-main`）**：禁止删除与强推；要求经 PR 合并；要求状态检查 `ci-required` 通过且分支与 `main` 同步（strict）；仅允许 Squash 合并；`required_approving_review_count = 0`（单人维护，加入协作者后改为 1）。
- **计划前提**：免费计划下私有仓库不支持 Rulesets/分支保护，本仓库已设为 **public** 以启用硬门禁；若改回私有需 GitHub Pro。
- **G4 接入约定**：后端为 **Maven 多模块**（聚合 `project/backend/pom.xml`，模块 `bh-common` / `bh-gateway` / `bh-iam` / `bh-bounty` / `bh-trade` / `bh-support`）：单元测试放各模块 `src/test/java`、类名以 `Test`/`Tests` 结尾、由 Surefire 执行；`scripts/ci/run-unit-shard.mjs` 已适配多模块扫描与 `-pl <module>` 执行；**应用代码统一入口为 `project/`（ADR-0013，2026-12-31）：`project/backend|frontend|tests`，`scripts/` 与 `deploy/` 留根目录**；前端 `package.json` 提供 `test:unit`（Vitest）并提交锁文件；E2E 放 `project/tests/e2e`（Playwright 配置 + `test:e2e` 脚本，经网关 `:8080`）或 `project/frontend` 内提供 `test:e2e`；依赖变更必须同步锁文件（`package-lock.json` / `pom.xml`）。

---

## 11. 缺陷管理

### 11.1 分级与处理时限（`S6`/`S17`，按本项目演示/课程场景适配）

| 级别 | 判定口径 | 本项目典型例子 | 处理时限 | 发布门禁 |
|---|---|---|---|---|
| **P0 阻断** | 主流程走不通、数据/金额错误、越权或安全漏洞、白屏/500 | 无法登录/注册；交付提交 500；账本不守恒；非双方可下载附件；仲裁员结案后仍可下载；管理员可下载附件 | 立即；交付前必须 0 遗留 | 必须清零 |
| **P1 严重** | 主流程能走通但结果不稳定或关键分支缺失 | 并发冻结余额为负；驳回后截止时间算错；仲裁员接单后无法只读下载；幂等键重复入账 | 当前迭代内修复并回归 | 必须清零（不允许带病交付） |
| **P2 一般** | 非核心功能异常、可绕过的体验/交互错误 | 筛选无结果空态文案缺失；分页在末页异常；提示 `traceId` 不可复制 | 排入下一迭代或本次发布前修 | 允许遗留，需登记 |
| **P3 轻微** | 文案、样式、标点、建议类 | 间距不统一、提示标点、图标偏差 | 批量处理或延期 | 记录即可 |

> 适配说明：CSDN 文章给出线上 P0 “4 小时内”、P1 “1 个工作日”等时限 `S6`/`S17`；本项目为单机演示/课程场景，取“**P0 立即且交付前清零、P1 当轮修复、P2 排期、P3 可延期**”，与 `.agent/workflow.md` G5 “Blocker/Major 清零”一致。**[必须]** 不得为赶进度擅自降级；降级需用户/QA 负责人书面同意并记录理由。

### 11.2 缺陷单必填字段（G4 落 `docs/05-qa/bug-list.md` 或工单）

`缺陷 ID`、标题（现象一句话）、级别（P0–P3）、发现环境/版本（commit/tag）、前置条件、复现步骤（1-2-3）、预期结果、实际结果（附 `traceId`/截图/日志）、复现率（必现/偶现）、影响范围（FR/US/AC）、关联任务卡、发现人/责任人、状态。

### 11.3 生命周期

`OPEN → IN_PROGRESS → FIXED → VERIFIED → CLOSED`；复测不通过 `REOPEN`；延期 `DEFERRED`（必须在发布检查清单中列明影响与理由，负责人签字/确认）`S17`。**[必须]** 缺陷关闭时补/改用例（§9.4）；**[必须]** 未复现不得直接关单。

### 11.4 发布后/演示现场缺陷

先止血（回滚版本或关闭演示开关/恢复备份）→ 保留日志与 `traceId` → 定位 → 修复走正常 PR + CI + 评审 → 补回归测试 → 复盘（更新 §13 记录）。

---

## 12. 发布、版本与变更管理

### 12.1 版本号（SemVer 2.0.0，`S10`）

- 格式 `vMAJOR.MINOR.PATCH`；tag 带 `v` 前缀，打在 `main` 的发布提交上；**禁止**对已发布版本修改内容后再复用同一版本号（SemVer 规则 3）。
- `MAJOR`：不兼容的 API/契约/数据结构变更；`MINOR`：向下兼容的新功能/标记弃用；`PATCH`：向下兼容的缺陷修复 `S10`。
- 开发期（当前）为 `0.y.z`；**首次可交付版本定为 `v1.0.0`**（对应 G6 交付）；预发布可选 `-rc.N`（候选验收版）；版本号写在后端 `pom.xml`/应用信息与前端 `package.json`，并由发布说明核对一致。

### 12.2 CHANGELOG（Keep a Changelog，`S11`）

- 文件 `CHANGELOG.md` 置顶维护；分组：`Added / Changed / Deprecated / Removed / Fixed / Security`；版本标题 `## [x.y.z] - YYYY-MM-DD`；各条目用用户/调用方可理解的语言，不写内部重构细节；每条尽量关联 `T-xxx`/PR；发布时将 `[Unreleased]` 内容移入新版本段 `S11`。

### 12.3 发布流程（演示/交付环境，无灰度）

1. 发布前检查清单（§12.4）全部勾选；`main` CI 绿；无未关闭 P0/P1。
2. 执行发布 PR（如更新版本号与 CHANGELOG），合并后打 annotated tag：`git tag -a v1.0.0 -m "Release v1.0.0"` 并推送。
3. 构建交付物（G6 场景为 Compose 镜像/一键启动脚本）；如涉及数据库，先备份当前库并确认迁移脚本可前向执行。
4. 部署到目标环境 → 执行核心冒烟（注册/登录 → 发布 → 申请 → 选定 → 0 附件与带附件提交 → 验收；争议接单只读下载 → 裁决后失效；管理员禁用/撤销仲裁员限制）。
5. 更新 README/交付说明与演示账号提示；记录发布结果。

**回滚** `[必须]` 发布说明中预先写明：应用回滚 = 切回上一镜像 tag；数据回滚 = Flyway 前向修复优先，破坏性 DDL 必须分两版（先扩展后收缩）以保证旧镜像可运行；**[禁止]** 同一版本内做不可逆结构变更而无回滚路径。

### 12.4 发布前检查清单（模板）

```markdown
- [ ] 所有 Must 任务 `done`；看板无悬挂的 in_progress
- [ ] CI 全绿；主分支无红
- [ ] 无未关闭 P0/P1 缺陷；P2/P3 遗留已登记并说明影响
- [ ] 评审全部 APPROVE；ArchUnit 通过
- [ ] 契约/README/CHANGELOG/运行手册已同步；文档无死链
- [ ] 版本号与 tag 一致；迁移脚本已在空库 + 旧库各验证一次
- [ ] `.env.example` 完整；无密钥入库；演示默认开关（clock override / demo 端点）默认关闭
- [ ] 回滚步骤已写入发布说明并经演练/核对
- [ ] 冒烟路径（≥5 条核心旅程）已执行并记录
```

### 12.5 功能开关与灰度（裁剪声明）

- 本期**不引入**灰度发布、金丝雀、LaunchDarkly 等特性开关平台 `S6`/`S3`：单实例演示环境无多版本并行流量，收益低于维护成本。
- **[必须]** 仅保留“演示/测试支撑开关”：`app.demo.clock-override-enabled`（默认 `false`）与 3 个管理端运维端点（`bounty-scan`、`attachment-cleanup`、`outbox-redispatch`，仅 `ADMIN`）；在正式/公网环境必须关闭，开启需在发布说明注明。

### 12.6 变更控制（CCB 的轻量落地，`S15`）

“基线”= 已冻结的 PRD、`api-contract.md`、`ARCHITECTURE.md`/ADR、`domain-model.md`、`schema.md`、`ui-spec.md`。其中 `ARCHITECTURE.md` v1.0 为**冻结基线**（ADR-0011、§4.0）：其结构性内容（F1–F8）只能在"重构代码"类任务中按 A 级变更修改，其余任何变更均不得触碰架构。超出原范围的改动不得“顺手做”，必须走变更流程：

| 变更级别 | 判定 | 流程 |
|---|---|---|
| A 重大 | 变更契约字段/错误码/状态机、表结构、权限规则、范围（新功能/改需求）、发布计划 | 提出（写入 `docs/00-inbox` 或看板 `R-xxx`）→ 影响评估（PRD/契约/表/前端/测试/迁移/回滚）→ **用户确认** → 更新基线文档并记变更记录 → 排任务卡 |
| B 一般 | 单 BC 内部设计调整、非契约性算法/实现替换 | 作者写 ADR 或在 PR 描述说明取舍 + Architect/Reviewer 评审通过 |
| C 轻微 | 文案、注释、格式、文档措辞（不改语义） | 直接改 + 正常评审 |

- **[必须]** 紧急通道（生产/演示故障的 hotfix）：从 `main` 切 `hotfix/T-xxx-<slug>`，做最小修复，仍须评审 + CI 绿 + 冒烟；合并后在 24 小时内补：复现测试、CHANGELOG、如涉及的契约/文档更新、复盘记录（借鉴“紧急变更可先实施但必须按时补录评估与审批记录” `S15`）。**[禁止]** 以“紧急”为由长期绕过。
- **[必须]** 例外登记：确需违反本文件 `[必须]` 条款时，在 PR 或 Handoff 中写明“条款、原因、替代控制、影响、批准人（用户/Orchestrator）”，未登记即视为违规。
- **[必须]** 需求/范围变更在 `docs/task-board.md` Inbox 以 `R-xxx` 记录，遵循 `.agent/README.md` 铁律。

---

## 13. 度量与复盘（轻量）

- **[应当]** 以迭代/交付为单位记录 DORA 四项指标（`S14` 定义）：**部署频率**（部署到演示/交付环境的次数）、**变更前置时间**（提交到可部署的时长）、**变更失败率**（需 hotfix/回滚的发布占比）、**失败部署恢复时间**；写入 `docs/task-board.md` 迭代小结或 `final-report.md`，仅作改进信号、不考核个人。
- **[应当]** 每次迭代/发布后做 10 分钟复盘三问：① 哪一步最耗时/阻塞？② 哪类返工或缺陷重复出现（看 `bounce` 次数与缺陷分布）？③ 下一轮改哪一条流程或测试？结论写成 3–5 行追加到日志。
- **[必须]** 重大缺陷（P0 或重复两次的 P1）必须有一次简短根因复盘：直接原因、为什么没被评审/测试拦住、补哪条测试或清单项。

---

## 14. 裁剪说明与不适用项

| 业界实践 | 来源 | 本项目处理 | 理由 |
|---|---|---|---|
| Git Flow（`develop`/`release`/`hotfix` 多长期分支） | `S3` | 不采用 | `S3` 指出多长期分支造成合并地狱；本项目单版本持续交付，用 GitHub Flow 简化 `S1` |
| 直接向 trunk 提交（极小团队） | `S3` | 不采用；统一短分支 + PR | 需要留痕与独立评审（多 AI 角色制衡） |
| 灰度/金丝雀/功能开关平台 | `S6`、`S3` | 不引入 | 单实例演示环境无多版本并行流量；仅保留演示支撑开关 |
| 正式 CCB 委员会与周期会议 | `S15`、`S18` | 简化为 A/B/C 分级 + 用户/Architect 书面裁决 | 课程/单人 + AI 角色协作，无需会议机制 |
| 100% 语句/分支覆盖率 | `S8` 对核心模块的建议 | 不要求；核心 80% / 整体 70% | 成本高收益递减；保留核心模块高覆盖 |
| 强制 2 名以上 Reviewer | `S11`、DoD 实践 | 至少 1 名；AI 角色交叉评审 | 规模小；Reviewer 与作者分离即可 |
| 独立 SRE/值班、多环境 K8s | `S12`、`S6` | 不设 | 微服务 Compose 部署（4 服务 + 网关 + 中间件），不做 K8s/服务网格 |
| GitHub required checks | `S12` | 有托管平台则开启；本地用等价脚本门禁并贴结果 | 本地演示环境可能无远端平台 |
| CI 中集成 SonarQube/Trivy 等重型扫描 | `S12` | 不强制；依赖审计为建议项 | 课程环境额度/复杂度限制 |
| 外部工单系统（Jira/TAPD） | `S17` | 用 `task-board.md` + `R-xxx` + `bug-list.md` 替代 | 已有文件即事实源机制 |

---

## 15. 参考来源与借鉴要点（真实检索，2026-12-29）

| ID | 来源 | 链接 | 本文借鉴要点 |
|---|---|---|---|
| S1 | GitHub Docs《GitHub Flow》（中文） | https://docs.github.com/zh/enterprise-cloud@latest/get-started/using-github/github-flow | 短分支、描述性命名、提交说明、PR 评审、合并后删分支 §5/§7 |
| S2 | Microsoft Learn《探索 GitHub 工作流程》 | https://learn.microsoft.com/zh-cn/training/modules/manage-git-branches-workflows/5-explore-github-flow | 六步流程、PR 作为协作网关、原子提交、PR 描述含问题/方案/测试/风险 §5/§7 |
| S3 | Trunk-Based Development（中文站） | http://cn.trunkbaseddevelopment.com/ | 单主干、24h 内合并、短生命周期分支、反对 gitflow、构建服务器/CI 验证 §5/§14 |
| S4 | Google Engineering Practices《Code Review》 | https://google.github.io/eng-practices/review/ | 评审看什么（8 项）、标准（批准提升健康度的 CL）、`Nit:`、分歧升级 §7 |
| S5 | Google Code Review 标准（中文） | https://eng-practices.github.io/eng-practices/zh-cn/review/reviewer/standard.html | 评审最高原则、风格指南权威、技术事实优先、不要卡死 CL §7.3 |
| S6 | CSDN《从需求到上线:一套能落地的研发流程规范(Git 分支与代码评审)》 | https://blog.csdn.net/wgq2020/article/details/172228157 | 七关口与产出标准、ADR、分支模型对比、评审清单、400 行上限、测试金字塔 70/20/10、发布检查清单、六大反模式 §1–§13 |
| S7 | Conventional Commits 1.0.0（中文） | https://www.conventionalcommits.org/zh-hans/v1.0.0/ | 提交格式、type 集合、`BREAKING CHANGE`、与 SemVer 对应 §6 |
| S8 | 阿里巴巴 Java 开发手册（嵩山版 PDF）及 P3C 命名风格 | https://xiaoxue-images.oss-cn-shenzhen.aliyuncs.com/%E9%98%BF%E9%87%8C%E5%B7%B4%E5%B7%B4Java%E5%BC%80%E5%8F%91%E8%A7%84%E8%8C%83%EF%BC%88%E5%B5%A9%E5%B1%B1%E7%89%88%EF%BC%89.pdf ；https://alibaba.github.io/p3c/ | 命名/UUOC、POJO 布尔、异常与日志、SLF4J 占位符、AIR/BCDE 单测、覆盖率、分层、安全规约 §8/§9 |
| S9 | Vue 3 官方风格指南（中文） | https://www.vueframework.com/docs/v3/cn/style-guide | 优先级 A/B/C/D；多单词组件名、详细 prop、作用域样式、key 等 §8.3 |
| S10 | 语义化版本 2.0.0（中文） | https://semver.org/lang/zh-CN | 主/次/修订规则、发布后不可修改、`0.y.z` 开发期 §12.1 |
| S11 | Keep a Changelog 1.0.0 | https://keepachangelog.com/en/1.0.0/ | 六类变更分组、`[Unreleased]`、面向用户撰写 §12.2 |
| S12 | 《CI/CD & Pipeline Standards》（GitHub 开源规范文档）；GitHub Docs Status checks | https://github.com/hwanngo/touchstone/blob/main/standards/platform/ci-cd.md ；https://docs.github.com/en/enterprise-cloud@docs.github.com/en/enterprise-server@3.21/pull-requests/reference/status-checks | 分栈门禁、锁文件安装、单一聚合 required check、skipped 按成功处理的风险、actions 固定 SHA、最小权限、缓存规则、本地与 CI 对齐 §10 |
| S13 | 测试金字塔（Real Python 中文术语表）；《Testing & Quality》 | https://realpython.com.cn/ref/software-engineering-glossary/test-pyramid ；https://github.com/hoverkraft-tech/public-docs/blob/main/application/docs/methodology/best-practices/devx/testing-quality.md | 金字塔比例 60–75/20–30/5–10、各层边界与反模式 §9.1 |
| S14 | DORA《加速：2024 年 DevOps 现状》中文报告 | https://dora.dev/research/2024/dora-report/2024-dora-accelerate-state-of-devops-report-zh-cn.pdf | 四项指标定义（变更前置时间、部署频率、变更失败率、失败部署恢复时间）§13 |
| S15 | 基线变更控制流程（ONES）；需求变更管控（腾讯云开发者社区） | https://ones.cn/blog/knowledge/baseline-change-control-process-f16c13c6264be987 ；https://cloud.tencent.com.cn/developer/news/3930035 | 基线冻结、变更分级、影响评估、紧急变更先实施后补录、回退预案 §12.6 |
| S16 | Definition of Done 落地（ONES 知识） | https://ones.com.cn/knowledge/definition-of-done-implementation-85079f8e34f55a0a | DoD 分层与“对象+动作+可观察证据”的条目写法、例外记录 §7/§9/§12 |
| S17 | CSDN《从“无可挑剔”到可验收：缺陷分级、检查清单与交付质量实践》；《缺陷处理流程与软件测试生命周期》 | https://www.csdn.net/detail/weixin_28523493/219207 ；https://blog.csdn.net/weixin_31842715/article/details/168226187 | P0–P3 判定口径与时限、严重级别/优先级区分、发布前分级清单、缺陷关闭补用例 §11 |
| S18 | 国家药监局《软件开发过程规范》（征求意见稿 PDF） | https://www.nmpa.gov.cn/directory/web/nmpa/images/uL28jEgyO28r+qt6K5bPMuea3tqOo1ffH89LivPu45aOpLnBkZg==.pdf | 阶段输入/活动/产出/出口准则、文档基线与变更控制记录 §2/§12 |
| S19 | CSDN《完整的前端项目开发流程：从需求评审到上线复盘》 | https://www.csdn.net/detail/weixin_29016315/199559 | 需求/接口约定前置、接口文档与错误码先行、自测清单、环境变量与发布复盘 §4/§8.3/§12 |

> 说明：以上链接为 2026-12-29 检索所得；部分 CSDN 页面可能因登录/付费限制无法完整查看，引用的是检索摘要中公开可见的要点。所有规则均经本项目场景裁剪，未直接照搬。

---

## 16. G4 启动时必须先落地的 6 件事（承接清单，2026-12-29 已部分落地）

1. ✅ 已落地（2026-12-29）：`git init -b main`；`.gitignore` 覆盖 §5.6 全部排除项；仓库 `https://github.com/mowenwuzheng/bountyhub`（public）。
2. ⏳ 待 G4：提交 `CHANGELOG.md`（Keep a Changelog 头 + `[Unreleased]`）。
3. ✅ 已落地（2026-12-29）：`.github/pull_request_template.md`（按 §7.2）。
4. ✅ 已落地（2026-12-29）：`.github/workflows/ci.yml`（§10.4、§10.1 门禁表）、唯一聚合 check `ci-required`、`main` 的 Rulesets `protect-main`（§10.4）。
5. ⏳ 待 G4：后端骨架含 ArchUnit R1–R7 测试；前端 `lint`、`format:check`、`test:unit`、`build` 脚本可用（`backend`/`frontend` 两个 job 届时自动由“跳过”转为实际执行）。
6. ⏳ 待 G4 / G3：建 `docs/05-qa/bug-list.md`（§11.2 字段）与 `schema.md`/迁移目录（G3 产物）。

---

## 17. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2026-12-29 | 首版：基于公开资料检索裁剪，覆盖分支、提交、PR/评审、编码、测试、CI、缺陷、发布/版本/变更、度量与裁剪说明 |
| v1.1 | 2026-12-29 | 新增 §10.4 已落地流水线（`.github/workflows/ci.yml`、`scripts/ci/*.mjs`、Rulesets `protect-main`、规则取舍与公开仓库前提）；§16 承接清单标注完成状态 |
| v1.2 | 2026-12-30 | §5.2 分支命名改为拼音前缀+序号（XZ-1 / XF-1 / WD-1 …），新增 §5.2.1 分支登记与问题回填要求，事实源为 `docs/分支命名.md`；§2 流程图与 CI `review` 分支名校验同步 |
| v1.3 | 2026-12-30 | 新增 §5.2.2 用户验收闸门：未经用户明确确认本次任务分支结束/验收通过，不 commit、不 push、不开 PR、不触发 CI，改动只留本地；§7.1 同步标注开 PR 前须取得该确认 |
| v1.4 | 2026-12-30 | §5.2.1 新增分支过程记录与产物统一归置到 `fenzhi/` 目录（`fenzhi/<前缀>/<分支名>.md`、`fenzhi/ui-prototype/` 等），同步 `docs/分支命名.md` §1.7 |
| v1.5 | 2026-12-30 | §5.2 前缀新增 `XG`（修改）；§10.4 重构 CI 流水线：单测=基线回归+增量测试并拆 6 分片后合并报告，依赖哈希缓存/变更全量重装，单测通过后再跑 E2E |
| v1.6 | 2026-12-30 | §8.2 分层与依赖补充 R8 依赖反转（DIP）要求：与 R1–R7 冲突的依赖须由消费方定义端口、提供方在 `infrastructure.acl` 实现并登记 `context-map.md` §5（`ARCHITECTURE.md` §4.1） |
| v1.7 | 2026-12-30 | 新增 §4.0 架构基线冻结（ADR-0011）：`ARCHITECTURE.md` v1.0 为唯一架构基线，除用户要求的"重构代码"（`CG` 分支 + ADR + 用户确认，A 级变更）外不得修改；§12.6 同步 |
| v1.8 | 2026-12-30 | 微服务化（ADR-0012 / `ARCHITECTURE.md` v2.0）：§1 裁剪前提、§4.0 冻结基线、§8.2 新增「服务边界与跨服务调用」「缓存与消息」两行（R9/R10、Redis/MQ 纪律）、§10.4 G4 接入约定改为 Maven 多模块与 CI 适配要求 |
| v1.9 | 2026-12-30 | 技术栈版本基线更新（`ARCHITECTURE.md` v2.1）：§8.2 标题改为 Spring Boot 4.2（Spring Boot 3.x OSS 支持已于 2026-06 结束）；配套 Spring Cloud 2026.0.x / Spring Cloud Alibaba 2026.0.x |
| v1.10 | 2026-12-30 | 组件版本核查（`ARCHITECTURE.md` v2.2）：§9.3 集成测试 MySQL 改为 8.4 LTS、JUnit 改为 Boot BOM 版本；§10.2 后端 Maven 3.10 / 前端 Node 24 LTS |
| v1.11 | 2026-12-30 | 新增 §3.1 变更包（Change Package）强制机制：代码生成前先建包、逐项勾选并留证据，PR/Handoff 引用，Done 门禁必备；§3 DoR 增列「变更包」 |
| v1.12 | 2026-12-30 | §3.1 新增「先输出变更包 → 停止操作 → 等用户批准（执行/执行 change 包/批准）→ 再按包执行」批准闸门（3.1.2）与批准记录；§8.3/§9/§10 前端改为 **Vue 3 + JavaScript（不使用 TypeScript）**，移除 `type-check`/`vue-tsc` 步骤与 `*.ts` 约定 |
| v1.13 | 2026-12-31 | §10.4 G4 接入约定路径同步 ADR-0013：应用代码统一入口 `project/`（project/backend、frontend、tests），`scripts/`/`deploy/` 留根目录 |
