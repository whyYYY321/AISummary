> 来源：https://cloud.fynote.com/share/d/GzGyAJOYx  
> 抓取时间：2026-11-11  
> 说明：枫叶云笔记原文导出；已删除全部代码与运行结果截图，仅保留文字笔记。

# 6. **人机协同-Human-in-the-loop**

## 6.1. **什么是Human-in-the-loop**

Human-in-the-loop（HITL，人工参与循环/人机协同/人工审批/人工介入/人工审查）是一种在 AI Agent 执行关键操作时**引入人工监督**的机制。其核心理念很简单：有些操作不应该由 AI 独立完成。当模型提议**执行涉及敏感数据**的操作时——比如删除数据库记录、发送对外通知、执行资金交易——**HITL 中间件可以暂停 Agent 的执行，等待真人做出决策后再继续**。

HITL在LangChain中是通过**Middleware（中间件）和LangGraph的 Persistence（持久化）** 两层机制配合实现的。**中间件负责在工具调用前拦截并发出中断信号**（interrupt），**持久化层则负责保存 Agent 在中断点的完整状态**，使得执行可以在等待数小时甚至数天后无缝恢复。这两者缺一不可：没有中间件就无法主动中断，没有持久化就无法安全恢复。

HITL 的典型适用场景包括：

| **场景** | **说明** | **示例** |
| --- | --- | --- |
| **数据操作** | 涉及数据删除、修改的操作 | 批量删除用户记录、更新核心配置 |
| **资金交易** | 涉及金钱的操作 | 执行退款、发放优惠券、调整定价 |
| **对外通知** | 向外部发送消息 | 发送邮件、发布公告、发送短信 |
| **权限变更** | 涉及系统权限的操作 | 添加管理员、修改访问控制 |
| **需要人工输入** | 工具本身是占位符，需要真人回答 | 询问用户确认信息、征求用户意见 |

## 6.2. **HITL使用示例和原理**

使用 HITL 需要在创建 Agent 时引入 HumanInTheLoopMiddleware中间件，并通过 **interrupt\_on** 参数为每个工具配置中断策略。

如下案例代码演示如何使用HumanInTheLoopMiddleWare，该案例中创建三个工具get\_weather、read\_file、delete\_file，在进行文件删除时需要人工介入，其他工具执行无需人工介入。

以上代码Agent中设置了HumanInTheLoopMiddleware：

表示执行“read\_file”工具时无需人工介入，执行“delete\_file”时需要人工介入，对于没有设置的其他工具调用时默认无需人工介入。

以上代码其他注意点如下：

1. 使用HumanInTheLoopMiddleware 建议将langchain版本升级到1.3.2+（可以使用pip install --upgrade langchain命令升级），避免后续程序报错。
2. HumanInTheLoopMiddleware 中给某个工具设置True，等价于允许所有中断决策类型（'approve', 'edit', 'reject', 'respond'），关于中断决策类型参考后续小节。
3. “description\_prefix”是中断操作描述，关于更多参数参考后续小节。
4. 在调用Agent时，传入了“version=v2”，该参数是LangGraph的API版本参数，控制 invoke() /stream()的返回值格式。如果要使用 HITL，必须传 `version="v2"，否则拿不到 result.interrupts，无法处理中断消息，设置该参数后，agent.invoke返回GraphOutput对象，这是 LangGraph 在 v2 版本中专门为中断场景设计的输出格式——GraphOutput 将"正常输出"（.value）和"中断信号"（.interrupts）分离，互不干扰。
5. 模拟人工确认消息时，调用Agent传入“Command(resume=...)”做出决策类型，进行响应中断并恢复对话，关于Command响应不同决策的写法参考后续小节。
6. HITL 依赖 LangGraph 的持久化层来保存和恢复图状态，调用 Agent 时必须传入包含 thread\_id 的 config，用于关联到特定的对话线程——同一个线程 ID 才能找到之前保存的状态。

通过以上案例，可以看到HITL的核心机制并不复杂，其原理可以拆解为三个步骤：

1. Agent 调用模型生成回复，模型中可能包含工具调用请求。

2. 中间件检查工具调用，如果某个工具被配置为需要人工介入，则调用 LangGraph 的 interrupt() 函数发出中断信号，Agent 执行在此暂停。

3. 外部系统获取中断信息，人工做出决策后，通过 `Command(resume=...)` 恢复 Agent 执行。LangGraph 从检查点加载之前的图状态，中间件根据人工决策决定是执行工具、修改参数后执行、跳过工具还是返回人工回复。

从实现层面看，HITL 中间件内部创建 after\_model 钩子函数，该函数内处理中断及中断响应——即模型生成响应之后、工具实际执行之前。这个位置非常巧妙：模型已经完成了推理和决策，但工具尚未真正执行，因此在执行前的瞬间插入审批流程，既不影响模型推理过程，又能确保敏感工具不会未经审批就执行。

## 6.3. **中断决策类型及配置**

HITL 中间件定义了四种内置的人工响应方式，每种对应不同的业务场景。

| **决策类型** | **含义** | **使用场景示例** |
| --- | --- | --- |
| **approve(批准)** | 原样执行工具调用 | 如：发送已确认无误的邮件 |
| **edit(修改)** | 修改工具参数后执行 | 如：修改删除条件后再执行SQL |
| **reject(拒绝)** | 拒绝工具调用，附上反馈说明 | 如：拒绝不当的退款请求并说明原因 |
| **respond(回复)** | 跳过工具执行，直接返回人工回复 | 如：回答一个"询问用户"类型的工具 |

以上示例代码中，关于HumanInTheLoopMiddleware中间件的配置参数解释如下：

- interrupt\_on 是一个字典，键为工具名称，值为中断配置。值有三种可能：
  - True：对该工具启用中断，允许所有四种决策类型。
  - False：对该工具禁用中断，工具调用自动放行。
  - InterruptOnConfig 对象：精细控制，可指定 allowed\_decisions（允许的决策类型列表）和 description（自定义描述文本）。
- description\_prefix 是中断消息的前缀，会被拼接到完整的提示信息中，例如 "Tool execution pending approval: execute\_sql with query='DELETE FROM...'"。单个工具可以通过 InterruptOnConfig 的 description 字段覆盖此前缀。

每个工具可用的决策类型取决于你在 interrupt\_on 中的配置。例如，对于 execute\_sql 你只允许 approve 和 reject，不允许 edit，这样即便人工介入也不能修改 SQL 语句——这是一种安全策略的精细控制。

## 6.4. **响应中断**

### **6.4.1. 获取中断信息**

中断信息包含两部分：

- action\_requests：需要审批的操作列表，每个操作包含工具名称、参数和描述。如果模型执行过程中涉及到多个工具中断，这里将会看到多条内容。
- review\_configs：每个操作对应的审批配置，说明该操作允许哪些决策类型。

### **6.4.2. 响应中断信息**

当 Agent 执行被中断后，需要获取中断详情并做出决策，然后通过 Command(resume=...) 恢复执行。如下介绍针对每种决策类型如何进行响应。

#### **6.4.2.1. 批准执行（apporve）**

当人工审核确认工具调用无误时，使用 approve 决策原样执行，回复的Command格式如下：

关于批准执行的案例参考“拒绝并反馈（reject）”部分。

#### **6.4.2.2. 拒绝并反馈（reject）**

当工具调用不当时，使用 reject 决策拒绝执行，并通过 message 提供反馈，回复的Command格式如下：

拒绝消息（message）会被添加到对话历史中，帮助 Agent 理解为什么操作被拒绝以及应该如何调整。

如下案例模拟工单管理系统，对于删除用户操作进行人工介入处理,用户可以接受也可以拒绝删除用户操作。

以上代码中涉及到中断进行人工介入时，首先输出中断的信息，然后获取到工具对应允许的决策类型，让用户输入这些决策类型中的一种，最后根据用户输入的决策类型生成恢复执行的命令并执行，得到最终大模型回复的结果。

注意：当用户选择“reject”后，在对话上下文中也返回了ToolMessage，但ToolMessage中会多一个“status=error”的信息，说明工具根本没有执行，并且返回的该Message中会显示拒绝工具执行的消息，这也是“reject”与“respond”的主要区别。

#### **6.4.2.3. 修改后执行（edit）**

当工具参数需要微调时，使用 edit 决策提供修改后的参数：

如下案例模拟电商运营后台，Agent执行过程中对一些商品按要求打 5 折，人工介入时修改商品参数和折扣参数再执行工具。

特别注意：

- 对工具配置“edit”决策类型时，由于涉及到调用工具参数修改，所以需要在提示词中明确提示工具参数可能和模型预期参数不一致，否则模型不知道人为修改参数，导致模型产生"自我纠正"行为，一直重复调用工具。
- 修改工具参数时应尽量保守，大幅改变原始参数可能导致模型重新评估自己的策略，进而多次执行工具或产生不可预期的行为（推理链路会出错），所以 edit 更适合做参数微调（如改折扣率、改时间范围、改分页数量等），而不是功能替换。

#### **6.4.2.4. 直接回复（respond）**

当工具本身就是一个"询问用户"的占位工具时，使用 respond 决策直接返回人工回复，工具本身不会被调用：

如下案例模拟客服场景，Agent中有一个ask\_customer工具本身不做任何事，专门等真人来回复确认的消息，用户使用 respond 直接提供回复答案，ask\_customer工具中逻辑不会被调用。

注意：

- 代码运行中，如果提示没有 respond这种决策类型从而报错，要升级langchain，执行命令：pip install --upgrade langchain
- respond与reject的区别在于：reject 会告诉模型"操作被拒绝"，模型需要另寻他法；而 respond 会返回一个成功的 ToolMessage，模型会认为工具调用成功并拿到了结果。这在设计"询问用户"类的工具时非常有用——工具本身并不做任何操作，它的"返回值"就是人工的回答。
- Agent中LLM本身就具备反问用户，让用户输入内容确认的能力，那为什么还需要respond决策类型？实际上respond适合结构化工作流中固定的"需要外部输入"节点，而非让Agent自由发挥反问的场景（例如退款审批流程中确认退款金额，如让Agent自由发挥反问，可能根本不会反问确认而直接执行）。此外，Agent本身反问是“对话层面”的：Agent 输出一段文本→等待新用户消息→重新推理。respond 是把人工输入作为工具执行链中的一个环节注入，人工回复会以 ToolMessage 的形式返回给 Agent，Agent在同一条推理链上继续，而不是跳出工具执行流程重新开始一轮对话。

#### **6.4.2.5. 批量响应决策**

响应中断时Command(resume=...) 形式如下：

即：每个工具中断都需要一个独立的决策，且决策的顺序必须与中断请求中的操作顺序一致。

如下案例中模拟用户报告订单服务故障，Agent调用多个工具进行重启订单服务、发送通知到运维群、更新重试配置操作。该案例中Agent在一次响应中调用多个工具，全部触发 HITL 中断，人工逐个审批后，通过一一对应的决策列表恢复执行。

### **6.4.3. 综合案例-文件管理助手**

本案例构建了一个智能文件管理助手，涵盖 HumanInTheLoopMiddleware 的全部四种决策类型（approve / edit / reject / respond），以及多工具同时中断场景。

涉及工具：

- read\_file：读取文件，HITL配置为False（无需审批）。
- write\_file：写入文件，HITL配置为approve / edit / reject 。
- delete\_file：删除文件，HITL配置为approve / reject。
- ask\_user ：用户输入，HITL配置为respond，直接人工回复。

整体交互流程如下：

1. 控制台输入自然语言指令
2. Agent根据指令调用工具
3. 触发中断→展示待审批操作及允许的决策类型
4. 逐个做出决策→Agent恢复执行
5. 若仍有中断→重复步骤 3~4
6. Agent输出最终回复，等待下一轮输入
7. 输入'exit'/'quit'/'q'退出

## 6.5. **流式处理中的人机协同**

HITL 可以与流式处理（streaming）结合，实时获取 Agent 的执行进度和中断信息。使用 stream\_mode=['updates', 'messages'] 配合 version="v2" 可以同时获取 Agent 状态更新和 LLM 的 token 输出。

如下案例中演示Agent流式输出与HITL结合。该案例中有对应的工具需要进行中断，在流式回复中进行中断及恢复任务。

以上代码需要注意：

- 代码中设置流式输出模式为“updates”和“messages”，中断消息会出现在“updates”类型的消息中，字段为“\_\_interrupt\_\_”，如下：
- streaming模式下的chunk["data"]["\_\_interrupt\_\_"]与 invoke 模式下的result.interrupts结构完全一致。
- 以上流式输出代码中有两层while循环，外层while循环处理对话轮次，内层while循环处理同一会话中可能存在的多轮中断。result.interrupts 在一次 invoke/stream 中最多只包含一组中断（虽然这组中断可能有多个 action\_requests）。恢复后如果又中断，需要再次调用 agent.stream(Command(...))，内层循环就是处理这个"再次"。

## 6.6. **HITL生命周期**

HITL 中间件的完整执行**生命周期**可以分为五个阶段：

1. 模型调用：Agent调用LLM生成响应，模型返回的内容可能包含工具调用。
2. HumanInTheLoopMiddleware 中间件拦截：该中间件中在after\_model钩子中检查模型响应，如果存在需要审批的工具调用，则构建一个HITLRequest对象，其中包含操作列表（action\_requests）和审批配置（review\_configs）。
3. 发出中断：调用interrupt()函数，Agent 执行暂停，当前图状态通过检查点持久化保存。
4. 等待决策：Agent 进入等待状态，直到外部通过Command(resume=...)传入人工决策。
5. 恢复执行：收到HITLResponse后，中间件根据决策类型执行不同操作：

- approve：原样执行工具调用。
- edit：使用修改后的参数执行工具调用。
- reject：不执行工具，合成一个带有反馈消息的ToolMessage返回给模型。
- respond：不执行工具，将人工回复直接作为ToolMessage返回给模型。

整个生命周期中，中间件从不需要关心"谁来审批"以及"审批流程怎么走"——只负责发出中断信号并处理结果。实际的审批流程（如通过 Web 界面、命令行工具）完全由外部系统实现，这与 LangChain Middleware 的解耦设计理念一脉相承。

## 6.7. **自定义HITL**

HumanInTheLoopMiddleware 的**核心逻辑**是"**工具名匹配 → 触发中断**"，它的审批条件是静态的，即：某个工具要么每次都中断，要么永远不中断。现实业务中，审批条件往往是动态的，如：数据操作工具exec\_sql中，select查询放行，update/delete/drop操作中断，这种场景中静态的审批不再适合，这时候需要根据工具参数的值来动态决定是否审批时，就需要自定义 HITL。

**自定义HITL中需要使用after\_model中间件**，因为该中间件运行在 LLM 输出工具调用之后、工具执行之前，这正是 HITL 拦截的正确位置，在该中间件中实现自定义HITL的逻辑，步骤如下：

1. 从state中提取工具调用信息。after\_model中间件中自带state参数，该参数中可以获取调用工具相关信息，以便判断是否需要进行中断。
2. 编写动态审批条件。当获取到AIMessage中要调用需要人工介入的工具时，根据**业务规则来判断**是否需要中断。
3. 调用interrupt()发出中断并处理返回值。interrupt() 是LangGraph 的原语，调用后图执行暂停，外部通过 Command(resume=...) 恢复。传入的参数格式决定恢复后拿到什么。例如：

4. 根据决策类型返回不同结果

在after\_model中间件中根据不同的的决策类型返回不同的值来控制工具是否执行。

| **决策类型** | **返回值** | **效果** |
| --- | --- | --- |
| **approve** | return None | 工具按原参数正常执行 |
| **reject** | return {"messages": [ToolMessage(...)]} | 工具不执行，合成一条反馈消息给模型 |
| **edit** | return None + 修改tool\_call["args"] | 工具以修改后的参数执行 |
| **respond** | return {"messages": [ToolMessage(...)]} | 工具不执行，人工回复作为工具结果 |

案例：当退款金额大于500时触发人工介入确认，否则自动进行退款。

如下代码中对“process\_refund”工具在after\_model中自定义HITL，当退款金额大于500时触发人工介入确认，否则直接执行工具。

以上代码注意如下几点：

1. @after\_model 在 LLM 生成**工具调用之后、工具实际执行之前**运行。
2. interrupt() 是 LangGraph 原语，在这里调用会暂停整个图的执行，返回值的格式与 HumanInTheLoopMiddleware 完全一致，这样 Command(resume={...}) 可以无缝兼容。
3. 组织的interrupt中的形式要符合HumanInTheLoopMiddleware中间件中断信息，形式如下：

4. 涉及到返回ToolMessage时，返回的 ToolMessage 中 tool\_call\_id 必须与模型输出的 tool\_call["id"] 一致，否则 LangChain 无法将返回消息挂接到正确的对话上下文中。
