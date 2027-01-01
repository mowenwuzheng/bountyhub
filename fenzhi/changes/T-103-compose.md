# 变更包（Change Package）— T-103 · Compose 基础环境（一键起全栈）

> 规则：`docs/04-process/development-process.md` §3.1；批准闸门 §3.1.2（本文输出给用户并获批准前，不生成/修改任何代码）。
> 附带：XZ-7 分支登记回填（上轮遗留本地改动，随本分支提交）。

| 字段 | 内容 |
|---|---|
| 变更 ID | T-103 |
| 分支 | `XZ-8`（XZ / 新增，feat；基于 `1e9a3a1`） |
| 分支记录 | `fenzhi/XZ/XZ-8.md` |
| Owner | 接手 G4 的开发 AI（DevOps） |
| 创建日期 | 2027-01-01 |
| 状态 | 未开始（等待批准） |
| 变更类型 | 新增 feat |
| 关联需求 | NFR-04（Compose 一键启动/健康检查）、NFR-10（上传卷）、ARCHITECTURE §1.2 部署行、§2.1（deploy/ 目录）、§13 环境基线 |
| 契约 / 设计 | `ARCHITECTURE.md` §2.1（deploy/docker-compose.yml、nginx.conf、.env.example）、§8（Nginx 反代 /api→网关、client_max_body_size 60m、卷 bh_uploads 只挂 bh-trade、不暴露上传目录）、§13（Compose 服务清单） |
| 允许写入路径 | `deploy/**`；`project/backend/bh-*/src/main/resources/application-compose.yml` ×5（compose profile 配置）；`fenzhi/XZ/XZ-8.md`；`fenzhi/changes/T-103-compose.md`；`docs/分支命名.md`（登记已完成 + XZ-7 回填） |
| 前置依赖 | T-161（后端骨架）、T-102（前端骨架）、R-017 处置（lb:// 未通，网关 compose 路由用服务名直连 URI，见 §5） |
| 批准状态 | 已批准（2027-01-01；用户原话：「执行」） |

## 1. 变更说明

- **目标（一句话、可验证）**：`docker compose -f deploy/docker-compose.yml up -d` 一键起全栈（mysql/redis/rabbitmq/nacos + 网关 + 4 业务服务 + frontend nginx 共 10 容器），仅 gateway(8080) 与 frontend(80) 暴露端口，经 Nginx `curl http://localhost/api/v1/health/{svc}` 全部 200，`/uploads/` 不可直达（404）。
- **做什么（范围）**：
  1. `deploy/docker-compose.yml`：10 服务 + 命名卷（`bh_mysql`、`bh_nacos`、`bh_rabbitmq`、`bh_redis`、`bh_uploads`）+ healthcheck（mysql ping / nacos HTTP / redis ping / rabbitmq / 各服务 actuator health）+ 依赖顺序（服务 depends_on nacos/mysql healthy）；**仅 gateway 与 frontend 有宿主端口映射**；`bh_uploads` 卷只挂 bh-trade `/data/uploads`；敏感项走 `.env`（`COMPOSE_PROJECT_NAME`、MySQL root 口令、Nacos token）；
  2. `deploy/Dockerfile.backend`：多阶段——`maven:3.9-eclipse-temurin-21` 构建（`mvn -pl <module> -am package`，ARG 服务名）→ `eclipse-temurin:21-jre` 运行（ copies jar，`SPRING_PROFILES_ACTIVE=local,compose`）；
  3. `deploy/Dockerfile.frontend`：`node:22` 构建（npm ci + build）→ `nginx:alpine` + `nginx.conf`；
  4. `deploy/nginx.conf`：`location /api/` → `proxy_pass http://bh-gateway:8080`（透传 Authorization/X-Request-Id）、`client_max_body_size 60m`、`proxy_read_timeout 60s`；**不映射上传目录**；SPA `try_files` 回退 index.html；静态资源缓存头；
  5. `deploy/.env.example`：口令/Token 占位（不入库真实值）；
  6. 5 服务 `application-compose.yml`（compose profile，`SPRING_PROFILES_ACTIVE=local,compose` 后位覆盖）：nacos → `nacos:8848`（去 127.0.0.1 pin）；**网关路由 URI → 服务名直连 `http://bh-iam:8081` 等**（R-017：`lb://` 订阅空未修，compose 内用 Docker DNS 直连，行为与已验收的直连探活一致）；4 服务 actuator 全暴露供 healthcheck；数据源连接串占位（`jdbc:mysql://mysql:3306/bh_xxx?createDatabaseIfNotExist=true&serverTimezone=UTC`，实际接入随 T-110+ 业务卡）。
- **不做什么（非范围）**：服务数据源/JPA/MyBatis 接入（业务卡）；Sentinel Dashboard（可选服务，注释留位）；生产化（Nacos 集群/主从）；前端 E2E 环境；修改既有默认 profile 行为。
- **风险与回滚**：均为新增文件；镜像首建耗时（maven 构建下载依赖）；回滚 = `git revert` + `docker compose down -v`。

## 2. 开工前检查

- [x] 变更包已完整输出给用户，并收到明确批准（原话：「执行」；时间：2027-01-01）
- [x] 任务卡 T-103 在 `task-breakdown.md` §3 在案
- [x] 冻结基线核对：服务清单/端口/卷/反代按 §1.1/§2.1/§8/§13；仅 gateway+frontend 暴露端口
- [x] 分支已建并登记：`docs/分支命名.md` §3/§4（XZ-8）+ `fenzhi/XZ/XZ-8.md`
- [x] 写入路径明确；预计 ~350 行配置（compose ~150 + nginx ~60 + Dockerfile ×2 + compose profile ×5 + env）
- [x] **CI 文件核对**（用户指令）：本变更不触碰 `ci.yml`/`scripts/ci`，无路径残留风险

## 2.1 批准记录

| 轮次 | 时间 | 用户原话 | 处理 |
| --- | --- | --- | --- |
| 1 | 2027-01-01 | 「执行」 | 通过；按 §4 步骤 1–5 实施 |

## 3. 文件变更清单

| 文件路径 | 新增/修改 | 用途说明 |
| --- | --- | --- |
| `deploy/docker-compose.yml` | 新增 | 10 服务编排 + 卷 + healthcheck + 依赖顺序 |
| `deploy/Dockerfile.backend` | 新增 | 后端多阶段构建（ARG 模块名） |
| `deploy/Dockerfile.frontend` | 新增 | 前端构建 + nginx |
| `deploy/nginx.conf` | 新增 | 反代 /api → 网关、60m 体积、SPA 回退 |
| `deploy/.env.example` | 新增 | 口令/Token 占位 |
| `project/backend/bh-*/src/main/resources/application-compose.yml` ×5 | 新增 | compose profile：nacos 地址/网关直连路由/actuator |
| `project/backend/pom.xml` + 4 服务 pom | 修改 | springdoc-openapi-starter-webmvc-ui 3.3.1（版本管理入聚合 POM） |
| `project/backend/bh-gateway/src/main/resources/application{,-local,-compose}.yml` | 修改 | 各加 4 条 /docs/{svc}/** 文档路由（RewritePath 去前缀） |
| `deploy/nginx.conf`、`deploy/docker-compose.yml` | 修改 | Nginx /docs/ 反代；4 服务 SPRINGDOC_SWAGGER_UI_CONFIG_URL/URL 环境变量 |
| `fenzhi/XZ/XZ-8.md`、`fenzhi/changes/T-103-compose.md`、`docs/分支命名.md` | 新增/修改 | 过程留痕（含 XZ-7 回填） |

## 4. 实施步骤与进度

| # | 步骤 | 产物 | 验证命令 / 判定标准 | 完成 |
| --- | --- | --- | --- | --- |
| 1 | docker-compose.yml + .env.example + nginx.conf + Dockerfile ×2 | 编排文件 | `docker compose config` 通过（需 .env 值）；`!.env.example` 加 .gitignore 例外 | [x] |
| 2 | 5 服务 application-compose.yml | compose profile | `mvn -f project/backend/pom.xml test` 仍绿（TEST PASS） | [x] |
| 3 | 构建并起全栈：`docker compose up -d --build` | 10 容器 | 10 容器全部 healthy（实测）；宿主端口仅 80/8080（compose ps 确认） | [x] |
| 4 | 端到端探活：经 Nginx 4 条探活路由；/uploads 404；前端页面 200 | 运行证据 | 4 探活均 `{status:UP}`；`/uploads/` → 404；`/` → 200 | [x] |
| 5 | 收尾：全栈保留运行供验收点验；变更包/分支记录勾完；越权核对 | 汇总 | 越权核对见分支记录 | [x] |

## 5. 验证汇总（完成前填写）

- [x] `docker compose config` 通过；**10 容器全部 healthy**
- [x] 经 Nginx：4 探活 `{status:UP}`；`/uploads/` 404；前端 `/` 200
- [x] `mvn test` 全绿（compose profile 不影响既有行为）
- [x] springdoc（用户追加）：经 Nginx `http://localhost/docs/{iam,bounty,trade,support}/swagger-ui/index.html` 均 200；`/v3/api-docs` 返回真实 OpenAPI JSON（body `{"` 抽样判定，非 SPA 回退）
- [ ] markdownlint 0 issues（提交前复跑）；CI 绿（PR 后）

## 6. 交付与收尾（完成或移交前勾选）

- [x] 分支记录已更新：`fenzhi/XZ/XZ-8.md`
- [x] Handoff 已写并引用本变更包：`docs/handoffs/H-011-g4-compose.md`
- [ ] PR 描述引用本变更包并注明用户批准信息（用户验收确认后才提交/开 PR）
- [ ] 无越权写入（`git status --porcelain` 核对）
- [ ] 回滚方式已写明（`git revert` + `docker compose down -v`）

## 7. 变更过程记录（追加）

| 时间 | 事件 | 处理 |
| --- | --- | --- |
| 2027-01-01 | T-102 已合并（PR #12 → `1e9a3a1`），用户验收并指示开始下一环节（路线图顺序：T-103 Compose） | 建分支 XZ-8 并登记（含 XZ-7 回填），输出本包等待批准 |
| 2027-01-01 | 实施问题（均解决）：①生成脚本路径基准错 → 以仓库根重生成；②`.env.example` 被 `.gitignore` 的 `.env.*` 误伤 → 加 `!.env.example` 例外；③宿主 8080-8084 被 XZ-6 遗留本地服务占用 → 清理后 Compose 接管；④nginx.conf 误用 compose 的 `$$` 转义 → sed 改单 `$` 并重启前端容器 | 全部实测修复，端到端验证通过 |
| 2027-01-01 | **R-017 解决（用户定位根因）**：网关 application-local.yml 缺顶层 `spring:` 键（配置静默失效，非 nacos-client 缺陷）——补键 + compose 解除 ip pin + 路由切回 lb://；顺手修复 nginx DNS 缓存（resolver 127.0.0.11）与 compose Nacos admin 鉴权；验收全过（4 探活 lb:// UP、下线 2s 摘除/恢复 4s、网关自注册）| watch 实验已回滚；详见 `docs/待处理问题.md` R-017 |
| 2027-01-01 | **范围追加（用户指令）**：「添加swagger（可能名字有误）供我查看接口状态」→ 集成 springdoc-openapi 3.3.1（基线 §1.2 既有规划，仅 local/demo 开启）：4 服务加依赖 + 网关 /docs/{svc} 路由 + Nginx /docs 反代 + compose env 定位 config-url；**实施中假阳性教训**：/uploads 式状态码检查被 SPA 回退 200 混淆，改以响应体抽样（JSON `{"` 开头）判定 | 实测 4 服务 ui/api-docs/config 均 200 且 api-docs 返回真实 JSON；入口见 §5 验证汇总 |
