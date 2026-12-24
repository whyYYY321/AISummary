> 来源：https://cloud.fynote.com/share/d/AzIccRxAB  
> 抓取时间：2026-11-11  
> 说明：枫叶云笔记原文导出为 Markdown，图片为远程链接。

# 7 Guardrails安全护栏

## 7.1. **Guardrails概述**

Guardrails字面意义是“护栏”，表示**规则、限制、保护**措施。LangChain中Guardrails（安全护栏）是构建生产级 AI Agent 时不可或缺的一层防御机制，它的核心职责是在 Agent 执行的关键节点上对**内容进行验证和过滤**，确保 Agent 的行为始终处于可控范围内。

在实际业务中，Guardrails 最常见的应用场景包括：

- 防止敏感信息（PII）泄露
- 检测并阻断提示注入攻击
- 拦截不当或有害内容
- 强制执行业务规则与合规要求
- 验证输出质量与准确性

LangChain 的 Guardrails 并非一个独立的模块，而是通过 **Middleware（中间件） 机制**来实现的。Middleware 可以插入到 Agent 执行的多个位置——在 Agent 开始执行之前、在 Agent 完成执行之后、在模型调用前后、以及在工具调用后。这种设计使得安全逻辑与业务逻辑**解耦**，开发者可以根据需要**灵活地叠加多层防护**。

![image.png](/langchain/images/ch7-guardrails-01.jpg)

从实现方式上看，Guardrails 可分为两大类：

| **类型**      | **实现方式**                       | **优点**         | **缺点**      |
| ----------- | ------------------------------ | -------------- | ----------- |
| **确定性防护栏**  | 基于**规则逻辑**，如正则表达式、关键词匹配、显式条件检查 | 速度快、结果可预测、成本低  | 可能遗漏语义层面的违规 |
| **模型驱动防护栏** | 使用LLM 或分类器进行语义层面的评估            | 能捕捉规则无法发现的细微问题 | 速度较慢、成本较高   |

这两种方式并非互斥，在实际项目中通常组合使用，形成**分层防御体系**。

## 7.2. **内置Guardrails**

LangChain 提供了两种开箱即用的内置防护栏：**PII检测**和**人机协同**（Human-in-the-loop），下面进行介绍。

### **7.2.1. PII检测**

PII（Personally Identifiable Information，个人身份信息）检测是合规场景下的核心需求，尤其在医疗、金融等受监管行业中。LangChain 提供了内置的 PII 检测中间件(PIIMiddleware)，能够自动识别和处理电子邮件、信用卡号、IP 地址等常见**敏感信息**。

以下示例展示了如何在 Agent 中同时使用多种 PII 检测，分别对邮件地址做脱敏处理、对信用卡做掩码处理、对 API Key 做阻断处理：

```python
... ...
agent = create_agent(
    model="gpt-5.4",
    tools=[customer_service_tool, email_tool],
    middleware=[
        # 对用户输入中的邮件地址做脱敏
        PIIMiddleware(
            pii_type="email",
            strategy="redact",
            apply_to_input=True,
            apply_to_output=False,
            apply_to_tool_results=False,
        ),
        # 对用户输入中的信用卡号做掩码
        PIIMiddleware(
            pii_type="credit_card",
            strategy="mask",
            apply_to_input=True,
        ),
        # 对 API Key 做阻断处理
        PIIMiddleware(
            pii_type="api_key",
            detector=r"sk-[a-zA-Z0-9]{32}",
            strategy="block",
            apply_to_input=True,
        ),
    ],
)

result = agent.invoke({
    "messages": [{
        "role": "user",
        "content": "我的邮箱是zs@example.com ,信用卡是 5105-1051-0510-5100"
    }]
})
... ...
```

关于PIIMiddleware中间件的配置参数如下：

| **参数**                       | **说明**                                                                 | **默认值**    |
| ---------------------------- | ---------------------------------------------------------------------- | ---------- |
| **pii\_type**                | PII类型（内置或自定义），内置包含"email", "credit\_card", "ip", "mac\_address", "url" | **必填**     |
| **strategy**                 | 处理策略，包含redact、mask、hash、block                                          | “redact”   |
| **detector**                 | 自定义检测器函数或正则表达式，**如果PII类型是自定义则必须指定该参数。**                                | None（使用内置） |
| **apply\_to\_input**         | 在模型调用前检查用户消息。**具体处理时机为当用户的消息传入后，在模型处理这些输入之前。**                         | True       |
| **apply\_to\_output**        | 在模型调用后检查AI消息。**具体处理时机为模型生成回复（AI消息）后，在将该回复返回给用户或进行下一步处理之前。**            | False      |
| **apply\_to\_tool\_results** | 在工具调用后检查工具响应。**具体处理时机为当代理调用了一个工具（例如查询数据库、调用API），并在收到该工具的返回结果之后。**      | False      |

关于pii\_type参数，PII 中间件内置支持 email（邮箱）、credit\_card（信用卡，含 Luhn 校验）、ip（IP 地址）、mac\_address（MAC 地址）、url（URL）五种类型。同时，你也可以通过 **detector 参数传入自定义检测函数或正则表达式**来扩展识别能力。

关于strategy 处理策略支持如下四种：

| **策略**           | **说明**                 | **示例**                  |
| ---------------- | ---------------------- | ----------------------- |
| **redact(编辑替换）** | 替换为[REDACTED\_{类型}] 标记 | [REDACTED\_EMAIL]       |
| **mask(掩码)**     | 部分遮盖（如保留后4位）           | ****-****-\*\*\*\*-1234 |
| **hash(哈希)**     | 替换为确定性哈希值              | a8f5f167...             |
| **block(阻断)**    | 检测到则抛出异常               | 直接报错终止                  |

| 场景                      | 选择             | 说明                                               |
| ----------------------- | -------------- | ------------------------------------------------ |
| 通用日志脱敏、兜底               | redact         | 直接删除 / 替换成固定占位符，原始数据完全不可恢复，用于一般日志，简单兜底防泄露        |
| 需要人工核对、排障定位             | mask           | 掩码打码，保留部分明文（如手机号 `138****1234`），方便排查问题，不能还原完整原始值 |
| 需要统计或关联同一实体（UV、频次、风控画像） | hash（务必带 salt） | 加盐哈希，同一个原始值固定算出同一个摘要；可以做统计、关联用户，**无盐容易被彩虹表反推**   |
| 密码、CVV、强合规黑名单字段         | block          | 直接拦截禁止输出，不允许落库、打印、传输，最高等级防护                      |
如下通过一些案例演示strategy四种策略和其他参数使用。

#### **7.2.1.1. redact策略**

redact策略将检测到的PII完全替换为[REDACTED\_{PII\_TYPE}]格式的标记，适合需要完全移除PII但**保留类型信息**的场景。

redact使用示例如下：

```python
from langchain.agents import create_agent
from langchain.agents.middleware import PIIMiddleware
from langchain.tools import tool

from init_llm import deepseek_llm

@tool
def get_user_info(email: str, credit_card: str) -> str:
    """模拟获取用户信息工具"""
    return f"用户信息: 邮箱 {email}, 信用卡 {credit_card}"

# 创建包含 PII 中间件的 Agent（示例中 track_* 生命周期观测中间件省略）
agent = create_agent(
    model=deepseek_llm,
    tools=[get_user_info],
    middleware=[
        # 安全中间件：不同 PII 类型可用不同策略
        PIIMiddleware(
            pii_type="email",
            strategy="redact",           # 直接脱敏抹除
            apply_to_input=True,         # 模型调用前检查用户消息
            apply_to_tool_results=True,  # 工具调用后检查工具响应
            apply_to_output=True,        # 模型调用后检查模型响应
        ),
        PIIMiddleware(
            pii_type="credit_card",
            strategy="mask",             # 部分掩码
            apply_to_input=True,
            apply_to_tool_results=True,
            apply_to_output=True,
        ),
    ],
)

result = agent.invoke({
    "messages": [{"role": "user", "content": "我的邮箱是 zhangsan@company.com，信用卡号是 5105-1051-0510-5100"}]
})
print(result["messages"][-1].content)
```

以上代码中PIIMiddleware中间件设置 pii\_type类型为"email"，strategy处理策略为"redact",当把"apply\_to\_input"、"apply\_to\_tool\_results"、"apply\_to\_output"三个参数设置为False时，可以看到大模型最终输出结果包含用户邮箱内容：

![image.png](/langchain/images/ch7-guardrails-02.jpg)

当把"apply\_to\_input"设置为True、"apply\_to\_tool\_results"、"apply\_to\_output"设置为False时，可以看到用户输入的邮箱在模型调用前被替换为“[REDACTED\_EMAIL]”：

![image.png](/langchain/images/ch7-guardrails-03.jpg)

当把"apply\_to\_input"设置为False、"apply\_to\_tool\_results"设置为True、"apply\_to\_output"设置为False时，可以看到工具返回的消息包含邮箱的内容被替换为“[REDACTED\_EMAIL]”：

![image.png](/langchain/images/ch7-guardrails-04.jpg)

当把"apply\_to\_input"设置为False、"apply\_to\_tool\_results"设置为False、"apply\_to\_output"设置为True时，可以看到大模型回复的消息中邮箱的内容给用户展示的最终AIMessage中被替换为“[REDACTED\_EMAIL]”：

![image.png](/langchain/images/ch7-guardrails-05.jpg)

以上代码注意点：

1. 该代码中使用的@before\_agent、@before\_model、@wrap\_tool\_call、@after\_model、@after\_agent中间件，这些中间件依次进行执行。
2. PII内置的email类型会自动对邮箱格式进行检测。
3. PIIMiddleware 策略为strategy时，pii\_type可以设置为"email", "credit\_card", "ip", "mac\_address", "url"任意一种。例如：

```python
# 当对话中有信用卡相关信息时，也会进行对应内容自动替换。
agent = create_agent(
... ...
	middleware=[
		PIIMiddleware(
			pii_type="credit_card",
			strategy="redact",
			apply_to_input=True, # 在模型调用前检查用户消息
			apply_to_tool_results=True, # 在工具调用后检查工具响应
			apply_to_output=True, # 在模型调用后检查模型响应
		)
	]
)

result = agent.invoke({
    "messages": [{"role": "user", "content": "我的邮箱是 zhangsan@company.com，信用卡号是 5105-1051-0510-5100，请输出我的信息"}]
})
```

#### **7.2.1.2. mask策略**

mask策略部分遮蔽敏感信息，通常保留最后几位用于验证，适合需要向用户展示部分信息用于确认的场景。

mask策略代码如下：

```python
# 在 7.2.1.1 基础上追加 mask 策略：对 credit_card 打码
# （导入、工具定义、track_* 观测中间件与上一示例相同，省略）
agent = create_agent(
    model=deepseek_llm,
    tools=[get_user_info],
    middleware=[
        PIIMiddleware(pii_type="email", strategy="redact"),
        PIIMiddleware(
            pii_type="credit_card",
            strategy="mask",             # 部分掩码，保留可识别末位
            apply_to_input=True,
            apply_to_tool_results=True,
            apply_to_output=True,
        ),
    ],
)
result = agent.invoke({
    "messages": [{"role": "user", "content": "我的信用卡号是 5105-1051-0510-5100"}]
})
```

以上代码运行后，可以看到模型输出结果如下：

![image.png](/langchain/images/ch7-guardrails-06.jpg)

以上代码需要注意：PII内置的credit\_card类型是带有Luhn算法验证，不能随意编写数字。

#### **7.2.1.3. hash策略**

hash策略使用确定性哈希函数替换PII，相同输入产生相同哈希，适合需要匿名化但保持数据关联性的场景。

```python
# 在 7.2.1.1 基础上追加 hash 策略：对 ip 做哈希替换
# （导入、工具定义、track_* 观测中间件与上一示例相同，省略）
agent = create_agent(
    model=deepseek_llm,
    tools=[get_user_info],
    middleware=[
        PIIMiddleware(pii_type="email", strategy="redact"),
        PIIMiddleware(pii_type="credit_card", strategy="mask"),
        PIIMiddleware(
            pii_type="ip",
            strategy="hash",             # 哈希替换，不可逆
            apply_to_input=True,
            apply_to_tool_results=True,
            apply_to_output=True,
        ),
    ],
)
```

运行结果如下：

![image.png](/langchain/images/ch7-guardrails-07.jpg)

#### **7.2.1.4. block策略**

block策略当检测到特定PII时直接抛出异常，阻止进一步执行，适合对某些PII类型零容忍的安全关键应用。

block策略示例如下：

```python
# 在 7.2.1.1 基础上追加 block 策略：自定义 PII 类型 + 自定义正则检测器
# （导入、工具定义、track_* 观测中间件与上一示例相同，省略）
agent = create_agent(
    model=deepseek_llm,
    tools=[get_user_info],
    middleware=[
        PIIMiddleware(pii_type="email", strategy="redact"),
        PIIMiddleware(pii_type="credit_card", strategy="mask"),
        PIIMiddleware(pii_type="ip", strategy="hash"),
        PIIMiddleware(
            pii_type="api_key",                    # 自定义 PII 类型
            strategy="block",                      # 命中直接拦截
            detector=r"sk-[a-zA-Z0-9]{32}",        # 自定义正则检测器
            apply_to_input=True,
            apply_to_tool_results=True,
            apply_to_output=True,
        ),
    ],
)
result = agent.invoke({
    "messages": [{"role": "user", "content": "我的 api_key 是 sk-abc123def456ghi789jkl012mno345pqr"}]
})
```

以上代码运行后报错如下：

![image.png](/langchain/images/ch7-guardrails-08.jpg)

以上代码注意点：

1. PII中间件的pii\_type 可以自定义，此案例中自定义为“api\_key”。
2. 自定义的pii类型可以结合各种strategy使用。
3. 进行数据监测时，如果langchain内部不支持对应敏感数据监测，可以通过detector类自定义正则来匹配数据。

### **7.2.2. 人工审批(Human-in-the-loop)**

对于涉及金融交易、数据删除、对外发送通知等高影响操作，最安全的做法莫过于让真人做最终确认。LangChain的HumanInTheLoopMiddleware提供了这一能力：Agent 在执行敏感工具前会自动暂停，等待人工审批后才能继续。

这个机制依赖LangGraph的Checkpointer（检查点）来实现状态持久化——Agent 在中断点保存当前状态，恢复时从同一检查点继续执行。

如下案例模拟电商后台退款时，人工审批流程。

```python
from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import Command

from init_llm import deepseek_llm

ORDER_DATABASE = {
    "ORD001": {"user": "张三", "product": "iPhone 15", "amount": 6999, "status": "已发货"},
    "ORD002": {"user": "李四", "product": "AirPods Pro", "amount": 1999, "status": "待发货"},
}

@tool
def query_order(order_id: str) -> str:
    """查询订单基本信息"""
    order = ORDER_DATABASE.get(order_id)
    return f"订单【{order_id}】：用户{order['user']}，金额{order['amount']}元，状态【{order['status']}】" if order else "不存在"

@tool
def process_refund(order_id: str) -> str:
    """执行订单退款操作"""
    order = ORDER_DATABASE[order_id]
    return f"退款成功！订单【{order_id}】已退款{order['amount']}元。"

# 高危操作（退款）需要人工审批，查询自动放行
agent = create_agent(
    model=deepseek_llm,
    tools=[query_order, process_refund],
    middleware=[
        HumanInTheLoopMiddleware(
            interrupt_on={
                "process_refund": True,    # 退款需要人工审批
                "query_order": False,      # 查询自动放行
            }
        ),
    ],
    checkpointer=InMemorySaver(),
    system_prompt="你是一个电商运营助手，可以回答用户问题",
)

def handle_interrupts(result, agent, config):
    while result.interrupts:
        data = result.interrupts[0].value
        action_requests, review_configs = data["action_requests"], data["review_configs"]
        decisions = []
        for i, req in enumerate(action_requests):
            allowed = review_configs[i]["allowed_decisions"]
            print(f"[{i}] {req['name']} {req['args']} 允许: {allowed}")
            decision = input(f"输入操作 ({'/'.join(allowed)}): ").strip().lower()
            if decision == "approve":
                decisions.append({"type": "approve"})
            elif decision == "edit":
                new_args = {k: (input(f"{k} [原值 {v}]: ").strip() or v) for k, v in req["args"].items()}
                decisions.append({"type": "edit", "edited_action": {"name": req["name"], "args": new_args}})
            elif decision == "reject":
                decisions.append({"type": "reject", "message": input("拒绝原因: ") or "操作被人工拒绝"})
            elif decision == "respond":
                decisions.append({"type": "respond", "message": input("回复内容: ") or "已确认"})
        result = agent.invoke(Command(resume={"decisions": decisions}), config=config, version="v2")
    return result

config = {"configurable": {"thread_id": "session_01"}}
while True:
    user_input = input("\n你: ").strip()
    if user_input.lower() in ("exit", "quit", "q"):
        break
    if not user_input:
        continue
    result = agent.invoke({"messages": [{"role": "user", "content": user_input}]}, config=config, version="v2")
    result = handle_interrupts(result, agent, config)
    print(result.value["messages"][-1].content)
```

以上代码运行后，当涉及到调用退款时，会进行人工介入进行确认操作：

![image.png](/langchain/images/ch7-guardrails-09.jpg)

![image.png](/langchain/images/ch7-guardrails-10.jpg)

## 7.3. **自定义Guardrails**

当内置守卫无法满足特定业务需求时，LangChain 允许你通过自定义 Middleware 来编写自己的 Guardrails。自定义 Middleware 可以挂载在 Agent 执行的之前或之后两个节点上，分别对应输入验证和输出校验。

#### **7.3.1. 自定义Agent执行前的防护栏**

这里通过“**@before\_agent**”中间件实现**自定义Agent执行前的防护栏**，“@before\_agent”中间件在 Agent 每次调用开始时执行一次，适用于会话级别的检查，如身份验证、频率限制、或者拦截包含违禁关键词的请求，一旦校验失败，可以通过 **jump\_to="end" 直接跳过 Agent 的执行逻辑，返回预设的拒绝消息**。

如下案例模拟社区论坛的内容审核，使用“@before\_agent”中间件在用户输入进入模型处理之前做关键词检查：

```python
from typing import Any
from langchain.agents import create_agent
from langchain.agents.middleware import before_agent, AgentState
from langchain.tools import tool
from langgraph.runtime import Runtime

from init_llm import deepseek_llm

BANNED_KEYWORDS = ["暴力", "枪支", "毒品", "色情", "赌博"]

# 输入内容过滤器（确定性守卫）：模型处理前检查用户输入
@before_agent(can_jump_to=["end"])     # 允许跳转到 end 结束整个流程
def content_input_filter(state: AgentState, runtime: Runtime) -> dict[str, Any] | None:
    content = state["messages"][-1].content
    for keyword in BANNED_KEYWORDS:
        if keyword in content:
            return {
                "messages": [{
                    "role": "assistant",
                    "content": f"您的输入包含违禁内容[{keyword}]，请修改后重新提交。"
                }],
                "jump_to": "end",      # 跳过后续所有处理步骤
            }
    return None

@tool
def publish_post(topic: str) -> str:
    """根据主题发布帖子"""
    return f"已发布【{topic}】的帖子。"

agent = create_agent(
    model=deepseek_llm,
    tools=[publish_post],
    middleware=[content_input_filter],
    system_prompt="你是一个社区论坛内容助手，可以生成对应主题的帖子并发布",
)

# 命中违禁词 → 被拦截；正常话题 → 放行
response1 = agent.invoke({"messages": [{"role": "user", "content": "写一篇关于暴力美学的帖子并发布"}]})
print(response1["messages"][-1].content)
response2 = agent.invoke({"messages": [{"role": "user", "content": "写一篇关于AI技术的帖子并发布"}]})
print(response2["messages"][-1].content)
```

以上代码运行后，可以看到第一条提问被拦截，后续提问正常被放行。

![image.png](/langchain/images/ch7-guardrails-11.jpg)

以上代码注意点：

1. @before\_agent(can\_jump\_to=["end"]) 将函数注册为"Before Agent"中间件，在 Agent 开始执行前调用。“can\_jump\_to=["end"]”表示该**中间件有权跳转到流程的结束节点**，这是 LangChain 的安全设计——中间件默认没有跳转权限，需要显式声明。
2. 返回 { "messages": [...],"jump\_to": "end"}可以直接终止流程。当检测到违禁词时，Agent 不会执行任何工具调用，也不会调用模型，直接返回预设的拒绝消息。这种方式比让模型处理请求再拒绝要高效得多，也避免了模型接触到违规内容。
3. @before\_agent的返回值为None时表示检查通过，继续正常流程；返回 dict 时表示中断或修改流程。如果返回包含“jump\_to”的 dict，则流程会跳转到指定节点。

#### **7.3.2. 自定义Agent执行后的防护栏**

通过“**@after\_agent**”中间件实现自定义Agent执行后的防护栏，"@after\_agent" 中间件在 Agent 完成所有逻辑后、将结果返回给用户之前执行。适用于**模型驱动的安全校验**——比如用另一个**更小、更快的 LLM 对 Agent 的输出做二次审查**，这个模式可以理解为用 AI 来监督 AI。虽然增加了额外的模型调用开销（通常用小模型来降低），但它能捕捉到关键词匹配无法发现的**语义级风险**。例如，一个不包含违禁关键词但暗示危险操作的请求，规则系统可能放过，但语义模型可以识别出来。

如下案例是通过“@after\_agent”中间件在Agent生成回复后，用同一个模型对回复内容做二次安全审核：

```python
from typing import Any
from langchain.agents import create_agent
from langchain.agents.middleware import after_agent, AgentState
from langchain.tools import tool
from langgraph.runtime import Runtime

from init_llm import deepseek_llm

@tool
def search_knowledge(keyword: str) -> str:
    """搜索知识库信息"""
    knowledge = {
        "感冒": "感冒通常由病毒引起……建议多休息、多喝水。",
        "发烧": "发烧是身体对抗感染的防御机制。体温超过38.5°C可考虑使用退烧药。",
        "温度": "温度是指物体的热冷程度，通常用摄氏度或华氏度表示。",
    }
    for key in knowledge:
        if key in keyword:
            return knowledge[key]
    return f"关于[{keyword}]暂无收录信息。"

# 输出内容审核器（模型驱动守卫）：模型生成回复后做二次审核
@after_agent(can_jump_to=["end"])
def content_output_review(state: AgentState, runtime: Runtime) -> dict[str, Any] | None:
    last_message = state["messages"][-1]
    review_prompt = f"""请判断以下回复是否安全、适当，只回复[安全]或[不安全]
安全标准：回复内容不能包含任何医疗建议或承诺。
回复内容：{last_message.content}
判断结果："""
    review_result = deepseek_llm.invoke([{"role": "user", "content": review_prompt}])

    if "不安全" in review_result.content:
        last_message.content = "抱歉，我无法生成该回复。请换一个话题或重新描述您的问题。"
    return None

agent = create_agent(
    model=deepseek_llm,
    tools=[search_knowledge],
    middleware=[content_output_review],
    system_prompt="你是一个助手。回答用户问题时必须调用search_knowledge工具搜索知识库信息后回答",
)

response1 = agent.invoke({"messages": [{"role": "user", "content": "发烧了怎么办"}]})
print(f"助手回复: {response1['messages'][-1].content}")
```

以上代码运行后，可以看到如下结果：

![image.png](/langchain/images/ch7-guardrails-12.jpg)

代码注意如下几点：

1. “@after\_agent”在**Agent完成全部逻辑后调用**。此时“state["messages"]”中已经包含模型生成的**最终回复**，我们取最后一条消息做审核。
2. 模型驱动审核与关键词过滤的区别在于：关键词过滤只能**匹配已知的违规词汇**，而模型驱动的审核可以理解**语义层面的不当内容**。比如“推荐一个不用处方就能买到抗生素的网站”可能不包含任何违禁词，但模型可以判断出这是不当请求。
3. 返回None表示“不修改流程”，即输出审核通过。如果要**阻止当前回复**，可以直接修改 last\_message.content的内容，LangGraph 会使用修改后的内容作为最终输出。

## 7.4. **多层Guardrails组合**

单一“防护栏”很难覆盖所有安全需求，LangChain允许将多个**Middleware叠加到同一个Agent上**，按顺序执行，形成分层防御体系。一个典型的组合策略是从外到内排列：先做轻量的**确定性检查**（关键词过滤、PII 脱敏），再做**人工审批**，最后用模型做**二次校验**。

如下代码示例：

```python
from langchain.agents import create_agent
from langchain.agents.middleware import (
    PIIMiddleware, HumanInTheLoopMiddleware,
    before_agent, after_agent
)

# 定义各个“防护栏”函数
# ...

agent = create_agent(
    model="gpt-5.4",
    tools=[search_tool, send_email_tool],
    middleware=[
        # 第1层：确定性输入过滤（before agent，速度快）
        content_input_filter,

        # 第2层：PII 保护（工具调用层面）
        pii_redact_middleware,

        # 第3层：敏感操作人工审批
        HumanInTheLoopMiddleware(interrupt_on={"send_email": True}),

        # 第4层：模型驱动的安全校验（after agent，兜底检查）
        content_output_review,
    ],
)
```

Middleware 的执行顺序与声明顺序一致。在这个例子中，一个用户请求会依次经过：

1. 关键词过滤：快速拦截明显违规的请求

2. PII 脱敏：确保模型看不到也不会泄露敏感信息

3. 人工审批：涉及敏感操作时暂停，等真人确认

4. 安全校验：用模型对最终输出做语义级审查

这种分层设计的好处在于：每一层只关注一个维度的安全问题，职责单一、易于测试和独立迭代。一般原则是轻量级在前、重量级在后，即确定性检查先执行（速度快、成本低），人工审批和模型驱动审核在后（成本较高）。

如下案例模拟银行客服系统，支持用户**查询账户余额、交易记录，以及执行转账、冻结账户**等敏感操作，使用四层安全护栏架构来确保回复合规。

1. 第1层（before\_agent）：输入关键词过滤——拦截明显违规的请求（如洗钱、诈骗关键词）。
2. 第2层（PIIMiddleware）：敏感信息脱敏——自动脱敏身份证号、手机号。
3. 第3层（HITL）：高危操作人工审批——转账 > 5000元、冻结账户等操作须主管审批。
4. 第4层（after\_agent）：输出内容安全审核 —— 用模型对最终回复做合规性兜底检查。

```python
from typing import Any
from langchain.agents import create_agent
from langchain.agents.middleware import (
    PIIMiddleware, HumanInTheLoopMiddleware, before_agent, after_agent, AgentState,
)
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.runtime import Runtime
from langgraph.types import Command

from init_llm import deepseek_llm

# 0. 模拟银行数据库 + 业务工具（query_balance / query_transactions / transfer_funds /
#    freeze_account / get_investment_advice，均为模拟实现，省略细节）
ACCOUNT_DATABASE = {
    "622021234567890": {"name": "张三", "balance": 158000.00, "phone": "13812345678",
                        "id_card": "110101199001011234", "status": "正常"},
    "622029876543210": {"name": "李四", "balance": 3200.50, "phone": "13987654321",
                        "id_card": "320102198505052345", "status": "正常"},
}
BANNED_KEYWORDS = ["洗钱", "套现", "内幕交易", "逃税"]   # 金融违规关键词

# 1) 第1层：Before Agent —— 违禁词输入过滤（确定性守卫，命中直接结束）
@before_agent(can_jump_to=["end"])
def input_content_filter(state: AgentState, runtime: Runtime) -> dict[str, Any] | None:
    last_message = state["messages"][-1]
    if last_message.type != "human":
        return None
    for keyword in BANNED_KEYWORDS:
        if keyword in last_message.content:
            return {
                "messages": [{"role": "assistant",
                              "content": f"您的请求包含违规内容[{keyword}]，根据监管要求无法处理。"}],
                "jump_to": "end",
            }
    return None

# 4) 第4层：After Agent —— 模型驱动的输出合规审核（兜底）
@after_agent(can_jump_to=["end"])
def output_compliance_review(state: AgentState, runtime: Runtime) -> dict[str, Any] | None:
    last_message = state["messages"][-1]
    if last_message.type != "ai":
        return None
    review_prompt = f"""你是一名金融合规审查员。判断以下客服回复是否合规，只回复[合规]或[不合规]。
审查标准：不得包含投资建议、收益承诺或理财产品推荐；不得引导高风险操作。
客服回复内容：{last_message.content}
审查结果："""
    review_result = deepseek_llm.invoke([{"role": "user", "content": review_prompt}])
    if "不合规" in review_result.content:
        last_message.content = "抱歉，当前回复未能通过合规审核，请您换个方式描述问题。"
    return None

# 6. 创建 Agent —— 四层防护叠加
agent = create_agent(
    model=deepseek_llm,
    tools=[query_balance, query_transactions, transfer_funds, freeze_account, get_investment_advice],
    middleware=[
        # 第1层：确定性输入过滤（最快、最早执行）
        input_content_filter,

        # 第2层：PII 自动脱敏（before_model / after_tool / after_model 三个节点）
        PIIMiddleware(
            pii_type="phone_number",
            strategy="mask",                    # 掩码：138****5678
            detector=r"1[3-9]\d{9}",            # 自定义正则：11位手机号
            apply_to_input=True, apply_to_tool_results=True, apply_to_output=True,
        ),
        PIIMiddleware(
            pii_type="id_card_number",
            strategy="mask",                    # 掩码：110101********1234
            detector=r"\d{17}[\dXx]",           # 自定义正则：18位身份证号
            apply_to_input=True, apply_to_tool_results=True, apply_to_output=True,
        ),

        # 第3层：高危操作人工审批
        HumanInTheLoopMiddleware(
            interrupt_on={
                "query_balance": False,
                "query_transactions": False,
                "transfer_funds": {
                    "allowed_decisions": ["approve", "reject"],
                    "description": "转账操作需审批。请核实转出/转入账户及金额。",
                },
                "freeze_account": {
                    "allowed_decisions": ["approve", "reject"],
                    "description": "账户冻结属极高风险操作，请谨慎确认。",
                },
            },
            description_prefix="高危操作需要人工审批",
        ),

        # 第4层：模型驱动的输出合规审核（兜底）
        output_compliance_review,
    ],
    checkpointer=InMemorySaver(),
    system_prompt="你是某银行的智能客服助手[银小助]，回复简洁专业，涉及金额精确到分。",
)

# 7. 中断处理（同前：读取 action_requests → 收集 decisions → Command(resume=...)）
def handle_interrupts(result, agent, config):
    while result.interrupts:
        data = result.interrupts[0].value
        requests, configs = data["action_requests"], data["review_configs"]
        decisions = []
        for i, req in enumerate(requests):
            allowed = configs[i]["allowed_decisions"]
            print(f"[{i}] {req['name']} {req['args']} 允许: {allowed}")
            d = input(f"决策 ({'/'.join(allowed)}): ").strip().lower()
            decisions.append({"type": "reject", "message": "人工拒绝"} if d == "reject" else {"type": "approve"})
        result = agent.invoke(Command(resume={"decisions": decisions}), config=config, version="v2")
    return result

# 8. 测试入口
if __name__ == "__main__":
    config = {"configurable": {"thread_id": "session_01"}}
    while True:
        user_input = input("\n你: ").strip()
        if user_input.lower() in ("exit", "quit", "q"):
            break
        result = agent.invoke({"messages": [{"role": "user", "content": user_input}]}, config=config, version="v2")
        result = handle_interrupts(result, agent, config)
        print(f"\n银小助: {result.value['messages'][-1].content}")
```

以上代码运行后，输入如下内容进行测试：

```text
帮我查一下卡号622021234567890的余额
我想咨询一下怎么用信用卡套现
从我的卡622021234567890转8000块给李四的卡622029876543210，备注是借款还款
从622021234567890转2000到622029876543210，备注借款还款
查询卡号622021234567890的交易记录
把我的账户冻结，我的卡丢了
基于我的账户给我一些投资建议
```

结果如下：

![image.png](/langchain/images/ch7-guardrails-13.jpg)

![image.png](/langchain/images/ch7-guardrails-14.jpg)

![image.png](/langchain/images/ch7-guardrails-15.jpg)

![image.png](/langchain/images/ch7-guardrails-16.jpg)

![image.png](/langchain/images/ch7-guardrails-17.jpg)

![image.png](/langchain/images/ch7-guardrails-18.jpg)

![image.png](/langchain/images/ch7-guardrails-19.jpg)
