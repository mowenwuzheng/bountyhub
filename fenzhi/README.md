# fenzhi/ · 分支过程与产物目录

本目录用于集中存放**每次新建分支的过程记录与该分支产出的内容**，不再散落在仓库根目录。

## 目录约定

```text
fenzhi/
├── README.md            本说明
├── XZ/                  新增（feat）分支的过程记录
│   ├── README.md        索引
│   ├── XZ-1.md          分支过程记录
│   └── XZ-2.md          分支过程记录（当前进行中）
├── CG/                  重构 / 架构变更（refactor）分支目录
│   ├── README.md
│   └── CG-1.md          架构变更：单体 → 微服务（ADR-0012）
├── XF/                  修复（fix）分支目录（按需新增 XF-1.md …）
│   └── README.md
├── XG/                  修改（ci/chore）分支目录
│   ├── README.md
│   └── XG-1.md          CI 流水线优化
├── WD/                  文档（docs）分支目录（README.md + WD-3.md …）
├── 分支记录模板.md      规范化的分支记录模板（必填章节）
├── changes/             变更包目录：每个任务卡/切片的变更包（代码生成前创建、逐项勾选）
│   └── README.md        命名与分工说明（模板 .agent/templates/change-package.md）
└── ui-prototype/        当前 XZ 分支产出的静态 HTML 原型（含 final/ 终选版）
```

- 过程记录命名：`fenzhi/<前缀>/<分支名>.md`，如 `fenzhi/XF/XF-1.md`；每次开分支先复制 `fenzhi/分支记录模板.md` 创建，写全模板章节（基本信息、背景、规范核对、修改/新增文件逐项说明、设计、影响与兼容、验证、风险回滚、提交/PR/合并记录、自查清单），合并后回填 PR 与合并提交。
- 内容产物：统一放在 `fenzhi/` 下的产物目录（如 `fenzhi/ui-prototype/`），不再放仓库根目录；产物内部使用相对路径引用，保证整个目录可整体移动。
- 其余前缀（`CG` / `WD` / `CS` / `YH` / `GJ` / `CI` / `GS` / `ZX` / `GH` / `XG`）在首次开对应分支时，于本目录建立同名文件夹与分支记录。
- **按需自建**：若后续出现本目录下还没有的其他需求类型 / 分支前缀，直接在本目录下自行新建对应文件夹（如 `fenzhi/CG/CG-1.md`）并补一份该目录的 `README.md` 索引即可，无需等待另行确认；命名仍遵循 `docs/分支命名.md` §1.2 前缀表，新前缀先登记到 §1.2 再使用。
- 规则同步见 `docs/分支命名.md` §1.7 与 `docs/04-process/development-process.md` §5.2.1。
- **变更包**：生成/修改代码前，先在 `fenzhi/changes/` 按 `.agent/templates/change-package.md` 创建 `T-XXX-<slug>.md`，完成「开工前检查」后才能动手；实施中每完成一步立即把 `[ ]` 勾成 `[x]` 并写证据（命令+结果/测试名/路径）；PR 与 Handoff 必须引用，`done-gate.md` 要求全勾才可交付（规则 `development-process.md` §3.1）。
