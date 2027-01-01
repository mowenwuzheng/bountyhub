# Handoff H-010-g4-frontend-skeleton

| 字段 | 内容 |
|---|---|
| From（发起角色） | Frontend（接手 G4 的开发 AI） |
| To（接收角色） | Orchestrator（转用户 / 后续 G4 Frontend、QA） |
| 任务 ID | T-102（前端骨架）+ 用户指令的 G4–G6 路线图落档 |
| 日期 | 2027-01-01 |
| 状态 | 完成（待用户验收确认；验收前不 commit / 不 push / 不开 PR / 不触发 CI） |
| bounce 轮次 | 0 |
| 关联提交 / 分支 | `XZ-7`（基于 `e14f3f1`，本地未提交） |
| 变更包 | `fenzhi/changes/T-102-frontend-skeleton.md`（已获用户批准，原话「执行」见其 §2.1） |
| 分支记录 | `fenzhi/XZ/XZ-7.md` |

## 1. 已完成内容

- **G4–G6 路线图落档**（用户指令）：`docs/04-process/g4-g6-roadmap.md` v1.0——六阶段环节清单（Iteration 0 收尾 → 三轮业务闭环 → 微服务化增量 → G5/G6）+ 进度坐标，随本分支提交。
- **T-102 前端骨架**（`project/frontend/`，纯 JavaScript + `<script setup>`，无 TS）：
  - 基建：Vite（dev 代理 `/api`→网关 8080）、ESLint flat config（vue3 essential + 浏览器 globals）、Prettier、Vitest（jsdom）、package-lock 锁定（npm 自解析最新稳定版，257 包）；
  - `styles/tokens.css`：`--bh-*` 全量令牌（语义色/中性色/字号/间距/圆角/阴影）+ Element Plus 变量对齐；
  - `utils/http.js`：Bearer 头、`{code,data,traceId}` 解包、blob 透传、错误码提示（含 429 Retry-After、503 提示）、**401 钩子**（`setUnauthorizedHandler`，main.js 注入清 token + 跳 `/login?redirect=`）；
  - `utils/format.js`（东八区 `YYYY-MM-DD HH:mm`/积分/空值 —）、`download.js`（Blob + Content-Disposition 解析 + revokeObjectURL）；
  - `stores/`：auth（token/user/roles + localStorage）、notice（未读 30s 轮询，fetcher 可注入便于单测）、meta（分类/标签缓存）；
  - `router/`：23 路由（page-flow.md §2 逐条对应）+ 守卫（requiresAuth→登录携带 redirect、roles→403、title），工厂形式支持单测注入 memory history；
  - `layouts/` 三套（Public/Member/Admin，菜单按角色显隐，退出清登录态）+ `components/` 六个（StatusTag 图标+文字+语义色/EmptyState/ErrorState(带 traceId+重试)/PageHeader/ConfirmDialog/RoleGate）；
  - `views/`：Login/Register（字段级校验文案按 ui-spec 口径）/403/404 可用页 + 业务路由占位页（T-140~147 填充）；
  - `api/` 八模块骨架（auth/bounty/delivery/dispute/ledger/notice/admin/reporting，JSDoc 注明以契约为准）。
- 单测 3 文件 10 例：守卫 4（redirect/403/标题/404 兜底）+ format 4 + notice 轮询 2。

## 2. 产物清单（Artifacts）

| 路径 | 类型 | 说明 |
|---|---|---|
| `project/frontend/**` | 新增 ~50 文件 | 前端工程（含 package-lock.json 锁定） |
| `docs/04-process/g4-g6-roadmap.md` | 新增 | G4–G6 路线图（用户指令） |
| `fenzhi/XZ/XZ-7.md`、`fenzhi/changes/T-102-frontend-skeleton.md` | 新增 | 过程留痕 |
| `docs/task-board.md`、`docs/handoffs/index.md` | 待 Orchestrator 更新 | T-102 进度、H-010 登记 |

## 3. 验证记录（真实执行）

| 验证项 | 命令 / 方式 | 结果 |
|---|---|---|
| 单元测试 | `npm run test:unit` | 3 files / 10 tests 全绿 |
| 构建 | `npm run build` | ✓ built（Rolldown） |
| lint / 格式 | `npm run lint`、`npx prettier --check` | PASS / 通过 |
| dev 启动 | `npx vite` + curl | http 200，标题 BountyHub（验证后停止） |
| 越权核对 | `git status --porcelain` | 仅 `project/frontend/**` + 路线图 + 过程留痕 |

> 实施中问题（均解决并留痕变更包 §7）：①MemberLayout 内联多语句 + `$router` 编译错误→提取 logout()；②ESLint 浏览器全局 no-undef→flat config 补 globals；③prettier 重排后二次文本替换需按新内容定位。

## 4. 下游必读

- **T-140~147（业务页面）**：页面按路由 meta 填充 `views/`；请求一律走 `utils/http.js`；下载走 `utils/download.js`；按钮显隐按服务端 `viewer.*` + RoleGate；状态标签用 StatusTag（图标+文字+语义色）。
- **QA（T-131）**：守卫行为已有单测（memory history 工厂），E2E 可复用 `/login?redirect=` 语义。
- **DevOps**：`project/frontend/package.json` 已被 CI 探测（ADR-0013 路径），`build`/`lint`/`format:check`/`test:unit` 四脚本齐备；Node 版本本机 22、CI setup-node 用工作流现有版本。

## 5. 遗留与说明

1. 业务页面均为占位（PlaceholderView），四态骨架在各自任务卡内实装。
2. `api/` 模块字段以 `contracts/api-contract.md` 为准，联调期如需 mock 在 `src/mocks/` 补充（不得改契约迁就实现）。
3. `docs/task-board.md` / `handoffs/index.md` 由 Orchestrator 在用户验收后统一更新。

## 6. 版本记录

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2027-01-01 | T-102 交付 + 路线图落档（待用户验收确认后提交） |
