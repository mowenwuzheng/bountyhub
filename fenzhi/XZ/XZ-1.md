# XZ-1 · UI 原型初版（初始功能页面 A/B 两套）

- 日期：2026-12-30
- 分支：`XZ-1`（基于 `main` `b66ffc9`）
- 状态：已解决（PR #3，Squash 合并为 `5780f5d`）

## 目的

按用户要求新建文件夹存放静态 HTML 原型：每个页面先出 A、B 两套不同版式的 HTML 供挑选。用户中途收窄范围为「导航栏点击可进入的初始功能页面」共 20 页。

## 产出

- 目录：`fenzhi/ui-prototype/`（原位于根目录 `ui-prototype/`，2026-12-30 按新规则迁入）
- `index.html` 总览、`v1/` A 版 20 页、`v2/` B 版 20 页、`assets/base.css`、`assets/shell.js`、`README.md`
- 调研记录（UI 组件库 / 配色 / AI 工具）汇总在 `fenzhi/ui-prototype/README.md`

## 过程与问题

- 原型目录最初放在仓库根目录 `ui-prototype/`；用户后指出应统一放在根目录下 `fenzhi/`，于 XZ-2 期间迁至 `fenzhi/ui-prototype/`。
- 中途用户将范围由「23 页全量」收窄为「初始功能页面 20 页」，总览页把 M5/M6/M10 置灰占位并在 XZ-2 补齐。
- 有效改动约 5.5k 行超过 400 行上限：PR #3 说明理由并加 `size:exception` 标签，未拆分。
