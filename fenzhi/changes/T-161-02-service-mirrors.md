# 变更包（Change Package）— T-161 切片 02 · 其余 3 业务服务镜像化最小启动

> 规则：`docs/04-process/development-process.md` §3.1；批准闸门 §3.1.2（本文输出给用户并获批准前，不生成/修改任何代码）。
> T-161 规模 L，共 3 切片：切片 1 已合并（PR #8，`bh-common` 内核 + `bh-iam` 参考服务）；本包为切片 2；切片 3（网关 + Nacos/Sentinel）另起分支。

| 字段 | 内容 |
|---|---|
| 变更 ID | T-161-02（任务卡 T-161，切片 2/3） |
| 分支 | `XZ-5`（XZ / 新增，feat；基于 `afb9303`） |
| 分支记录 | `fenzhi/XZ/XZ-5.md` |
| Owner | 接手 G4 的开发 AI（Backend） |
| 创建日期 | 2026-12-31 |
| 状态 | 未开始（等待批准） |
| 变更类型 | 新增 feat |
| 关联需求 | NFR-04（每服务 `/actuator/health`）、NFR-07（ArchUnit）、ARCHITECTURE §1.1/§2.2/§2.3/§4 |
| 契约 / 设计 | `ARCHITECTURE.md` §1.1（服务清单：`bh-bounty` 8082 / `bh-trade` 8083 / `bh-support` 8084）、§2.3（四层包结构）、§4（R1–R10）；模式与切片 1 的 `bh-iam` 完全一致 |
| 允许写入路径 | `backend/bh-bounty/**`；`backend/bh-trade/**`；`backend/bh-support/**`；`fenzhi/XZ/XZ-5.md`；`fenzhi/changes/T-161-02-service-mirrors.md`；`docs/分支命名.md`（登记，已完成） |
| 前置依赖 | T-161 切片 1（PR #8 已合并） |
| 批准状态 | 已批准（2026-12-31；用户原话：「执行」） |

## 1. 变更说明

- **背景**：切片 1 已立骨架与共享内核，仅 `bh-iam` 可启动；本切片把其余 3 个业务服务按同一模式镜像化，使 4 个业务服务全部可独立启动（切片 3 再接网关与 Nacos，完成 T-161 整卡验收）。
- **目标（一句话、可验证）**：`bh-bounty`（8082）/ `bh-trade`（8083）/ `bh-support`（8084）均可 `mvn -pl <module> spring-boot:run` 启动且各自 `/actuator/health` 返回 200 UP；三个模块的 ArchUnit LayerRulesTest（R1/R2/R3/R5）就位并通过。
- **做什么（范围）**：
  1. 三个模块 POM 替换占位：与 `bh-iam` 相同依赖（bh-common + web + actuator + spring-tx test + boot 插件）；
  2. 三个启动类：`BountyApplication`（包 `com.bountyhub.bounty`）/ `TradeApplication`（`com.bountyhub.trade`，聚合 delivery + dispute 两 BC）/ `SupportApplication`（`com.bountyhub.support`，聚合 ledger + reputation + notice 三 BC）——服务级包名按 `ARCHITECTURE.md` §2.2 `com.bountyhub.<bc>` 约定：`bh-trade` 内为 `com.bountyhub.delivery.*` + `com.bountyhub.dispute.*`，`bh-support` 内为 `com.bountyhub.ledger.*` / `reputation.*` / `notice.*`，启动类放服务根包 `com.bountyhub.bounty` / `com.bountyhub.trade` / `com.bountyhub.support`；
  3. 三份 `application.yml`（端口/应用名/actuator/`app.*` 占位，同 `bh-iam` 模式）；
  4. 各 BC 四层包占位（`.gitkeep`）：`bounty`、`delivery`、`dispute`、`ledger`、`reputation`、`notice` 各 22 个子包；
  5. 每模块 `LayerRulesTest`（R1/R2/R3/R5，按各自 BC 包路径校验）+ `archunit.properties`。
- **不做什么（非范围）**：不写任何业务代码/Controller/Mapper；不接 Nacos/DB/Redis/RabbitMQ/MyBatis-Plus（业务卡与切片 3 接入）；不动 `bh-iam`/`bh-common`/`bh-gateway`；不建前端/Compose。
- **风险与回滚**：均为新增文件，回滚 = `git revert`；模式与切片 1 完全一致（已验证可行），风险低。

## 2. 开工前检查

- [x] 变更包已完整输出给用户，并收到明确批准（原话：「执行」；时间：2026-12-31）
- [x] 需求与验收标准明确：T-161 整卡 AC 的服务部分；本切片验收 = 3 服务可启动 + health UP + ArchUnit 通过
- [x] 已核对冻结基线 `ARCHITECTURE.md` §0/§1.1/§2.2/§2.3/§4：服务名/端口/包结构均按基线
- [x] 契约/设计已确认（模式与切片 1 一致，无新设计）
- [x] 分支已建并登记：`docs/分支命名.md` §3/§4（XZ-5）+ `fenzhi/XZ/XZ-5.md`
- [x] 允许写入路径与文件清单明确（见 §3）
- [x] 规模：预计有效 diff ~450–550 行（含 66 个 `.gitkeep` 占位；超出 400 行时 PR 说明并申请 `size:exception`，同 PR #3/#7/#8 先例）

## 2.1 批准记录

| 轮次 | 时间 | 用户原话 | 处理 |
| --- | --- | --- | --- |
| 1 | 2026-12-31 | 「执行」 | 通过；建包时 `.gitkeep` 数量误写 66，实际 6 BC × 22 子包 = 132 个（纯占位文件，规模影响可忽略），已在 §3 更正 |

## 3. 文件变更清单

| 文件路径 | 新增/修改 | 用途说明 | 归属 |
| --- | --- | --- | --- |
| `backend/bh-bounty/pom.xml` / `bh-trade` / `bh-support` | 修改 ×3 | 占位 POM → 服务 POM（同 bh-iam 模式） | 各模块 |
| `bh-bounty/src/main/java/com/bountyhub/bounty/BountyApplication.java` | 新增 | 启动类（8082） | bh-bounty |
| `bh-trade/src/main/java/com/bountyhub/trade/TradeApplication.java` | 新增 | 启动类（8083；聚合 delivery+dispute） | bh-trade |
| `bh-support/src/main/java/com/bountyhub/support/SupportApplication.java` | 新增 | 启动类（8084；聚合 ledger+reputation+notice） | bh-support |
| 各模块 `src/main/resources/application.yml` | 新增 ×3 | 端口/应用名/actuator/app.* | 各模块 |
| 各 BC 四层包 `.gitkeep` | 新增 | bounty/delivery/dispute/ledger/reputation/notice × 22 子包 = 132 个（6 BC） | 各模块 |
| 各模块 `src/test/java/com/bountyhub/arch/LayerRulesTest.java` + `archunit.properties` | 新增 ×3 | R1/R2/R3/R5 按各自 BC 包 | 各模块 |
| `fenzhi/XZ/XZ-5.md`、`fenzhi/changes/T-161-02-service-mirrors.md`、`docs/分支命名.md` | 新增/修改 | 过程留痕 | — |

## 4. 实施步骤与进度

| # | 步骤 | 产物 | 验证命令 / 判定标准 | 完成 |
| --- | --- | --- | --- | --- |
| 1 | 3 个服务 POM + 启动类 + yml | 9 个文件 | `mvn -q -f backend/pom.xml install -DskipTests` 通过 | [x] |
| 2 | 132 个四层包占位 + 3 份 LayerRulesTest/archunit.properties | 占位与测试 | `mvn -f backend/pom.xml test` 全绿（21 tests，BUILD SUCCESS） | [x] |
| 3 | 启动验证：3 服务逐一起动，各自 health 200 UP，验证后停止 | 运行证据 | `curl :8082/:8083/:8084 /actuator/health` 均 `{"status":"UP"}`；验证后已停止且端口释放 | [x] |
| 4 | 收尾：变更包/分支记录勾完；markdownlint；越权核对 | 汇总 | lint 0 issues；`git status` 无越权 | [x] |

## 5. 验证汇总（完成前填写）

- [x] `mvn -f backend/pom.xml test`：BUILD SUCCESS（bh-common 5 + bh-iam 4 + bh-bounty/bh-trade/bh-support 各 4 条 ArchUnit = 21 tests；实施中修正：ArchUnit 该版本无 `orShould()`，改用 `resideInAnyPackage` 写法，见 §7）
- [x] 3 服务启动：8082/8083/8084 health 均 200 `{"status":"UP"}`（并行启动实测；验证后停止、端口释放）
- [x] lint / 文档：markdownlint 0 issues
- [ ] CI：`ci-required` 绿（PR 后验证）

## 6. 交付与收尾（完成或移交前勾选）

- [x] 分支记录已更新：`fenzhi/XZ/XZ-5.md`
- [x] Handoff 已写并引用本变更包：`docs/handoffs/H-008-g4-service-mirrors.md`
- [ ] PR 描述引用本变更包并注明用户批准信息（用户验收确认后才提交/开 PR）
- [x] 无越权写入（`git status --porcelain` 核对）
- [x] 回滚方式已写明（`git revert`）

## 7. 变更过程记录（追加）

| 时间 | 事件 | 处理 |
| --- | --- | --- |
| 2026-12-31 | 上轮切片 1 已合并（PR #8 → `afb9303`），用户确认开始下一部分工作；本切片按既定 3 切片计划推进 | 建分支 XZ-5 并登记，输出本包等待批准 |
| 2026-12-31 | 实施问题：①ArchUnit 该版本 `GivenClassesConjunction` 无 `orShould()` 方法（trade/support 双/三 BC 规则编译失败）→ 改用 `resideInAnyPackage` 写法；②bounty BC 包因启动类已存在未创建 → 单独补建 22 个子包；`.gitkeep` 总数 132 | 均在实施内解决并在此留痕，未扩大范围 |
