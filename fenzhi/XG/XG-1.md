# XG-1 · CI 流水线优化（单测 6 分片 / 依赖缓存 / 增量与基线回归 / E2E）

## 1. 基本信息

| 项目 | 内容 |
| --- | --- |
| 分支名 | `XG-1` |
| 类型 | `XG / 修改`（提交类型 `ci`） |
| 关联任务卡 | T-010（需求 R-010） |
| 基于提交 | `main` `d0301ea` |
| 创建日期 | 2026-12-30 |
| 负责人 | Orchestrator / DevOps Engineer |
| 当前状态 | 用户 2026-12-30 验收通过；已提交 PR [#5](https://github.com/mowenwuzheng/bountyhub/pull/5)（与 CG-1 同工作区同 PR），Squash 合并 |
| 影响范围 | `.github/workflows/ci.yml`、`scripts/ci/*`、`docs/`、`fenzhi/XG/`；不涉及业务代码、接口、数据库与依赖版本 |
| 破坏性变更 | 无（CI job 结构调整；原 `backend`/`frontend` 两个串行 job 拆为 `changes`/`deps`/`static`/`unit×6`/`unit_report`/`e2e`，`ci-required` 聚合） |
| PR | 待用户验收后创建 |
| 合并提交 | 待合并后回填 |

## 2. 背景与目的

原 CI 中 `backend` 用 `mvn verify`、`frontend` 用 `npm ci + lint/test/build` 各自单 job 串行执行，没有依赖复用、没有测试分片，也没有 E2E 阶段。本次改造目标：

1. 单元测试覆盖两类：**基线回归**（原有测试全部执行，保证修改前基础功能不受影响）+ **增量测试**（本分支新增/修改的测试），单测全部通过后再执行端到端测试（E2E）。
2. CI 前判断依赖是否新增/变化：未变化直接用缓存恢复依赖；有变化则重新下载全部依赖。
3. 单元测试拆成 6 个分片并行执行，完成后把 6 份报告合并为一份。
4. 新增 `XG`（修改）分支前缀并纳入校验与登记。

## 3. 规范核对（分支 / 提交 / PR）

- **分支命名**：`XG-1` 符合 `docs/分支命名.md` §1.2 拼音前缀+序号；`XG`（修改，`ci`/`chore`）已登记到 §1.2、§3 水位（XG-1 / 下一个 XG-2）、§4 登记表、§5 问题记录；`scripts/ci/review.mjs` 分支正则已加入 `XG`。
- **提交规范**：计划提交信息符合 Conventional Commits 1.0.0 —— `ci: 重构 CI 流水线（六分片单测 / 缓存 / E2E）`，type=`ci`，subject 约 26 字符（≤50）、祈使语气、无句末句号；正文写变更要点，脚注 `Refs: T-010, R-010`。
- **PR 规范**：提交时按 `.github/pull_request_template.md` 填写摘要、关联（含 `T-010`）、变更类型、改动说明、影响范围与兼容性、验证、风险与回滚、自查清单；有效 diff 预计超过 400 行，将按 §7.1 加 `size:exception` 标签并在描述说明理由。
- **记录完整性核对**：对照 CSDN《让PR会说话：一份能直接复制的PR模板与分支Commit规范》《Git 分支与提交命名规范》、Conventional Commits 1.0.0、GitHub CONTRIBUTING/PR 模板实践检查，原记录缺少“背景、逐文件变更清单、影响范围与兼容性、风险与回滚、提交/PR/合并记录、自查清单、规范依据”，本次已补齐；并新增 `fenzhi/分支记录模板.md`、在 `docs/分支命名.md` §1.7 增加必填章节要求。
- **参考来源**：
  - Conventional Commits 1.0.0：<https://www.conventionalcommits.org>
  - CSDN《让PR会说话：一份能直接复制的PR模板与分支Commit规范》：<https://www.csdn.net/detail/weixin_42723849/144953>
  - CSDN《Git 分支与提交命名规范》：<https://devpress.csdn.net/v1/article/detail/162766597>
  - GitHub 示例 `CONTRIBUTING.md`：<https://github.com/ckissmann/glimpse/blob/release/CONTRIBUTING.md>

## 4. 变更内容

### 4.1 修改的文件

| 文件 | 修改说明 |
| --- | --- |
| `.github/workflows/ci.yml` | 重构流水线：新增 `changes`（工程探测/依赖哈希/增量测试清单）、`deps`（精确哈希缓存，未变复用/变化全量重装）、`static`、`unit` 6 分片 matrix、`unit_report` 合并报告、`e2e`（单测后执行）；`ci-required` 聚合 8 个上游 job；所有 `uses:` 固定 commit SHA |
| `scripts/ci/review.mjs` | 分支前缀正则与报错文案加入 `XG` |
| `.github/pull_request_template.md` | 按 CSDN/GitHub PR 模板实践补充「影响范围与兼容性」章节 |
| `docs/分支命名.md` | 版本 v1.2：§1.2 新增 `XG` 前缀、§1.5 校验正则、§1.7 补充分支记录必填章节/模板、§3 水位、§4 登记 XG-1、§5 问题记录 |
| `docs/04-process/development-process.md` | §5.2 前缀加入 `XG`；§10.4 重写为 2026-12-30 新流水线说明（基线+增量口径、6 分片合并、依赖缓存、E2E、G4 接入约定）；版本 v1.5 |
| `docs/task-board.md` | 新增 R-010、T-010，更新当前阶段摘要与 T-010 验证证据 |
| `fenzhi/README.md` | 目录树与前缀列表加入 `XG` 与新模板文件；明确缺失前缀目录可在 `fenzhi/` 下自行新建 |
| `fenzhi/XZ/README.md`、`fenzhi/XZ/XZ-2.md` | 回填 XZ-2 已合并 PR #4 → `d0301ea` 的最终状态 |
| `fenzhi/XG/README.md` | XG 分支索引与状态说明 |

### 4.2 新增的文件

| 文件 | 用途说明 |
| --- | --- |
| `scripts/ci/plan-ci.mjs` | CI 前置规划：探测后端/前端/E2E 工程；计算 `pom.xml`、`package.json`+锁文件、E2E 依赖文件 SHA-256 哈希；PR 相对 base 识别新增/修改的单元测试文件（增量清单）；输出 `GITHUB_OUTPUT` 与 Step Summary |
| `scripts/ci/run-unit-shard.mjs` | 单元测试第 N/6 分片执行器：基线回归 + 增量测试；后端测试类按文件大小贪心均衡分配到 6 组并以 Maven `-Dtest=` 执行；前端 Vitest `--shard=N/6 --reporter=junit`；清理旧 surefire 报告、复制/生成 JUnit XML 与分片摘要 |
| `scripts/ci/merge-unit-reports.mjs` | 合并 6 份分片 JUnit XML 为一份 `merged-unit-report.xml` 与 `merged-unit-report.md`（分片明细、合计、基线/增量文件数），写入 Step Summary，存在失败用例时退出非 0 |
| `scripts/ci/run-e2e.mjs` | E2E 执行器：优先 `tests/e2e/`，其次 `frontend/`、根目录的 Playwright 配置/`test:e2e` 脚本；输出 `e2e-report.xml` 与摘要；未检测到工程时写跳过占位报告 |
| `fenzhi/XG/README.md` | `XG` 分支目录索引 |
| `fenzhi/XG/XG-1.md` | 本分支过程记录（本文件） |
| `fenzhi/分支记录模板.md` | 规范化的分支记录模板（基本信息/背景/规范核对/逐文件变更清单/设计/影响与兼容/验证/风险回滚/提交合并记录/自查清单） |

### 4.3 删除 / 迁移 / 重命名

- 无。

## 5. 设计说明与关键实现

- **单元测试两类口径**：当前所有单元测试文件与 base 对比，未改动的原有测试=基线回归（保证修改前基础功能无影响），本分支新增/修改的测试=增量测试；两者互斥且并集=全量测试，全部纳入 6 分片执行；`push main` 与 `workflow_dispatch` 为全量运行（增量清单清空）。
- **后端分片**：扫描 `backend/src/test/java/**/*Test(s).java`，按文件大小从大到小贪心放入当前负载最小分片，确保 6 组测试量尽量均衡；分片命令 `mvn -B -ntp test -Dtest=<本组 FQCN> -Dsurefire.failIfNoSpecifiedTests=false -DfailIfNoTests=false`。
- **前端分片**：`npm run test:unit -- --run --shard=N/6 --passWithNoTests --reporter=junit --outputFile=...`，Vitest 原生分片并输出 JUnit XML。
- **报告合并**：每个分片无论通过/失败/无测试都产出至少一个 XML；`unit_report` 通过 `actions/download-artifact` 下载 6 份，合并为单个 JUnit XML 与 Markdown 表，失败用例会阻断 `ci-required`。
- **依赖缓存**：`actions/cache/restore` 仅用精确 key（无 `restore-keys` 回退）——依赖文件哈希一致即命中，直接恢复并跳过 `mvn dependency:go-offline` / `npm ci`；哈希变化或首次运行即未命中，重新下载全部依赖并用 `actions/cache/save` 保存新 key。Playwright 浏览器缓存也按 E2E 依赖哈希同样处理。
- **阶段顺序**：`unit`（6 分片）→ `unit_report`（合并并判断失败）→ `e2e`（`needs: [changes, deps, unit_report]`，条件 `!failure() && !cancelled()`）→ `ci-required`（聚合全部）。
- **无工程时**：当前仓库尚无 `backend/`、`frontend/`、`tests/e2e/`，`plan-ci.mjs` 输出工程均不存在，`deps/static/unit/unit_report/e2e` 自动跳过，仅 `review`/`docs`/`changes` 执行；G4 落地代码后按约定自动生效。

## 6. 影响范围与兼容性

- 影响对象：CI 流水线、`scripts/ci/` 脚本、分支命名/流程/看板/`fenzhi/` 记录文档。
- 不影响：任何业务代码、HTTP 接口、数据库结构、依赖版本、运行环境；现有 `main` 保护规则仍以 `ci-required` 为唯一必需检查。
- 兼容性变化：原 `backend` / `frontend` 两个 job 被拆分为 `changes`、`deps`、`static`、`unit`、`unit_report`、`e2e`；PR 分支前缀校验新增 `XG`；E2E 在单测通过后执行（有 E2E 工程且非纯文档变更时）。
- G4 接入约定：后端单元测试放 `backend/src/test/java` 且类名以 `Test`/`Tests` 结尾（Surefire）；前端 `package.json` 提供 `test:unit`（Vitest）并提交锁文件；E2E 放 `tests/e2e`（Playwright 配置 + `test:e2e` 脚本）；依赖变更必须同步锁文件。

## 7. 验证记录

- 语法与配置：`node --check` 通过 `plan-ci.mjs`、`run-unit-shard.mjs`、`merge-unit-reports.mjs`、`run-e2e.mjs`、`review.mjs`；`yaml.safe_load` 解析 `.github/workflows/ci.yml` 通过，job 依赖链为 `changes → deps → static/unit → unit_report → e2e → ci-required`。
- 临时工程实测（假 Maven / Vitest / Playwright）：PR 变更正确识别 3 个增量测试文件（1 个修改 + 2 个新增）；6 个分片分别执行并产出 6 份 XML；合并结果 `tests=14 / failures=0 / errors=0`，Markdown 摘要显示“基线回归 3 + 增量 3”、6 个分片齐全；E2E 脚本生成 `e2e-report.xml` 并通过。
- 当前仓库运行 `EVENT_NAME=workflow_dispatch node scripts/ci/plan-ci.mjs`：探测后端/前端/E2E 均为“无”，全量模式，相关 job 自动跳过。
- 未执行项：按 R-008 尚未提交/推送/触发 GitHub Actions，实际 PR CI 结果待验收后回填。

## 8. 风险与回滚

- 风险：首次运行或依赖变化时缓存未命中会重新下载全部依赖，耗时高于命中场景（符合设计预期）；后端分片按测试文件大小均衡，非精确按执行时长，后续可按实测时长调优；有效 diff 超过 400 行，需在 PR 加 `size:exception` 说明。
- 回滚：`git revert <合并提交>` 即可恢复原 `ci.yml`、`review.mjs` 与文档；无数据迁移、无依赖变更、无外部配置变更。

## 9. 提交 / PR / 合并记录

- 计划提交信息（Conventional Commits）：

  ```text
  ci: 重构 CI 流水线（六分片单测 / 缓存 / E2E）

  - 单测 = 基线回归 + 增量测试，拆 6 分片并行并合并为一份 JUnit 报告
  - 依赖未变恢复缓存，依赖变化重新下载全部依赖
  - 单测报告通过后再执行 Playwright E2E
  - 新增 XG（修改）分支前缀校验与分支记录模板

  Refs: T-010, R-010
  ```

- 提交记录：待验收后提交并回填 commit hash。
- PR：待创建（标题同上，描述含 T-010 / R-010 与验证记录）；待回填 PR 链接与 CI 结果。
- 合并方式：Squash Merge；待回填合并提交 hash。

## 10. 自查清单

- [x] 分支已登记（`docs/分支命名.md` §3、§4），目标单一，基于最新 `main` `d0301ea`
- [x] 变更说明与修改/新增文件清单已列全
- [x] 受影响文档/流程/看板/模板已同步
- [x] 验证命令已执行并记录结果（脚本语法、YAML、临时工程 6 分片合并与 E2E）
- [x] 风险与回滚已写清
- [x] 无密钥、无构建产物、无无关改动
- [x] 未绕过门禁（`--no-verify` / 跳过测试）
- [ ] 用户验收后提交、创建 PR、CI 通过并合并（完成后回填 §9 与状态）
