> 来源：https://cloud.fynote.com/share/d/3UGhAQK6  
> 抓取时间：2026-11-24  
> 说明：在线笔记导出为 Markdown，图片保留远程链接。

# 1.  LangGraph快速入门

## 1.1.  LangGraph介绍

LangGraph 是一个**低层级的编排框架**（orchestration framework）和**运行时**（runtime），由 LangChain 团队开发，专注于**构建、管理和部署长时间运行的有状态 Agent系统**。

要理解 LangGraph 为什么诞生，需要先理解 LangChain。LangChain 是一个用于开发大语言模型（LLM）应用的开源框架，它提供了统一的模型接口、工具集成、Agent 抽象等高层能力。但开发者在使用 LangChain 的 Agent 时遇到了一个问题：现有的 **Agent 抽象对执行流程的控制力不够**。当 Agent 需要复杂的条件分支、并行执行、人工审批、持久化恢复等能力时，简单的"输入→推理→输出"循环就捉襟见肘了。

LangGraph 正是为了解决这个问题而诞生的。它不关心你用什么模型、什么工具——它只做一件事：**编排**。你可以把 LangGraph 理解为一个"图执行引擎"，开发者通过**定义节点（执行步骤）和边（流转规则）来精确控制 Agent 的执行流程**。

LangChain 和 LangGraph 并不是二选一的关系，而是不同层级的互补，实际开发中，最常见的方式是用 **LangChain 提供模型和工具**，用 **LangGraph 编排流程**。不过 LangGraph 也可以脱离 LangChain 独立使用——你可以用自己的方式获取模型和工具，LangGraph 只负责编排。

下图展示了 LangChain 产品栈中各产品的层次关系：

从下往上，由LangGraph（封装少，灵活性高）到DeepAgent（封装多，灵活性低）越往上越“省事”，越往下越“自由”。Deep Agents适合快速交付，标准场景；LangChain适合定制Agent，组合模型/工具场景；LangGraph适合复杂流程，需要精确控制场景。此外，LangSmith提供追踪、评估、部署Agent能力。

LangGraph文档地址如下：<https://docs.langchain.com/oss/python/langgraph/overview>

## 1.2. **LangGraph核心特点**

LangGraph 为 Agent 开发提供了五项关键的基础能力，每一项都直接解决一个生产环境中的痛点：

**1) 持久化（Persistence）**

Agent 在长期运行或多轮对话中会遇到中断——网络故障、超时、用户暂时离开。LangGraph 内置了**检查点（Checkpoint）机制**，Agent 的状态会在每个节点执行后被自动保存。发生故障后，Agent 可以从上一个检查点恢复，不会丢失已有进度。

**2) 人工介入（Human-in-the-loop）**

很多业务场景中，Agent 的某些决策需要**人工审批**。LangGraph 提供了 interrupt() 函数，可以在任意节点暂停执行，等待人类操作员的输入（批准/拒绝/修改），收到确认后再继续执行。这一机制基于持久化能力实现——暂停时状态被保存，恢复时从断点继续。

**3) 流式输出（Streaming）**

用户不希望盯着空白屏幕等待 Agent 完成全部推理。LangGraph 支持多种**流式模式**——可以按节点、按 Token、按状态变更来推送进度，让用户实时看到 Agent 的思考和操作过程。

**4) 全面的记忆系统（Memory）**

区分**短期记忆**（当前会话中的工作上下文）和**长期记忆**（跨会话的用户偏好和历史），两种记忆有各自不同的存储策略和访问方式。

**5) 调试与可观测性**

与 LangSmith 深度集成，可以**追踪**每一步执行路径、观察状态变化、获取详细的运行时指标。LangSmith Engine 还能自动检测 Agent trace 中的问题并提议修复方案。LangGraph 应用可以通过 LangSmith Deployment 部署到专为长时间运行、有状态工作流设计的可扩展基础设施上，从原型到生产不需要重写架构。

## 1.3. **环境安装与配置**

LangGraph 要求 Python 3.10+，本课程使用 Python 3.13.11，环境基于 conda 管理。

### **1.3.1. 创建python环境**

注意：如果已经有了LangChain课程配套的 conda 环境（如 langchain\_study），可以复用。

### **1.3.2. 创建项目及配置**

创建好Python环境后，创建python项目并指定python环境，同时把基本的配置文件配置好。按照如下步骤进行设置。

**1) 创建python项目**

在IDEA中创建LangGraphProject项目并指定python环境为“langgraph\_course”。

**2) 安装必要依赖**

想要正常使用LangGraph还需要在该环境中安装如下依赖。

注意：langchain-deepseek 是使用deepseek大模型必要依赖，dotenv是从项目根目录.env文件中加载自定义环境变量必要依赖。

**3) 创建.env文件**

在项目根目录下创建“.env”文件并写入如下内容，该文件中后续配置一些大模型的API\_KEY和BASE\_URL。

**4) 创建“env_**utils.py****”文件**

该文件中通过dotenv加载并获取.env文件中配置的环境变量，后续方便在项目中使用这些环境变量配置的值。

**5) 创建“init_**llm.py****”文件**

LangGraph 本身不绑定任何模型提供商。本课程使用 LangChain 的 init\_chat\_model 函数来统一初始化模型，底层对接 DeepSeek。如下，创建deepseek LLM。

## 1.4. **Graph API 快速入门**

Graph API 是 LangGraph 提供的一种 Agent 构建方式，其设计理念是"**把 Agent 的执行流程显式地定义为一张图**"——需要明确地声明有哪些节点（处理步骤）、节点之间如何连接（边），以及每一步走哪个分支（条件边）。

### **1.4.1. LangGraph案例**

下面通过一个最简单的例子来理解这几个概念。先从最基础的结构开始——**一个节点、两条边、一次调用**。如下这个例子会让 LLM 回答一句话，虽然简单，但包含了所有 LangGraph 图的基本元素。

代码中注意如下几点：

1. **StateGraph是** LangGraph 的核心类，它接收一个状态模式（Schema）作为类型参数，本例中 MessagesState 是 LangGraph 内置的简化状态类型，只包含一个 messages 字段，即该LangGraph图中只有messages这一个字段。
2. **add\_node** 向图中注册一个节点。第一个参数是节点的字符串名称（用于后续连接边），第二个参数是对应的 Python 函数。
3. **add\_edge**(从哪个节点出发，走到哪个节点)是添加边。START 和 END 是两个特殊的虚拟节点。 START 表示图的入口（从哪里开始执行）， END 表示图的出口（执行完毕）。每个图都必须有从 START 出发的边；到达 END 的方式则有两种——显式添加指向 END 的边，或者在节点内部通过 Command(goto=END) 跳转（参考后续章节）。
4. **compile()** 将图编译为可执行对象，编译后的图才能调用invoke()。
5. “节点函数”接收当前状态，返回一个字典来表示“对状态的更新”。LangGraph 会自动将返回的字典合并到全局状态中。

### **1.4.2. MessageState和invoke理解**

#### **1.4.2.1. 关于MessageState**

上面的例子中使用了 **MessagesState**，该对象是 LangGraph 预置的状态类型，其作用就是**存储LangGraph中的状态信息**。其默认定义如下（源码langgraph/graph/message.py）：

这个定义中的“**messages:Annotated[list[AnyMessage], add\_messages]**”告诉 LangGraph：当多个节点都向 messages 写入数据时，使用 **add\_messages** 函数（归并器）来**合并新旧数据**，而不是直接覆盖。

在 LangGraph 中，状态中的每个字段都可以指定一个归并器（Reducer），它决定了"收到新数据时如何与旧数据合并"。**常用的归并器**包括：

- **add\_messages**：LangGraph 专为消息列表设计的归并器。它不仅做**追加**，还支持按**消息 ID 去重和更新**（同 ID 的新消息会替换旧消息），并能把 dict 形式的消息**自动转换**为 Message 对象（{"role":"user","content":"hi"} → HumanMessage）。内置MessagesState使用的就是它。
- **operator.add**：Python 标准库的加法操作，对列表就是纯拼接。适合**累积日志、结果列表等不需要去重语义**的场景。
- **不指定归并器**：新值直接**覆盖**旧值。适合布尔标记、当前步骤名等**标量值**。
- **自定义函数**：根据业务需求自定义合并逻辑。

add\_messages 和 operator.add 在"追加消息"这个基本行为上表现一致，但前者多了 **ID 去重和格式转换**能力。

注意这里的 llm\_calls 字段：它没有指定归并器，因此每次节点返回新值时直接覆盖旧值。一个状态中可以同时混用不同归并策略的字段——消息用追加，计数器用覆盖。

#### **1.4.2.2. 关于graph.invoke**

构建好graph后，最后调用graph时执行“graph.invoke(...)”,invoke() 传的永远是图的初始状态，状态长什么样取决于StateGraph(XXX) 里的 XXX对象。

状态里根本没有 messages 字段，有的是 name、gender、question字段，所以 invoke 传入的就是这些：

一句话总结就是：StateGraph(XXX) 定义了状态结构，graph.invoke() 传入该结构的初始值,即：初始状态，这个传入内容就是XXX 类定义的字段。

### **1.4.3. LangGraph构建Agent案例**

理解了基础元素之后，我们来构建一个真正的 Agent——它能接收用户的数学计算请求，自主决定调用哪个工具，分步完成计算并返回结果。

这个 Agent 的执行流程如下：

LLM 节点和工具节点之间形成一个循环：LLM 分析问题决定调用工具 → 工具节点执行调用并返回结果 → LLM 根据工具结果决定是继续调用工具还是给出最终答案。当 LLM 不再发出工具调用时，条件边将执行导向 END 结束。

从对话记录中可以清晰地看到 Agent 的推理过程：LLM 先分析表达式，决定先算加法 → 调用 add 工具得到 8 → 再决定算乘法 → 调用 multiply 工具得到 16 → 给出最终答案。

以上代码注意如下几点:

1. @tool装饰器将一个普通 Python 函数变为 LangChain 工具。工具的docstring非常重要——它会被发送给 LLM 作为工具的功能描述，LLM 据此决定是否调用以及用哪些参数。
2. bind\_tools将工具列表绑定到模型上，使模型"知道"有哪些工具可用。绑定后的模型在需要时会自动生成tool\_calls。
3. “builder.add\_conditional\_edges("llm\_call", should\_continue, ["tool\_node", END])”是添加条件边，llm\_call 后根据 should\_continue 函数的返回值决定去哪，如果最后一条消息包含tool\_calls，就进入tool\_node；否则进入END结束循环。add\_conditional\_edges的三个参数分别表示“从哪个节点出发”、“路由函数：看状态决定下一个节点名”、“路由函数所有可能的返回值”。
4. SystemMessage设定了 Agent 的角色和行为，它不在对话中展示给用户，但对 LLM 的行为有重要影响。
5. LangChain 的 **create\_agent 底层本身就是用 LangGraph 构建**的，当调用 create\_agent 时，LangChain 在内部做的事和你手写的代码完全一样（定义 State、定义 llm\_call 节点、定义 tool\_node、连接条件边、compile），create\_agent 是一个封装好的预制件。对于标准工具调用 Agent 这个场景，预制件够用。但一旦你需要**超出预制件的能力范围，就必须自己用 LangGraph 构建**。

### **1.4.4. Functional API（了解）**

Functional API 是 LangGraph 1.0 引入的**另一种 Agent 构建方式**。与 Graph API "显式定义图结构"不同，Functional API 用 **标准的 Python 控制流**（while 循环、if 判断）来**替代显式的节点和边定义**。

两种 API 在功能上是等价的，都能实现完全相同的 Agent。区别在于表达方式：**Graph API 适合流程结构明确、需要精确控制每个执行步骤的场景**；Functional API 适合**逻辑简单、更习惯用代码控制流**来表达推理循环的场景。

Functional API 只有两个核心装饰器：entrypoint 和 task：

- **@entrypoint()**：标记 Agent 的**入口函数**。一个 Agent 只有一个入口函数，它定义了整个 Agent 的**执行逻辑**。
- **@task**：标记一个可以**被 Agent 调度的任务函数**。调用@task函数不会立即执行——它将任务提交给 LangGraph 调度并返回一个Future对象，调用“.result()”等待并获取结果。这种设计让**多个任务可以并发执行**。

代码注意如下几点：

1. @task函数的调用不立即执行——call\_model(messages)返回的是一个 Future 对象，你需要调用.result()来等待并获取结果。这种设计允许 LangGraph 在底层做并行调度。
2. add\_messages是 LangGraph 提供的消息合并工具函数——就是前面介绍的内置MessagesState所用的归并器。在 Functional API 中没有声明式的状态归并器机制，因此需要在代码中手动调用它来合并消息列表。
3. while 循环替代了条件边：在 Graph API 中，循环是通过 conditional\_edges实现的；在 Functional API 中，直接用while True和 break表达。
4. 工具调用是并行的：“[execute\_tool(tc) for tc in response.tool\_calls]” 创建了多个 @task 调用，LangGraph 会并行执行它们。当 LLM 一次发出了多个工具调用时，这些调用会同时执行而不是串行。
5. Functional API 支持两种调用方式，invoke()同步返回最终结果；stream\_events() 流式返回每次状态更新的快照，适合需要实时展示进度的场景。
