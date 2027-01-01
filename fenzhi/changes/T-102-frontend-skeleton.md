# 变更包（Change Package）— T-102 · 前端骨架（project/frontend/）

> 规则：`docs/04-process/development-process.md` §3.1；批准闸门 §3.1.2（本文输出给用户并获批准前，不生成/修改任何代码）。
> 附带：本分支一并提交 `docs/04-process/g4-g6-roadmap.md`（用户指令落档的 G4–G6 路线图，纯文档，随本卡提交推送）。

| 字段 | 内容 |
|---|---|
| 变更 ID | T-102 |
| 分支 | `XZ-7`（XZ / 新增，feat；基于 `e14f3f1`） |
| 分支记录 | `fenzhi/XZ/XZ-7.md` |
| Owner | 接手 G4 的开发 AI（Frontend） |
| 创建日期 | 2027-01-01 |
| 状态 | 未开始（等待批准） |
| 变更类型 | 新增 feat |
| 关联需求 | NFR-05（桌面优先 ≥1024px）、ARCHITECTURE §10（前端约定）、T-102 验收标准（task-breakdown §3） |
| 契约 / 设计 | `ARCHITECTURE.md` §1.2（Vue 3.5 + Vite 8 + Vue Router 5 + Pinia 4 + Element Plus 2.14 + Vitest 5）、§10（前端目录与请求/守卫/下载/令牌约定）、`docs/02-design/design-tokens.md`（tokens.css 落地）、`page-flow.md`（23 路由）、`api-contract.md`（错误码/枚举） |
| 允许写入路径 | `project/frontend/**`；`docs/04-process/g4-g6-roadmap.md`（已落档，随本分支提交）；`fenzhi/XZ/XZ-7.md`；`fenzhi/changes/T-102-frontend-skeleton.md`；`docs/分支命名.md`（登记，已完成） |
| 前置依赖 | T-161（已合并）；契约冻结（G2） |
| 批准状态 | 已批准（2027-01-01；用户原话：「执行」） |

## 1. 变更说明

- **背景**：后端骨架与网关已就绪（PR #8/#10/#11），前端仅有静态原型（`fenzhi/ui-prototype/`）；按基线 §10 建 Vue 3 SPA 骨架，为 T-140~147 业务页面奠基。
- **目标（一句话、可验证）**：`project/frontend/` 可 `npm run dev` 运行的 Vue 3 + JavaScript 空壳站点——登录/注册页可用、三布局 + 路由守卫生效（未登录跳 `/login?redirect=`、无角色显 403）、403/404 页、tokens.css 对齐 design-tokens、Vitest 基建可用。
- **做什么（范围）**：
  1. 工程基建：Vite 8 + Vue 3.5 + Vue Router 5 + Pinia 4 + Element Plus 2.14 + Axios + Vitest 5 + Vue Test Utils + ESLint/Prettier；**纯 JavaScript（无 TypeScript/vue-tsc，package.json 无 type-check）**；
  2. `styles/tokens.css` + `base.css`（对照 design-tokens.md 语义色/字号/间距/圆角/状态标签配色，`--bh-*` 前缀）；
  3. `utils/`：`http.js`（Axios 实例：统一 Authorization 头、响应解包 `{code,data,traceId}`、错误码→提示、401 清 `bh_token` 跳 `/login?redirect=`、429 读 Retry-After、503 提示重试）、`format.js`（时间 `YYYY-MM-DD HH:mm` 东八区、积分整型、空值 —）、`download.js`（Blob + Content-Disposition 解析 + revokeObjectURL）；
  4. `stores/`：`auth.js`（token/user/roles，localStorage `bh_token`）、`notice.js`（未读数）、`meta.js`（分类/技能标签缓存）；
  5. `router/`：23 路由表（page-flow.md）+ 全局守卫（requiresAuth/roles/title）+ 401 处理；
  6. `layouts/` 三套（PublicLayout 顶栏 / MemberLayout 侧栏+顶栏 / AdminLayout，菜单按角色可见性矩阵）；
  7. `components/`：StatusTag（图标+文字+语义色）/EmptyState/ErrorState/PageHeader/ConfirmDialog/RoleGate；
  8. `views/`：Login/Register/403/404 四个可用页 + 业务路由占位页（四态占位，待 T-140~147 填充）；
  9. `api/` 空模块骨架（auth/bounty/delivery/dispute/ledger/notice/admin/reporting 8 文件占位 + JSDoc 注明以契约为准）；
  10. Vitest 基建：`router` 守卫与 `utils/format` 的最小单测；ESLint（vue3 essential + prettier）。
- **不做什么（非范围）**：业务页面实现（T-140~147）；mock 全量接口（仅基建占位）；E2E（T-131）；不改后端与 CI（前端 job CI 自动探测 `project/frontend/package.json`，已在 ADR-0013 适配）。
- **风险与回滚**：均为 `project/frontend/` 新增文件，回滚 = `git revert`；Node 版本本机 v22（基线 24 LTS，兼容），CI 用 Node 20/24 按工作流现有 setup。

## 2. 开工前检查

- [x] 变更包已完整输出给用户，并收到明确批准（原话：「执行」；时间：2027-01-01）
- [x] 任务卡 T-102 在 `task-breakdown.md` §3 在案，验收标准明确
- [x] 冻结基线核对：目录/技术栈/写法严格按 §1.2/§10（Vue3+JS、`<script setup>`、禁 TS 语法）
- [x] 设计已确认（design-tokens/page-flow/api-contract G2 定稿）
- [x] 分支已建并登记：`docs/分支命名.md` §3/§4（XZ-7）+ `fenzhi/XZ/XZ-7.md`
- [x] 写入路径明确；规模预计 ~600 行有效代码 + 配置（超 400 行申请 `size:exception`，同先例）
- [x] 路线图文档 `g4-g6-roadmap.md` 已落档（用户指令，随本分支提交，纯文档不占代码规模）

## 2.1 批准记录

| 轮次 | 时间 | 用户原话 | 处理 |
| --- | --- | --- | --- |
| 1 | 2027-01-01 | 「执行」 | 通过；按 §4 步骤 1–5 实施 |

## 3. 文件变更清单（节选，~45 个文件）

| 文件路径 | 新增/修改 | 用途说明 |
| --- | --- | --- |
| `docs/04-process/g4-g6-roadmap.md` | 新增 | G4–G6 路线图（用户指令落档，随本分支提交） |
| `project/frontend/package.json` / `vite.config.js` / `index.html` | 新增 | 工程入口（Vite dev 代理 /api → localhost:8080 网关） |
| `.eslintrc`（或 eslint.config）/ `.prettierrc` / `vitest` 配置 | 新增 | 质量基建 |
| `src/styles/tokens.css`、`base.css` | 新增 | design-tokens 落地 |
| `src/utils/http.js`、`format.js`、`download.js` | 新增 | 请求/格式化/下载三件套 |
| `src/stores/auth.js`、`notice.js`、`meta.js` | 新增 | Pinia 三 store |
| `src/router/index.js` + 守卫 | 新增 | 23 路由 + requiresAuth/roles/title |
| `src/layouts/*.vue` ×3 | 新增 | 三布局 + 角色菜单矩阵 |
| `src/components/*.vue` ×6 | 新增 | 通用组件 |
| `src/views/` Login/Register/Forbidden/NotFound + 业务占位 | 新增 | 可用页 + 占位 |
| `src/api/*.js` ×8 | 新增 | 请求模块骨架（JSDoc） |
| `src/**/*.spec.js` 最小单测 | 新增 | 守卫/format 测试 |

## 4. 实施步骤与进度

| # | 步骤 | 产物 | 验证命令 / 判定标准 | 完成 |
| --- | --- | --- | --- | --- |
| 1 | 工程脚手架（Vite/Vue/Router/Pinia/Element Plus/Vitest/ESLint/Prettier + dev 代理） | 可 dev 启动 | dev server http=200 `<title>BountyHub</title>`；build ✓ built | [x] |
| 2 | tokens.css + base.css + 三 utils + 三 stores | 样式与工具层 | format 单测 4 例绿；401 跳转经守卫用例覆盖 | [x] |
| 3 | 路由 23 条 + 守卫 + 三布局 + 通用组件 ×6 | 导航骨架 | 守卫单测 4 例绿（含 redirect query、403、标题、404 兜底） | [x] |
| 4 | Login/Register/403/404 四页 + 业务占位页 | 可点验页面 | 四页落盘（校验规则与 ui-spec 口径一致）；验收时浏览器点验 | [x] |
| 5 | 全量验证 + 收尾：build/lint/test:unit；变更包/分支记录勾完；lint；越权核对 | 汇总 | 三命令绿；markdownlint 0 issues；`git status` 无越权 | [ ] |

## 5. 验证汇总（完成前填写）

- [x] `npm run build`：✓ built（Rolldown，1.4s）
- [x] `npm run lint`：PASS；`npm run format:check`：通过
- [x] `npm run test:unit -- --run`：10 tests / 3 files 全绿（守卫 4 + format 4 + notice 轮询 2）
- [x] `npm run dev`：http 200（curl 实测标题 BountyHub；验证后已停止）
- [ ] markdownlint（本分支 md）0 issues（提交前复跑）；CI `ci-required` 绿（PR 后验证）

## 6. 交付与收尾（完成或移交前勾选）

- [x] 分支记录已更新：`fenzhi/XZ/XZ-7.md`
- [x] Handoff 已写并引用本变更包：`docs/handoffs/H-010-g4-frontend-skeleton.md`
- [ ] PR 描述引用本变更包并注明用户批准信息（用户验收确认后才提交/开 PR）
- [ ] 无越权写入（`git status --porcelain` 核对）
- [ ] 回滚方式已写明（`git revert`）

## 7. 变更过程记录（追加）

| 时间 | 事件 | 处理 |
| --- | --- | --- |
| 2027-01-01 | 用户确认将 G4–G6 路线图落档（`docs/04-process/g4-g6-roadmap.md`），并随本环节（T-102）一起提交推送；开启 T-102 | 建分支 XZ-7 并登记，输出本包等待批准 |
| 2027-01-01 | 实施问题（均解决）：①MemberLayout 模板内联多语句 + `$router` 编译错误 → 提取 logout()；②ESLint 浏览器全局（window/document/localStorage/URL/定时器）报 no-undef → flat config 补 globals；③prettier 重排后二次替换需按新文本定位 | 修复后 build/lint/format/test 四绿 |
