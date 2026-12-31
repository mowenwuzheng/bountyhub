# Handoff H-008-g4-service-mirrors

| 字段 | 内容 |
|---|---|
| From（发起角色） | Backend（接手 G4 的开发 AI） |
| To（接收角色） | Orchestrator（转用户 / 后续 G4 Backend、DevOps） |
| 任务 ID | T-161（G4 后端骨架）切片 2/3 |
| 日期 | 2026-12-31 |
| 状态 | 切片 2 完成（待用户验收确认；验收前不 commit / 不 push / 不开 PR / 不触发 CI） |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | `XZ-5`（基于 `afb9303`，本地未提交） |
| 变更包 | `fenzhi/changes/T-161-02-service-mirrors.md`（已获用户批准，批准原话「执行」见其 §2.1） |
| 分支记录 | `fenzhi/XZ/XZ-5.md` |

## 1. 已完成内容

- **3 个业务服务镜像化最小启动**（模式与切片 1 `bh-iam` 完全一致）：
  - `bh-bounty`（8082，`com.bountyhub.bounty.BountyApplication`）；
  - `bh-trade`（8083，`com.bountyhub.trade.TradeApplication`；服务内含 `delivery` + `dispute` 两 BC）；
  - `bh-support`（8084，`com.bountyhub.support.SupportApplication`；服务内含 `ledger` + `reputation` + `notice` 三 BC）。
- 每服务：POM（bh-common + web + actuator）、`application.yml`（端口/应用名/actuator/`app.*` 占位）。
- **6 BC 四层包占位 ×132**：`bounty` / `delivery` / `dispute` / `ledger` / `reputation` / `notice` 各 22 个子包（interfaces 4 / application 5 / domain 5 / infrastructure 8）。
- **ArchUnit**：三模块 `LayerRulesTest`（R1 domain 无框架、R2 分层方向、R3 `@Transactional` 仅 application、R5 interfaces 不依赖 infrastructure/domain.repository）；trade 双 BC、support 三 BC 用 `resideInAnyPackage` 联合校验；`archunit.properties` 空包放行（业务代码进入后违规即失败）。

## 2. 产物清单（Artifacts）

| 路径 | 类型 | 说明 |
|---|---|---|
| `backend/{bh-bounty,bh-trade,bh-support}/pom.xml` | 修改 ×3 | 占位 → 服务 POM |
| 3 个启动类 + 3 份 `application.yml` | 新增 | 8082/8083/8084 |
| 6 BC × 22 包 `.gitkeep` ×132 | 新增 | 四层包占位 |
| 3 份 `LayerRulesTest` + `archunit.properties` ×3 | 新增 | R1/R2/R3/R5 |
| `docs/分支命名.md`、`fenzhi/XZ/XZ-5.md`、变更包 | 修改/新增 | 过程留痕 |
| `docs/task-board.md`、`docs/handoffs/index.md` | 待 Orchestrator 更新 | T-161 进度、H-008 登记 |

## 3. 验证记录（真实执行）

| 验证项 | 命令 / 方式 | 结果 |
|---|---|---|
| 构建 | `mvn -f backend/pom.xml install -DskipTests` | 通过 |
| 全模块测试 | `mvn -f backend/pom.xml test` | BUILD SUCCESS（21 tests：bh-common 5 + 4 服务各 4 条 ArchUnit） |
| 服务启动 | 3 服务并行 `mvn -pl <module> spring-boot:run` | 8082/8083/8084 `/actuator/health` 均 200 `{"status":"UP"}`；验证后停止、端口释放 |
| lint | markdownlint-cli2（变更包） | 0 issues |
| 越权核对 | `git status --porcelain` | 仅允许写入路径（3 POM 修改 + 新增文件） |

> 实施中问题（均已解决并留痕变更包 §7）：① ArchUnit 该版本无 `orShould()`（多 BC 规则编译失败）→ 改 `resideInAnyPackage`；② bounty BC 包因启动类已存在未随批量脚本创建 → 单独补建。

## 4. 下游必读

- **Backend（切片 3 与业务切片）**：业务代码在各 BC 四层包内落地，ArchUnit R1/R2/R3/R5 自动生效；R4（同服务跨 BC 仅经 `application.api`）随 T-112/T-113/T-114 等业务代码补充；切片 3 网关路由目标端口已就绪（8081–8084）。
- **DevOps（T-103/T-166）**：4 服务端口与命名约定见各 `application.yml`；服务可并行启动（本切片实测并行无端口冲突）。

## 5. 遗留与说明

1. T-161 整卡验收（网关路由 + Nacos 注册 + Sentinel 规则）在切片 3 完成；本切片 4 服务均直跑 `application.yml`。
2. SCA 版本分歧（H-007 §5 / R-016）仍待用户裁决，不影响本切片。
3. `docs/task-board.md` / `handoffs/index.md` 由 Orchestrator 在用户验收后统一更新。

## 6. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2026-12-31 | T-161 切片 2 交付（变更包已获用户批准；待用户验收确认后提交） |
