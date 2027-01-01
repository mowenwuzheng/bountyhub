# Handoff H-011-g4-compose

| 字段 | 内容 |
|---|---|
| From（发起角色） | DevOps（接手 G4 的开发 AI） |
| To（接收角色） | Orchestrator（转用户 / 后续 G4 Backend、QA、G6 交付） |
| 任务 ID | T-103（Compose 基础环境） |
| 日期 | 2027-01-01 |
| 状态 | 完成（待用户验收确认；验收前不 commit / 不 push / 不开 PR / 不触发 CI） |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | `XZ-8`（基于 `1e9a3a1`，本地未提交；含 XZ-7 分支登记回填） |
| 变更包 | `fenzhi/changes/T-103-compose.md`（已获用户批准，原话「执行」见其 §2.1） |
| 分支记录 | `fenzhi/XZ/XZ-8.md` |

## 1. 已完成内容

- **全栈编排** `deploy/docker-compose.yml`：10 服务（mysql 8.4 / redis 8 / rabbitmq 4.4 / nacos 3.3.1 + bh-gateway + bh-iam/bounty/trade/support + frontend nginx）；5 命名卷（bh_mysql/bh_redis/bh_rabbitmq/bh_nacos/**bh_uploads 只挂 bh-trade**）；全部带 healthcheck + depends_on 顺序（服务等 nacos/mysql healthy，前端等网关 healthy）；**仅 gateway(8080) 与 frontend(80) 暴露宿主端口**；敏感项走 `.env`（`.env.example` 模板入库，`.env` 本地不入库，`.gitignore` 加 `!.env.example` 例外）。
- **镜像**：`project/backend/Dockerfile`（ARG SERVICE 多阶段：maven 构建 + JRE 21 运行；BuildKit cache mount 共享 maven 仓库）；`project/frontend/Dockerfile`（node 22 npm ci + build → nginx:alpine，conf 由 compose 挂载 `deploy/nginx.conf`）。
- **Nginx**：`/api/` 反代 `bh-gateway:8080`（透传 Authorization/X-Request-Id）、`client_max_body_size 60m`、`/uploads/` 显式 404（上传目录不映射）、SPA `try_files` 回退、静态资源 7d 缓存。
- **compose profile**：5 服务新增 `application-compose.yml`（`SPRING_PROFILES_ACTIVE=local,compose` 后位覆盖：nacos→`nacos:8848`；**网关路由服务名直连 URI**——R-017 lb:// 未修，Docker DNS 直连）；4 服务数据源连接串注释占位（随 T-110+ 业务卡接入）。

## 2. 产物清单（Artifacts）

| 路径 | 类型 | 说明 |
|---|---|---|
| `deploy/docker-compose.yml` / `nginx.conf` / `.env.example` | 新增 | 编排三件套 |
| `project/backend/Dockerfile`、`project/frontend/Dockerfile` | 新增 | 镜像构建 |
| 5 × `application-compose.yml` | 新增 | compose profile |
| `.gitignore` | 修改 | `!.env.example` 例外 |
| `docs/分支命名.md`、`fenzhi/XZ/XZ-8.md`、变更包 | 修改/新增 | 过程留痕（含 XZ-7 回填） |

## 3. 验证记录（真实执行）

| 验证项 | 方式 | 结果 |
|---|---|---|
| 编排语法 | `docker compose config` | 通过（.env 必需值校验生效） |
| 既有行为 | `mvn -f project/backend/pom.xml test` | TEST PASS（compose profile 无影响） |
| 全栈启动 | `docker compose up -d --build` | **10 容器全部 healthy** |
| 端口暴露 | `docker compose ps` | 仅 80/8080 有宿主端口 |
| 经 Nginx 探活 | `curl localhost/api/v1/health/{iam,bounty,trade,support}` | 均 `{"status":"UP"}` |
| 上传目录 | `curl -i localhost/uploads/` | 404 |
| 前端页面 | `curl localhost/` | 200 |

> 实施问题（均解决并留痕变更包 §7）：①生成脚本路径基准错→重生成；②`.env.example` 被误忽略→gitignore 例外；③宿主 8080-8084 被 XZ-6 遗留本地服务占用→清理后 Compose 接管；④nginx.conf 误用 compose `$$` 转义→单 `$` 修复。

## 4. 下游必读

- **T-105/106/110+**：服务数据源在 compose 中以注释占位（`jdbc:mysql://mysql:3306/bh_xxx?createDatabaseIfNotExist=true&serverTimezone=UTC`），业务卡接入后取消注释即可；Outbox/调度骨架在 Compose 内自动随服务启动。
- **T-166（微服务 Compose）**：网关直连 URI 模式已验证；R-017 修复后切 `lb://` 即可。
- **G6（T-150）**：全新克隆验证即本卡流程（`cp .env.example .env` → `docker compose up -d --build`）。

## 5. 遗留与说明

1. 数据源/ORM 尚未接入（骨架期设计如此），mysql 容器先行就位。
2. 全栈当前保持运行供用户验收点验（`http://localhost/`）；验收后可 `docker compose down`（`-v` 连卷清数据）。
3. `docs/task-board.md` / `handoffs/index.md` 由 Orchestrator 在用户验收后统一更新。

## 6. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2027-01-01 | T-103 交付（待用户验收确认后提交） |
