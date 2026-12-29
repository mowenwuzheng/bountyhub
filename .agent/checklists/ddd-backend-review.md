# DDD 后端评审清单（Reviewer / Architect / Backend 自检共用）

> 依据 CSDN《Java DDD 工程实战手册(SpringBoot)》的四层职责与建模规约整理。每条都应能通过看代码、grep 或跑测试判定。

## A. 依赖方向与分包

- [ ] `domain` 包内 grep 不到 `org.springframework`、`jakarta.persistence`、`javax.persistence`、`org.apache.ibatis`、`com.baomidou`、`com.fasterxml.jackson`
- [ ] 依赖方向为 `interfaces → application → domain`，`infrastructure → domain`；不存在 `domain → infrastructure/application/interfaces` 的反向依赖
- [ ] 按限界上下文分包；每个上下文内按 `interfaces / application / domain / infrastructure` 分层
- [ ] 领域层按聚合组织（`domain/<aggregate>/...`），不是把所有 VO、所有 Event 横向堆在一个技术包里
- [ ] 跨上下文调用只经过对方公开的应用服务接口或领域事件，不直接引用对方 Repository / Mapper / 聚合内部对象
- [ ] ArchUnit 测试存在且通过，能拦截上述越界依赖

## B. 聚合与实体

- [ ] 聚合根构造私有，通过静态工厂/构造方法创建并校验不变量
- [ ] 聚合根没有 public setter；状态只能通过业务行为方法变更（方法名使用统一语言）
- [ ] 聚合只包含必须同事务保持一致的实体/值对象；没有"大聚合"
- [ ] 内部实体不对外暴露可变引用（返回只读视图或副本）
- [ ] 状态用枚举表示，迁移有显式规则/校验，没有魔法字符串与散落的 `if (status == ...)`
- [ ] 非法状态迁移会抛出明确的领域异常，而不是静默忽略

## C. 值对象与领域服务

- [ ] 金额、时间段、编号、手机号等有业务约束的概念封装为不可变值对象，而不是裸 `String/BigDecimal`
- [ ] 值对象校验在构造时完成，相等性按值判断（record 或手写 equals/hashCode）
- [ ] 跨聚合、无状态、不适合放在单个聚合内的规则放在领域服务，且领域服务不处理事务与流程编排

## D. 领域事件

- [ ] 事件命名为过去式（如 `BountyEscrowed`），字段不可变，只描述已发生的业务事实
- [ ] 事件由聚合在行为方法内收集（register/collect），不在领域层直接注入发布器或发 MQ
- [ ] 事件在事务提交后发布（如 `@TransactionalEventListener(phase = AFTER_COMMIT)`）；发布失败有日志/补偿说明
- [ ] 事件不携带整个聚合根，只携带 ID 与下游必需数据

## E. 仓储与应用服务

- [ ] 仓储接口在 `domain`，实现与 PO/Mapper 在 `infrastructure`；入参出参都是聚合根
- [ ] 仓储没有 `updateStatusById` 这类按字段更新、绕过聚合行为的方法
- [ ] 领域对象与 PO 分离，转换逻辑在 `infrastructure`；DTO 不进入领域层
- [ ] 应用服务一个方法对应一个用例/Command，只做加载聚合、调用领域行为、保存、发布事件
- [ ] `@Transactional` 只出现在应用服务（或基础设施的事务包装），不在 Controller / 领域层 / 仓储实现上
- [ ] 一个事务内不写入两个聚合根；跨聚合一致性通过领域事件或明确的补偿用例实现
- [ ] 事务方法内不调用外部 HTTP / 发 MQ / 大批量 Redis 操作；异常不被吞掉
- [ ] 写操作具备幂等性（幂等键/唯一约束/状态校验），并发场景有乐观锁（`version`）或数据库约束兜底

## F. 接口层与契约

- [ ] Controller 不包含业务判断，不直接调用 Repository / Mapper
- [ ] 请求/响应 DTO 与领域对象分离，入参使用 Bean Validation，错误响应走统一异常处理
- [ ] 接口路径、方法、字段、错误码与 `contracts/openapi.yaml` 完全一致；无契约漂移
- [ ] 分页、排序、筛选、鉴权（认证 + 角色/资源权限校验）符合契约与架构文档
- [ ] 不在日志里打印密码、Token、身份证号等敏感信息
- [ ] 交付附件上传：扩展名白名单 + 服务端魔数校验 + 文件名净化（去路径/控制字符）+ 大小/数量上限；存储使用随机 key，不按原文件名落盘
- [ ] 交付附件下载：每次请求都按资源归属鉴权（仅该悬赏发布者与承接者，待绑定附件仅上传者），越权/不存在统一 404；不提供静态目录直出、公开 URL 或预签名直链；响应带 `Content-Disposition: attachment` 与 `X-Content-Type-Options: nosniff`，不暴露存储路径
- [ ] 附件绑定与交付提交同事务：`STAGED → BOUND` 条件更新 + 轮次唯一约束，失败无部分绑定

## G. 测试

- [ ] 领域层单测不启动 Spring，覆盖核心不变量、状态迁移、边界与异常
- [ ] 应用服务测试覆盖成功路径与至少一个失败/回滚路径
- [ ] 仓储测试在真实 MySQL（Testcontainers 或 Compose）上运行，不用 H2 掩盖 SQL 差异
- [ ] 测试断言依据 PRD 验收标准与契约，而不是照着实现反向编写
- [ ] 没有被 `@Disabled` 的测试、没有只 `assertNotNull` 的空壳测试
- [ ] 交付附件用例覆盖：0 字节/超限/伪装扩展名/超长与路径穿越文件名、引用未绑定或过期附件、并发绑定同一附件、跨轮复用；越权下载（其他成员、落选申请者、ARBITER、ADMIN、游客）与 `STAGED` 附件对发布者不可见
