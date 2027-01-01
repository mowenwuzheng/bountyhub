# 分支记录 — XZ-7

> 按 `docs/分支命名.md` §1.7 要求建立；本分支未获用户验收确认前不 commit / 不 push / 不开 PR / 不触发 CI（§1.6）。

## 1. 基本信息

| 字段 | 内容 |
|---|---|
| 分支 | `XZ-7`（XZ / 新增，对应提交 type `feat`） |
| 关联任务卡 | T-102（前端骨架）+ 用户指令的路线图落档 |
| Owner | 接手 G4 的开发 AI（Frontend） |
| 开分支日期 | 2027-01-01 |
| 基于提交 | `e14f3f1`（main 最新，PR #11 合并提交） |
| 状态 | 进行中（实施完成，待用户验收确认） |

## 2. 背景与目的

后端骨架与网关已就绪（T-161 三切片合并）。本分支承接 ①G4–G6 路线图落档（`docs/04-process/g4-g6-roadmap.md`，用户指令，随本分支提交）②T-102 前端骨架：`project/frontend/` Vite + Vue 3 + JavaScript 空壳站点，为 T-140~147 业务页面奠基。

## 3. 规范核对与提交信息

- 冻结基线核对：技术栈/目录/写法严格按 `ARCHITECTURE.md` §1.2/§10——Vue 3 + JavaScript（无 TypeScript/vue-tsc、`<script setup>`）、tokens.css 对照 design-tokens.md、路由对照 page-flow.md 23 路由。
- 计划提交信息（用户验收后才提交）：`feat(frontend): 前端骨架与 G4-G6 路线图落档（T-102）`。
- 变更包：`fenzhi/changes/T-102-frontend-skeleton.md`（批准闸门 §3.1.2）。

## 4. 变更内容

（已实施，详见变更包 §3；~50 个文件）

- 工程基建：`package.json`（四脚本）、`vite.config.js`（dev 代理 /api→网关 + vitest jsdom）、`eslint.config.js`（flat + 浏览器 globals）、`.prettierrc.json`、`index.html`、`src/main.js`（Pinia/Router/ElementPlus 装配 + 401 钩子注入）、`src/App.vue`
- 样式：`src/styles/tokens.css`（--bh-* 全量令牌 + Element Plus 对齐）、`base.css`
- 工具：`src/utils/http.js`（Bearer 头/解包/blob 透传/错误码提示/401 钩子/429 Retry-After/503 提示）、`format.js`、`download.js`
- 状态：`src/stores/auth.js`、`notice.js`（30s 轮询可注入 fetcher）、`meta.js`
- 路由：`src/router/index.js`（23 路由 + requiresAuth/roles/title 守卫，工厂形式可注入 memory history）
- 布局 ×3 + 组件 ×6 + 视图 ×5（Login/Register/Forbidden/NotFound/Placeholder）+ `src/api/` ×8
- 单测 ×3 文件 10 例；依赖锁定 package-lock.json（npm 实装 257 包）

## 5. 设计说明

- **401 链路解耦**：http.js 暴露 `setUnauthorizedHandler` 钩子，main.js 注入「清 token + router.push(/login?redirect=)」，避免循环依赖且便于单测替换。
- **路由工厂**：`createAppRouter(history)` 支持单测注入 memory history；守卫直接复用生产逻辑测试。
- **轮询可测**：notice store `startPolling(fetcher, interval)` 注入 fetcher，fake timers 验证立即拉取+间隔刷新+容错。
- **版本策略**：npm 自解析最新稳定版本并锁定 package-lock（避免手写版本号失配）；本机 Node 22 与 CI 兼容。

## 6. 影响范围与兼容性

仅新增文件（`project/frontend/` + 1 个路线图文档）；CI 前端 job 首次实跑。

## 7. 验证记录

- `npm run test:unit`：3 files / 10 tests 全绿
- `npm run build`：✓ built（Rolldown）
- `npm run lint`：PASS；`npx prettier --check`：通过
- `npm run dev`：curl http=200、标题 BountyHub（验证后停止）
- 越权核对：`git status` 仅 `project/frontend/**` + 路线图文档 + 过程留痕

## 8. 风险与回滚

- 风险：依赖首次安装（网络）；CI 前端 job 首次实跑。
- 回滚：`git revert` 本分支合并提交（均为新增文件）。

## 9. 提交 / PR / 合并记录

无（未获用户验收确认，保持本地）。

## 10. 自查清单

- [x] 纯 JavaScript（无 TS 语法/vue-tsc/type-check），`<script setup>` 全覆盖
- [x] tokens.css 与 design-tokens.md 一致（`--bh-*`，禁硬编码色）
- [x] 23 路由 + 守卫：未登录跳 `/login?redirect=`、无角色 403（单测断言）
- [x] build/lint/format:check/test:unit 四命令绿
- [x] 变更包全部勾完并附证据后才请求验收（仅 PR 描述一项留待验收后）
