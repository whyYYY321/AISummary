---
title: LangGraph 学习脉络梳理
tags: [LangGraph, 学习地图, 索引]
---

# LangGraph 学习脉络梳理

> 配套：00-LangGraph课程笔记索引　代码：`D:\Projects\AIProjects\LangGraphStudy`
> 用途：先看全局再进细节。读单章前先确认「它解决什么问题、依赖哪章、被哪章用」。

## 0. 一句话主线

九章是一条**"从能跑 → 能上生产"**的递进链：

**建图（1）→ 会设计编排（2）→ 让状态活下来（3、4）→ 跑得稳、看得见、人能插手（5、6、7）→ 结构可复用（8）→ 历史可回退（9）**

## 1. 总体框架：LangGraph 的三层能力

把九章装进三层，章节位置就清楚了：

| 层 | 回答的问题 | 对应章节 |
| --- | --- | --- |
| **结构层** | 执行流程长什么样、怎么拼 | 1（基础图）、2（编排模式）、8（子图复用） |
| **状态层** | 状态放哪、怎么读写、怎么回退 | 1（State/reducer）、3（短期记忆）、4（长期记忆）、9（时间旅行） |
| **运行时层** | 出错怎么办、过程怎么暴露、人怎么接管 | 5（容错）、6（流式）、7（人工介入） |

```mermaid
graph TB
    subgraph 结构层["结构层 · 怎么跑"]
        C1["第1章 快速入门<br/>StateGraph 最小闭环"]
        C2["第2章 工作模式<br/>五步设计法 + 5 种拓扑"]
        C8["第8章 子图<br/>图复用与多 Agent"]
        C1 --> C2 --> C8
    end
    subgraph 状态层["状态层 · 记住什么"]
        C3["第3章 Checkpointer<br/>线程内短期记忆"]
        C4["第4章 Store<br/>跨线程长期记忆"]
        C9["第9章 时间旅行<br/>历史重放与分叉"]
        C3 --> C9
        C3 -. 对比 .-> C4
    end
    subgraph 运行时层["运行时层 · 跑得住"]
        C5["第5章 容错<br/>重试 / 超时 / 错误处理"]
        C6["第6章 流式<br/>stream_mode / v2 / v3"]
        C7["第7章 人工介入<br/>interrupt / HITL"]
        C5 --> C6 --> C7
    end
    C1 --> C3
    C2 --> C5
    C3 --> C7
    C6 --> C7
    C3 --> C8
    C7 --> C9
```

**读法**：横向是三条能力线各自递进，纵向是左侧章节给右侧章节供「基础设施」（第1章的状态/图模型、第3章的 checkpointer、第6章的 stream_events、第7章的 interrupt 是全课四个"枢纽"）。

## 2. 章节依赖关系

```mermaid
graph LR
    C1["1 快速入门"] --> C2["2 工作模式与运行"]
    C1 --> C3["3 Checkpointer 短期记忆"]
    C3 --> C4["4 Store 长期记忆"]
    C1 --> C5["5 容错"]
    C2 --> C5
    C1 --> C6["6 流相关"]
    C3 --> C7["7 人工介入"]
    C6 --> C7
    C3 --> C8["8 子图"]
    C2 --> C8
    C7 --> C9["9 时间旅行"]
    C3 --> C9
    C8 --> C9
```

| 章 | 定位（一句话） | 直接前置 | 被谁使用 |
| --- | --- | --- | --- |
| 1 | 最小可运行闭环：State、节点、边、编译、invoke | — | 全部 |
| 2 | 从需求到图的设计方法 + 五种拓扑模板 + 部署调试 | 1 | 5、8 |
| 3 | 线程内状态快照：续跑、回溯、持久化后端 | 1 | 4（对比）、7、8、9 |
| 4 | 跨线程键值记忆：命名空间 + 语义搜索 | 3（概念对照） | 独立，长记忆场景 |
| 5 | 节点级失败治理：重试→超时→错误处理三段式 | 1、2 | 生产化必备，与 3 配合做失败恢复 |
| 6 | 把执行过程"流"出来：mode 分类 + 统一格式 + 事件投影 | 1、2 | 7（stream_events 驱动） |
| 7 | 图暂停等人：interrupt + resume + 五种协同模式 | 3、6 | 8（子图中断）、9（中断中 fork） |
| 8 | 图中套图：两种通信方式 + 三种子图持久化 | 3、2 | 多 Agent 架构落地 |
| 9 | 回到历史检查点重跑或改道 | 3、7 | 终章，前三层能力汇合 |

**关键判断**：第 3 章是全课分水岭。没有 checkpointer，第 7、8、9 章全部无法实现（中断无处存、子图无状态、时间旅行无历史）。

## 3. 推荐学习路径（三遍法）

| 遍 | 目标 | 章节 | 验收标准 |
| --- | --- | --- | --- |
| 第一遍 能跑 | 建立图的心智模型 | 1 → 2 → 3 → 4 | 能独立把业务需求写成节点+边+状态，并给图接上 checkpointer/store |
| 第二遍 跑稳 | 生产化三件套 | 5 → 6 → 7 | 能给节点配重试/超时/兜底，能用 stream_events 消费，能设计一个审批型 HITL |
| 第三遍 架构 | 复用与回退 | 8 → 9 | 能拆子图做多 Agent，能从历史 checkpoint fork 出新分支 |

**可跳读**：第 4 章（Store）与 5、6、7 无强依赖，属于"按需插入"；第 1.4.4 Functional API 只需了解，主线是 Graph API。

## 4. 逐章拆解

### 第 1 章 LangGraph 快速入门 —— 建立最小闭环

- **解决的问题**：LangGraph 是什么、和 LangChain 什么关系、一张图怎么跑起来。
- **知识点骨架**
  - 1.1–1.2 定位与特点：低层编排框架、显式图结构、可持久化、可人工介入
  - 1.3 环境：conda 环境 + `.env` + 依赖（langchain / langgraph / deepseek 集成）
  - 1.4 Graph API 四步递进（本章真正的教学梯度）
    - 1.4.1 单节点图：`add_node` / `add_edge` / `compile` / `invoke`
    - 1.4.2 State 与 invoke：`TypedDict` 状态、**reducer（`add_messages`）决定"覆盖还是追加"**、`invoke` 的输入只是"本次增量"
    - 1.4.3 Agent 案例：**tool_calls → 手写 tool_node → 条件边回环**，这是所有 Agent 的祖型
    - 1.4.4 Functional API（了解）：`@entrypoint` + `@task` 用 Python 控制流替代显式边
- **内部关系**：1.4.1 是"能跑"，1.4.2 解释"状态怎么攒"，1.4.3 把"LLM + 工具 + 循环"合起来，1.4.4 是同一能力的另一种表达。**reducer 是 1.4.2 的隐藏主线**，它决定了第 3 章 checkpoint 里状态如何累积、第 9 章 fork 为什么必须用 `operator.add` 而不是覆盖。
- **对外接口**：提供 State、节点、边、条件边、编译产物——第 2 章在此之上讲设计法，第 3 章在此之上加 checkpointer。

### 第 2 章 工作模式与运行 —— 从需求到图，再到服务

- **解决的问题**：拿到业务需求，怎么系统化地设计一张图；常见业务形状有哪些模板；图怎么变成一个可调用的服务。
- **知识点骨架**
  - 2.1 五步设计法：**拆步骤 → 定操作类型（LLM/数据/操作/人工）→ 设计 State → 写节点 → 连图**（前三步不写代码）。这是全课最可复用的方法论。
  - 2.2 五种工作流模式（拓扑模板）
    - 提示链：静态串联，上一步输出喂下一步
    - 并行化：同一源节点挂多条边，汇聚节点等齐
    - 路由：条件边 + `path_map`，只走一条
    - 编排者-工作者：`Send` 运行时动态派发，任务数不定
    - 评估器-优化器：条件边指回上游，形成循环
    - 2.2.6 对比表：**静态边 / 条件边 / Send** 三者的选择依据
  - 2.3 ToolRuntime & ToolNode：工具内读图状态（`ToolRuntime` 自动注入）、`ToolNode` 替代手写循环（第 1.4.3 的进化版）
  - 2.4 工程化：`pyproject` 项目结构 → `langgraph.json` 配置 → `langgraph dev` / Studio 调试 → Python SDK 远程调用
- **内部关系**：2.1 是"设计流程"，2.2 是"设计产物可选的形状"，2.3 是"节点内部的两种高级写法"，2.4 是"图的运行环境"。**2.4 建立的 `langgraph dev` 习惯会贯穿第 3、4、7 章**（平台自动注入 checkpointer/store）。
- **对外接口**：`Send` 供第 8 章多 Agent 派发；工作流 vs Agent 的区分是第 7 章"哪里该插人"的判断依据；项目结构是后面所有章节案例的运行方式。

### 第 3 章 Checkpointer 短期记忆 —— 让状态活过下一次调用

- **解决的问题**：`invoke` 之间状态全丢。怎么让图"有记忆、可恢复、可回溯"。
- **知识点骨架**
  - 3.1–3.2 三个核心概念（层层依赖）
    - Thread：`thread_id` 是存储与检索主键，**使用 checkpointer 的唯一入口**
    - Checkpoint：每个 super-step 自动落一份完整状态快照（`StateSnapshot`）
    - Super-step：一次"节点批次"执行，checkpoint 的粒度单位
  - 3.3 状态读写四件事（能力递进）
    - `get_state` 取最新 / 按 `checkpoint_id` 取指定
    - `get_state_history` 取历史链（**倒序**，`next` 字段定位"某节点之前"）
    - 从历史 checkpoint 重放
    - `update_state` 手动改状态 → 这是第 9 章 fork 的原始动作
  - 3.4 持久化模式：`exit` / `async`（默认）/ `sync` 的**性能 ↔ 可靠性**权衡
  - 3.5 存储后端：InMemory（测试）→ SQLite（单机）→ MySQL / Postgres（生产，含 Docker 搭建）
  - 3.6 案例：同一业务跑两遍——**脚本直跑（手动传 checkpointer） vs `langgraph dev`（平台注入）**
- **内部关系**：概念（3.2）→ 读取（3.3）→ 写入策略（3.4）→ 落地后端（3.5）→ 综合验证（3.6）。3.3 的四个操作是第 9 章的全部素材，3.4 决定"崩溃时丢多少"，3.5 决定"能不能多实例部署"。
- **对外接口**：所有"暂停/恢复"能力的地基——第 7 章 interrupt 依赖它存中断现场，第 8 章子图持久化依赖父图带 checkpointer，第 9 章完全建立在 `get_state_history` 之上。

### 第 4 章 Store 长期记忆 —— 跨会话的键值记忆

- **解决的问题**：会话结束记忆就没了。用户偏好、累积知识怎么跨线程共享。
- **知识点骨架**
  - 4.1–4.2 定位与对比：**Store = 带命名空间和语义搜索的 NoSQL 记忆库**；与 Checkpointer 的六维对比表（作用域 / 目的 / 内容 / 组件 / 访问方式 / 场景）
  - 4.3 基本操作（可脱离图独立使用）
    - `put` / `get` / `search`（namespace 像文件夹，key 像文件名）
    - 分页查询
    - 语义搜索：传 `index`（embedding 模型），按向量相似度检索
  - 4.4 在图中使用：**`Runtime.store` 在节点/工具里手动读写**（与 checkpointer 的"自动"形成对照）
  - 4.5 后端实现：PostgresStore（生产）
  - 4.6 综合案例：脚本直跑 vs `langgraph dev`（compile 不传 store，平台注入）
- **内部关系**：**对比（4.2）→ 单机 API（4.3）→ 接入图（4.4）→ 换生产后端（4.5）**。核心记忆点是一张表：短期=自动+线程内+快照；长期=手动+跨线程+结构化数据。
- **对外接口**：与第 3 章构成"记忆双雄"，第 8 章 per-thread 子 Agent 的跨调用记忆是同一思路（用 checkpointer=True 而非 Store，但语义相近）。

### 第 5 章 容错 —— 节点级失败治理

- **解决的问题**：第三方超时、网络抖动、支付网关不可用，不能让整图崩。
- **知识点骨架**
  - 5.1 三种机制的**固定协作顺序**：超时中断（`NodeTimeoutError`）→ 重试判否 → 重试耗尽后交错误处理器
  - 5.2 `RetryPolicy`：`max_attempts` / `initial_interval` / `backoff_factor` / `retry_on`（异常白名单）；5.2.2 自定义重试逻辑（业务异常）
  - 5.3 超时两型：`run_timeout`（总时长）vs `idle_timeout`（无输出卡死）；5.3.3 与重试组合（**每次重试重新计时**）
  - 5.4 `error_handler`：重试耗尽后的兜底，用 `Command(goto=...)` 路由到补偿节点（如退款回滚），**不需要为它显式连边**
  - 5.5 `set_node_defaults`：全局默认值 + 单节点覆盖
- **内部关系**：三种机制不是并列而是**漏斗**：时间维度（超时）先拦，次数维度（重试）再拦，最后错误处理器做业务补偿。5.5 是把前四节的配置收敛成一处，属于"工程整洁度"层。
- **对外接口**：与第 3 章互补——重试是"同一步内重跑"，checkpoint 是"跨步恢复"；错误处理器里的 `Command(goto)` 与第 7 章 `Command(resume)` 是同一套命令机制的不同用法。

### 第 6 章 流相关 —— 把执行过程暴露出去

- **解决的问题**：用户不能干等。要打字机效果、进度、调试信息，还要能被程序稳定消费。
- **知识点骨架**
  - 6.1 七种 `stream_mode`：`values` / `updates`（默认）/ `messages` / `custom` / `tasks` / `debug` / `checkpoints`，及多模式组合
  - 6.2 `version="v2"`：统一成 `{type, ns, data}`——解决 v1 "单模式裸 dict、多模式元组、含子图又变元组"的三种格式混乱
  - 6.3 Token 过滤：`with_config(tags=["copy"/"nostream"])`，**内部模型不对外吐 token，但仍写入 state**
  - 6.4 `values` vs `updates`：完整快照 vs 增量（回到图层面再确认一次）
  - 6.5 事件流 `stream_events(version="v3")`：**类型化投影**（`messages` / `values` / `output` / `subgraphs` / `interrupts` / `interrupted` / `interleave`），每个投影独立迭代、互不消耗
- **内部关系**：**底层 `stream`（mode 维度）→ 格式统一（v2）→ 内容筛选（token 过滤）→ 高层封装（v3 事件流）**。v3 是第 7 章的驱动方式，所以 6.5 必须掌握。
- **对外接口**：`stream.interrupted` / `stream.interrupts` 是第 7 章 HITL 循环的判定条件；`stream.subgraphs` 需要第 8 章的子图才能看出效果。

### 第 7 章 人工介入 —— 图停下来等人

- **解决的问题**：退款、发邮件、改配置这类动作不能让 Agent 自己拍板。
- **知识点骨架**
  - 7.1–7.2 interrupt 机制：**抛异常暂停 + 节点从头重跑恢复**；`interrupt(载荷)` 抛出，`Command(resume=值)` 作为返回值继续
  - 7.3 交互式 HITL 标准驱动：`while True` + `stream_events` + 判 `interrupted` + 拼 `Command(resume)`，直到图跑完
  - 7.4 五种协同模式
    - 审批 approve/reject（最常用）
    - 审核并编辑内容（改完再放行）
    - 校验人工输入（非法则重新中断，**用条件边循环，不要 while True**）
    - 多个并行中断（必须用 `{interrupt_id: value}` 映射，顺序不可靠）
    - 工具内中断（interrupt 写在 `@tool` 里）
  - 7.5 五条铁律：不裸 try/except 包裹、不重排节点内 interrupt 顺序、载荷可序列化、**interrupt 之前副作用必须幂等**、避免 while True + interrupt
- **内部关系**：机制（7.1/7.2）解释"为什么" → 驱动模式（7.3）给出"怎么写" → 五种模式（7.4）是"套用场景" → 规则（7.5）是"踩坑清单"，全部由"抛异常 + 节点重跑"这一底层实现推导出来。
- **对外接口**：中断状态存在 checkpointer 里（依赖第 3 章）；fork 发生在中断期间就是第 9.4 节。

### 第 8 章 子图 —— 图作为零件

- **解决的问题**：多 Agent 系统、可复用固定流程，不能把所有节点塞进一张巨图。
- **知识点骨架**
  - 8.1 概念：编译后的图直接当节点 = 父图/子图嵌套；用途（多 Agent、流程复用）
  - 8.2 两种通信方式（**按 schema 是否共享来选**）
    - 节点内 `subgraph.invoke()`：schema 独立，自己做输入/输出转换，适合"子 Agent 保留私有 messages"
    - 子图作为节点：schema 共享，直接 `add_node(名字, 子图)`；可有**父图看不见的私有字段**
  - 8.3 子图持久化三模式（`compile(checkpointer=...)`）
    - `None` per-invocation（默认）：调用内继承父图、调用间空白 —— 支持中断
    - `True` per-thread：跨调用累积 —— 子 Agent 多轮记忆（需 `ToolCallLimitMiddleware` 防并行写冲突）
    - `False` stateless：纯计算，恢复后内部状态丢失
    - 前提：**父图必须带 checkpointer**
  - 8.4 查看子图状态：`ns` 命名空间定位子图 checkpoint
  - 8.5 综合案例：一个主图 + 三个分支（节点内调用 / create_agent 子图 / StateGraph 子图）+ 意图路由
- **内部关系**：**通信方式（8.2）解决"数据怎么过界"，持久化模式（8.3）解决"状态活多久"，查看状态（8.4）解决"怎么调试"，综合案例（8.5）把三者拼成真实架构**。
- **对外接口**：第 6 章 `ns` 字段、`stream.subgraphs` 在此落地；第 3 章 checkpointer 在此被"分级"使用；第 9 章 fork 在多层图里要按 `ns` 定位。

### 第 9 章 时间旅行 —— 重放与改道

- **解决的问题**：LLM 执行不可重来。要能回退到某一步，重跑或换条路走。
- **知识点骨架**
  - 9.1 两种能力：**Replay**（原样重跑之后节点）vs **Fork**（改状态后走新分支）；共同规则是"检查点之前复用、之后重跑"（含 LLM 调用、API、interrupt）
  - 定位手法：`get_state_history` + `s.next == ("目标节点",)` 找"某节点之前"的检查点
  - 9.2 从指定节点恢复：`update_state(..., as_node=...)`，解决并行分支无法判定、无历史、想跳过节点三种情况
  - 9.3 Fork 后遇中断：resume 必须用**原始 config**（不带 `checkpoint_id`），否则反复回到同一中断点
  - 9.4 中断中 Fork：审批时输入 `modify:新方案` → `update_state` 改写 → 从新分支恢复
- **内部关系**：**概念（9.1）→ 定位（history + next）→ 改道（as_node）→ 两个坑（9.3 config、9.4 中断场景）**。全部动作都是第 3.3 节四个 API 的组合，本章新知识只有"组合方式"和"as_node 语义"。
- **对外接口**：终点章。汇合了第 3 章（历史链）、第 7 章（中断）、第 8 章（多层 ns）。

## 5. 易混概念对照

| 概念对 | 区别要点 |
| --- | --- |
| Checkpointer vs Store | 线程内自动快照 vs 跨线程手动键值；恢复现场 vs 积累知识 |
| `values` vs `updates` | 每步完整状态 vs 每步增量 |
| `stream` + `stream_mode` vs `stream_events` | 底层按模式推 chunk vs 高层类型化投影（v3） |
| 子图"作为节点" vs "节点内 invoke" | 共享 schema 直接挂 vs 独立 schema 手动转换 |
| `checkpointer=None` vs `True` vs `False` | 调用内继承 / 跨调用累积 / 完全无状态 |
| Replay vs Fork | 只重跑不改状态 vs 先 `update_state` 再跑 |
| `RetryPolicy` vs `error_handler` | 同一步重跑 vs 换条路补偿（`Command(goto)`） |
| `Command(goto=)` vs `Command(resume=)` | 跳转节点（容错补偿）vs 从中断点继续（HITL） |
| `durability=sync/async/exit` | 每步同步落盘 / 异步落盘 / 只存最终 |

## 6. 自检清单（能答上就算过关）

1. 为什么 `invoke` 传的输入只是"本次增量"？reducer 在其中起什么作用？
2. 五种工作流模式分别用哪种边？`Send` 为什么不能用静态边替代？
3. 没有 checkpointer 时，第 7、8、9 章各会失效在哪个环节？
4. `interrupt()` 恢复时节点为什么从头重跑？由此推出的五条规则你能复述几条？
5. 子图 `checkpointer=True` 时，为什么父图也必须带 checkpointer？
6. Fork 之后遇到中断，resume 用哪个 config？用错会怎样？
7. `as_node` 的三个必用场景分别是什么？
8. `stream_events` 的七个投影里，哪几个是第 7 章 HITL 循环的必需品？

## 7. 一句话总结每章

| 章 | 一句话 |
| --- | --- |
| 1 | 图 = 状态 + 节点 + 边；reducer 决定状态怎么攒 |
| 2 | 先设计再写码：五步法 + 五种拓扑 |
| 3 | 有 checkpointer 才有"下一次"，thread_id 是钥匙 |
| 4 | Store 是跨会话的记忆库，命名空间 + 语义搜索 |
| 5 | 超时 → 重试 → 兜底，三层漏斗治节点失败 |
| 6 | 过程要流出来：mode 分内容，v2 统格式，v3 给投影 |
| 7 | interrupt 让图停下，Command(resume) 让它接着走 |
| 8 | 子图 = 图当零件；通信看 schema，持久化看 compile 参数 |
| 9 | 历史链上选一点，Replay 原路走，Fork 换条路 |
