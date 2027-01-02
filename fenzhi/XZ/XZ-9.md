# 分支记录 — XZ-9

> 按 `docs/分支命名.md` §1.7 要求建立；本分支未获用户验收确认前不 commit / 不 push / 不开 PR / 不触发 CI（§1.6）。

## 1. 基本信息

| 字段 | 内容 |
|---|---|
| 分支 | `XZ-9`（XZ / 新增，对应提交 type `feat`） |
| 关联任务卡 | T-105（Outbox 基础设施）+ XZ-8 分支登记回填 |
| Owner | 接手 G4 的开发 AI（Backend） |
| 开分支日期 | 2027-01-01 |
| 基于提交 | `73ec441`（main 最新，PR #13 合并提交） |
| 状态 | 进行中（实施完成，待用户验收确认） |

## 2. 背景与目的

T-103 已合并（Compose 一键起全栈、R-017 解决）。按路线图进入 T-105：Outbox 基础设施。因当前服务无持久化，本卡同时落地"每服务数据源 + MyBatis-Plus + Flyway"（激活 G3 迁移与种子）——这是 T-110+ 全部业务卡的地基。

## 3. 规范核对与提交信息

- 冻结基线核对：outbox 表字段/分发语义按 `ARCHITECTURE.md` §5.2；调度按 §6；`bh-common` `event/` 包按 §2.2（shared 依赖 MyBatis-Plus 为基线设计，SharedKernelRulesTest 据此收窄放行 `..shared.event..`）。
- 计划提交信息（用户验收后）：`feat(shared): Outbox 基础设施与服务持久化接入（T-105）`。
- 变更包：`fenzhi/changes/T-105-outbox.md`（批准闸门 §3.1.2）。

## 4. 变更内容

（已实施，详见变更包 §3）

- 聚合 POM：MP boot4 starter 3.5.19 版本管理；bh-common：event 包 5 类（PO/Mapper/Writer/Dispatcher/Handler）+ OutboxConfig（调度开关 + MapperFactoryBean 显式注册）+ OutboxWriter.redispatchFailed；R7 收窄（mybatis 仅放行 shared.event）
- 4 服务 pom：MP + mysql-connector-j + flyway-core + flyway-mysql + **spring-boot-flyway**（Boot 4 拆分模块）+ spring-boot-starter-jdbc；移除 4 处 test 作用域 spring-tx
- 4 服务 application.yml：数据源（ADR-0010 UTC 口径）+ Flyway locations + 调度键；compose yml：数据源指向 mysql 容器；compose 注入 MYSQL_PASSWORD；.env/.env.example 补 MYSQL_PASSWORD
- 4 服务 OutboxAdminController（redispatch，X-User-Roles=ADMIN 校验，TODO(T-162)）
- bh-common 单测新增 9 例（H2）：同事务回滚/PUBLISHED/退避序列/10 次 FAILED/单条失败不断批/无 handler 不耗重试/redispatch 重投

## 5. 设计说明

- **Mapper 显式注册**：Boot 4 fat jar 嵌套 lib jar 无法被 @Mapper 扫描穿透，OutboxConfig 以 MapperFactoryBean 直连 SqlSessionFactory（同时抑制自动扫描防双 Bean）；后续业务 Mapper（BC 内 mapper 包）不受影响（在 BOOT-INF/classes 中可扫描）。
- **依赖传递两坑**：MP boot4 starter 不传 spring-jdbc；mybatis-spring 把 spring-tx 声明为 provided——均需显式引入；4 服务 pom 的 test 作用域 spring-tx 会按 Maven 就近原则覆盖传递作用域，已移除。
- **退避**：5s 指数翻倍上限 5min；≥10 次 FAILED；无 handler 的事件留 PENDING 不耗重试。
- **redispatch**：FAILED→PENDING + available_at=now + retry_count=0，幂等可重入。

## 6. 影响范围与兼容性

服务启动即连库迁移（`createDatabaseIfNotExist`）；默认 profile 数据源指向 localhost MySQL（用户本机已验证可用）；compose profile 指向 mysql:3306。

## 7. 验证记录

- `mvn -f project/backend/pom.xml test`：全绿（bh-common 14 例 + 16 ArchUnit）
- Compose 实测：Flyway `Successfully applied 2 migrations`；4 库创建；种子 4 账号 ACTIVE/6 分类/20 标签/4 流水
- redispatch 端点：无头 403、X-User-Roles:MEMBER 403、ADMIN 200 `{"code":"OK","data":0}`
- 探活：4 服务经 Nginx 全 UP（lb://）
- 越权核对：改动仅 bh-common/4 服务 pom+yml+controller/deploy env/过程留痕

## 8. 风险与回滚

- 风险：Flyway 13 + 本地 MySQL 8.0.20 兼容性（G3 已实测迁移成功）；R7 收窄需在 PR 说明基线依据。
- 回滚：`git revert`（无数据卷破坏性变更）。

## 9. 提交 / PR / 合并记录

无（未获用户验收确认，保持本地）。

## 10. 自查清单

- [x] Outbox 与业务同事务写入（回滚即不落库，单测断言）
- [x] Dispatcher：1s 轮询、批量 ≤50、退避 5s→5min、≥10 次 FAILED、单条失败不断批（单测断言）
- [x] redispatch 复位幂等；端点 ADMIN 校验（X-User-Roles，TODO(T-162) 正式化）
- [x] 4 服务 Flyway 迁移成功、种子落库；R7 收窄仅放行 shared.event
- [x] 变更包全部勾完并附证据后才请求验收（仅 PR 描述一项留待验收后）
