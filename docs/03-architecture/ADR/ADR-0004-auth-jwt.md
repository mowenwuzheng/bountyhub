# ADR-0004：认证与授权采用 Spring Security + JWT（仅 userId，每请求查库）

- 状态：已接受（待用户确认，见 ARCHITECTURE §14 D-17）；**2026-12-30 经 ADR-0012 修订**：网关统一验签、角色由 iam 状态 + Redis 短 TTL 缓存、服务二次校验、内部接口令牌
- 日期：2026-12-29
- 决策者：Architect
- 相关需求 / 任务：FR-01、FR-03、FR-04、NFR-03；AC-01-04/05/06、AC-23-05/07；T-004

## 背景（Context）

需要：无状态 Bearer 令牌（24h、无刷新令牌、前端登出即清令牌）；被禁用用户的既有令牌**立即失效**（AC-01-06）；仲裁员角色被撤销后即时失去权限（AC-23-05）；管理员无自动裁决权（AC-23-07）；资源级授权细（发布者/承接者/当事人/接单仲裁员/管理员旁路禁止）。

## 决策（Decision）

- 认证：Spring Security 6 无状态链 + 自定义 `OncePerRequestFilter`。JWT 仅携带 `sub(userId)`、`iat`、`exp`，HS256，密钥来自环境变量；有效期 24h。
- 每请求校验：过滤器解析 JWT → 调 `iam.api.AuthQueryApi.loadAuthUser(userId)` 查库取 `status` 与 `roles` → 禁用/不存在/令牌无效一律 401；有效则构造 `CurrentUser(id, roles, nickname)` 放入 `SecurityContext`。角色不写入 JWT，保证任命/撤销即时生效。
- 授权：URL 级粗粒度（`/api/v1/admin/**` 需 `ADMIN`）+ 应用服务内资源级归属校验（`DeliveryAccessPolicy`、`Bounty` 发布者、`Dispute.isParty/arbiterId`）；`ADMIN` 不获得任何业务旁路。
- 密码：BCrypt(cost=10)；登录失败统一 401 `AUTH_BAD_CREDENTIALS`；被禁用 403 `AUTH_ACCOUNT_DISABLED`。
- 无状态登出：仅前端清除令牌，不维护黑名单（PRD FR-01 明确）。

## 备选方案对比（Alternatives）

| 方案 | 优点 | 缺点 | 为何不选 |
|---|---|---|---|
| A（选中）JWT + 每请求查库 | 无状态、实现简单；禁用/撤角色立即生效 | 每请求一次用户查询 | 数据量小，可接受；可加短 TTL 缓存但非必需 |
| B JWT 内嵌角色，不查库 | 零查询 | 禁用/撤角色后旧令牌仍可用（违反 AC-01-06、AC-23-05） | 不满足验收 |
| C Session + Redis | 可主动踢下线 | 引入 Redis（违反 ADR-0001）；跨域携带 Cookie 复杂 | 过度设计 |
| D OAuth2 / 第三方登录 | 标准化 | PRD 明确 Out of Scope | 超范围 |

## 后果（Consequences）

- 正面：越小令牌越安全；禁用/撤销即时；没有 Redis 与刷新令牌的复杂度。
- 负面：每请求一次 DB 读 + 有效期 24h 内令牌泄露窗口（缓解：仅 HTTPS 部署建议、错误不泄露令牌）。
- 约束：`TokenAuthenticationFilter` 只依赖 `iam.application.api`（不碰 `iam.domain`）。

## 遵循与验证

- 单测：过期/无效/禁用用户/无角色访问 admin；集成测试：禁用后旧令牌 401；撤销仲裁员后调用裁决 403；`admin` 无 ARBITER 令牌调用接单 403。
