# ADR-0005：统一响应包装、业务错误码与 HTTP 状态映射

- 状态：已接受（待用户确认，见 ARCHITECTURE §14 D-19）
- 日期：2026-12-29
- 决策者：Architect
- 相关需求 / 任务：NFR-03、AC 通用约定（"以契约为准"）；T-004

## 背景（Context）

验收标准多处写"错误码以契约为准"；前端需要统一处理错误提示与字段错误；QA 需要可断言的稳定错误标识；同时要避免把内部异常（堆栈、SQL、路径）暴露给客户端。

## 决策（Decision）

- 成功：HTTP 2xx，body `{ "code": "OK", "data": <payload>, "traceId": "..." }`；`204` 不使用，删除/标记已读返回 `{ "code": "OK", "data": null }`。
- 失败：HTTP 4xx/5xx + body `{ "code": "<ERROR_CODE>", "message": "<中文可读提示>", "fieldErrors": [{ "field", "message" }]?, "traceId": "..." }`。
- 状态映射：400 参数/字段校验（`VALIDATION_FAILED` 等）、401 未认证、403 越权、404 不存在/无权枚举（交付、附件、草稿）、409 状态/并发/余额/幂等冲突、413 文件过大、415 类型不允许、500 未预期异常（`INTERNAL_ERROR`，不透出细节）。
- 错误码集中登记在 `contracts/api-contract.md` §3；实现层通过 `ErrorCode` 枚举引用，禁止散落字符串字面量；新增错误码必须改契约（Architect 审核）。
- 异常处理：`BizException(ErrorCode, fieldErrors?)` 由 `GlobalExceptionHandler` 映射；校验异常 `MethodArgumentNotValidException` → `VALIDATION_FAILED` + `fieldErrors`；`DuplicateKeyException` → 按约束名映射为对应业务冲突码（如 `APPLICATION_DUPLICATED`）；其余异常统一 500 + 记录 ERROR 日志（含 traceId），响应不返回堆栈/类名/SQL。

## 备选方案对比（Alternatives）

| 方案 | 优点 | 缺点 | 为何不选 |
|---|---|---|---|
| A（选中）包装体 + 业务码字符串 | 前端统一拦截、QA 断言稳定、字段错误结构统一 | 非"纯 REST"风格；成功也套一层 | 与中文课程项目常见约定一致，契约可读 |
| B 直接返回资源 + RFC 7807 Problem Details | 标准化 | 前端/QA 需处理两种结构；业务码体系仍要自定义 | 收益小 |
| C GraphQL | 单端点灵活 | 偏离 REST + OpenAPI 契约基线 | 超技术栈范围 |

## 后果（Consequences）

- 正面：错误路径一致；越权 404 与不存在 404 可呈现同一 body（仅 `traceId` 不同）。
- 负面：下载接口与流式响应不套包装（契约单独说明）；成功包装使 Swagger 模型略冗长。
- 约束：`traceId` 必须回写到响应头 `X-Trace-Id` 便于排障。

## 遵循与验证

- 契约 §3 错误码表逐条单测（至少覆盖 Must 验收提及的错误场景）；Reviewer 检查 `throw` 均使用 `ErrorCode`。
