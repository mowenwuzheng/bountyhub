# ADR-0010：时间与数值表示（Instant/UTC 存储、+08:00 输出、积分整数）

- 状态：已接受
- 日期：2026-12-29
- 决策者：Architect
- 相关需求 / 任务：PRD §6.8、§6.2、FR-18/19/23、AC-14-02、AC-19-07；T-004

## 背景（Context）

规则以"服务端 Asia/Shanghai、now < deadline 才可"为准；接口输出需带时区偏移；前端展示 `YYYY-MM-DD HH:mm`；积分与分账计算必须是整数且向下取整（`floor(预算×ratio/100)`），不能出现浮点误差或精度丢失。

## 决策（Decision）

- **时间**：领域与接口使用 `java.time.Instant`；DB 列用 `DATETIME(3)`，JDBC 连接串 `serverTimezone=UTC`（`connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true`）统一 UTC 存取；接口序列化为 `OffsetDateTime` 带 `+08:00`（如 `2026-12-29T22:00:00+08:00`），反序列化接受任意合法偏移后归一为 `Instant`；截止判断用 `Instant` 比较（`now.isBefore(deadline)`），时区仅影响展示。
- **数值**：积分、预算、分账比例均用整数（`int` 预算/比例，`long` 账户余额与流水变动）；分账计算 `Math.floorDiv(budget * (long) ratio, 100L)`，禁止浮点；DTO 中积分/比例均为 JSON number（整型）。
- **展示**：前端统一 `YYYY-MM-DD HH:mm`（东八区，`dayjs`/`Intl`），列表相对时间不做"几分钟前"以免歧义。

## 备选方案对比（Alternatives）

| 方案 | 优点 | 缺点 | 为何不选 |
|---|---|---|---|
| A（选中）UTC 存储 + 偏移输出 + 整型积分 | 跨环境一致；比较无时区歧义；金额精确 | 需约定连接串与服务端时区，联调时注意 | — |
| B 全库存 Asia/Shanghai 本地时间 | 直观看库简单 | 迁机器/跨时区易错，DB 时区漂移风险 | 语义不清 |
| C 时间戳秒/毫秒 | 简单 | 可读性差，接口不自描述 | 可读性差 |
| D 积分用 `BigDecimal` | 表达灵活 | 本场景无小数，过度 | 不必要 |

## 后果（Consequences）

- 正面：时间比较与截断逻辑确定；分账向下取整可精确断言（AC-19-07）。
- 负面：SQL 中直接看时间列是 UTC（文档提醒 DBA/QA）；种子数据需写 UTC 时间。
- 约束：SQL 不使用 `NOW()`/`CURRENT_TIMESTAMP` 做业务截止判断；时间来源一律 Java 侧 `Clock`。

## 遵循与验证

- 单测：`floorDiv` 边界（ratio=0/33/100、预算 50/10000）；时间边界 `now = deadline - 1s` 允许、`now = deadline` 拒绝；接口时间格式断言（带 `+08:00`）。
