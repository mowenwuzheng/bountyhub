# ADR-0013：前后端代码统一收纳至 `project/` 目录（仓库根目录结构调整）

- 状态：已接受（用户 2026-12-31 明确提出并批准变更包 T-161-03 修订版 2）
- 日期：2026-12-31
- 决策者：用户
- 相关需求 / 任务：用户指令「修改一下文件夹目录，生成的前端和后端代码放在根目录下的 project 文件夹内（即 my-xiangmu/project）作为一个代码统一入口」；T-161 切片 3
- 修订关系：修订 `ARCHITECTURE.md` §2.1/§2.2/§2.4 中的仓库根目录路径（升 v2.4）；**不改变** §1/§2.3/§4 的任何 DDD 结构约定（包结构、四层规则 R1–R10、模块划分、Flyway 位置均不变）

## 背景（Context）

切片 1/2 已在仓库根目录建立 `backend/`（PR #8、#10）。用户要求将前后端代码统一收纳到根目录 `project/` 下作为代码统一入口，使根目录保持"文档 / 过程 / 代码"三类清晰分区。

## 决策（Decision）

**迁移映射（对冻结基线 §2.1 的修订）**：

| 原路径 | 新路径 | 说明 |
|---|---|---|
| `backend/**` | `project/backend/**` | 已存在，`git mv` 迁移（历史保留） |
| `frontend/**`（未来） | `project/frontend/**` | T-102 落位时直接创建于 project/ 下 |
| `tests/**`（未来） | `project/tests/**` | T-131 落位时直接创建于 project/ 下 |
| `scripts/` | **根目录不变** | CI 流水线脚本（DevOps 设施，与 `.github/workflows/` 配套），非前后端业务代码；用户 2026-12-31 选择确认 |
| `deploy/`（未来） | 根目录不变 | Compose/nginx 等部署配置，非应用代码 |
| `docs/`、`fenzhi/`、`.agent/`、`.github/` | 根目录不变 | 文档 / 过程 / 协作 / 流水线 |

**配套同步**：`ARCHITECTURE.md` §2.1/§2.4 路径加 `project/` 前缀（升 v2.4）；`schema.md` 迁移脚本路径字段；`development-process.md` §10.4 工程探测路径（升 v1.13）；CI 适配：`scripts/ci/plan-ci.mjs`、`run-unit-shard.mjs`、`run-e2e.mjs` 探测/哈希/增量前缀改为 `project/backend|frontend|tests`，`.github/workflows/ci.yml` 3 处字面路径。历史文档（handoffs、已合并变更包、task-breakdown）中的旧路径不改，以本 ADR 映射规则为准。

## 备选方案对比（Alternatives）

| 方案 | 优点 | 缺点 | 为何不选 / 为何选 |
|---|---|---|---|
| A（选中）代码收纳 `project/`，DevOps 设施留根 | 根目录"文档/过程/代码"三分清晰；应用代码统一入口；DDD 结构零改动 | 需一次 CI 探测路径适配 | 用户明确要求 |
| B 维持根目录 `backend/`/`frontend/` | 无适配成本 | 不满足用户统一入口要求 | 否 |
| C 全部（含 scripts/.github）进 `project/` | 边界最简单 | 流水线设施混入应用代码；ci.yml 调用路径同步改动更大 | 用户选择不采用（scripts 留根） |

## 后果（Consequences）

- 正面：应用代码统一入口；后续前端/QA 工程落位规则明确；根目录语义分区清晰。
- 负面：一次性的 CI 路径适配与文档同步；外部教程/工具默认假设的 `backend/` 根目录不再成立。
- 约束：G4+ 所有新增代码一律落 `project/**`；评审按 `git diff` 检查无越权根目录文件；`plan-ci.mjs` 探测以 `project/` 为唯一代码根。

## 遵循与验证

- 本切片第 0 步验证：`mvn -f project/backend/pom.xml test` 全绿；`node scripts/ci/plan-ci.mjs` 探测命中 `project/backend`；CI PR 运行（`static`/`unit`/`deps` job 正常探测并执行）。
