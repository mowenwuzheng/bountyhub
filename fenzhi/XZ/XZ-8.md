# 分支记录 — XZ-8

> 按 `docs/分支命名.md` §1.7 要求建立；本分支未获用户验收确认前不 commit / 不 push / 不开 PR / 不触发 CI（§1.6）。

## 1. 基本信息

| 字段 | 内容 |
|---|---|
| 分支 | `XZ-8`（XZ / 新增，对应提交 type `feat`） |
| 关联任务卡 | T-103（Compose 基础环境）+ XZ-7 分支登记回填 |
| Owner | 接手 G4 的开发 AI（DevOps） |
| 开分支日期 | 2027-01-01 |
| 基于提交 | `1e9a3a1`（main 最新，PR #12 合并提交） |
| 状态 | 进行中（实施完成，待用户验收确认） |

## 2. 背景与目的

T-102 已合并。按路线图（`docs/04-process/g4-g6-roadmap.md`）进入 T-103：Compose 基础环境，一键起全栈（中间件 + 网关 + 4 服务 + 前端 nginx），仅暴露 80/8080。

## 3. 规范核对与提交信息

- 冻结基线核对：`deploy/` 目录（§2.1）、服务清单与端口（§1.1/§13）、Nginx 反代与卷约定（§8：60m、上传目录不暴露、卷只挂 bh-trade）。
- 计划提交信息（用户验收后）：`feat(deploy): Compose 基础环境与 compose profile（T-103）`。
- 变更包：`fenzhi/changes/T-103-compose.md`（批准闸门 §3.1.2）。

## 4. 变更内容

（已实施，详见变更包 §3；含用户追加的 springdoc 集成）

- `deploy/docker-compose.yml`（10 服务 + 5 命名卷 + healthcheck + depends_on 顺序；仅 gateway/frontend 有宿主端口；bh_uploads 只挂 bh-trade）
- `deploy/nginx.conf`（/api 反代 + 60m + /uploads 404 + SPA 回退 + 静态缓存）、`deploy/.env.example`、`deploy/.env`（本地不入库）
- `project/backend/Dockerfile`（ARG SERVICE 多阶段 + BuildKit maven 缓存挂载）、`project/frontend/Dockerfile`（npm ci → build → nginx）
- 5 服务 `application-compose.yml`（nacos→nacos:8848；网关路由服务名直连 URI）
- `.gitignore` 加 `!.env.example` 例外
- 回填 XZ-7 分支登记（已解决 PR #12）

## 5. 设计说明

- **网关路由**：R-017（lb:// 订阅空）未修，compose 内网关用服务名直连 URI（Docker DNS），与已验收的直连探活行为一致；R-017 修复后可切回 lb://。
- **profile 叠加**：`SPRING_PROFILES_ACTIVE=local,compose`，compose 后位覆盖 local 的 nacos 地址；数据源连接串在 compose yml 中注释占位，随 T-110+ 启用。
- **健康检查**：中间件用各自 CLI（mysqladmin/redis-cli/rabbitmq-diagnostics/nacos HTTP），Java 容器用 bash /dev/tcp TCP 探测（temurin 镜像无 curl）。
- **构建缓存**：BuildKit cache mount 共享 maven 仓库，4 服务镜像构建只下载一次依赖。

## 6. 影响范围与兼容性

仅新增 `deploy/` 与 5 个 compose profile 配置；默认/local profile 行为不变；CI 文件不触碰（已核对）。

## 7. 验证记录

- **R-017 解决（用户定位根因）**：网关 local yml 缺顶层 `spring:` 键 → 补键 + compose 解除 ip pin + 路由切回 lb://；验收全过（4 探活 lb:// UP、下线 2s 摘除/恢复 4s ≤5s、网关自注册 Nacos、全部容器 IP 注册）；nginx 加 resolver 动态解析（上游重建后不再 502）

- springdoc（用户追加）：4 服务接口文档经 Nginx/网关可访问（`/docs/{svc}/swagger-ui/index.html` UI 200、`/docs/{svc}/v3/api-docs` 真实 JSON）；compose 内以 SPRINGDOC_SWAGGER_UI_* env 定位 config-url

- `docker compose config` 通过（.env 提供必需值；`.env` 被 gitignore，`.env.example` 加例外后可提交）
- `mvn -f project/backend/pom.xml test`：TEST PASS（compose profile 无影响）
- `docker compose up -d --build`：**10 容器全部 healthy**（mysql/nacos/redis/rabbitmq + 网关 + 4 服务 + frontend）
- 经 Nginx：4 条探活 `{status:UP}`；`/uploads/` 404；`/` 200
- 越权核对：改动仅 deploy/ + 5 个 compose profile + Dockerfile ×2 + .gitignore 例外 + 过程留痕

## 8. 风险与回滚

- 风险：镜像首建耗时（maven/npm 构建下载）；Nacos 容器参数沿用本地实测（NACOS_AUTH_ENABLE=false + token）。
- 回滚：`git revert` + `docker compose down -v`。

## 9. 提交 / PR / 合并记录

无（未获用户验收确认，保持本地）。

## 10. 自查清单

- [x] 仅 gateway/frontend 暴露宿主端口；bh_uploads 只挂 bh-trade
- [x] Nginx：/api 反代透传令牌、60m、/uploads 不可直达（404）、SPA 回退
- [x] compose profile 不影响默认/local 行为（mvn test 仍绿）
- [x] `docker compose up -d --build` 后 10 容器 healthy、4 探活经 Nginx 全 UP
- [x] 变更包全部勾完并附证据后才请求验收（仅 PR 描述一项留待验收后）
