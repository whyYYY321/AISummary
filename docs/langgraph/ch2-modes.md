> 来源：https://cloud.fynote.com/share/d/PUGrAQLAJ  
> 抓取时间：2026-11-24  
> 说明：在线笔记导出为 Markdown，图片保留远程链接。

# 2. **LangGraph工作模式与运行**

## 2.1. **构建LangGraph步骤**

前面我们学会了 LangGraph 的基本用法——如何定义节点、连接边、构建并运行一个简单的 Agent，本小节我们将学习面对一个真实的业务需求，如何从零开始设计一个 LangGraph Agent。

### **2.1.1. 五步设计法**

用 LangGraph 构建 Agent，不是凭直觉堆代码。LangGraph 官方文档总结了一套系统化的设计方法论——五步法，将"从需求到可运行的 Agent"拆解为五个清晰的阶段：

| **步骤**  | **做什么**              | **产出物**                       |
| ------- | -------------------- | ----------------------------- |
| **第一步** | 将业务流程分解为离散步骤         | 流程图+ 节点列表                     |
| **第二步** | 识别每个步骤的操作类型          | LLM 步骤 / 数据步骤 / 操作步骤 / 用户输入步骤 |
| **第三步** | 设计状态结构（State Schema） | TypedDict 定义                  |
| **第四步** | 实现每个步骤对应的节点函数        | Python 函数                     |
| **第五步** | 将节点连接成完整图            | 编译后的StateGraph                |

以上前三步骤都不需写代码，只需要结合业务思考想清楚如何规划节点、状态，第四步骤开始写代码。下面以一个需求结合以上五个步骤实现对应功能。

需求：读取用户邮件，按照邮件紧急程度来进行分类，紧急邮件直接生成回复内容，非紧急邮件先查找知识库搜索相关内容然后再生成回复内容，对于紧急邮件的回复内容，需要人工进行确认邮件内容，最终生成邮件回复内容。

**1) 第一步：将业务流程分解为多个步骤**

拿到一个需求后，第一件事不是写代码，而是**画出业务流程图**，每个离散的步骤对应一个节点（一个单一职责的函数）。根据以上需求，可以画出如下流程图：

以上流程图构建注意：划分节点的时候，尽量划分细一些，这样方便后续编写业务逻辑，最好**每个节点都是单一功能的函数**。

**2) 第二步：识别操作类型**

确定了节点列表之后，不要急着写代码，先弄清楚每个节点"在干什么"，为它匹配合适的操作类型。

LangGraph 中一共有四种节点类型，每一种解决一类特定问题：

- **LLM 节点**

**调用大模型来理解、分析、推理或生成文本**。当判断意图、总结内容、写一段回复，凡是要调用 LLM 来处理的事，就属于 LLM 节点。这类节点的关键是**控制输出格式**（比如用 `with_structured_output` 让 LLM 输出结构化的分类结果而非自由文本），避免后续节点拿到格式不确定的数据。

- **数据节点**

**从外部系统获取信息**——查数据库、调 API、搜文档。它自己不做推理也不做决策，只负责把数据拿回来交给后续节点使用。数据节点面对的是网络超时、服务不可用等瞬态错误，因此通常需要加重试策略（`RetryPolicy`）来提升可靠性。

- **操作节点**

**对外部世界产生真实影响**——发邮件、创建工单、扣款。和数据节点不同，数据节点是"读"（失败了可以重读），操作节点是"写"（每次执行都是不可逆的真实动作）。因此操作节点的关键在于**幂等设计**——你不能因为一次重试给客户发两封同样的邮件，也不能重复扣款。

- **用户输入节点**

暂停 Agent 的自动执行，等待人类做决策。不是所有事情都能自动处理——高风险的退款确认、敏感操作的审批、复杂纠纷的裁断，这些事情需要人拍板。用户输入节点通过 `interrupt()` 函数实现暂停，暂停期间 Agent 的完整状态被持久化保存，即使服务器重启也不会丢失，等人类操作员给出决定后，Agent 从断点精确恢复继续执行。

以上四种类型总结如下：

| **类型** | **干什么**         | **典型场景**        |
| ------ | --------------- | --------------- |
| LLM 节点 | 调用大模型做**理解和生成** | 分类、摘要、撰写、翻译     |
| 数据节点   | 从外部系统**读取信息**   | 搜索知识库、查数据库、调API |
| 操作节点   | 对外部系统产生真实影响     | 发送邮件、创建工单、扣款    |
| 用户输入节点 | 暂停等待**人工决策**    | 审批、确认、仲裁        |

回到我们的邮件处理案例，将四个步骤分别对号入座：

- classify\_email:LLM节点。调用LLM分析邮件紧急程度和类别。
- search\_info:数据节点。去知识库中检索匹配的帮助文档。
- email\_reply:LLM节点。调用LLM生成邮件回复内容。
- review\_email\_reply:用户输入节点。暂停，生成的邮件内容等待人工批准。

**3) 第三步：设计状态结构**

**状态是 Agent 的共享记忆**，所有节点都能读取和更新它。**状态设计的核心原则**是：存储原始数据，不要存储格式化后的文本。比如，不要在状态中存放"组织好的提示词文本"，而是存储原始的结构化数据——每个节点在需要时自行格式化。

在邮件业务中，需要考虑各个节点使用到的状态数据：对话输入的邮件内容、邮件发送人、邮件分类结果、知识库搜索结果、邮件回复内容。所以状态设计如下：

**4) 第四步：构建节点**

在LangGraph中**节点**就是一个**接收状态、返回更新的函数**。下面分别实现各个节点。

- classify\_email:LLM节点。调用LLM分析邮件紧急程度和类别。

该节点最后返回**Command对象**，Command对象同时指定状态更新和下一节点。Command 的 goto 参数决定了"做完这事下一步去哪个节点"，不需要在图层面再用 conditional\_edges 重复声明。返回类型注解 Command[Literal["search\_info", "email\_reply"]] 声明了这个节点所有可能的去向，LangGraph 用它来构建图的拓扑。

- search\_info:数据节点。去知识库中检索匹配的帮助文档。

- email\_reply:LLM节点。调用LLM生成邮件回复内容。

- review\_email\_reply:用户输入节点。暂停，生成的邮件内容等待人工批准。

**5) 第五步：连接成图**

各节点实现好之后，图的连接非常简洁。对于内部已用 Command 指定 goto 的节点，不需要在图层面再用 conditional\_edges 重复声明：

注意：classify\_email/search\_info/email\_reply 节点内部用 Command 声明了 goto，外部无需重复声明节点流向。

### **2.1.2. 完整案例代码**

以上代码注意如下几点：

- 以上代码定义的状态类是“EmailState”，所以invoke传入的是该对象中属性对应的dict。
  with\_structured\_output 让 LLM 按 Pydantic 模型输出结构化数据。这是 LangChain 提供的功能，将 LLM 的自由文本输出约束为固定 Schema——分类结果不再是自然语言，而是可以直接用于程序路由的枚举值。
- Command 的 goto 实现了"节点内路由"。不需要在外层单独写条件边函数，路由逻辑和节点逻辑放在一起，代码更内聚。
- 可以通过“**email\_agent.get\_graph().draw\_ascii()**”来输出**ASCII格式的Graph流程图**。需要提前安装对应依赖：“pip install grandalf ”。
- 可以通过“**email\_agent.get\_graph().draw\_mermaid\_png()**”来输出**Graph流程图**。

## 2.2. **工作流模式（Workflow Patterns）**

LangGraph 官方文档归纳了五种最常用的"图结构模板"，称为**工作流模式**（Workflow Patterns）。每种模式对应一类特定的控制流形状，解决了某一种典型的编排需求，知道有这些模式存在，遇到类似的业务时可以直接对号入座，方便构思图的拓扑结构。

正式介绍模式之前，先理解一个重要的区分：

- **工作流**（Workflow）：**执行路径是预定的**。步骤按设计好的顺序走，可能在条件分支中有变化，但**整体骨架固定**。特点是**确定性**——你知道它每一步会做什么。适合"我知道怎么做，只需要自动化"的场景。
- **Agent**：**执行路径是动态的**。LLM 自主决定调用哪些工具、调用多少次、什么时候结束。特点是**自主性**——它自己选择达成目标的路径。适合"我不确定具体怎么做，让 AI 自己探索"的场景。

如上图中，最左边是**完全确定性**的工作流（比如流水线式的文档处理），最右边是**高度自主的 Agent**（比如开放式对话助手），大多数实际系统介于两者之间——**关键步骤走预定流程，细节处理交给 LLM 自主决策**。

### **2.2.1. 工作流模式一：提示链（Prompt Chaining）**

提示链（Prompt Chaining）：每个 LLM 调用处理上一个 LLM 调用的输出，像工厂流水线，每一步对半成品做一道工序。

适用场景：任务可以**分解为多个有序的子步骤，且每步的输出是下一步的输入**。例如：文档翻译（翻译→校对→润色）、内容生成（大纲→正文→标题）、代码生成（需求分析→方案设计→代码编写→代码审查）。

**案例：产品文案流水线（生成→字数判断→扩写→润色）**

该案例中首先通过大模型节点来生成指定产品文案，然后判断该文案字数是否满足40字符，如果不满足则进行扩写文案，然后进行润色。

以上代码中**add\_conditional\_edges** 的第三个参数有两种写法：列表格式和字典格式。

**列表格式**中路由函数直接返回节点名，如下：

**字典格式**中路由函数返回一个"中间标签"，字典把它映射成真实节点名：

这里 check\_length 返回的 "Pass" 和 "Fail" 不是图中真实节点名，只是两个有业务含义的标签，字典 {"Pass": END, "Fail": "expand\_draft"} 负责把标签映射成真实目标。同一个 add\_conditional\_edges 只能用一种格式——要么列表要么字典，两者不能混用。

### **2.2.2. 工作流模式二：并行化（Parallelization）**

并行化（Parallelization）：**多个 LLM 调用同时执行，互不依赖，多个独立子任务并行**（提高速度）。

适用场景：内容需要**从多个维度同时处理**，或需要**多个独立视角交叉验证**。例如：文档审核（一个检查语法、一个检查事实准确性）、多语言翻译（同时翻译为英文、日文、法文）。

在 Graph API 中，并行化的实现方式是：从同一个源节点出发，**向多个不同节点添加边**——这些节点会在同一步并行执行。所有并行节点完成后，在**汇聚节点（aggregator）合并结果**。

**案例：商品评论多维分析（情感分析、关键词提取、垃圾检测）三路并行，最后汇总**

以上代码注意如下几点：

1. 三个分析节点写入的是不同的状态字段（sentiment/keywords/spam\_check），互不冲突，因此不需要归并器。如果**多个并行节点要写入同一个字段**（比如都往一个结果列表里追加），该字段必须声明为 **Annotated[list, operator.add]**。否则 LangGraph 会直接抛出InvalidUpdateError（报错信息为 "Can receive only one value per step. Use an Annotated key to handle multiple values"）。
2. aggregate会等待所有上游节点完成才执行，如果某个上游节点特别慢，会拖慢整体。

### **2.2.3. 工作流模式三：路由（Routing）**

路由（Routing）：**一个分类步骤将输入分配到不同的专用处理流程**，每个流程只处理自己擅长的子任务。

适用场景：**输入的类型多样化**，**每种类型需要不同的处理逻辑**。例如：客服工单分发（退款/技术/咨询走不同流程）、代码审查（按语言类型分配给不同的审查子流程）。

**案例：客服工单自动分发系统，根据用户不同问题进行分类（退款、技术、一般咨询），然后通过不同的节点进行处理不同类别的问题。**

### **2.2.4. 工作流模式四：编排者-工作者（Orchestrator-Worker）**

编排者-工作者（Orchestrator-Worker）:编排器（Orchestrator）将**大任务拆分为子任务，动态分配给工作者（Worker）并行执行，最后合并结果**。

适用场景：**子任务数量在运行前不可预知**。例如：多文件代码更新（每个文件一个 Worker）、多章节报告生成（每个章节一个 Worker）。

该模式与并行化的区别：**并行化的子任务是预定义**的（图中固定有 N 个节点），而编排器-工作者的子任务是动态生成的（根据输入内容运行时决定创建多少个 Worker）。

LangGraph 的 **Send API** 专为这个模式设计——编排器的条件边函数**返回一个 Send 对象列表**，框架自动为**每个 Send 创建一个 Worker 实例**并行执行，每个 Worker 拿到自己专属的输入。

**案例：产品发布公告生成。该案例中首先由大模型生成指定产品的发布公告组成模块，然后针对每个模块动态派发Worker撰写，最后将多个Worker输出结果进行合并输出。**

以上代码注意如下几点：

1. Send("write\_section", {"section": s}) 是动态派发的核心。第一个参数是目标节点名，第二个参数是该 Worker 实例的专属输入状态——每个 Worker 拿到的section各不相同。
2. Worker 数量在运行时决定，编排器规划出几个章节，就派发几个 Worker。
3. completed\_sections必须用operator.add归并器，因为所有 Worker 并行写入同一个字段，没有归并器会抛出 InvalidUpdateError 错误。
4. WorkerState 与主图 State 是不同的类型。Worker 只关心自己的 section，不需要看到全局的 topic、sections 等字段，因此单独定义 WorkerState。但整个 Graph 中，同名字段共享同一份底层 channel 存储，Worker 写入 completed\_sections 就是往这份 channel 里写，不存在"Worker 自己的状态"和"主图状态"两份独立数据，最终 invoke() 按主 State 的字段集合决定返回哪些字段。

### **2.2.5. 工作流模式五：评估器-优化器（Evaluator-Optimizer）**

**评估器-优化器**（Evaluator-Optimizer）:一个 LLM 生成内容，另一个 LLM 评估质量，如果评估不合格，带上反馈重新生成，循环直到达标。

适用场景：输出质量有明确标准但**需要迭代**才能满足。例如：文案撰写（生成→打分→修改重来）、代码优化（生成→审查→重构）、翻译质量（翻译→校对→修正）。

**案例：AI 文案审核系统。首先生成文案，再进行评估，如果超过3次则接受文案**

### 2.2.6. 五种模式对比

| 模式      | 核心思想             | LangGraph 边            | 关键参数                         |
| ------- | ---------------- | ---------------------- | ---------------------------- |
| 提示链     | 固定顺序，上一步输出喂给下一步  | 静态边                    | `start_key`, `end_key`       |
| 并行化     | 无依赖子任务同时跑，再聚合    | 多条静态边 / `path` 返回 list | 同一 `start_key` 多次 `add_edge` |
| 路由      | 分类后只走一条专用分支      | 条件边                    | `path`, `path_map`           |
| 编排者-工作者 | 子任务由编排者**运行时生成** | 条件边返回 `Send`           | `Send(node, arg)`            |
| 评估器-优化器 | 评估不过则回炉重造        | 条件边 + 回环               | `path` 返回上游节点名 / `END`       |
后三种都需要 add_conditional_edges

## 2.3. **ToolRuntime&ToolNode**

- **ToolRuntime:在工具内访问图状态**

有时候，**工具函数**不仅需要 LLM 传入的参数，还需要访问 Agent 的图状态（如当前用户 ID、会话上下文等）。ToolRuntime 提供了这个能力——在工具函数的参数中声明一个 ToolRuntime 类型的参数，LangGraph 会在**执行时自动注入**，且这个参数对 LLM 不可见（LLM 不会尝试为它生成值）。

- **ToolNode:LangGraph中预置节点**

使用方式如下：

**案例一：改写“1.4.3 LangGraph 构建Agent案例”**

以上代码注意如下几点：

1. 以上代码只需要设置“builder.add\_node("tool\_node", ToolNode(tools))”并去掉原有的“tool\_node”函数即可。
2. ToolNode 替代了手写的 tool\_node 函数。它自动处理遍历 tool\_calls、执行工具、返回 ToolMessage 列表的完整流程。

**案例二：LangGraph工具中使用ToolRuntime来获取状态数据。**

该案例中会进行订单、库存的查询，使用ToolRuntime访问图状态。

以上代码注意如下几点：

1. ToolRuntime 让工具可以访问模型不知道的信息。check\_order 中的 user\_id 来自图状态，不是 LLM 推理出来的。
2. LangGraph 的状态系统是开放和可扩展的，CustomerState 继承 MessagesState 并增加了 user\_id 字段。

## 2.4. **本地服务与 Studio 调试**

前面所有的案例都是在 Python 脚本里 graph.invoke() 直接调用——这适合开发调试，但离真正的应用还差一步。一个完整的 Agent 系统需要能被外部调用（前端页面、其他微服务、定时任务），需要能看到每次调用的执行轨迹，需要在出错时能回溯每一步的状态。

LangGraph 提供了 本地开发服务器（langgraph dev）和配套的 Studio 调试界面来覆盖这些需求。简单来说：

- **本地服务器**：把写好的 **graph 编译后暴露为 HTTP REST API**，外部可以通过 SDK 或 curl 调用。
- **Studio**：一个 **Web 可视化界面**，能**实时**看到图的拓扑结构、每次调用的执行过程、每个节点的输入/输出状态

两者配合的**完整工作流**是：实现业务代码 → langgraph dev 启动服务 → 打开 Studio 看到图的结构 → 在 Studio 里发送消息测试 → 观察每一步的状态变化 → 发现问题回到代码修改。

### **2.4.1. 从零构建一个LangGraph项目**

我们可以使用LangGraph中提供的模版快速创建LangGraph项目，可以按照如下步骤快速从零构建一个LangGraph项目。

**1) 准备LangSmith API Key**

本地LangGraph服务器需要一个 LangSmith API Key（免费注册）,可以访问 <https://smith.langchain.com/settings> 创建 API Key，稍后写入项目的 .env 文件。

创建好API Key后记得复制，稍后创建LangGraph项目需要使用。

**2) 配置系统环境变量**

在Window中配置系统环境变量“PYTHONUTF8”,设置值为1。运行LangGraph时“langgraph-api”包某些文件需要使用UTF-8编码，否则运行中出现错误。

**3) 安装LangGraph CLI依赖**

注意：LangGraph需要python>=3.11,[inmem] 表示附带内存存储模式的依赖，适合开发和测试。这里我们使用的python环境是Conda管理的“langgraph\_course”

**4) 创建LangGraph应用**

使用LangGraph模版快速创建LangGraph项目：

以上命令会生成一个包含 langgraph.json、依赖配置和示例图的项目结构。“path/to/your/app”是创建项目的路径；“--template”是指定使用LangGraph的模板。

这里我们将项目创建到“D:\PyCharmSpace\LangGraphApp”(路径根据自己项目存放情况决定)：

注意：如果速度很慢，可以尝试开启VPN切换不同节点基于模版进行创建。

**5) 配置并启动本地服务器**

然后切换到对应python环境中并进入到该项目目录中，执行如下命令安装LangGraph依赖：

注意：这里也可以通过CMD窗口进入到项目目录且切换到对应python环境中执行“pip install -e .”命令进行依赖安装。

“pip install -e .”命令中“.” 表示"当前目录"，“-e” 表示"可编辑模式"，这条命令的意思是：把当前目录当作一个 Python 包安装到当前环境中，并且对源码的修改即时生效，需要一个 pyproject.toml（或 setup.py）文件才能工作，没有这个文件，pip 根本不知道这个"包"叫什么、要装什么依赖、入口在哪。

关于pyproject.toml文件内容的解释如下：

**6) 配置.env环境变量**

在项目根目录中有一个“.env.example”文件，复制该文件为“.env”文件并填入LANGSMITH\_API\_KEY。

为了后续方便使用大模型，把大模型相关的APIKEY 也配置到该文件中（以DeepSeek为例）：

**7) 启动服务器**

启动LangGraph服务器之后，可以看到自动打开“Studio UI”,在浏览器中可以看到对应的页面（如果报错多等待一会进行刷新即可）：

**最后特别注意：langgraph dev 启动的是内存模式服务器，仅适合开发和测试；生产环境需要持久化存储后端，部署到服务器的图编译时不要自带 checkpointer，平台会自动注入持久化后端。**

### **2.4.2. LangGraph配置解释及案例**

相关配置项的解释如下：

| **配置项** | **作用** |
| --- | --- |
| **$schema** | JSON Schema 的元数据声明。告诉 IDE（如 VS Code）"这个文件的结构是有规范的，请按这个 schema 做自动补全和校验"。 |
| **dependencies** | 声明项目需要安装的Python 包路径。["."] 表示当前目录本身就是一个 Python 包（通过 pyproject.toml 或 setup.py），执行“pip install -e .”时会安装这些python包。 |
| **graphs** | 声明项目中有哪些可被调用的图。"agent"是图的别名（调用时用这个名称），"./src/agent/graph.py:graph" 表示"从该文件的 graph 变量加载图"。 |
| **env** | 指定环境变量文件路径。".env"表示项目根目录下的 .env 文件。 |
| **image\_distro** | 指定部署到LangSmith Deployment 时的容器基础镜像发行版。Wolfi表示Chainguard 的极简 Linux 发行版，本地 langgraph dev运行时这个字段不生效，只有在生产部署（推送到LangSmith Cloud 或自托管）时用来决定用哪个 Docker 基础镜像。 |

如下案例是将“1.4.3 LangGraph 构建计算器Agent案例”运行在LangGraph服务器中。

**1) 首先将“env_utils.py”和“init_llm.py”两个文件复制到新建的LangGraph项目中**

**2) 然后将如下计算器Agent代码复制到项目的“****graph.py****”文件中**

关于“graph.py”代码需要注意文件末尾必须导出一个名为 graph 的编译后的图对象，因为“langgraph.json”中写的就是“"agent":"./src/agent/graph.py:graph"”，关于这个内容解释如下：

langgraph dev 启动后，你可以用 "agent" 这个别名调用它，例如将LangGraph部署到服务器之后 ，客户端通过client.runs.stream(None, "agent", ...)使用LangGraph，这里的“agent”用的都是这个 key。一个项目可以暴露出多个 Agent，每个有独立的别名。

**3) 启动LangGraph dev**

### **2.4.3. 基于现有项目构建LangGraph项目**

对于一个普通的大模型Python项目，我们想要改造成LangGraph项目，首先我们需要了解下项目必要的目录结构，要让 langgraph dev 识别你的项目，需要满足一个核心约定：项目根目录下有一个 langgraph.json 配置文件，指向你编译好的 graph，必要项目目录结构如下：

可以按照如下步骤进行操作将现有一个普通的Python 大模型项目改造为可以通过“langgraph dev”运行的LangGraph项目。

**1) 准备环境**

参考2.4.1“从零构建一个LangGraph项目”部分中环境准备，预先准备好“LangSmith API KEY”、“配置系统环境变量”、“安装LangGraph Cli依赖”，这里不再演示。

**2)** **准备graph.py****文件**

在项目中准备好“graph.py”文件，这里我们在“LangGraphProject”项目中创建“05\_langgraph\_dev_demo.py”文件作为图运行的入口。

05\_langgraph\_dev_demo.py如下：

**3) 准备langgraph.json**

然后再在项目跟目录中创建langgraph.json文件，配置如下：

以上“graphs.agent”配置要根据自己实际代码位置来配置。“05\_langgraph\_dev_demo.py”代码中导出变量必须叫 graph，如果你写成 my\_agent = builder.compile() 然后 "agent": "./02\_langgraph\_use/05\_langgraph\_dev_demo.py:my\_agent" 也可以，langgraph.json 里冒号后面的名字和变量名对应就行。

**4) 准备.env文件**

在“.env”中加入“LANGSMITH\_API\_KEY”，.env内容：

**5) 创建pyproject.toml文件**

以上“[tool.setuptools]”中的packages这里指定了“all\_package”,该名称为自定义，但是一定要在“[tool.setuptools.package-dir]”中指定映射到磁盘对应的包路径，“.”表示当前项目根目录下的包都会被识别。

关于pyproject.toml文件必需指定如下配置项：

| **配置项** | **是否必需** | **作用** |
| --- | --- | --- |
| [project] name | 必需 | 包名，pip install 注册用 |
| [project] version | 必需 | 版本号 |
| [project] requires-python | 必需 | 声明Python 版本下限 |
| [project] dependencies | 必需 | 运行时依赖，pip install -e . 自动安装 |
| [build-system] | 必需 | 声明构建工具，告诉pip 用谁打包 |
| [tool.setuptools.packages] | 必需 | 声明有哪些包，包名可以自定义，但要映射对 |
| [tool.setuptools.package-dir] | 必需 | 包名到磁盘目录的映射 |

**6) 安装LangGraph依赖**

然后切换到对应python环境中并进入到该项目目录中，执行如下命令安装LangGraph依赖：

**7) 启动Langgraph dev**

在终端执行“langgraph dev”启动Langgraph本地服务。

对话测试：

**8) 配置第二个Agent（LangChain Agent）**

勾选“weather\_agent”可以进行如下对话：

特别注意：LangChain Agent中不必指定checkpoint，因为 langgraph dev 会自动注入持久化后端。

### **2.4.4. 使用LangGraph Python SDK调用服务**

Agent 服务启动后，可以通过 LangGraph Python SDK 远程调用。SDK 是独立的包，需要单独安装：

- **同步调用示例：**

- **异步调用示例：**

无论同步还是异步调用，thread\_id 的作用是如果传入 thread\_id（如 client.runs.stream("thread-001", "agent", ...)），服务端会持久化该线程的对话历史，后续调用可以延续之前的上下文；None 表示单次无状态调用。
