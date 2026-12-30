# XZ · 新增分支记录

| 分支 | 目的 | 产物 / 涉及文件 | 状态 |
| --- | --- | --- | --- |
| [XZ-1](XZ-1.md) | 产出静态 UI 原型（初始 20 页 × 2 版式） | `fenzhi/ui-prototype/`（原 `ui-prototype/`，后迁入） | 已合并（PR #3） |
| [XZ-2](XZ-2.md) | 补齐 M5/M6/M10；终选混搭版与配色调整；交互接通；成员顶栏导航；目录归位与页面动效 | `fenzhi/ui-prototype/`、`docs/`、`assets/shell.js` | 已合并（PR [#4](https://github.com/mowenwuzheng/bountyhub/pull/4) → `d0301ea`） |
| [XZ-3](XZ-3.md) | G3 数据模型：`schema.md` 表设计定稿 + 四服务 Flyway 迁移脚本（V1 建表 + 幂等种子） | `docs/03-architecture/schema.md`、`backend/bh-*/src/main/resources/db/migration/`、`docs/handoffs/H-006-g3-schema.md` | 已合并（PR [#7](https://github.com/mowenwuzheng/bountyhub/pull/7) → `673938f`） |
| [XZ-4](XZ-4.md) | G4 后端骨架（T-161 切片 1/3）：多模块聚合 POM + `bh-common` 共享内核 + `bh-iam` 最小可启动服务 + ArchUnit 骨架规则 | `backend/pom.xml`、`backend/bh-*/`、`docs/handoffs/H-007-g4-backend-skeleton.md` | 已合并（PR [#8](https://github.com/mowenwuzheng/bountyhub/pull/8) → `afb9303`） |

> 详细过程见各分支记录文件；分支命名、编号水位与问题总表仍以 `docs/分支命名.md` 为唯一事实源。
