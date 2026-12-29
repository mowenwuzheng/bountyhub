# ADR-0008：交付附件——私有卷存储端口、流式上传下载与严格访问控制

- 状态：已接受
- 日期：2026-12-29
- 决策者：Architect
- 相关需求 / 任务：FR-32、FR-33、NFR-01/03/10、AC-26-01~06、AC-27-01~08；T-004

## 背景（Context）

交付附件必须真实上传（R-004）；仅发布者与承接者可下载，唯一例外是争议 `ARBITRATING` 期间本案接单仲裁员可只读下载 `BOUND`（Q9），`RESOLVED` 后立即失效；`ADMIN` 永远不可；须防路径穿越、伪造扩展名、内联执行与枚举。约束：本地 Compose，无对象存储/CDN/病毒查杀（Q11）。

## 决策（Decision）

- **端口与实现**：`delivery.application.port.AttachmentStorage`（`store/open/delete/exists`），默认 `LocalFileAttachmentStorage` 写入 `app.attachment.storage-dir`（Compose 命名卷，Web 根外）；key = 随机 UUID，路径 `{root}/{key[0:2]}/{key}`，先写临时文件再原子移动；Nginx 不暴露该目录。
- **上传**：multipart 单文件；先流式落盘并同步嗅探（前 4KB 魔数）+ 大小/文件名校验（`AttachmentPolicy`）→ 生成 `STAGED` 记录；失败删临时文件不落库；不信任客户端 `Content-Type`，`mediaType` 由扩展名白名单推导；zip 不解压。
- **下载**：统一经 `GET /api/v1/attachments/{id}/download`，服务端逐请求鉴权（`DeliveryAccessPolicy` + `dispute.api.getArbiterAccess`）→ `StreamingResponseBody` 流式输出；响应头 `Content-Type: application/octet-stream`、`Content-Disposition: attachment; filename*=UTF-8''...`、`X-Content-Type-Options: nosniff`、`Cache-Control: private, no-store`；不内联、不返回路径、不提供公开直链/预签名 URL。
- **错误语义**：下载未登录 401；已登录但无权或不存在统一 404 `ATTACHMENT_NOT_FOUND`（防枚举）；上传参数类错误按契约 400/413/415。
- **配额与生命周期**：单文件 1B–20MB；每轮引用 0–5 个、单轮合计 ≤ 50MB；同一（悬赏, 承接者）`STAGED` ≤ 10（事务内锁悬赏行后计数）；`STAGED` 24h 过期、`DELETED`/`EXPIRED` 由清理任务删物理文件（`file_deleted_at` 支持重试）；`BOUND` 不可变、不自动删除。
- **可替换性**：未来切换对象存储仅替换 `AttachmentStorage` 实现（NFR-10、PRD §15）。

## 备选方案对比（Alternatives）

| 方案 | 优点 | 缺点 | 为何不选 |
|---|---|---|---|
| A（选中）私有卷 + 应用流式鉴权 | 满足全部可见性/安全断言；零外部依赖 | 占用应用带宽/连接；容量受卷限制 | — |
| B Nginx `X-Accel-Redirect` 内部重定向 | 文件传输卸载给 Nginx，性能好 | 多一层内部头约定；本地/反代配置易错；鉴权错误排查链路长 | 可选优化，当前 20MB 场景不必要（记入后续演进） |
| C 对象存储 + 预签名 URL | 扩展好、天然可 CDN | 违背 Q11（不引入对象存储）；预签名直链与"仅双方可见/结案失效"语义冲突（直链在有效期内无法回收） | 明确 Out of Scope |
| D 文件存数据库 BLOB | 单库备份简单 | 大字段拖累数据库；流式与缓存差 | 不选 |

## 后果（Consequences）

- 正面：访问控制完全由应用裁决，权限失效即时生效（`RESOLVED` 后立即 404）；无路径穿越风险；无内联执行面。
- 负面：下载耗应用线程（流式有界）；需运维注意卷容量与备份；`zip`/`doc` 等只做魔数家族校验，无法验内容安全性（PRD 已排除病毒查杀）。
- 约束：严禁将附件目录配置进 Nginx 静态路径；严禁在接口中返回 `storageKey`；日志不记文件内容/绝对路径。

## 遵循与验证

- 安全单测/集成测试：未登录 401；非双方/未接单仲裁员/`RESOLVED` 后原仲裁员/ADMIN → 404；`STAGED` 仅上传者可读；伪造扩展名（ELF/HTML 改名 `.pdf`）→ 415；0 字节、20MB、20MB+1B 边界；路径穿越文件名；清理任务重跑幂等。
- 评审：`DeliveryAccessPolicy` 是唯一裁决入口；Controller 不得自写鉴权分支。
