# ADR-0002：持久化采用 MyBatis-Plus + 手写 PO / Converter，领域层纯 POJO

- 状态：已接受（待用户确认，见 ARCHITECTURE §14 D-16）
- 日期：2026-12-29
- 决策者：Architect
- 相关需求 / 任务：NFR-07、DDD 分层规则；T-004

## 背景（Context）

DDD 要求领域对象不依赖框架（`domain` 不出现 `@Entity/@TableName/@JsonProperty`），同时需要处理状态机的条件更新（`UPDATE ... WHERE status=? AND version=?`）、复杂列表查询与唯一约束冲突捕获。团队熟悉 MyBatis-Plus 与手写 SQL。

## 决策（Decision）

- `domain` 为纯 Java 聚合/值对象，仓储接口定义在 `domain`，实现放 `infrastructure`。
- `infrastructure` 用 MyBatis-Plus：`XxxMapper extends BaseMapper<XxxPO>`，复杂查询写 XML/注解 SQL；`XxxPO` 与 `Converter`（`toDomain`/`toPo`）手工映射。
- 状态迁移与绑定用显式条件更新方法（如 `updateStatusWithVersion(id, expectStatus, expectVersion, target)` 返回影响行数），不依赖"先查后改"。
- 帐本 `points_accounts` 使用 `@Version`（PO 级）乐观锁 + 应用服务重试。

## 备选方案对比（Alternatives）

| 方案 | 优点 | 缺点 | 为何不选 |
|---|---|---|---|
| A（选中）MyBatis-Plus + PO/Converter | domain 零框架依赖；SQL 可控；条件更新直观 | 手写映射代码量增加 | — |
| B Spring Data JPA 直接映射领域对象 | 代码量少 | 领域对象被 JPA 注解/代理污染；懒加载与聚合边界冲突；N+1 隐式 | 违反 R1/R6，DDD 纯度差 |
| C jOOQ / 纯 JdbcTemplate | 强类型/极简 | 得写大量 DAO 样板；批量/分页支持弱 | 开发效率不占优 |

## 后果（Consequences）

- 正面：领域层可脱离 Spring 单测；数据库行为可预测；受控并发（条件更新）表达自然。
- 负面：PO/领域对象转换样板多；需防止 PO 泄漏到 `interfaces`（ArchUnit R5）。
- 约束：所有 SQL 用参数占位符，禁止 `${}` 拼接；分页统一分页对象。

## 遵循与验证

- ArchUnit R1/R2/R5；Reviewer 清单检查"无 PO 出 infrastructure""domain 无框架 import"；领域单测无 Spring 上下文。
