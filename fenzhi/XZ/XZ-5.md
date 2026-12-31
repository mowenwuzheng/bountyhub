# 分支记录 — XZ-5

> 按 `docs/分支命名.md` §1.7 要求建立；本分支未获用户验收确认前不 commit / 不 push / 不开 PR / 不触发 CI（§1.6）。

## 1. 基本信息

| 字段 | 内容 |
|---|---|
| 分支 | `XZ-5`（XZ / 新增，对应提交 type `feat`） |
| 关联任务卡 | T-161（G4 后端骨架，切片 2/3） |
| Owner | 接手 G4 的开发 AI（Backend） |
| 开分支日期 | 2026-12-31 |
| 基于提交 | `afb9303`（main 最新，PR #8 合并提交） |
| 状态 | 进行中（切片 2 实施完成，待用户验收确认） |

## 2. 背景与目的

切片 1（XZ-4 / PR #8）已立 Maven 骨架与 `bh-common` 内核，`bh-iam` 可启动。本分支承接切片 2：把 `bh-bounty`（8082）/ `bh-trade`（8083）/ `bh-support`（8084）按同一模式镜像化最小启动，使 4 个业务服务全部可独立运行；切片 3 再接网关与 Nacos/Sentinel 完成 T-161 整卡验收。

## 3. 规范核对与提交信息

- 冻结基线核对：服务名/端口/包结构严格按 `ARCHITECTURE.md` §1.1/§2.2/§2.3；`bh-trade` 聚合 `delivery`+`dispute` 两 BC、`bh-support` 聚合 `ledger`+`reputation`+`notice` 三 BC（BC 包独立，R4 随业务代码落地时校验）。
- 计划提交信息（用户验收后才提交）：`feat(backend): 三业务服务镜像化最小启动（T-161 切片 2）`。
- 变更包：`fenzhi/changes/T-161-02-service-mirrors.md`（批准闸门 §3.1.2）。

## 4. 变更内容

（已实施，详见变更包 `fenzhi/changes/T-161-02-service-mirrors.md` §3）

- 修改：`backend/bh-bounty/pom.xml`、`backend/bh-trade/pom.xml`、`backend/bh-support/pom.xml` — 占位 → 服务 POM（bh-common + web + actuator + spring-tx test + boot 插件）
- 新增：`BountyApplication`（com.bountyhub.bounty，8082）/ `TradeApplication`（com.bountyhub.trade，8083）/ `SupportApplication`（com.bountyhub.support，8084）
- 新增：3 份 `application.yml`（端口/应用名/actuator/`app.*` 占位）
- 新增：6 BC × 22 四层子包 `.gitkeep` × 132（bounty / delivery / dispute / ledger / reputation / notice）
- 新增：3 份 `src/test/java/com/bountyhub/arch/LayerRulesTest.java`（R1/R2/R3/R5；trade 双 BC、support 三 BC 用 `resideInAnyPackage` 联合校验）+ `archunit.properties` ×3
- 修改：`docs/分支命名.md` §3/§4（XZ-5 登记）

## 5. 设计说明

- **服务与 BC 归属**（§1.1）：`bh-trade` 含 delivery+dispute、`bh-support` 含 ledger+reputation+notice，启动类放服务根包、BC 各自独立四层包；`scanBasePackages="com.bountyhub"` 装配 bh-common。
- **ArchUnit 联合校验写法**：该版本 ArchUnit 无 `orShould()`，多 BC 的 `that()` 用 `resideInAnyPackage` 联合；R4（BC 间仅经 application.api）随业务代码落地时补充。
- 其余与切片 1 `bh-iam` 模式完全一致（无 DB/Nacos/Redis/RabbitMQ 接入）。

## 6. 影响范围与兼容性

仅新增文件与 3 个占位 POM 的替换；不动 `bh-iam`/`bh-common`/`bh-gateway`。

## 7. 验证记录

（完整汇总见变更包 §5；关键结果如下）

- `mvn -f backend/pom.xml test`：**BUILD SUCCESS**（21 tests：bh-common 5 + 4 服务各 4 条 ArchUnit）。
- 启动验证：3 服务并行启动（`mvn -pl <module> spring-boot:run`），8082/8083/8084 `/actuator/health` 均 **200 `{"status":"UP"}`**；验证后服务已停止、端口已释放。
- 越权核对：`git status --porcelain` 仅允许写入路径文件（15 项：3 POM 修改 + 新增文件）。

## 8. 风险与回滚

- 风险：低（模式与切片 1 一致，已验证）。
- 回滚：`git revert` 本分支合并提交。

## 9. 提交 / PR / 合并记录

- 用户 2026-12-31 验收通过（原话：「自查一遍，确认没有问题后进行验收」；自查 8 项全过：写入路径/POM 内容/无业务代码与中间件依赖/无密钥/target 忽略/端口配置/端口释放/规模统计）。
- 提交：`df25105` `feat(backend): 三业务服务镜像化最小启动（T-161 切片 2）`（Refs: T-161）。
- PR：[#10](https://github.com/mowenwuzheng/bountyhub/pull/10)（标签 `size:exception`：132 个 `.gitkeep` 结构占位不可拆分，同 PR #3/#7/#8 先例）。
- 合并提交：`a1c694b`（Squash 合并至 main，分支已删除，本地已同步）。

## 10. 自查清单

- [x] 服务名/端口/包结构 100% 按 `ARCHITECTURE.md` §1.1/§2.2/§2.3
- [x] 3 服务可启动，各自 `/actuator/health` 200 UP
- [x] 各模块 ArchUnit R1/R2/R3/R5 就位且通过
- [x] 不含业务代码/中间件接入
- [x] 变更包全部勾完并附证据后才请求验收（仅 PR 描述一项留待验收后）
