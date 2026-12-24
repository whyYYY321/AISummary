> 来源：https://cloud.fynote.com/share/d/tWpaVrP  
> 抓取时间：2026-11-24  
> 说明：在线笔记导出为 Markdown，图片保留远程链接。

# 8. LangGraph 子图

## 8.1. 子图介绍

子图（Subgraph）就是一个**被当作节点用在另一个图里的图**。前面章节我们一直用 Python 函数作为节点，而 LangGraph 允许把一个编译好的图（StateGraph 的编译产物）直接作为父图的节点，这就是 **“图中套图“的嵌套结构**，外层图叫父图（Parent Graph），被嵌套进去的图叫子图。

**子图常用在构建多Agent系统中，每个专家Agent 封装成一个子图，主调度图把它们当节点调用**。此外如果某个固定的流程（查询->校验->生成）要在多个图里**重复使用，也可以把它封装成子图 ，一处定义，多处使用**。

案例：订单支付后触发发货，主图处理订单，发货动作（扣减库存、生成物流单号）,将发货动作作为子图构建。

以上代码注意如下几点：

1. builder.add\_node("ship", ship\_subgraph)直接把编译好的子图当节点，**父子图共享 messages 通道**，子图内部节点写入的 messages 直接合并进主图状态。
2. 父图节点与子图节点读到的 **messages 是同一份数据**，因此父图可以读到子图写入的消息，子图也能读到父图写入的消息。

## 8.2. 子图通信模式

主图使用子图有两种方式：

**1) 子图作为主图中的一个节点使用**

这种情况**父子图共享状态字段**，使用方式就是在主图中添加节点将子图加入“add\_node("名字", 编译后的子图)”

**2) 主图中某个节点业务逻辑中，通过invoke调用子图**

这种情况**父子图Schema都是独立的，不共享状态**，直接在主图节点函数中写subgraph.invoke(...) ，如果需要给子图传入状态或者给主图返回状态，需要自己手动转换状态。

**总结：两种方式使用方式很清晰，共享字段就走“作为节点”，不共享就走“节点内调用+转换”。**

### 8.2.1. 节点内调用子图

当父图与子图**没有共享的状态字段**时，就把子图当成一个"黑盒"，在主图的某个节点函数里调用它。节点函数负责两件事：

1. 进入子图前，把主图状态转换成子图输入；

2. 子图返回后，把子图输出转换回主图状态。

这种模式在多 Agent 系统中很常见，当你想给每个 **Agent 保留私有的消息历史**（不共享主图的 messages）时，就适合在节点内调用子图。

两层子图、甚至更多层都适用同样规则：每一层只通过 invoke() 的输入输出与相邻层交换数据，任何一层都访问不到其他层的状态字段（因为 schema 相互独立）

以上代码注意点：

1. 子图 schema 是 order\_id / status，主图 schema 是 order\_id / result，两者没有共享字段，所以用"节点内调用 + 手动转换"。
2. **状态转换逻辑全部封装在 call\_order\_subgraph 节点函数里**，进子图前拼子图输入，出子图后取 status 写回主图 result。父图其余部分完全感知不到子图的内部结构。
3. 这种方式让**子图成为"黑盒"，父图只依赖子图的输入输出契约**（schema）。

### 8.2.2. 子图作为节点

当**父图和子图共享状态字段**时（典型如都基于 MessagesState，共享 messages），把编译好的子图直接传给 add\_node 即可，不需要任何包装函数——子图自动读写父图的状态通道。多 Agent 系统里，各 Agent 通过共享的 messages 交流，就是这种模式。

需要注意的是：即使共享字段，**子图也可以拥有父图没有的私有字段**。这些字段只在**子图内部可见**（子图的节点可以读写），不会进入父图状态，也不会出现在父图的最终输出里。

关于这部分案例，可以参考 8.1 子图介绍部分。下面通过一个案例演示子图私有字段的使用。

案例：商品推荐流程。主图维护商品描述 description，交给"营销文案"子图润色。子图内部额外维护一个私有字段 note（促销提示），子图用它拼出最终文案，但这个字段不会进入主图状态。

以上代码注意:

1. 主图和子图中那些字段是共享的？主图Schema和子图schema中都声明的字段，这些重合字段就是共享的。只在一方声明的字段是私有的，即主图和子图可以有各自的私有字段。
2. 子图私有字段note只存在于子图自己的schema里，主图schema只有description，所以主图最终的状态中没有note，主图拿到的是更新后的共享字段。
   但是子图返回 description 内容中拼接了 note 的内容

## 8.3. 子图持久化

### 8.3.1. 子图持久化三种模式

子图被调用时，它的内部状态在两次调用之间如何保留？这由**子图 compile() 时的 checkpointer 参数决定**，有三种模式：

| **模式**                 | **如何设置子图checkpointer** | **行为**                                                                                                            |
| ---------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Per-invocation(默认)** | checkpointer=None      | 每次调用从**空白开始**；但单次调用内**继承父图的Checkpointer**，子图自身状态会在中断时被保存，支持 **interrupt 和持久化**                                    |
| **Per-thread**         | checkpointer=True      | 状态**跨调用累积**，同一线程内每次调用接续上次                                                                                         |
| **Stateless**          | checkpointer=False     | 子图自身无checkpoint，子图自身的状态也不会被保存，**中断之后仍会触发并传播到父图**（由父图的Checkpointer捕获），但中断恢复之后，子图从**空白开始**，内部状态由于无checkpointer 全部丢失 |

Per-invocation 适合大多数场景（含多 Agent 中子 Agent 处理独立请求）；per-thread 用于子 Agent 需要在**多轮对话里积累上下文**的情况（如逐步建立上下文的研究助手）；stateless 用于**纯计算、无状态**的子流程。

特别注意：要让子图的持久化特性（中断、状态查看、per-thread 记忆）真正生效，父图必须也用 Checkpointer 编译，如果父图不带 Checkpointer，子图持久化无从谈起。

案例：子图维护一个私有字段 visit\_count，对比三种模式下的累积情况。

以上代码注意：

1. per-invocation 下每次都是"第 1 次咨询"，子图每次调用从空白开始；per-thread 下 visit\_count 跨调用累积，第二次变成"第 2 次咨询"，这就是子 Agent 多轮记忆的实现基础。
2. stateless 与 per-invocation 在这个例子里的表现一致（visit\_count 每轮都从 0 重算），区别在于 stateless 不支持 interrupt 和持久化，而 per-invocation 在单次调用内仍支持（子图里可以用 interrupt() 暂停）。

### 8.3.2. per-invocation：子Agent作为工具

LangChain中**create\_agent本质上也是一个Graph图**，所以“子Agent作为工具”本质上就是“子图作为工具”，所有子图持久化概念都直接适用。

业务场景：客服主管 Agent 下有水果、蔬菜两个专家子 Agent（各是 create\_agent 子图），用 @tool 包装后供主Agent动态调度。两个子 Agent 都走 per-invocation（默认），每次调用从空白开始。水果专家工具的查询函数里加了 interrupt()，要求人工确认后才返回。

以上代码注意如下几点：

1. 子 Agent 的 interrupt 会传播到顶层：fruit\_info 工具里的 interrupt() 触发后，主管 Agent 暂停，stream.interrupts 拿到中断载荷，Command(resume=True) 恢复后子 Agent 继续。
2. per-invocation 语义：两个子 Agent 没设 checkpointer（默认 None），每次调用从空白开始——符合"每个请求独立"的多 Agent 场景。主管 Agent 设了 checkpointer=MemorySaver()，保存对话线程。
3. 动态调度：主管 Agent 收到用户问题后，由 LLM 自行决定调用哪个专家工具，而非写死的条件边，这就是"动态调度"，而非 "静态路由"

### 8.3.3. per-thread：子Agent跨调用记忆

per-thread 模式下，**子 Agent 的状态跨调用累积，它会记住同一线程内之前的对话**，这在"研究助手逐步积累上下文""编码助手跟踪改过哪些文件"等场景下很有价值。

如下案例改写之前案例的代码，该案例中子Agent编译时设置checkpointer=True。在per-thread中，同一子Agent不能并行调用（并行写同一 checkpoint namespace 会冲突），官方推荐用 **ToolCallLimitMiddleware** 限制同一个工具单次只能调用一次。

以上代码注意如下：per-thread 子 Agent 被 LLM 并行调用时，两个并发调用写同一 namespace 会冲突。ToolCallLimitMiddleware(tool\_name=..., run\_limit=1) 限制同一工具单次只能执行一次，从根源上避免并行。

LangGraph 用 **checkpoint\_ns** 来标识每个**子图在层级结构中的"位置"**，确保不同子图的 checkpoint 互不覆盖。它的格式是：

**并行调用产生冲突的原因是每次调度子图任务时，框架会组装namespace**：

以上代码中 **task.name** 是**父图中节点的名字**，**task.id** 是每次**调度的唯一 UUID**。

per-invocation 模式不会冲突：每次 invoke() 产生新的 task\_id，namespace 不同，checkpoint 相互隔离。

per-thread 模式会冲突：checkpointer=True 意味着子图要"在同一线程内接续上一次的状态"。当 LLM 并行调用同一个工具两次时（比如同时问ask\_fruit\_expert("苹果")和ask\_fruit\_expert("香蕉")），两个调用同时做两件事：

1. 读取同一个 namespace 下的最新 checkpoint（接续上次状态）
2. 写入新的 checkpoint

**两条并行路径同时读写同一个 namespace，后写的会覆盖先写的，状态就乱了**。

## 8.4. 查看子图状态

主图启用持久化后，**graph.get\_state(config, subgraphs=True)** 可以在一次调用里同时拿到主图状态和子图内部状态。返回的快照对象里，tasks 字段保存着当前处于中断状态的子图任务，**每个任务的 .state 就是该子图的状态快照**（包含子图的私有字段）。

查看子图状态需要注意如下两点：

1. subgraphs=True 的 tasks 只在**子图处于中断（interrupt）状态时有内容**。如果子图已经正常运行完，tasks 为空，因为子图完成后没有"挂起的子图任务"可供查看。
2. 查看子图状态要求 LangGraph 能静态发现子图，即子图是"作为节点加入"或"节点内调用"的。如果子图是在工具函数里被调用的，get\_state(subgraphs=True) 看不到它；但 interrupt 无论嵌套多深都会传播到顶层。

案例：退款审批流程。退款子图内有一个 interrupt() 人工审批节点，主图执行到子图时暂停，此时查看主图和子图双方的状态。

## 8.5. 综合案例

该综合案例把本章的核心知识点结合电商网站业务场景组装起来，模拟一个电商网站智能客服助手。用户与系统在控制台实时对话，主图识别用户意图（聊天 / 售前 / 售后），条件边路由到三个分支，每个分支固定只解决一类问题，流程简单清晰：

| **分支** | **解决问题** | **实现方式** |
| --- | --- | --- |
| **聊天** | 陪用户聊与购物无关的话题 | **create\_agent** 子agent（作为节点），绑定工具 |
| **售前** | 咨询固定商品信息（规格/价格/物流） | **StateGraph** 子图（作为节点） |
| **售后** | 售后退款（查订单/物流/确认退款） | **StateGraph** 子图（作为节点） |

本案覆盖的知识点：

- 意图识别 + 条件边路由：主图 classify 节点用 **LLM 结构化输出识别 chat / presale / aftersale**，条件边分发
- create\_agent 子图作为节点：聊天分支，绑定 get\_weather 工具，per-thread 记忆
- StateGraph 子图作为节点：售前、售后，共享 messages，固定流程
- 节点内调用子图：售后 query\_order 节点内再调"物流状态"子图（不同 schema，做状态转换）
- 子图持久化 per-thread 记忆：三个子图 compile(checkpointer=True)
- 中断 interrupt：售前领券、售后退款，且售前提取不到商品 / 售后提取不到订单号时也会中断补录
- LLM 结构化输出：识别意图、提取商品名、提取订单号
- 节点级容错 RetryPolicy：查询节点防御性配置
- Checkpointer 短期记忆：主图 compile(checkpointer=MemorySaver())
- 实时对话：while 循环 + stream\_events(version="v3") 流式打印，中断后 Command(resume=...) 继续。
