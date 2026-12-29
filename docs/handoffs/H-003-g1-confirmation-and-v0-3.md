# Handoff H-003-g1-confirmation-and-v0-3

| 字段 | 内容 |
|---|---|
| From（发起角色） | Product Manager |
| To（接收角色） | Orchestrator（归档）→ 用户（确认回执） |
| 任务 ID | T-002 / T-003（G1 定稿） |
| 日期 | 2026-12-29 |
| 状态 | 完成（G1 通过，v0.3 `approved`） |
| bounce 轮次 | 0 |
| 触发需求 | R-005（`docs/00-inbox/raw-requirement.md`） |
| 关联提交 / 分支 | 无（本轮仅文档，未初始化代码仓库） |

## 1. 触发与目标

- 用户 2026-12-29 对 `clarifications.md` 的 Q1–Q11 逐条答复（R-005）：确认大部分默认口径，并对 Q1（积分仅演示、后续可能可充值）、Q2（单人承接，团队亦然）、Q7（管理员 `admin` / `mowen`）、Q8（要一份中文角色称呼）、Q9（仲裁员只读下载、结案失效）、Q10（附件 0–5 可选）给出明确口径。
- 目标：把用户答复落为 G1 文档 v0.3，关闭 Q1–Q11，更新看板并交付中文角色称呼表；不启动 G2、不写任何代码。

## 2. 用户答复与落地对照

| 编号 | 用户答复 | 落地位置 |
|---|---|---|
| Q1 | 积分暂时仅演示，后续可能需要改成可充值 | PRD §1 积分声明、§6.4 "演进预留：后续可充值（Q1，本期不实现）"、§11、§15；glossary "积分"；project-brief 约束/风险/Out；本期仍无充值/提现/支付 |
| Q2 | 承接为单人，即使是团队也是靠单人承接 | PRD §1 承接方式声明、§11；glossary "承接者""单人承接"；project-brief Out；role-names-zh §2 |
| Q3 | 维持 R-004（真实上传 + 双方可见），附件数按 Q10 调整为 0–5 | PRD §5.3 FR-13/17/32/33、§6.9；US-10/26/27 |
| Q4 / Q5 / Q6 | 没问题 | 维持 PRD §6.2/§6.3/§6.5/§6.6/§6.8 原口径；clarifications 状态改"已确认" |
| Q7 | 管理员生成时账号密码为 `admin`、`mowen` | PRD §3 管理员行、§8 演示数据、NFR-03；glossary "管理员"；project-brief 约束；AC 通用约定。注明：种子脚本以 BCrypt 直接写入，不适用注册口令复杂度；仅开发/演示环境，正式环境必须修改 |
| Q8 | 把角色称呼给我一份中文的 | 新增 `docs/00-inbox/role-names-zh.md`（平台角色/状态、悬赏与争议业务身份、10 个 AI Agent 角色中文称呼 + 易混淆提醒）；PRD §3 与 glossary 引用 |
| Q9 | 按原话（备选），仲裁员只读下载、结案后失效 | PRD §2、§3（资源权限表新增"仲裁员只读查看/下载"行）、§6.5 第 8 条、§6.9 生命周期/可见性矩阵、§8、§9、§10、§11；FR-17/24/33；US-20 AC-20-05、US-27 AC-27-04/06/07 + 新增 AC-27-08；glossary "接单仲裁员""已绑定附件""交付内容可见性" |
| Q10 | 附件上传可以为 0，上限 5 个 | PRD §5.3 FR-13/32、§6.2、§6.3 第 4/5 条、§6.9 第 1 条、§9、§10；US-10 AC-10-01/04/06 + 新增 AC-10-07、AC-12-05、AC-03-06；US-26 标题与 AC-26-01 注记；glossary "交付/交付附件/交付链接/文件上传 vs 提交交付" |
| Q11 | 没问题 | 维持 v0.2 附件生命周期、私有卷存储、Out；clarifications 状态"已确认" |

## 3. 产物清单（Artifacts）

| 路径 | 变更 | 说明 |
|---|---|---|
| `docs/00-inbox/role-names-zh.md` | 新增 | 用户 Q8 要求的中文角色称呼表（平台角色/业务身份/AI Agent 角色） |
| `docs/00-inbox/raw-requirement.md` | 修改 | 追加 R-005（用户原话要点与处理）；待追加序号推进到 R-006 |
| `docs/00-inbox/clarifications.md` | 重写（v0.3） | Q1–Q11 全部关闭；新增"最终口径速查" |
| `docs/00-inbox/project-brief.md` | 修改（v0.3） | 阶段/状态、范围 In/Out、约束（积分定位、演示账号）、风险、里程碑更新 |
| `docs/01-product/PRD.md` | 修改（v0.3，`approved`） | 见 §2；新增 §6.4 预留段、§6.5 第 8 条、§13 用户确认记录、§15 后续演进预留；FR 仍 33 条 |
| `docs/01-product/user-stories.md` | 修改（v0.3，`approved`） | 新增 AC-10-07、AC-27-08；修订 US-10/26/27、AC-03-04/06、AC-12-05、AC-20-05；US 27 条、AC 134 条 |
| `docs/01-product/glossary.md` | 修改（v0.3） | 修订 10 余条术语，新增"单人承接""接单仲裁员"及 2 条易混淆对照 |
| `docs/task-board.md` | 重写 | G1 `done`、T-002/T-003 `done`、T-004/T-005 `todo`；Inbox 增 R-005；决策表 D-01~D-14 全部关闭并更新口径；交接索引增 H-003 |
| `docs/handoffs/H-003-g1-confirmation-and-v0-3.md` | 新增 | 本交接 |
| `docs/handoffs/index.md` | 修改 | 登记 H-003 |
| `.workbuddy/memory/2026-12-29.md` | 修改 | 追加本轮定稿日志 |

> 未生成任何代码、配置、SQL 或非 Markdown 文档（除工作区原有 `.agent/team.yaml`）；未改动 `.agent/roles/**`。

## 4. 关键口径说明（供下游 G2 直接引用）

1. **交付构成**：交付说明 10–1000 字（必填）+ 附件 0–5 个（可选，真实上传）+ 链接（可选）。0 个附件是合法提交；6 个及以上整单拒绝且无部分绑定。
2. **交付可见性（Q9 最终口径）**：
   - 发布者与承接者：查看交付历史 + 下载 `BOUND` 附件（承接者还可管理本人 `STAGED`）；终态后仍可下载。
   - 本案接单仲裁员：仅当争议为 `ARBITRATING` 时可**只读**查看交付历史并下载 `BOUND` 附件；不可见 `STAGED`、不可删改/上传/提交；争议 `RESOLVED` 后立即失效（再请求统一 404）。
   - 未接单仲裁员（含 `PENDING` 阶段）、非本案仲裁员、`RESOLVED` 后的原仲裁员、`ADMIN`、其他成员、落选申请者、游客：不可（401/404）。
   - 公开悬赏详情对所有人（含接单仲裁员访问公开接口）仍只返回"轮次数 + 最近提交时间"。
3. **仲裁员只读访问的实现提示（G2 必须定稿）**：附件下载鉴权需同时校验"角色/身份 + 争议 `ARBITRATING` + `arbiterId == currentUser` + 附件为 `BOUND`"；争议状态迁移至 `RESOLVED` 与裁决同事务/最终一致，之后旧令牌/旧链接不再放行；下载与拒绝均记审计日志。
4. **预留充值扩展位**：不新增任何充值接口/订单表/支付字段；仅在领域与表设计上保证流水类型可扩展、幂等式入账统一入口，未来可新增 `RECHARGE` 类流水；守恒基准留注释说明扩展方式。
5. **种子账号**：`admin` / `mowen`（BCrypt 写入；不适用注册口令策略；仅 dev/demo，README 与种子脚本显著标注正式环境必须修改）。
6. **中文角色称呼**：统一按 `role-names-zh.md`；代码/接口枚举保留英文标识。

## 5. 未决问题与风险

| 问题 / 风险 | 影响 | 建议处理 | 需要谁决定 |
|---|---|---|---|
| `mowen` 口令不满足注册口令复杂度（少于 8 位且无数字） | 与 FR-01 校验规则存在表观不一致 | 已明确：管理员为种子脚本直接创建，不走注册接口、不做口令策略校验；仅 dev/demo；文档与 README 标注；生产环境禁用 | 已记录，无需再确认 |
| 仲裁员只读下载在 `RESOLVED` 后即时失效的并发边界（裁决与下载并发） | 极端时序下可能读到一次文件 | G2 定稿：下载鉴权读取最新争议状态；可接受"裁决事务提交前开始的下载成功"，QA 用例按提交后立即拒绝断言 | Architect / QA |
| 0 附件交付时"交付轮次数 + 最近提交时间"摘要与前端空态 | UX 需展示"未附附件" | T-005 UI 规范明确空附件态与提交表单提示（"附件可选，最多 5 个"） | UX |
| 后续充值演进若直接在本期表上改，可能影响守恒断言 | 返工 | 本期测试守恒基准仍按 `INITIAL_GRANT`；G2/G3 在表注释与领域文档标注扩展位，不预建支付表 | Architect / DBA |

## 6. 验收标准对照（G1 门禁，v0.3）

| 验收标准 | 是否满足 | 证据 |
|---|---|---|
| Q1–Q11 全部有明确结论且写入文档 | 是 | `clarifications.md`（Q1–Q11 状态：已确认/已修改）；PRD §13 确认记录 |
| 用户 4 项调整（Q1 预留、Q2 团队亦单人、Q7 admin/mowen、Q9 仲裁员只读、Q10 附件 0–5）全部落地 | 是 | PRD §1/§3/§6.4/§6.5/§6.9/§8/§15；US-10/20/27；glossary；clarifications；project-brief |
| Q8 中文角色称呼交付 | 是 | `docs/00-inbox/role-names-zh.md`（平台角色、业务身份、10 个 AI Agent 角色） |
| 文档口径一致（FR/US/AC/术语/范围） | 是 | 见 §7 校验；残留旧口径检查 |
| 仅生成/修改 Markdown 文档，未生成代码 | 是 | 工作区仅 `.agent/**`、`docs/**`、`.workbuddy/**`；无 `backend/`、`frontend/` |

## 7. 验证命令与结果

```bash
cd /d/my-xiangmu
grep -c '^| FR-[0-9]' docs/01-product/PRD.md                      # 33
grep -o '^| FR-[0-9]* |[^|]*| \(Must\|Should\|Could\) |' docs/01-product/PRD.md \
  | sed 's/.*| \(Must\|Should\|Could\) |/\1/' | sort | uniq -c    # 29 Must / 2 Should / 2 Could
grep -c '^### US-' docs/01-product/user-stories.md                # 27
grep -o '\*\*AC-[0-9-]*\*\*' docs/01-product/user-stories.md | wc -l   # 134
# FR↔US 双向差集应为空
comm -23 <(grep -o '^| FR-[0-9]*' docs/01-product/PRD.md | grep -o 'FR-[0-9]*' | sort -u) \
         <(grep -o 'FR-[0-9]*' docs/01-product/user-stories.md | sort -u)
comm -13 <(grep -o '^| FR-[0-9]*' docs/01-product/PRD.md | grep -o 'FR-[0-9]*' | sort -u) \
         <(grep -o 'FR-[0-9]*' docs/01-product/user-stories.md | sort -u)
```

预期结果：FR 33（29 Must / 2 Should / 2 Could）、US 27、AC 134；FR↔US 双向无遗漏无多余。完整命令结果见 `.workbuddy/memory/2026-12-29.md` 或本轮 Orchestrator 复核。

## 8. 下一步

- **G1 已关闭**；用户无需再确认。Orchestrator 可在收到继续指令后派发 **T-004（Architect）** 与 **T-005（UX）**；首轮派发时把本 Handoff §4 与 `role-names-zh.md` 作为必读输入。
- Architect 在 G2 必读：PRD v0.3（§3、§6.4、§6.5、§6.9、§13、§15）、US-10/20/26/27、glossary（§3、§5、§8）、H-003 §4。
- 仍遵守 R-003：本轮仅 Markdown；OpenAPI YAML / SQL 等非 md 产物如需生成，须用户另行确认。

## 9. 可直接复制的下一位角色提示词（G2 启动时）

```text
【角色】.agent/roles/architect.md
【任务卡】T-004（docs/task-board.md）
【本轮目标】输出 G2 架构与领域设计文档（ARCHITECTURE / context-map / domain-model / ADR 草案 / task-breakdown，仅 Markdown），覆盖：交付说明必填 + 附件 0–5 可选、STAGED→BOUND 绑定、交付内容可见性（双方 + 争议 ARBITRATING 期间接单仲裁员只读下载、RESOLVED 后失效、ADMIN 不可）、账本预留 RECHARGE 扩展位、管理员种子账号 admin/mowen、单人承接。
【必读】docs/handoffs/H-003-g1-confirmation-and-v0-3.md、docs/01-product/PRD.md（§3、§6.2–§6.5、§6.9、§13、§15）、docs/01-product/user-stories.md（US-10、US-20、US-26、US-27）、docs/01-product/glossary.md、docs/00-inbox/role-names-zh.md、.agent/checklists/ddd-backend-review.md
【允许写入】docs/03-architecture/（仅 Markdown 文档）
【交付】架构与领域设计文档 + Handoff H-004
【验收】所有 Must FR（尤其 FR-13、FR-17、FR-24、FR-32、FR-33）均有归属限界上下文/聚合/接口/权限规则；可见性矩阵与 PRD §6.9 完全一致；DDD 分层与依赖规则明确
【禁止】不写任何代码、SQL、YAML 或配置；不启动 G4；不修改 docs/01-product/**（需变更先写 Handoff 退回 PM）
```
