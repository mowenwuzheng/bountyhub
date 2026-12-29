# 设计令牌（Design Tokens）— BountyHub

| 字段 | 内容 |
|---|---|
| 版本 | v0.1（G2，界面/交互设计 Agent） |
| 日期 | 2026-12-29 |
| 任务 | T-005 |
| 说明 | 本轮按 R-003 仅产出 Markdown；本文件的令牌一一对应 `frontend/src/styles/tokens.css` 的 CSS 变量（前缀 `--bh-*`），后续可无损转写为 `design-tokens.json` |
| 对比度 | 所有正文文字与背景组合 ≥ 4.5:1（WCAG 2.1 AA）；大号/图标 ≥ 3:1；**状态不得仅靠颜色表达**（必须配图标与文字） |

## 1. 颜色令牌

### 1.1 语义色（前景 / 填充）

| 令牌 | 色值 | 用途 | 对比度说明（对 `#FFFFFF` 背景） |
|---|---|---|---|
| `--bh-color-primary` | `#2563EB` | 主按钮填充、链接、选中态、主进度条 | 白字于主色 5.17:1 ✓ |
| `--bh-color-primary-hover` | `#1D4ED8` | 主按钮 hover/active | 6.7:1 ✓ |
| `--bh-color-primary-soft` | `#EFF6FF` | 主色浅底（选中行、提示条背景、标签底） | 其上文字用 `--bh-color-text-primary` 或 `--bh-color-primary`（5.17:1 ✓） |
| `--bh-color-success` | `#15803D` | 成功文字/图标/标签文字；成功按钮填充（白字 5.02:1 ✓） | 5.02:1 ✓ |
| `--bh-color-success-soft` | `#F0FDF4` | 成功标签/提示条浅底 | 其上用 `#15803D` |
| `--bh-color-warning` | `#B45309` | 警告文字/图标/标签文字 | 7.03:1 ✓ |
| `--bh-color-warning-soft` | `#FFFBEB` | 警告浅底 | 其上用 `#B45309` |
| `--bh-color-danger` | `#DC2626` | 危险文字/图标/危险按钮填充（白字 4.83:1 ✓） | 4.83:1 ✓ |
| `--bh-color-danger-soft` | `#FEF2F2` | 危险浅底、驳回理由提示 | 其上用 `#B91C1C` |
| `--bh-color-danger-strong` | `#B91C1C` | 危险文字（小字号/浅底上） | 6.3:1 ✓ |
| `--bh-color-info` | `#0E7490` | 信息文字/图标/标签文字 | 5.36:1 ✓ |
| `--bh-color-info-soft` | `#ECFEFF` | 信息浅底 | 其上用 `#0E7490` |

### 1.2 中性色（背景 / 文字 / 边框）

| 令牌 | 色值 | 用途 |
|---|---|---|
| `--bh-color-bg-page` | `#F1F5F9` | 页面背景 |
| `--bh-color-bg-surface` | `#FFFFFF` | 卡片、表格、弹窗表面 |
| `--bh-color-bg-subtle` | `#F8FAFC` | 表头、空态底、代码/链接展示底 |
| `--bh-color-bg-hover` | `#F1F5F9` | 列表行 hover |
| `--bh-color-border` | `#E2E8F0` | 分割线、输入框默认边框 |
| `--bh-color-border-strong` | `#CBD5E1` | 输入框 hover、卡片描边加强 |
| `--bh-color-text-primary` | `#0F172A` | 标题、正文（17.4:1 ✓） |
| `--bh-color-text-secondary` | `#475569` | 辅助说明、表头、时间（7.5:1 ✓） |
| `--bh-color-text-tertiary` | `#64748B` | 占位符、次要元信息（5.3:1 ✓） |
| `--bh-color-text-disabled` | `#94A3B8` | 仅禁用态（**不可承载关键信息**） |
| `--bh-color-text-inverse` | `#FFFFFF` | 深色/主色填充上的文字 |
| `--bh-color-overlay` | `rgba(15, 23, 42, 0.45)` | 弹窗遮罩 |

### 1.3 状态标签配色（图标 + 文字，禁止仅色块）

| 枚举/语义 | 文字色 | 底 | 图标（Element Plus 建议） | 文案 |
|---|---|---|---|---|
| 悬赏 `DRAFT` | `--bh-color-text-secondary` | `#F1F5F9` | EditPen | 草稿 |
| 悬赏 `OPEN` | `--bh-color-primary` | `primary-soft` | Promotion | 招募中 |
| 悬赏 `IN_PROGRESS` | `--bh-color-info` | `info-soft` | Loading（静态） | 进行中 |
| 悬赏 `PENDING_ACCEPTANCE` | `--bh-color-warning` | `warning-soft` | Clock | 待验收 |
| 悬赏 `DISPUTED` | `--bh-color-danger-strong` | `danger-soft` | WarningFilled | 争议中 |
| 悬赏 `COMPLETED` | `--bh-color-success` | `success-soft` | CircleCheck | 已完成 |
| 悬赏 `CANCELLED` | `--bh-color-text-tertiary` | `#F1F5F9` | CircleClose | 已取消 |
| 交付轮次 `SUBMITTED` / `ACCEPTED` / `REJECTED` | warning / success / danger-strong（同悬赏配色法则） | 对应 soft | Clock / CircleCheck / CircleClose | 待验收 / 已验收 / 已驳回 |
| 申请 `PENDING` / `SELECTED` / `NOT_SELECTED` / `CLOSED` | primary / success / text-tertiary / text-tertiary | 对应 soft/中性 | Hourglass / Check / Close / Lock | 待处理 / 已入选 / 未入选 / 已关闭 |
| 争议 `PENDING` / `ARBITRATING` / `RESOLVED` | warning / info / success | 对应 soft | Timer / Loading / CircleCheck | 待仲裁 / 仲裁中 / 已裁决 |
| 附件 `STAGED` / `BOUND` | warning / success | 对应 soft | Paperclip / Lock | 待绑定 / 已绑定 |
| 角色 `ARBITER` / `ADMIN` | info / primary | 对应 soft | Stamp / Setting | 仲裁员 / 管理员 |

## 2. 字体与字号

```css
--bh-font-family: "Inter", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif;
--bh-font-family-mono: ui-monospace, "JetBrains Mono", "Consolas", monospace; /* 流水号、ID、traceId */
--bh-font-size-12: 12px;  /* 辅助说明、时间、角标 */
--bh-font-size-13: 13px;  /* 表格紧凑、标签 */
--bh-font-size-14: 14px;  /* 正文基准 */
--bh-font-size-16: 16px;  /* 卡片标题、正文重点 */
--bh-font-size-20: 20px;  /* 页面区块标题 */
--bh-font-size-24: 24px;  /* 页面标题 */
--bh-font-size-30: 30px;  /* 首页/空态大标题、关键数字 */
--bh-line-height-base: 1.6;
--bh-line-height-tight: 1.35;  /* 标题 */
--bh-font-weight-regular: 400;
--bh-font-weight-medium: 500;
--bh-font-weight-semibold: 600;
```

| 层级 | 字号 / 字重 / 行高 | 用途 |
|---|---|---|
| H1 | 24 / 600 / 1.35 | 页面标题（每页 1 个） |
| H2 | 20 / 600 / 1.35 | 区块标题 |
| H3 | 16 / 600 / 1.35 | 卡片标题、弹窗标题 |
| Body | 14 / 400 / 1.6 | 正文、表单、表格 |
| Small | 12 / 400 / 1.5 | 辅助信息、时间、计数 |
| Metric | 30 / 600 / 1.2 | 钱包数字、概览指标 |

## 3. 间距、圆角、阴影、层级

```css
/* 间距刻度（4 的倍数） */
--bh-space-1: 4px;  --bh-space-2: 8px;  --bh-space-3: 12px; --bh-space-4: 16px;
--bh-space-5: 20px; --bh-space-6: 24px; --bh-space-8: 32px; --bh-space-10: 40px;

/* 圆角 */
--bh-radius-sm: 4px;   /* 标签、输入框内元素 */
--bh-radius-md: 6px;   /* 按钮、输入框、卡片内元素 */
--bh-radius-lg: 8px;   /* 卡片、弹窗 */
--bh-radius-pill: 999px; /* 状态胶囊、头像 */

/* 阴影 */
--bh-shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
--bh-shadow-md: 0 4px 12px rgba(15, 23, 42, 0.10);
--bh-shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.16);

/* 层级 */
--bh-z-dropdown: 1000; --bh-z-sticky: 900; --bh-z-drawer: 2000; --bh-z-dialog: 2100; --bh-z-message: 3000;

/* 控件尺寸（桌面） */
--bh-control-height-sm: 28px; --bh-control-height-md: 36px; --bh-control-height-lg: 40px;
--bh-table-row-height: 48px; --bh-table-row-height-compact: 40px;
--bh-sidebar-width: 240px; --bh-topbar-height: 56px; --bh-content-max-width: 1200px;
```

| 元素 | 规格 |
|---|---|
| 卡片 | 背景 `surface`，边框 `1px solid var(--bh-color-border)`，圆角 `lg`，内边距 `24px`（紧凑 `16px`），无阴影或 `shadow-sm` |
| 主按钮 | 高 36px，圆角 `md`，填充 `primary`，白字，hover `primary-hover`；禁用：填充 `#E2E8F0`、文字 `#94A3B8` |
| 次按钮 | 白底、边框 `border-strong`、文字 `text-primary`；hover 底色 `bg-hover` |
| 危险按钮 | 填充 `danger` 白字（用于"验收通过/裁决"等不可逆操作也可用主色 + 危险确认弹窗；**删除草稿/禁用用户**用危险色） |
| 输入框 | 高 36px，边框 `border`，focus 边框 `primary` + 2px 外发光 `rgba(37,99,235,.2)`；错误态边框 `danger`，下方 12px 错误文字 + 图标 |
| 表格 | 表头 `bg-subtle`、`text-secondary` 13px 中等字重；行高 48px（紧凑 40px）；斑马纹关闭；hover `bg-hover`；操作列右对齐 |
| 弹窗 | 圆角 `lg`，宽 480px（确认类）/ 560px（表单类），`shadow-lg`；标题 H3；底部按钮右对齐（次按钮在左、主按钮在右；危险确认主按钮为危险色） |
| 标签/胶囊 | 高 24px，`radius-pill` 或 `sm`，`13px`，底色 soft + 文字色 + 图标 14px |

## 4. Element Plus 变量映射（建议，落地时写入全局样式）

| Element Plus 变量 | 映射值 |
|---|---|
| `--el-color-primary` | `#2563EB` |
| `--el-color-success` | `#15803D` |
| `--el-color-warning` | `#B45309` |
| `--el-color-danger` / `--el-color-error` | `#DC2626` |
| `--el-color-info` | `#0E7490` |
| `--el-text-color-primary` | `#0F172A` |
| `--el-text-color-regular` | `#475569` |
| `--el-border-color` | `#E2E8F0` |
| `--el-border-radius-base` | `6px` |
| `--el-font-size-base` | `14px` |
| `--el-component-size` | `36px` |

## 5. 使用规则

1. 颜色只引用语义令牌，不直接写十六进制（`tokens.css` 之外禁止硬编码色值）。
2. 状态同时提供图标 + 文案；错误提示使用 `role="alert"` 与字段级文案，不只用红框。
3. 危险操作（验收通过、裁决、删除草稿、禁用用户、取消悬赏）必须二次确认，确认文案写明后果与不可逆性。
4. 空态插画使用中性色（`--bh-color-text-tertiary`），不引入彩色插画依赖。
5. 深色模式本期不做（PRD 未要求），令牌结构预留 `[data-theme="dark"]` 覆盖位。
