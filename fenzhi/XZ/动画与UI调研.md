# 动画、UI 参考与 AI 工具调研（XZ-2 · 2026-12-30）

> 目的：为 BountyHub 静态原型增加“高级感”动态效果（冒泡、从下往上渐显等），并记录 CSDN / GitHub 等公开资料的检索结果、组件选型与后续 Vue 3 落地建议。检索时间：2026-12-30。

## 0. 结论摘要

- **HTML 能做的已直接实现**：`fenzhi/ui-prototype/final/motion.css` + `motion.js`（纯 CSS + 原生 IntersectionObserver，无任何外部依赖、可离线 `file://` 打开）已经实现：滚动上浮渐显、页面背景/登录品牌区/个人横幅的**气泡漂浮**、按钮与筛选项**点击水波**、统计数字滚动、进度条生长、卡片悬浮、弹窗缩放、顶栏滚动阴影，并遵循 `prefers-reduced-motion`。
- **需要组件/工程化才能更好实现的部分**：复杂滚动时间线/视差、Canvas 粒子、页面路由切换、列表增删过渡、真实数据图表等，已在 §6 写成组件与效果映射，供 G3–G6 转 Vue 3 时使用。
- **现有组件优先**：原型沿用当前 `design-tokens.md` 的蓝灰色系与自研 CSS 组件；生产阶段建议以 **Element Plus（Vue 3）为主组件库 + 自定义主题变量**，动效使用 Vue 原生 `<Transition>` / `<TransitionGroup>` + 轻量 AOS 类库（ScrollFlow / Ghost Reveal 或 cg-aos），不引入重型框架。

## 1. 分支目录归位（本次同时修正）

按用户 2026-12-30 要求：每次新分支及其过程、内容统一放在根目录 `fenzhi/` 下：

```text
fenzhi/
├── README.md            约定说明
├── XZ/
│   ├── README.md        XZ 分支索引
│   ├── XZ-1.md          分支记录
│   └── XZ-2.md          分支记录（当前）
├── XF/
│   └── README.md        修复分支目录（后续 XF-1.md …）
├── 动画与UI调研.md       本文件
└── ui-prototype/        原型产物（原根目录 ui-prototype/ 整体迁入，内部相对链接不变）
```

规则已写入 `docs/分支命名.md` §1.7、`docs/04-process/development-process.md` §5.2.1。

## 2. UI 组件库、页面布局与配色检索（CSDN / GitHub）

### 2.1 免费开源 Vue 3 / 中后台 UI 组件库

| 组件库 | 出品 / 特点 | 参考来源 |
| --- | --- | --- |
| Element Plus | 饿了么团队，Vue 3 中后台事实标准，表单/表格/弹窗/反馈组件完整 | CSDN《推荐 8 个支持 Vue3 的前端 UI 组件库》<https://blog.csdn.net/weixin_45583710/article/details/126484396> |
| Ant Design Vue | 蚂蚁企业级设计语言与组件，规范文档完整 | CSDN《vue3 的优质 UI 库》<https://blog.csdn.net/czl0325/article/details/125373298> |
| Naive UI | 图森未来，Vue 3 + TS，70+ 组件、主题系统灵活、MIT | CSDN/DevPress《Naive UI 火热出炉》<https://devpress.csdn.net/v1/article/detail/119517139> |
| TDesign | 腾讯企业级设计体系，Vue 2 / Vue 3 / React 多栈，含设计指南与 Design Token，MIT；官方提供蓝 `#0052D9` / 红 `#E34D59` / 橙 `#ED7B2F` / 绿 `#00A870` 与 1–9 阶色板 | CSDN《TDesign 腾讯出品的免费开源企业级设计体系》<https://blog.csdn.net/weixin_45583710/article/details/122686652>；GitHub 镜像 <https://github.com/Wesley-0808/tdesign> |
| Arco Design Vue | 字节跳动，设计系统与组件齐全 | CSDN 同上《vue3 的优质 UI 库》 |
| shadcn-vue / daisyUI | 现代卡片流 / Tailwind 生态，适合 B 版“清岚卡片流”类视觉 | 前轮检索记录（未在本轮重复抓取） |

### 2.2 布局与配色配比（B 端通用）

- **布局**：8px 网格；24 列栅格；侧栏 200–240px（折叠 64px）；顶栏 56–64px；表格行高 40–48px；弹窗宽 480 / 640 / 800px（来自 Element Plus / TDesign Layout 及 CSDN B 端规范，前轮检索）。
- **色彩配比**：60-30-10 法则——约 60% 中性色底与面、30% 文字/边框层次、10% 品牌主色；中性色占约 90%、品牌色只用于主操作/链接/选中态（CSDN B 端规范与前轮 60-30-10 资料）。
- **可读性**：正文对比度 ≥ WCAG 2.1 AA 4.5:1；大号浅色文字仅用于非关键信息。
- **本次收敛**：终选版统一 A 版蓝 `#2563EB`（悬停 `#1D4ED8`、浅底 `#EFF6FF`、正文 `#0F172A`、底 `#F1F5F9`、边框 `#E2E8F0`），B 版页面保留 18px 卡片 / 胶囊按钮 / 大标题的排版，只把墨绿换为蓝灰系；大面积色块改为浅蓝渐变底（N3 横幅、N4 第一名奖台、L1/L2 品牌区）。

## 3. GitHub 动效 / 动画库检索

| 方案 | 体量 / 依赖 | 能力与许可 | 适用结论 |
| --- | --- | --- | --- |
| **AOS**（michalsnik/aos） | ~6.7 KB gzip + CSS，无依赖 | 经典 `data-aos` 滚动渐显，MIT；最后正式版 2018，维护停滞 | 学习/兼容参考，不建议新项目直接引入 |
| **ScrollFlow**（aqles/scrollflow） | 3.9 KB gzip，无依赖 | 支持 CSS scroll-driven 原生引擎 + IntersectionObserver 回退；渐显/视差/进度条；兼容 `data-aos` | **推荐**作为 AOS 迁移替代 |
| **Ghost Reveal**（byronjohnson/ghost-reveal） | ~2 KB，零依赖、无 CSS 文件 | `data-reveal` 模糊渐显 + 上移、stagger、`prefers-reduced-motion`；MIT | 轻量产品站可选 |
| **cg-aos**（Codegenie-BE/cg-aos） | ~2 KB，零依赖 | `data-cg`、stagger、自动监听动态节点；MIT | 轻量备选 |
| **WOW.js**（dellacmatt/WOW） | ~3.4 KB | `.wow.fadeInUp` 类名触发，支持 Vue/React helper；MIT | 熟悉类名可选用 |
| **Trig.js**（iDev-Games/Trig-JS） | 轻量无依赖 | CSS 变量驱动滚动进度动画 | 需要 scroll-scrub 时可选 |
| **GSAP / ScrollTrigger** | 能力最强但体积大 | 复杂时间线、pin、视差、SVG 绘制；免费政策按其官方页面为准 | 后续复杂营销页/大屏可视化再引入 |
| **原生 CSS + IntersectionObserver** | 0 依赖 | 完全可控、离线可用 | **本次原型采用**，实现见 §5 |

来源：<https://github.com/aqles/scrollflow>、<https://github.com/byronjohnson/ghost-reveal>、<https://github.com/Codegenie-BE/cg-aos>、<https://github.com/iDev-Games/Trig-JS>、<https://github.com/DhruvilChauahan0210/ink-scroll>、<https://githubatlas.com/repo/dellacmatt/WOW>、<https://alternativeto.net/software/aos/about>。

## 4. GitHub AI 绘图 / AI 制作网页相关工具与插件

| 工具 | 形态 | 能做什么 | 来源 |
| --- | --- | --- | --- |
| **v0（Vercel）** | AI UI / 全栈生成 | 文本/截图生成 React / Next.js 组件与页面，设计感强 | <https://lovable.dev/guides/lovable-vs-bolt-vs-v0> |
| **Bolt.new** | 浏览器内 AI 全栈构建 | 对话生成并运行全栈项目，可导入 Figma / GitHub；开源仓库 `stackblitz/bolt.new` | <https://lovable.dev/guides/lovable-vs-bolt-vs-v0>、<https://www.zhibanku.com/ai/bolt-new-%E9%85%8D%E7%BD%AE%E6%95%99%E7%A8%8B.html> |
| **Lovable** | 对话式全栈应用 | React + Supabase，带 Visual Edits 可视化改界面，GitHub 双向同步 | <https://lovable.dev/guides/lovable-vs-bolt-vs-v0>、<https://toolsetai.cn/tool/lovable> |
| **Open Lovable**（mendableai/open-lovable） | 开源（MIT）替代 | 抓取任意网站并生成 React/Next.js 组件，可自托管 | <https://open-lovable.com/>、GitHub `mendableai/open-lovable` |
| **draw-a-ui**（SawyerHood/draw-a-ui） | 开源实验（MIT） | tldraw 画线框图 → AI 视觉模型生成单页 HTML（Tailwind） | <https://sourceforge.net/projects/draw-a-ui.mirror/>、GitHub `SawyerHood/draw-a-ui` |
| **OmniSVG**（OmniSVG/OmniSVG） | 开源 SVG 生成模型（Apache-2.0，NeurIPS 2025） | 文本/图片生成图标、插画、复杂 SVG；需 GPU（≥17GB 显存） | <https://github.com/OmniSVG/OmniSVG> |
| AI Icon Factory / SVG.chat / GlyphMind | 在线 AI 图标 / SVG 工具 | 生成图标与矢量素材 | 前轮检索记录 |

> 使用边界：AI 生成的页面/图标仅作参考与素材起点，仍需人工按设计 token 与组件规范收敛；不要把密钥或隐私数据贴进提示词。

## 5. 本次 HTML 原型已实现的动效（可直接体验）

文件位置：`fenzhi/ui-prototype/final/motion.css`、`fenzhi/ui-prototype/final/motion.js`（23 个终选页均已引入，位于 `app.js` 之后）。

| 效果 | 实现方式 | 作用范围 / 选择器 | 参数与说明 |
| --- | --- | --- | --- |
| 页面进入淡入 | CSS `@keyframes bhPageIn` | `body[data-mode="final"]` | 0.34s ease-out，避免生硬切换 |
| **从下往上渐显** | IntersectionObserver 添加 `.is-in`，CSS `translate3d(0,20px → 0)` + opacity 0→1 | `.page-head`、`.tabs`、`.card`、`.a-bounty`、`.stat`、`.podium__card`、横幅、登录卡片 | 0.62s `cubic-bezier(.22,.61,.36,1)`，同批依次延迟 55ms，最多 6 个；表格行/时间线项位移 10px |
| **冒泡（气泡漂浮）** | JS 注入 `.motion-orbs > i` 7/6 个，CSS 径向渐变 + 上浮淡出 | 所有成员/管理/公开页页面背景；L1/L2 左侧品牌区；N3 横幅 | 尺寸 16–104px，15–26s 循环，负延迟错峰，不拦截鼠标事件 |
| **点击水波（冒泡反馈）** | pointerdown 位置生成 `.motion-ripple` span，CSS scale 0→1 + opacity 消失 | `.btn`、`.m8-filter__item`、顶栏菜单、侧栏项、`.chip` | 0.62s ease-out，260ms 后自动移除节点 |
| 数字滚动 | 首个文本节点按帧递增到目标值再 `toLocaleString` | `.stat__value` | 680ms ease-out cubic，保留 `<small>` 单位 |
| 进度条生长 | 记录原宽度 → 置 0 → 进入视口后恢复，CSS transition width | `.bar i` | 0.95s，N3 / A1 分布条 |
| 卡片悬浮 | CSS transform + box-shadow | `.card--interactive`、`.a-bounty`、`.podium__card`、`.stat` | 上移 3–4px，加深阴影 |
| 弹窗进入 | `.app-modal` 缩放+上移、遮罩淡入 | 全局 `openModal` | 0.24s |
| 顶栏滚动阴影 | scroll 事件节流，加 `.is-scrolled` | `.a-topbar`、`.a-topnav`、`.b-top` | 滚动 > 6px 出现柔和阴影 |
| 无障碍 | `prefers-reduced-motion: reduce` 下关闭全部动效，内容直接可见 | 全局 | JS 也跳过隐藏与计数 |

## 6. 需要组件 / 框架才能更好实现的部分（Vue 3 落地映射）

| 需求 / 效果 | 建议组件或方案 | 用在哪个部分 | 说明 |
| --- | --- | --- | --- |
| 路由切换过渡（淡入上浮） | Vue Router `<router-view v-slot>` + `<Transition name="page" mode="out-in">` | 所有路由页面 | 比静态页整页刷新更顺滑 |
| 列表 / 表格增删排序动画 | 内置 `<TransitionGroup>` | M1/M2/M3/M8 列表、通知筛选结果 | 配合 `v-for :key`，避免直接操作 DOM |
| 弹窗 / 抽屉过渡 | Element Plus `el-dialog` / `el-drawer` 自带过渡，或自定义 `<Transition>` | 申请承接、发布确认、裁决确认、A2/A3 弹窗 | 与现有 `openModal` 交互一致 |
| 滚动渐显（懒触发） | ScrollFlow 或 Ghost Reveal（AOS 兼容） | 长列表页、公开页、首页类页面 | 组件化指令 `v-reveal`，内容变化后调用 `refresh()` |
| 复杂滚动时间线 / 视差 / SVG 绘制 | GSAP + ScrollTrigger（按项目许可评估）或 Motion One | 后续官网/宣传页、数据大屏 | 静态 HTML 原型不引入 |
| Canvas 粒子冒泡 / 鼠标跟随 | `tsparticles`（或 particles.js） | 登录页品牌区、活动页 Hero | 比纯 CSS 气泡更丰富，但需控制包体积与性能 |
| 数据看板图表 | Apache ECharts（Vue 封装 `vue-echarts`） | A1 管理概览（悬赏状态分布）、M7 钱包趋势 | 静态原型仅用 CSS 进度条；生产用真实数据驱动 |
| 图标微动效 / Lottie | lottie-web（JSON 动画）或 Element Plus 图标 + CSS | 空态、成功反馈、载入 | 注意按需加载 |
| 页面骨架屏加载 | Element Plus `el-skeleton` 或自定义 `skeleton` 组件 | 列表/详情请求期间 | 减少等待焦虑 |
| AI 生成图标 / 插画 | OmniSVG（图标级可用，需 GPU）或在线工具生成后人工筛选 | 空态插画、赏金分类图标 | 生成 SVG 后统一整理成 icon 组件 |
| 线框图转页面 | draw-a-ui / v0 / Open Lovable 做初稿 | 新页面原型探索 | 输出需二次对齐设计 token |

## 7. 建议落地顺序

1. 先用当前静态原型（`fenzhi/ui-prototype/final/N1.html`）验收视觉、配色与动效节奏；
2. 进入 Vue 3 后按 §6 把 `motion.css` 的 token 与类名迁为全局指令/样式，将弹窗、列表、路由切换替换为 Vue 过渡组件；
3. 只有需要 Canvas 粒子或复杂滚动叙事时再引入 tsparticles / ScrollFlow / GSAP，避免首屏依赖过重。
