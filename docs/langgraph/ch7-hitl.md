> 来源：https://cloud.fynote.com/share/d/G0VWVr8B  
> 抓取时间：2026-11-24  
> 说明：在线笔记导出为 Markdown，图片保留远程链接。

# 7. **LangGraph 人工介入**

## 7.1. **interrupt介绍及使用方式**

前面章节的图都是全自动的：从 START 一路执行到 END，中间不等人。但现实业务里，很多动作不能由 Agent 自行拍板——退一笔大额款项、发一封对外邮件、上线一个配置变更，都需要人点头确认。LangGraph 的 interrupt（中断） 机制就是为此设计的。

interrupt() 函数可以在**任意节点、任意位置暂停图的执行**，把一个值（通常是"请审批的详情"）抛给调用方，然后无限期等待，直到调用方用 Command(resume=...) 恢复。恢复时，resume 的值会作为 interrupt() 的返回值，节点从暂停点继续往下走。

使用interrupt()注意如下几点：

**1. interrupt(xx)传值**

interrupt(xx)中可以传入**字符串、数字、字典**等，传给 interrupt() 的值会原样出现在 stream.interrupts[0].value 中，然后被调用方看到。所以传什么取决于你希望调用方看到什么信息来做决策。

**2. 要让 interrupt()正常工作，需要满足如下三个条件**

1. **Checkpointer**：图编译时必须带 Checkpointer，因为暂停时要把完整状态持久化下来，等恢复时从断点继续。
2. **thread\_id**：调用时通过 config={"configurable": {"thread\_id": ...}} 指定线程，这是 Checkpointer 找回状态的指针。同一个 thread\_id 恢复同一个状态，换一个 thread\_id 就是全新的线程。
3. **JSON** 可序列化的数据：传给interrupt()的值必须能被序列化（字符串、数字、字典等），不能传函数、类实例等复杂对象。

**3. 调用 interrupt()后，LangGraph 内部做如下五件事**

1. 图执行在interrupt()这一行**挂起**；
2. 当前状态通过 **Checkpointer 保存**（生产环境用持久化后端，即使进程重启也不丢）；
3. **interrupt()的值返回给调用方**——用事件流时出现在stream.interrupts，用invoke() 时出现在结果的 **interrupt** 字段；
4. Graph图**无限期等待**，直到调用方恢复；
5. **恢复值传回节点**，成为interrupt()的返回值。

**4. 恢复中断的要点**

恢复不是从 interrupt() 那一行继续，而是**整个节点从头重新执行**。interrupt() 通过抛异常来暂停，异常向上传播被运行时捕获后，节点就"中断"了；恢复时运行时重新启动整个节点，interrupt() 这次拿到 resume 值后正常返回，于是节点里 interrupt() 之前的代码会再跑一遍。

## 7.2. **interrupt暂停使用**

在节点函数里调用 interrupt(值) 即可暂停。下面通过一个"收集用户姓名"的案例演示最基础的暂停与恢复。

案例：客服系统需要先收集用户姓名才能继续。节点调用 interrupt() 暂停图执行，把问题抛给调用方；收到 Command(resume=...) 后，interrupt() 返回该值，图从暂停点继续。

以上代码注意如下几点：

1. **v3 是惰性流**，stream\_events 只创建对象，不执行图。任何一次投影属性访问（interrupts/interrupted/output）或遍历 messages 才会驱动图。
2. **第一次调用时，stream.interrupted为True**，stream.interrupts是一个Interrupt对象元组，**Interrupt.value**就是中断输出的信息，对应interrupt(xxx)中写出的内容。
3. **第二次调用改用 Command(resume="张三") 作为输入**，interrupt() 返回 "张三"，节点把它写入 name 字段，图正常结束。
4. 必须使用**相同的 thread\_id 恢复**；Command(resume=...) 是**唯一**应该作为 invoke / stream 输入的 Command 形式（其他 Command 参数如 update、goto 用于节点返回值，不要混用）。

## 7.3. **交互式HITL**

上面案例中，stream\_events 触发中断 → 看 interrupts → Command(resume) 恢复 → 结束。但在真实的人机协同应用中，经常要反复和用户**交互多轮**，比如先问姓名、再问年龄、又确认信息，而且每轮都要实时流式显示 LLM 的回复，等用户输入后继续。

while True 循环会一直转，直到某次运行 **stream.interrupted 为 False**（图真的跑完了）才 break 退出。以上循环中涉及到**Stream的四个投影**：

- **stream.messages**：LLM 输出的内容块，逐字输出。
- **stream.interrupted / stream.interrupts**：每次运行结束后，判断图是否暂停；若暂停，从 stream.interrupts 读中断数据。
- **Command(resume=...)**：作为下一次 stream\_events 的输入传给图，恢复执行。
- **stream.output**：当 interrupted 为 False 时，图已完整跑完，用它拿最终状态。

案例：一个"新用户登记"助手，需要多轮询问用户信息（姓名、年龄），每轮都实时流式显示 LLM 回复，等用户输入后再进入下一轮，直到收集完成。

以上代码注意如下几点：

1. 以上代码中通过条件边“route\_confirm”来确认用户输入的消息，根据用户不同输入路由到不同的节点，当输入不符合要求的内容时，再次路由到“confirm”节点进行中断。
2. get\_user\_input 处理两类载荷：interrupt 可以传字符串（"请输入您的姓名："）也可以传字典（{"question": ..., "info": ...}）。
3. **每次循环都用同一个 thread\_id**：config 不变，Checkpointer 确保每次 Command(resume=...) 从上次中断的检查点继续。
4. stream.messages 逐字驱动，每轮先流式打印 AI 回复（打字机），再处理中断，交互体验自然。

## 7.4. **常见模式**

interrupt 解锁的**核心能力是"暂停并等待外部输入"**，据此可以组合出几类典型的人机协同模式。

### **7.4.1. 审批（approve/reject）**

执行关键动作（退款、扣款、发邮件）前暂停，让人批准或拒绝。

案例：电商退款操作属于高风险动作，执行前必须暂停让人工审批。

### **7.4.2. 审核并编辑内容**

这种模式适合"纠正 LLM、补充信息、调整措辞"等场景，LLM 先出草稿，人把关后再进入后续流程。

案例：客服回复由 LLM 生成草稿后，需人工审核修改才能发出。

### **7.4.3. 校验人工输入**

校验人工输入就是让用户输入内容，对内容进行校验，不合法就进入中断，让用户重新输入内容并校验，校验通过流继续执行，校验不通过再次进入中断。

实现这种效果的关键是interrupt 在节点里只调用一次，用**条件边循环实现"重问"**，强烈不建议在节点里写 while True 循环，因为resume后会重新执行当前节点，虽然while True+interrupt使用也没有问题（LangGraph内部给每次中断都进行编号，resume后再次执行while True时，编号相同会获取对应resume值继续执行），但当业务逻辑复杂了很容易出现逻辑混乱，甚至死循环。

校验人工输入在前面的每个案例几乎都有涉及，这里不再单独准备案例。

### **7.4.4. 多个并行中断**

当**多个并行分支同时中断时，需要一次性恢复多个中断**。必须用 **interrupt 的 id 做映射**（{interrupt\_id: resume值}），而不是按列表顺序硬编码——因为**并行中断的到达顺序是不确定**的。

案例：问卷系统并行收集多个字段（城市、年龄），每个字段一个节点、各 interrupt 一次。
两个并行节点会同时暂停，产生两个待处理中断；恢复时用 **resume map ({interrupt\_id: 值})** 一次性把每个响应配对到正确的中断。

以上代码注意如下几点：

1. 两个并行节点同时中断，stream.interrupts里有两个Interrupt。注意stream.interrupts 列表顺序不能保证稳定，所以交互式里逐个展示、逐一回答，用 interrupt.id 作为 resume map 的键配对，绝不能用列表索引硬编码。
2. **resume map一次性恢复**：Command(resume={id: 值, ...}) 让两个暂停的节点各拿到自己的答案，不必分两次 resume。
3. 两个节点写入同一个results字段，所以该字段必须用**operator.add归并器**，否则会抛 InvalidUpdateError。

### **7.4.5. 工具内中断**

interrupt() 不仅能放在图节点里，还能直接放进 **@tool 装饰的工具函数内部**。这样每当 LLM 决定调用该工具时，**图就会在工具执行前暂停**，等待人工审批——审批逻辑和工具绑定在一起，任何用到该工具的图都自动获得审批能力，无需改动图结构。

这种模式适用于需要"每次执行工具前都人工确认"的场景：发邮件、扣款、下单、删除数据等高风险操作。

案例：发送邮件前需人工审批。

## 7.5. **interrupt使用规则**

interrupt() 靠**抛异常实现暂停**、靠"**节点从头重跑"实现恢复**，这**两条底层机制**衍生出几条必须遵守的规则。违反它们会导致**中断失效、数据错乱或指数级重放**。

**1) 不要把 interrupt 包在裸 try/except 里。**

interrupt() 通过抛出一个特殊异常来暂停，如果被 except Exception 捕获，中断就不会传回运行时，图会"假装没中断"继续执行。需要捕获异常时，要么把 interrupt() 放在 try 块外，要么只捕获特定异常类型（如 NetworkException），不要用裸 except Exception。

**2) 不要重排节点内的 interrupt 调用。**

一个节点里多个 interrupt() 的 resume 值按调用顺序严格匹配。如果某次执行有条件地跳过了某个 interrupt()，顺序就会错位，导致后续中断拿到错误的 resume 值。所以节点内的 interrupt() 调用次数和顺序必须每次执行都一致。

**3) 不要传不可序列化的值。**

interrupt() 的载荷和 resume 值要能 JSON 序列化（不同 Checkpointer 对序列化要求不同）。传**函数、类实例等复杂对象**可能在某些后端上失败。

**4) interrupt 之前的副作用要幂等。**

因为恢复时节点从头重跑，interrupt() 之前的代码会再执行一次。如果那里面有"创建记录""追加列表"这类非幂等操作，重跑就会产生重复数据。正确做法是：把副作用放在 **interrupt() 之后，或拆到独立节点**，或保证操作本身幂等（**同一操作执行 1 次和执行 N 次，最终状态完全相同**，如 upsert）。

**5) 避免 while True + interrupt() 循环。**

虽然while True+interrupt使用也没有问题（LangGraph内部给每次中断都进行编号，resume后再次执行while True时，编号相同会获取对应resume值继续执行），但当业务逻辑复杂了很容易出现逻辑混乱，甚至死循环。（不解耦）
