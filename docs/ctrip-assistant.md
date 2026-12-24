# 携程智能助手项目

## 1. 项目整体目标

这个项目本质上是一个基于 `LangGraph` 的**旅行领域多 `Agent` 智能助手**。

核心业务能力包括：

```
企业政策查询
航班查询 / 修改
酒店查询 / 预订
租车查询 / 预订
旅游产品查询 / 预订
```

底层数据主要来自 `SQL` 数据库，`PPT` 中准备了飞机、机场、登机牌、预订、租车、航班、酒店、座位、机票和旅游推荐等数据表。

系统演进：

```
单 Agent
↓
Agent + Tool
↓
人工确认
↓
安全 / 敏感工具分级
↓
多专业 Agent
↓
主 Agent 路由
↓
LangGraph 工作流
↓
Web UI
↓
LangGraph Server
↓
本地大模型
```

## 2. 整体架构

```
                   用户
                    │
                    ▼
              Web / Client UI
                    │
                    │ REST API
                    ▼
              LangGraph Server
                    │
                    ▼
             获取用户信息节点
                    │
                    ▼
               主助手 Agent
                    │
          ┌─────────┼──────────┐
          │         │          │
          ▼         ▼          ▼
      航班助手    酒店助手    租车助手 ...
          │         │          │
          ▼         ▼          ▼
       专业 Tool   专业 Tool   专业 Tool
          │
     ┌────┴────┐
     ▼         ▼
Safe Tools  Sensitive Tools
     │         │
直接执行    interrupt
               │
               ▼
             用户确认
               │
         ┌─────┴─────┐
         ▼           ▼
       执行          拒绝
         │
         ▼
       更新状态
         │
         ▼
     返回专业 Agent
         │
         ▼
      leave_skill
         │
         ▼
       主助手
         │
         ▼
        用户
```

## 3. 业务流程

### 3.1 流程图

![携程智能助手 LangGraph 工作流图](/ctrip/images/ctrip-assistant-01.png)

### 3.2 节点梳理

| 节点名称 | 节点类型 | 核心含义 |
| --- | --- | --- |
| `__start__` | 系统起点 | Graph 执行入口，无业务逻辑 |
| `fetch_user_info` | 业务节点 | 初始化阶段拉取用户资料，写入 state |
| `primary_assistant` | 主 Agent 节点 | 总调度：意图识别、路由分发、结果汇总回复用户 |
| `primary_assistant_tools` | 工具节点 | 主 Agent 可调用工具集合（查询用户信息等） |
| `enter_update_flight` | Entry Node 入口节点 | 进入【修改航班】skill，更新 dialog_state，追加内部切换标记消息 |
| `update_flight` | 领域 Agent 节点 | 修改航班业务 LLM，处理航班变更逻辑 |
| `update_flight_safe_tools` | 工具节点 | 航班**只读查询工具**，无风险，无需人工确认 |
| `update_flight_sensitive_tools` | 敏感工具节点 | 航班修改写工具；`__interrupt=before` 执行前暂停，等待人确认 |
| `enter_book_hotel` | Entry Node 入口节点 | 进入【预订酒店】skill |
| `book_hotel` | 领域 Agent 节点 | 酒店预订业务 LLM |
| `book_hotel_safe_tools` | 酒店只读查询工具（查酒店列表、价格） |   |
| `book_hotel_sensitive_tools` | 酒店下单写工具；触发前置人工中断 |   |
| `enter_book_car_rental` | Entry Node 入口节点 | 进入【租车预订】skill |
| `book_car_rental` | 领域 Agent 节点 | 租车业务 LLM |
| `book_car_rental_safe_tools` | 租车只读查询工具 |   |
| `book_car_rental_sensitive_tools` | 租车下单写工具；前置人工中断 |   |
| `enter_book_excursion` | Entry Node 入口节点 | 进入【景点游玩预订】skill |
| `book_excursion` | 领域 Agent 节点 | 景点门票业务 LLM |
| `book_excursion_safe_tools` | 景点只读查询工具 |   |
| `book_excursion_sensitive_tools` | 景点下单写工具；前置人工中断 |   |
| `leave_skill` | 退出节点 | 退出当前子 Agent，重置 `dialog_state` ，交还控制权回主 Agent，等价`CompleteOrEscalate` |
| `__end__` | 系统终点 | 整个 Graph 结束 |

## 4. 单 Agent

### 4.1 准备业务数据库

准备**确定性的业务数据源**。

使用的数据库表包括：

```
aircrafts_data        飞机
airports_data         机场
boarding_passes       登机牌
bookings              预订
car_rentals           租车
flights               航班
hotels                 酒店
seats                  座位
ticket_flights         机票航班
tickets                机票
trip_recommendations   旅行推荐
```

重要思想：

> `LLM` 本身不负责保存真实的航班、酒店、订单状态，真实业务状态应该保存在数据库中。

因此整个系统是：

```
LLM
负责：
理解用户
规划任务
选择工具
生成自然语言结果
SQL Database
负责：
保存真实数据
执行查询
执行修改
保证业务数据持久化
```

### 4.2 建立 `Tool` 层

数据库准备完成后，不应该让 `Agent` 直接写 `SQL` ，而是先封装业务工具。

工具划分为：

```
企业政策查询工具
航班工具
租车工具
酒店预订工具
旅游产品工具
```

逻辑上可以理解为：

```
航班工具
├── 查询当前航班
├── 搜索可替代航班
├── 修改航班
└── 取消航班
酒店工具
├── 搜索酒店
├── 查询酒店
├── 预订酒店
└── 取消酒店
租车工具
├── 搜索租车
├── 创建租车订单
├── 修改租车订单
└── 取消租车订单
```

这形成：

```
Agent
   │
   ▼
Tool
   │
   ▼
SQL / Policy Data
```

#### 4.2.1 为什么一定要有 `Tool` 层？

因为 `Tool` 相当于：

> `LLM` 与真实业务系统之间的受控接口。

不能允许：

```
LLM
↓
任意 SQL
↓
数据库
```

更合理的是：

```
LLM
↓
调用确定的 Tool
↓
参数校验
↓
业务逻辑
↓
数据库
```

这样才能限制 `Agent` 权限。

### 4.3 构建单 `Agent` 工作流

工具准备好之后，开始建立第一版 `LangGraph` 工作流。

这一阶段包括：

- 创建辅助函数；
- 为 `Tool` 节点增加错误处理；
- 定义 `StateGraph` 状态；
- 创建 `Tool Agent` ；
- 定义 `Graph` ；
- 执行 `Graph` 。

可以抽象成：

```
START
  │
  ▼
Assistant
  │
  ├── 不调用工具 ───────→ END
  │
  └── Tool Call
          │
          ▼
        Tools
          │
          ▼
      Assistant
```

也就是最经典：

```
LLM
↓
判断是否需要 Tool
↓
执行 Tool
↓
ToolMessage
↓
LLM 再推理
```

例如用户：

```
帮我查询明天北京到长沙有哪些航班。
```

第一轮：

```
UserMessage
    ↓
Assistant
    ↓
决定调用 search_flights
```

然后：

```
search_flights(...)
    ↓
SQL
    ↓
返回航班数据
    ↓
ToolMessage
```

再：

```
Assistant
    ↓
把结构化航班信息组织成自然语言
```

### 4.4 用户信息预放进 `State`

原来的 `Agent` 如果需要知道：

```
当前用户是谁？
用户有哪些订单？
用户当前机票是什么？
```

可能还需要专门调用 `Tool` 查询。

进行一个重要修改：

> 在工作流开始时显式填充用户状态，让 `Agent` 可以直接从 `State` 获取用户信息。

流程因此变成：

```
START
  │
  ▼
fetch_user_info
  │
  │ 写入 State
  ▼
Assistant
```

`State` 可以理解为：

```
{
    "messages": [...],
    "user_info": "...",
}
```

于是 `Agent` 的输入就不只是：

```
历史 Messages
```

而是：

```
Messages
+
当前用户信息
```

## 5. 工具区分

### 5.1 加入 `Human-in-the-loop`

这是项目安全性开始真正建立的地方。

第一版做法是：

> 在执行任何 `Tool` 之前，都通过 `interrupt_before` 暂停 `Graph` ，把控制权交给用户。

于是执行流程变成：

```
Assistant
   │
   ▼
Tool Call
   │
   ▼
interrupt_before
   │
   ▼
Graph 暂停
   │
   ▼
显示给用户
“AI 准备执行 xxx，是否允许？”
   │
   ├── YES
   │     │
   │     ▼
   │   Tool
   │
   └── NO
         │
         ▼
       不执行
```

比如：

```
用户：
帮我把航班改成 CZ1234。
```

`Agent` ：

```
准备调用 update_ticket_to_new_flight(...)
```

这时候**不是直接修改数据库**。

而是：

```
interrupt
↓
用户确认
↓
才真正执行
```

### 5.2 解决“所有工具都确认”的体验问题

前面的设计虽然安全，但是有明显问题。

例如：

```
查询明天的航班
```

只是查询操作。

如果也要求：

```
是否确认？
```

体验非常差。

因此项目继续把 `Tool` 分成两个类别：

```
Tool
├── Safe Tool
└── Sensitive Tool
```

明确提出：

- 只读工具无需用户确认；
- 会修改预订的敏感工具需要用户确认；
- 原来的单个 `Tool` 节点拆成两个节点。

### 5.3 `Safe Tool` 与 `Sensitive Tool`

#### 5.3.1 `Safe Tool`

特点：

```
只读
不修改数据
风险较低
```

例如：

```
搜索航班
查询酒店
查询租车
查询旅游产品
读取公司政策
```

执行：

```
Assistant
↓
Safe Tool
↓
直接执行
↓
Assistant
```

不打断用户。

#### 5.3.2 `Sensitive Tool`

特点：

```
修改业务数据
产生真实业务结果
具有风险
```

例如：

```
修改航班
取消航班
预订酒店
取消酒店
预订租车
修改租车
```

执行：

```
Assistant
↓
Sensitive Tool
↓
interrupt_before
↓
等待用户确认
↓
Tool
```

于是系统从：

```
所有 Tool → 用户确认
```

升级为：

```
Safe Tool → 自动执行
Sensitive Tool → 用户确认
```

这是非常重要的 `Agent` 工程模式。

## 6. 多专业 Agent

### 6.1 为什么多 `Agent`

项目继续演进之后发现：

一个 `Agent` 同时负责：

```
航班
酒店
租车
旅游
企业政策
```

会造成几个问题：

```
Prompt 越来越长
工具越来越多
职责越来越混乱
容易调用错误 Tool
业务边界不明确
```

所以 拆分专业 `Agent` ：

```
主助手
├── 航班预订助手
├── 酒店预订助手
├── 租车助手
└── 游览助手
```

主助手负责识别意图，然后选择对应专业 `Agent` 。

系统正式变成：

```
Single Agent
        ↓
Multi-Agent
```

### 6.2 设计主助手

主助手可以理解为：

```
Primary Assistant
```

它的核心职责不是处理所有业务，而是：

```
理解用户请求
↓
判断属于哪个业务领域
↓
决定自己处理还是委托子 Agent
```

例如：

```
我要把明天去上海的航班改成下午。
```

判断：

```
Flight Domain
```

于是：

```
Primary Assistant
        ↓
ToFlightBookingAssistant
        ↓
Flight Assistant
```

如果用户说：

```
然后给我订一个机场附近的酒店。
```

则：

```
Primary Assistant
        ↓
ToHotelBookingAssistant
        ↓
Hotel Assistant
```

### 6.3 建立 `Agent` 传输协议

多 Agent 协作场景下，如果**大模型自由文本输出**做 Agent 跳转（直接输出`去航班Agent` 这种自然语言），存在大量问题：

1. 文本歧义：模型输出变体多：`交给航班助手`、`调用航班agent` 、`转交给订机票模块`，解析器很难稳定识别；
2. 携带参数丢失：需要传递用户原始诉求、上下文、历史对话、约束条件，纯文本无法标准化携带；
3. 返回链路混乱：子 Agent 做完任务 / 处理不了，不知道怎么通知主 Agent，容易出现子 Agent 无限循环、不会交还控制权；
4. `LangGraph` 等框架路由逻辑依赖**强结构化输出**，自由文本会导致路由节点判断失败。

> 设计目标：把「Agent 之间的控制权移交」从自然语言，变成一套**固定枚举 + 结构化 `JSON` 契约**，所有 Agent 都遵守同一套协议，形成闭环。

两个核心枚举语义

#### 6.3.1 `ToFlightBookingAssistant` / `ToHotelBookingAssistant` 【主 Agent → 子专业 Agent：下发任务】

属于路由目标枚举，由主 Primary Assistant 输出，含义：把当前会话控制权交给指定专业子 Agent，附带业务请求参数。数据流方向：Primary Assistant → 子Agent 结构化输出示例（`LangGraph Pydantic / TypedDict` 结构化输出）

```
{
  "target_agent": "ToFlightBookingAssistant",
  "request": "帮用户查询下周长沙飞北京的航班，用户预算2000以内，优先直飞",
  "user_original_query": "我下周要去北京，帮我订机票，预算不要超过两千",
  "context": {
    "user_id": "u001",
    "preference": ["直飞优先"]
  }
}
```

字段约定：

- `target_agent` ：固定枚举值，只能是预先定义好的`ToXxxAssistant` ，防止模型乱写名字；
- `request` ：主 Agent 整理后的清晰任务，剥离无关信息，交给子 Agent 执行；
- `user_original_query` ：保留用户原始提问，子 Agent 可以溯源；
- `context` ：透传上下文：用户偏好、会话 ID、历史关键信息。

> 主 Agent 职责：**不做机票 / 酒店业务**，只做意图识别、整理参数、按照协议路由转发，不越权处理子 Agent 领域工作。

#### 6.3.2 `CompleteOrEscalate` 【子 Agent → 主 Agent：交还控制权】

子 Agent 执行结束之后，**唯一合法返回协议**，两种业务语义二选一：

1. **Complete（任务完成）**：子 Agent 已经把自己领域任务做完，结果带回给主 Agent，主 Agent 负责汇总回复用户；
2. **Escalate（升级 / 交还）**：问题不属于我的职责、缺少必要参数、异常无法处理，放弃处理，把会话交还给主 Agent 重新分配。

数据流方向：`子Agent` `→` `Primary Assistant`

```
{
  "action": "CompleteOrEscalate",
  "resolution": "complete",
  "result_payload": {
    "flight_list": ["CA1234 10:00起飞", "HU7890 14:20起飞"],
    "summary": "已查询到2班符合预算的直飞航班"
  },
  "note": "已完成航班查询，等待主Agent整合输出给用户"
}
```

Escalate 交还场景示例

```
{
  "action": "CompleteOrEscalate",
  "resolution": "escalate",
  "escalate_reason": "用户想要预定酒店，不属于航班Agent职责范围，交还主Agent重新路由",
  "partial_result": null
}
```

### 6.4 扩展 `State`

普通单 Agent 的 State 只需要维护 `messages` 消息列表即可。

多 Agent 协作时，Graph 节点之间互相跳转，仅靠消息历史**无法可靠回答这几个关键问题**：

1. 当前会话控制权交给了哪一个子 Agent？
2. 会话历史上依次进入过哪些 Agent（调用栈）？
3. 执行完任务后，应该退回到哪个节点？
4. 防止乱跳转：子 Agent 能不能再调用别的子 Agent？

仅靠解析 LLM 输出的结构化路由消息来判断 “当前在哪个 Agent”，会存在风险：

> LLM 幻觉、输出异常、重试、断点恢复 (checkpoint)，仅靠解析 message 内容容易解析失败，状态漂移。

**`dialog_state` 就是把「会话所处 Agent 栈」显式保存在 Graph State 中，作为权威真值，而不是从消息里猜。**

#### 6.4.1 数据模型语义

`dialog_state` ：**Agent 调用栈，列表结构，栈语义（append 入栈、pop 出栈）**

```
state = {
    "messages": list[BaseMessage],
    "user_info": dict | None,
    # dialog_state：Agent会话栈
    "dialog_state": list[str],
}
```

#### 6.4.2 约定规则

1. `dialog_state = []` 空栈 → 当前处于 **Primary 主 Agent**
2. 压栈：进入子 Agent，把子 agent 标识字符串 push 进列表
  - 进入航班 Agent → `dialog_state = ["flight"]`
  - 在航班内部再进入酒店（不推荐，一般禁止子 Agent 直接跳子 Agent）→ `["flight","hotel"]`
3. 出栈：子 Agent 执行完毕，收到CompleteOrEscalate，执行 pop ()，回到上一层
  - `["flight"]` pop → `[]` ，切回主 Agent

> 字符串标识建议：`"flight"` / `"hotel"` ，和路由目标`ToFlightBookingAssistant` 一一对应，便于代码映射。

#### 6.4.3 流转示例

1. 初始状态，主 Agent

```
dialog_state = []
# 当前节点：Primary
```

1. Primary 路由，交给航班 Agent，**压栈**

```
dialog_state.append("flight")
# dialog_state = ["flight"]
# 当前节点：FlightBookingAssistant
```

1. FlightAgent 执行完毕输出`CompleteOrEscalate` ，**出栈**

```
dialog_state.pop()
# dialog_state = []
# 切回 Primary
```

### 6.5 Agent Entry Node

#### 6.5.1 核心问题背景

在 `LangGraph` 多 `Agent` 架构中，如果直接从 `Primary` 节点连边跳转到 `flight_assistant` ：

```
Primary ────▶ flight_assistant
```

会出现两个隐性问题：

1. **`LLM` 不知道身份已经切换**：仅仅 `graph` 节点跳转了，大模型看不到“现在已经切换到航班助手”的信号。模型读取历史 `messages` ，只能看到之前主 `Agent` 的对话，容易继续用主 `Agent` 的身份思考、输出主 `Agent` 的路由指令，而不是执行航班业务。
2. **`State` 更新时机不可控**：`dialog_state` （`Agent` 调用栈）在哪里修改？如果写在条件路由函数里，路由只做分支判断，**不允许修改 `state`** （`LangGraph` 的条件路由只返回下一个节点名称，不能写回状态）。

> ✅ `LangGraph` 规则：条件路由 `conditional_edge` 只决定去哪里，**不能修改 `state` 数据**；修改 `state` 必须放在 `node` 内部执行。

所以不能在路由逻辑里做 `dialog_state.append("flight")` ，必须专门使用一个 `Node` 来完成「身份上下文初始化 + 状态改写」，这个就是 **`Entry Node` （入口节点）**。

`create_entry_node()` 是工厂函数，利用**闭包**把 `assistant_name` 、`new_dialog_state` 捕获保存，动态生成每一个子 `Agent` 专属的入口节点：`enter_flight` 、`enter_hotel` 。

#### 6.5.2 `create_entry_node` 源码结构拆解

```python
def create_entry_node(assistant_name: str, new_dialog_state: list[str]):
    # 闭包：外层函数参数 assistant_name / new_dialog_state 被内层entry_node捕获保存
    def entry_node(state):
        """真正被Graph执行的节点"""
        return {
            # 1.追加一条消息，向LLM宣告身份切换
            "messages": [
                {
                    "role": "tool",
                    "name": f"enter_{assistant_name}",
                    "content": f"现在切换至：{assistant_name}，请执行该助手对应的业务能力。"
                }
            ],
            # 2.更新dialog_state，改写Agent调用栈
            "dialog_state": new_dialog_state
        }
    # 返回生成好的节点函数
    return entry_node
```

> 💡闭包关键点：调用 `create_entry_node("FlightBookingAssistant", ["flight"])` 的时候：

- `assistant_name = "FlightBookingAssistant"`
- `new_dialog_state = ["flight"]`

内层 `entry_node` 函数被返回，**永久记住这两个外层变量**，后续 `graph` 运行 `entry_node` 时直接读取，不需要传参。

##### 6.5.2.1 创建各个子 `Agent` 入口节点

```
enter_flight = create_entry_node("FlightBookingAssistant", ["flight"])
enter_hotel = create_entry_node("HotelBookingAssistant", ["hotel"])
enter_car_rental = create_entry_node("CarRentalAssistant", ["car_rental"])
```

#### 6.5.3 `Entry Node` 两件核心工作

流转链路：

```
PrimaryAssistant
      │
      ▼
【条件路由匹配 ToFlightBookingAssistant】
      │
      ▼
enter_flight  ←──── Entry Node（上下文切换节点）
      │
      ├─① 追加一条ToolMessage到messages列表
      │    告诉大模型：你现在是航班助手
      │
      └─② 返回更新后的 dialog_state = ["flight"]，写入Graph State
      │
      ▼
flight_assistant  # 真正执行业务的子Agent
```

##### 6.5.3.1 追加一条特殊 `ToolMessage` （身份信号）

并不是给用户看的，是**给 `LLM` 看的内部上下文标记**。

> 为什么用 `ToolMessage` 而不是 `SystemMessage` ？

- `SystemMessage` 会覆盖、干扰原有系统提示词；
- `ToolMessage` 追加到消息流，作为流转标记，不破坏原有 `prompt` ，同时 `LLM` 读取完整消息历史时，能看到刚刚发生了「进入航班助手」这个事件。

模型看到这条消息就知道：**我现在不再是主 `Agent` ，我是航班助手，我要处理机票相关任务，不能再做路由转发，只能使用航班相关工具**。

> 没有这条消息的后果：

模型拿到主 `Agent` 转发过来的 `request` ，依然输出 `ToHotelBookingAssistant` 路由指令，子 `Agent` 乱跳转，产生幻觉。

##### 6.5.3.2 更新 `dialog_state` 状态

> ⚠️重点：`LangGraph` 中，只有 `node` 返回的字典才会合并写入 `state` ；`conditional_edge` 条件路由**不能修改 `state`** 。

所以不能在路由函数写：

```python
# ❌错误，条件路由不能修改state
def route_func(state):
    state["dialog_state"].append("flight")
    return "enter_flight"
```

必须放到 `entry_node` 内部 `return` ，由 `graph` 做 `state` 合并：

```
return {
    "dialog_state": new_dialog_state
}
```

执行完成后，全局 `state` 的 `dialog_state` 变成 `["flight"]` ，整个 `Graph` 的所有节点都读到：**当前处于航班 `Agent` 上下文**。

#### 6.5.4 和 `CompleteOrEscalate` 出口节点配对

`Entry Node` 是**进入子 `Agent` 的入口**；子 `Agent` 输出 `CompleteOrEscalate` 之后，同样要有退出逻辑：子 `Agent` 执行完成，流转回到 `Primary` ，同时改写 `dialog_state=[]` 。

完整闭环链路：

```
Primary
   ↓
enter_flight  # Entry Node：打身份标记 + dialog_state=["flight"]
   ↓
flight_assistant # 子Agent执行业务、调用工具
   ↓
输出 CompleteOrEscalate
   ↓
【路由回到Primary，Primary节点内部重置 dialog_state=[]】
   ↓
Primary 主Agent汇总结果回复用户
```

> 入口由 `enter_xxx` 做，出口由 `CompleteOrEscalate` 触发切回主 `Agent` ，主 `Agent` 把 `dialog_state` 重置为空列表，**一进一出成对**。

#### 6.5.5 解决的现实问题

1. ✅解决节点跳转，但大模型身份不同步的问题；
2. ✅解决条件路由无法修改 `state` 的限制，统一在 `entry node` 更新 `dialog_state` ；
3. ✅ `Checkpoint` 断点恢复：重启 `graph` ，`messages` 里保留 `enter_xxx` 的 `ToolMessage` 标记，`state` 保存 `dialog_state` ，重启后模型知道自己是什么 `Agent` ；
4. ✅标准化：每一个专业 `Agent` 都有统一入口，新增 `Agent` 只需要调用 `create_entry_node` 工厂函数，不用重复写样板 `node` 代码；
5. ✅可观测：消息历史中留存 `Agent` 切换痕迹，调试多 `Agent` 链路时可以直接看到什么时候进入哪个助手。

#### 6.5.6 高频踩坑点

1. ❌跳过 `Entry Node` ，直接从 `Primary` 连边到 `flight_assistant`

> `graph` 节点跳过去了，但是 `messages` 没有身份标记、`dialog_state` 没有更新。`LLM` 身份混淆，极易产生幻觉路由。

2. ❌把状态修改写在 `conditional_edge` 条件路由函数

> 条件路由只返回节点名字，修改 `state` 不会生效，`dialog_state` 不会变化。

3. ❌不用工厂闭包，手写每一个 `enter_flight` 、`enter_hotel`

> 大量重复样板代码，新增 `Agent` 需要复制粘贴 `node` ，容易引入 `bug` 。`create_entry_node` 工厂就是消除重复。

4. ❌ `Entry Node` 里面写业务逻辑

> `Entry Node` **只做两件事：追加上下文标记消息 + 更新 `dialog_state`**，**不调用 `LLM` 、不执行业务逻辑**，它只是切换上下文的过渡节点。真正业务交给后面 `flight_assistant` 节点。

5. ❌ `Entry Node` 使用 `HumanMessage` / `AIMessage` 做标记

> 会污染对话历史，混淆用户和 `AI` 真实对话；使用 `ToolMessage` 作为内部流转标记最合适。

#### 6.5.7 `Graph` 伪代码示例

```
# 生成入口节点
enter_flight = create_entry_node("FlightBookingAssistant", ["flight"])
builder.add_node("primary", primary_node)
builder.add_node("enter_flight", enter_flight)
builder.add_node("flight_assistant", flight_assistant_node)
# 主Agent输出ToFlightBookingAssistant → 跳进入口节点
builder.add_conditional_edges(
    "primary",
    route_output,
    {
        "enter_flight": "enter_flight",
        "primary": "primary"
    }
)
# entry节点执行完毕，固定流向flight_assistant
builder.add_edge("enter_flight", "flight_assistant")
```

##### 6.5.7.1 整体架构回顾（串联全部知识点）

1. **结构化输出协议**：`ToFlightBookingAssistant` （主下发任务）/ `CompleteOrEscalate` （子交还控制权）
2. `dialog_state` ：`State` 内部的 `Agent` 调用栈，记录当前处于哪个 `Agent` ；
3. **`Entry Node` （`create_entry_node` 工厂 + 闭包）**：切换节点，完成两件事：追加 `ToolMessage` 身份标记、改写 `dialog_state` ；
4. 流转顺序：

`Primary` →（输出 `ToXxx` ）→ `enter_xxx(entry_node)` → 更新 `state` + 打身份标记 → 子 `Agent` 执行业务 → 输出 `CompleteOrEscalate` → 返回 `Primary` ，重置 `dialog_state=[]` 。

如果你需要，我可以把这套完整体系（`schema` + `state` + `entry_node` 工厂 + `graph` 构建）输出一份完整可运行最小 `demo` 。

### 6.6 每一个专业 `Agent` 都是独立子工作流

每个专业 `Assistant` 统一设计了 5 类节点：

```
1. enter_*
2. assistant
3. *_safe_tools
4. *_sensitive_tools
5. leave_skill
```

例如 `Flight` ：

```
enter_flight
      │
      ▼
flight_assistant
      │
      ├───────────┐
      │           │
      ▼           ▼
flight_safe   flight_sensitive
   tools          tools
      │           │
      │        interrupt
      │           │
      └─────┬─────┘
            ▼
     flight_assistant
            │
            ▼
       leave_skill
```

### 6.7 `leave_skill` 节点完整详解

> 对应官方旅行预订多 `Skill Agent` 架构，和 `enter_xxx` （进入子 `Agent` ）成对出现：

- `enter_xxx` ：**进入子 `Skill` ，压入/设置 `dialog_state` ，标记当前处于哪个专业 `Agent` 上下文**
- `leave_skill` ：**退出子 `Skill` ，清空/弹出 `dialog_state` ，交还控制权回到 `primary_assistant` 主 `Agent`**

#### 6.7.1 核心定位

子 `Agent` 无论下面哪一种场景，**都不能直接跳转到其他子 `Agent` ，也不能直接结束图 `__end__` ，必须先走 `leave_skill`**

1. ✅子 `Agent` 任务正常执行完毕（查询完成、下单完成）
2. ✅子 `Agent` 识别请求不属于自己业务，无法处理，需要转交主 `Agent` （`escalate` 移交）
3. ✅子 `Agent` 遇到异常、中断恢复后业务终止，需要退出 `skill`

`leave_skill` 是**纯确定性逻辑节点，不调用任何 `LLM` 大模型**，只做状态维护 + 追加内部控制消息，最后固定路由回到 `primary_assistant` 。

#### 6.7.2 内部做两件核心工作

##### 6.7.2.1 修改 `dialog_state` 状态

> 当前：`dialog_state = ["flight"]` ，代表现在处于航班修改子 `Agent` 上下文中

`leave_skill` 返回：

```
return {
    "dialog_state": []
}
```

直接覆盖，把调用栈置空。

`dialog_state = []` = 标记：**退出子 `Skill` ，回到主 `Agent` 上下文**。

> 💡补充：如果未来做**嵌套多层子 `Agent`** ，这里不是直接赋值 `[]` ，而是做栈 `pop()` 弹出；本旅行架构是单层 `Skill` ，直接清空即可。

##### 6.7.2.2 追加一条内部控制消息（`ToolMessage` ）

```
ToolMessage(content="已退出flight skill，交还控制权给primary_assistant")
```

这条消息写入 `messages` 历史：

1. 给 `LangGraph` 内部 `LLM` 看：告诉大模型，子 `Agent` 已经退出，现在主助手接管对话；
2. 用于调试、`Studio` 可视化、`checkpoint` 回溯；
3. **属于框架内部移交信号，不需要展示给终端用户**。

#### 6.7.3 `leave_skill` 简化伪代码

```python
def leave_skill(state: AgentState):
    """退出当前skill，交还控制权给主Agent"""
    return {
        # 清空子Agent标记栈，回到主Agent状态
        "dialog_state": [],
        # 追加框架内部移交消息，加入消息历史
        "messages": [
            ToolMessage(content="skill已退出，控制权交还primary_assistant")
        ]
    }
```

> 图配置：`leave_skill` 执行完成之后，**固定指向 `primary_assistant`** 。

#### 6.7.4 完整流转示例 1：正常完成任务

用户：帮我查询我的航班订单

```
1. primary_assistant 识别意图 → enter_update_flight（设置dialog_state=["flight"]）
2. enter_update_flight → update_flight 航班子Agent
3. update_flight 调用safe_tools查询航班信息，拿到结果
4. 任务完成 → 流向 leave_skill
5. leave_skill：
    - dialog_state 从 ["flight"] → []
    - 追加退出的ToolMessage
6. leave_skill → primary_assistant
7. primary_assistant读取全部消息，整理自然语言回复用户
```

#### 6.7.5 完整流转示例 2：`escalate` 移交（子 `Agent` 处理不了）

> 当前已经在酒店 `skill` ，用户突然说：帮我修改机票

```
1. primary → enter_book_hotel → book_hotel（dialog_state=["hotel"]）
2. 用户输入：帮我修改机票
3. book_hotel 领域LLM识别：该请求不属于酒店业务，自己处理不了
4. book_hotel 直接流向 leave_skill
5. leave_skill：
    - dialog_state 从 ["hotel"] → []
    - 追加退出消息
6. leave_skill回到 primary_assistant
7. primary_assistant重新做意图识别，分发到 enter_update_flight
```

> ⚠️重点：**`book_hotel` 绝对不能直接跳转到 `enter_update_flight` ，必须经过 `leave_skill` 回到主 `Agent`** 。
>
> 如果跳过 `leave_skill` ：`dialog_state` 依旧停留在 `["hotel"]` ，状态标记错乱，后续 `LLM` 上下文会混淆。

#### 6.7.6 为什么不能让子 `Agent` 直接 `return` 清空 `dialog_state` ，省略 `leave_skill` 节点？

> 疑问：为什么不在每个子 `Agent` 节点 `update_flight` / `book_hotel` 的 `return` 中直接写 `"dialog_state":[]` ，还要单独抽一个 `leave_skill` 节点？

和 `enter_xxx` 独立节点理由完全对应：

##### 6.7.6.1 逻辑统一，消除重复代码

4 个子 `Agent` ：`update_flight` 、`book_hotel` 、`book_car_rental` 、`book_excursion` ，**所有退出逻辑完全一致**。

如果不抽 `leave_skill` ，4 个 `Agent` 每一个都要手写：

```
return {
    "dialog_state": [],
    "messages":[ToolMessage("退出skill")]
}
```

复制 4 份，后续修改退出逻辑，4 处代码全部要改，容易漏改产生 `bug` 。

> 现在：所有 `Agent` ，无论成功/移交，统一指向 `leave_skill` ，退出逻辑只维护一份。

##### 6.7.6.2 解耦：`LLM` 节点和状态变更节点分离

`update_flight` / `book_hotel` 是**`LLM` 业务节点**，负责业务推理；`leave_skill` 是**纯确定性状态节点**，负责状态清理。

- 如果把清空逻辑写在子 `Agent` 内部：一旦 `LLM` 节点报错、重试，会重复执行状态清理逻辑。
- 独立节点，每一次执行会生成独立 `checkpoint` 快照，可以在 `LangGraph Studio` 看到“退出 `skill` ”这个独立步骤，方便调试、时间旅行回滚。

##### 6.7.6.3 多出口统一收口

子 `Agent` 内部有多条分支路径：

- 调用 `safe_tools` 查询完成
- 敏感工具人工确认完成
- 识别业务不属于自己，`escalate` 移交

所有分支出口，全部汇聚到 `leave_skill` ，不需要每一个分支都写状态清理逻辑。

##### 6.7.6.4 为未来嵌套子图做准备

当把每一个 `skill` 封装成 `Subgraph` 子图，**`leave_skill` 就是子图的标准出口**。子图内部不需要关心上层图是谁，执行完走到 `leave_skill` ，统一交还上层主 `Agent` 。

#### 6.7.7 `leave_skill` 的强制约束（架构契约）

1. 子 `Agent` 业务节点，**禁止直接回到 `primary_assistant` ，禁止直接 `__end__`** ；所有出口必须流向 `leave_skill` 。
2. `leave_skill` 执行完成后**只能流向 `primary_assistant`** ，不能跳其他子 `Agent` 。
3. `leave_skill` 必须把 `dialog_state` 置空，代表交还主 `Agent` 。
4. 内部生成的 `ToolMessage` 属于框架控制消息，**不应该推送给终端用户，仅提供给 `LLM` 上下文和调试**。

#### 6.7.8 `enter_xxx` 和 `leave_skill` 成对契约总结

| 节点 | 作用作 |   | 对 `dialog_state` 操 | 流向 |
| --- | --- | --- | --- | --- |
| `enter_xxx` | 进入子 `Skill` ，切换上下文 |   | 设置 `dialog_state=` | 流向对应的业务 `Agent` 节点 |
|   |   |   |   |   |
|   |   |   | `[skill_name]` |   |
| `leave_skill` | 退出子 `Skill` ，交还主 `Agent` `[]` |   | 设置 `dialog_state=` | 固定流向 `primary_assistant` |

> 一句话：`enter_xxx` 负责“入场”，`leave_skill` 负责“退场”，保证子 `Agent` 不会永久霸占对话上下文，状态不会错乱。

#### 6.7.9 原型简化版本（不推荐生产）

如果做 `Demo` ，想减少节点，可以把 `leave_skill` 逻辑写在每个子 `Agent` 的 `return` 中；但是会失去统一收口、独立快照等工程收益。

```python
# Demo简化写法，生产不要用
def update_flight(state):
    # 业务逻辑
    return {
        "dialog_state":[],
        "messages":[ToolMessage("退出flight")]
    }
```

如果你需要，我可以给出完整可运行的 `leave_skill` 节点代码，结合前面的 `enter_entry_node` ，形成完整成对代码。

### 6.8 `LangGraph` 双层路由：

> 核心结论：
>
> - `route_primary_assistant` ：**意图路由（首次分发）**，基于用户最新输入做意图识别，把会话派发给对应业务助手；只在**无业务上下文状态**时执行。
> - `route_to_workflow` ：**会话状态路由（续跑分发）**，读取 `graph` 的 `state` 里的 `dialog_state` ，优先沿用正在进行中的业务流程，避免多轮上下文丢失、流程跳错。
> - `意图路由` `≠` `状态路由`：意图看用户这句话的字面含义；状态看**会话历史正在运行什么任务**。

#### 6.8.1 `route_primary_assistant` （意图路由，首次调度）

##### 6.8.1.1 职责

用户发起新请求、**没有正在进行的子业务会话**时，解析用户 `query` 的业务意图，选择要进入哪一个专业业务 `Assistant` / `workflow` 。

> 触发时机：会话初始、上一个业务流程已经正常结束，`dialog_state = None` 。

数据流：

```
PrimaryAssistant 输出意图判断
        ↓
route_primary_assistant
        ↓
路由到对应业务入口节点 enter_flight / enter_hotel / enter_refund
```

示例：

1. 用户：帮我订机票 `route_primary_assistant` 识别订票意图 → 跳转到 `enter_flight` ，同时把 `state.dialog_state = flight` 写入 `graph state` 。
2. 用户：帮我订酒店路由到 `enter_hotel` ，设置 `dialog_state = hotel` 。

##### 6.8.1.2 特点

1. 完全依赖**用户当前输入文本**做意图识别；
2. 只负责**开启一个新业务流程**；
3. 不会用于子流程内部多轮交互；
4. 输出：节点名称，如 `enter_flight` 、`enter_hotel` 。

##### 6.8.1.3 风险

如果子流程内部反复调用这个路由，会出现严重 `bug` ：

> 子流程中用户回复“下午三点以后”，这句话本身不带“机票”关键词。
>
> 如果交给 `route_primary_assistant` ，意图识别不出订票，会直接切回主助手，中断正在进行的航班预订会话。

#### 6.8.2 `route_to_workflow` （状态路由，续跑已有会话）

##### 6.8.2.1 职责

读取 `graph state` 中持久化的 `dialog_state` ，**优先复用正在进行中的业务工作流**。

> 触发时机：已经存在未完成业务，`dialog_state is not None` 。

业务样例完整流程：

```
用户：我要改航班
→ primary_assistant → route_primary_assistant → enter_flight
state.dialog_state = flight
FlightAssistant：你希望几点？
用户：下午三点以后
```

此时用户输入**没有“航班、机票”关键词**。

- ❌ 不能再交给 `route_primary_assistant` （意图识别会失效）
- ✅ 使用 `route_to_workflow` ：读取 `state.dialog_state = flight` ，直接路由回 `FlightAssistant` ，继续完成改航班的多轮交互。

数据流：

```
Graph State { dialog_state: flight }
        ↓
route_to_workflow
        ↓
直接路由 FlightAssistant 继续执行子工作流
```

##### 6.8.2.2 特点

1. **决策依据不是用户当前 `query` ，而是 `state` 中保存的会话状态标记**；
2. 用于子业务内部多轮往复对话；
3. 只要业务没有完成，`dialog_state` 不清除，就持续路由回原有业务助手；
4. 当业务执行完毕，必须手动清空 `dialog_state = None` ，释放状态，下次用户发起新请求时才会重新进入意图路由。

##### 6.8.2.3 状态流转关键点

1. 开启业务：`route_primary_assistant` 路由进入业务入口，同时写入 `dialog_state` ；
2. 业务多轮交互：每一轮都走 `route_to_workflow` ，读取状态并回到对应业务助手；
3. 业务正常结束 / 用户取消：业务节点把 `dialog_state = None` ，重置状态；
4. 重置后，下一轮用户输入重新回到 `route_primary_assistant` ，开启新一轮意图判断。

#### 6.8.3 整体 `Graph` 判断逻辑（伪代码）

```
# graph 条件边前置判断
if state.dialog_state is None:
    # 没有正在跑的业务，走意图路由，开启新流程
    return route_primary_assistant(state)
else:
    # 已有业务会话，走状态路由，继续旧流程
    return route_to_workflow(state)
```

> 这就是两层路由的分工：
>
> 1. **无状态 → 意图路由（`route_primary_assistant` ），开启业务，添加状态标记**
> 2. **有状态 → 状态路由（`route_to_workflow` ），按照标记继续运行业务，不重新识别意图**

#### 6.8.4 意图路由 vs 状态路由对比表

| 项目 | `route_primary_assistant` （意图路由） | `route_to_workflow` （状态路由） |
| --- | --- | --- |
| 决策来源 | 用户最新输入文本意图 | `Graph State` 内的 `dialog_state` 标记 |
| 触发条件 | `dialog_state = None` ，无正在进行的业务 | `dialog_state != None` ，子会话未结束 |
| 作用 | 开启新业务流程 | 继续已有的未完成多轮业务会话 |
| 风险点 | 子流程内部调用会丢失上下文 | 状态忘记清空会“粘住旧业务”，用户询问新问题时仍然运行旧流程 |
| 输出目标 | `enter_flight` / `enter_hotel` 业务入口 | `FlightAssistant` / `HotelAssistant` 业务运行节点 |

#### 6.8.5 常见 `Bug` 场景

##### 6.8.5.1 子流程反复调用意图路由

现象：订机票问到一半，用户回复时间，会话跳回主助手。

原因：多轮交互没有进入状态路由，而是反复调用 `route_primary_assistant` 。

##### 6.8.5.2 状态没有清空，会话粘连

现象：机票业务已经结束，用户开始询问酒店，系统依旧运行机票助手。

原因：航班业务完成后，没有将 `dialog_state = None` ，`route_to_workflow` 一直命中旧状态。

##### 6.8.5.3 两种路由混用混乱

`Graph` 没有做前置判断，随机调用两个路由，流程不可控。

> 修复：统一进行前置判断，根据 `dialog_state` 是否为空选择对应的路由分支。

#### 6.8.6 状态字段设计参考

```python
class AgentState(TypedDict):
    messages: list[BaseMessage]
    # 会话状态标记：None / flight / hotel / refund
    dialog_state: Optional[str]
```

- 开启订票业务：`dialog_state = "flight"`
- 业务结束：`dialog_state = None`

#### 6.8.7 补充：什么时候会切回主助手？

1. 当前业务助手检测到用户明确取消：“不订了”，清空 `dialog_state` ，回到主助手；
2. 业务流程全部执行完毕，主动重置 `dialog_state` ；
3. 超时、人工干预，强制重置状态。

> 本质设计思想：
>
> 用户的一句话开启任务，后续多轮交互属于这个任务的上下文，**不应该每一轮都重新进行全局意图识别**；使用状态标记把会话“绑定”在当前工作流，任务结束后再解绑。
>
> 这是多 `Agent` 复杂对话系统非常经典的分层路由架构。

## 7. LangGraph 工作流

### 7.1 最终 `Multi-Agent Graph`

整个工作流最终可以理解为：

```
START
  │
  ▼
fetch_user_info
  │
  ▼
route_to_workflow
  │
  ├──────── dialog_state 存在 ─────────────┐
  │                                        │
  ▼                                        ▼
Primary Assistant                     当前专业 Agent
  │
  ▼
route_primary_assistant
  │
  ├────────┬───────────┬───────────┐
  ▼        ▼           ▼           ▼
Flight    Hotel        Car        Excursion
  │        │            │           │
 enter_*  enter_*      enter_*     enter_*
  │        │            │           │
  ▼        ▼            ▼           ▼
Agent     Agent         Agent       Agent
  │
  ├─ Safe Tool
  │
  ├─ Sensitive Tool
  │       │
  │       ▼
  │    interrupt
  │
  └─ CompleteOrEscalate
           │
           ▼
       leave_skill
           │
           ▼
        Primary
```

这就是整个 `PPT` 最核心的架构。

### 7.2 一次完整用户请求如何执行

假设用户：

> 把我明天从北京飞上海的航班改到下午三点以后。

#### 7.2.0.1 进入系统

```
User
↓
LangGraph
```

#### 7.2.0.2 加载用户信息

```
fetch_user_info
```

写入：

```
State.user_info
```

#### 7.2.0.3 `Primary Assistant` 分析

识别：

```
Flight Booking
```

产生：

```
ToFlightBookingAssistant
```

#### 7.2.0.4 进入 `Flight`

```
enter_flight
```

完成：

```
ToolMessage
+
dialog_state = flight
```

#### 7.2.0.5 `Flight Assistant` 查询

需要知道有哪些可替代航班：

```
Flight Assistant
↓
search_flights
```

这是：

```
Safe Tool
```

所以：

```
不需要确认
```

直接执行。

#### 7.2.0.6 `Agent` 选择航班

得到：

```
CZxxxx 15:40
MUxxxx 17:10
...
```

结合用户要求选择候选。

#### 7.2.0.7 准备修改

`Agent` 调用：

```
update_ticket_to_new_flight
```

这是：

```
Sensitive Tool
```

#### 7.2.0.8 中断

```
interrupt_before
```

`Graph` 暂停。

向用户展示：

```
是否确认把航班修改为 CZxxxx 15:40？
```

#### 7.2.0.9 用户确认

```
YES
```

`Graph` 恢复。

#### 7.2.0.10 真正执行 `Tool`

```
update_ticket...
↓
SQL UPDATE
```

#### 7.2.0.11 `ToolMessage` 返回

例如：

```
修改成功
```

#### 7.2.0.12 `Flight Assistant` 完成

输出：

```
CompleteOrEscalate
```

#### 7.2.0.13 退出子 `Assistant`

```
leave_skill
↓
dialog_state pop
```

#### 7.2.0.14 回到 `Primary`

`Primary` 生成最终回复。

```
您的航班已经修改为……
```

### 7.3 如果用户连续提出跨领域需求

例如：

> 把航班改到下午，然后给我订机场附近的酒店，再租一辆车。

不能让一个 `Agent` 一次处理全部内容。

合理过程：

```
Primary
↓
Flight Assistant
↓
修改航班
↓
Primary
↓
Hotel Assistant
↓
预订酒店
↓
Primary
↓
Car Rental Assistant
↓
租车
↓
Primary
↓
最终汇总
```

所以 `Primary` 的定位非常像：

> `Orchestrator` / `Router` / `Supervisor` 。

## 8. 总结

```
① 准备数据库
        ↓
② 封装业务 Tool
        ↓
③ 建立单 Agent
        ↓
④ 定义 LangGraph State
        ↓
⑤ Agent + ToolNode
        ↓
⑥ 建立基础 StateGraph
        ↓
⑦ 预加载用户信息
        ↓
⑧ interrupt_before
        ↓
⑨ Human-in-the-loop
        ↓
⑩ Tool 分类
   Safe / Sensitive
        ↓
⑪ 条件确认
        ↓
⑫ 拆分专业 Agent
        ↓
⑬ Primary Assistant
        ↓
⑭ 定义 Agent Transfer Schema
        ↓
⑮ dialog_state
        ↓
⑯ create_entry_node
        ↓
⑰ 专业子工作流
        ↓
⑱ leave_skill
        ↓
⑲ route_primary_assistant
        ↓
⑳ route_to_workflow
        ↓
㉑ 完整 Multi-Agent Graph
        ↓
㉒ Web UI
        ↓
㉓ LangGraph Server
        ↓
㉔ REST API
        ↓
㉕ vLLM 本地模型
```

## 9. 多智能体方案

> 架构：**`Supervisor` （监督者）+ 多个业务子 `Agent` + `Command` 交接 + `Human`**-`in`-`the`-**`loop` 人机协同**
>
> 核心组件：`langgraph-supervisor` 、`Command` 、`graph=Command.PARENT` 跨图交接、`interrupt()` 人机中断、状态共享

### 9.1 核心概念

#### 9.1.1 `Supervisor` 监督者架构

- **`Supervisor` （监督 `Agent` ）**：中央调度，接收用户总任务，分析需求，**委派任务给各个专业子 `Agent`** ；子 `Agent` 完成后回收结果，汇总、判断是否继续分发任务，最终输出最终答案。
- **子 `Agent` （专业化智能体）**：只负责单一领域任务，例如：代码 `Agent` 、文档 `Agent` 、搜索 `Agent` ，不直接互相通信；**所有流转经过监督者，或通过 `Command` 做交接跳转**。
- **交接（`hand`**-**`off` ）**：`Agent` 之间控制权转移，通过 `langgraph.types.Command` 实现。
  - `goto` ：跳转目标节点名称
  - `update` ：修改共享 `state` 状态
  - `graph=Command.PARENT` ：跳转到**父级图中的代理节点**，子图内部不处理，由上层 `supervisor` 图调度（最常用）

> ⚠️重点：`Command.PARENT` 用于子 `Agent` 工具内部，告诉 `LangGraph` ：目标节点不在当前子图，去外层父图寻找节点。

#### 9.1.2 `Command` 交接关键点

1. 交接一般封装为 `@tool` 工具，子 `Agent` 调用该工具实现控制权移交；
2. 返回 `Command` 对象，**不要返回普通字符串**；
3. `graph=Command.PARENT` ：跨子图跳转，`supervisor` 多智能体必备；
4. `update` 可以携带业务数据，写入全局 `state` ，目标 `Agent` 直接读取。

#### 9.1.3 人机协同 `Human`-`in`-`the`-`loop`

- `interrupt([key])` ：暂停 `graph` 执行，把控制权交给人类；
- 人类输入回复后，通过 `resume()` 恢复执行；
- `Supervisor` 可以在特定条件下触发人工介入，例如风险任务、确认决策。

#### 9.1.4 `langgraph`-`supervisor` 库

`langgraph-supervisor` 提供开箱即用的 `supervisor` 实现，不用手写路由逻辑：

- `create_supervisor` ：快速生成监督者节点；
- 输入子 `Agent` 列表，自动生成调度 `prompt` 、路由逻辑；
- 底层也是基于 `Command` 做 `agent` 之间的任务分发。

### 9.2 完整可运行案例

#### 9.2.1 环境依赖

```bash
pip install langgraph langgraph-supervisor langchain-openai python-dotenv
```

```python
import os
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langchain_core.tools import tool
from langgraph.types import Command, interrupt
from langgraph_supervisor import create_supervisor
from langgraph.agents import create_agent
from langgraph.graph import StateGraph
from typing import Annotated
from langgraph.graph.message import add_messages
load_dotenv()
llm = ChatOpenAI(model="gpt-4o", api_key=os.getenv("OPENAI_API_KEY"))
```

#### 9.2.2 定义两个业务子 `Agent` + 交接工具

> 子 `Agent A` ：文档处理 `Agent` ；子 `Agent B` ：代码编写 `Agent`
>
> 各自提供交接工具，互相移交控制权，`graph=Command.PARENT` 交给父 `supervisor` 调度

```python
# ---------------- 子Agent1：文档Agent ----------------
@tool
def transfer_to_code_agent():
    """任务完成，交接给代码编写Agent处理编码工作"""
    return Command(
        goto="code_agent",
        update={"note": "文档部分已完成，请处理代码逻辑"},
        graph=Command.PARENT
    )
doc_agent = create_agent(
    llm,
    tools=[transfer_to_code_agent],
    prompt="你是文档专家，负责写需求文档、接口说明。完成文档后，如果需要编码，调用
transfer_to_code_agent交接给代码agent。"
)
# ---------------- 子Agent2：代码Agent ----------------
@tool
def transfer_to_doc_agent():
    """代码完成，交接回文档Agent更新文档"""
    return Command(
        goto="doc_agent",
        update={"note": "代码已编写完成，请更新配套文档"},
        graph=Command.PARENT
    )
@tool
def ask_human_for_confirm():
    """高风险操作，请求人类确认，触发人机协同中断"""
    # 触发中断，暂停图执行，等待人类输入
    human_input = interrupt({"reason": "需要人工确认是否执行高危代码逻辑"})
    return Command(
        goto="supervisor",
        update={"human_confirm": human_input},
        graph=Command.PARENT
    )
code_agent = create_agent(
    llm,
    tools=[transfer_to_doc_agent, ask_human_for_confirm],
    prompt="你是代码专家，编写Python代码。如果涉及高危操作，调用ask_human_for_confirm请求人工确认；需要更新文档调用transfer_to_doc_agent。"
)
```

#### 9.2.3 创建 `Supervisor` 监督者，组装多 `Agent` 协同图

```
# 创建supervisor，传入子agent列表
workflow = create_supervisor(
    agents=[doc_agent, code_agent],
    model=llm,
    prompt="""
你是总调度监督者。接收用户任务，分配给文档agent或者代码agent。
子agent完成任务或发生交接后，你接收结果，判断：
1. 是否需要继续派给其他agent；
2. 是否任务全部结束，直接返回最终结果；
3. 如果state存在human_confirm，优先读取人类确认信息再继续调度。
""",
)
graph = workflow.compile()
```

#### 9.2.4 运行示例：多 `Agent` 协同 + 人机中断

```python
def run_example():
    inputs = {
        "messages": [
            {"role":"user", "content":"帮我写一个milvus简单demo，先写需求文档，再写实现代码，高危逻辑需要人工确认。"}
        ]
    }
    for event in graph.stream(inputs, stream_mode="values"):
        print("="*60)
        print(event)
if __name__ == "__main__":
    run_example()
```

> 执行流程：
>
> 1. `Supervisor` 收到用户需求 → 委派给 `doc_agent` 写文档；
> 2. `doc_agent` 完成，调用 `transfer_to_code_agent` ，`Command(goto="code_agent",PARENT)` 跳转到代码 `Agent` ；
> 3. `code_agent` 编写代码，遇到高危逻辑，调用 `ask_human_for_confirm` 触发 `interrupt()` ，**图暂停，等待人类输入确认**；
> 4. 人类输入确认信息后，`resume()` 恢复，交回 `supervisor` ；
> 5. 代码完成后，可再次交接回 `doc_agent` 更新文档；
> 6. `supervisor` 判断全部任务完成，输出最终结果。

### 9.3 核心细节拆解

#### 9.3.1 `Command` 的三个参数

```
Command(
    goto="节点名称",          # 跳转目标节点
    update={"key": value},   # 更新全局state，跨agent传参
    graph=Command.PARENT     # ⭐非常关键：跳转到父图，supervisor多智能体必备
)
```

- 如果不写 `graph=Command.PARENT` ，只会在**当前子 `Agent` 内部图**寻找节点，找不到就报错。
- `update` 写入的字段所有子 `Agent` 、`supervisor` 都能读取，实现多 `agent` 之间的数据传递。

#### 9.3.2 两种交接模式对比

| 模式 | 实现方式 | 适用场景 |
| --- | --- | --- |
| `Supervisor` 中转 | 子 `Agent` 返回结果给 `supervisor` ，`supervisor` 再选择下一个 `agent` | 任务复杂，需要中央总控，适合业务系统 |
| 直接 `Hand-off`（`Command` ） | 子 `Agent` 工具返回 `Command(goto=xxx,PARENT)` 直接跳转 | 固定流转：`A` 做完固定交给 `B` ，减少 `supervisor` 重复思考 |

> 工程最佳实践：**混合使用**。大部分任务交给 `supervisor` 动态调度；固定流转使用 `Command` 直接交接，减少 `LLM` 思考开销。

#### 9.3.3 人机协同 `interrupt` 原理

```
human_input = interrupt({"reason":"说明为什么暂停，展示给用户看"})
```

- `interrupt()` 会冻结整个 `graph` ，保存 `checkpoint` ，不会继续执行；
- 外部调用 `graph.resume(人类输入内容)` 之后，函数返回人类输入，继续向下执行；
- 可以放在工具内部，也可以直接写在节点逻辑中。

#### 9.3.4 `checkpoint` 持久化

> 多 `agent` + 人机协同强烈建议开启 `checkpointer` ，保存每一步状态，支持中断恢复、回滚。

```python
from langgraph.checkpoint.memory import MemorySaver
memory = MemorySaver()
graph = workflow.compile(checkpointer=memory)
# 调用时传入thread_id，同一个会话状态持久化
config = {"configurable":{"thread_id":"demo-001"}}
graph.stream(inputs, config=config)
```

### 9.4 手写原生 `StateGraph` 版本（不使用 `langgraph`-`supervisor` 库）

> 理解底层原理，不依赖封装库，手动实现 `supervisor` + 多 `agent` + `command` 交接

```python
from langgraph.graph import StateGraph
from langgraph.graph.message import add_messages
from typing import TypedDict, Annotated
class State(TypedDict):
    messages: Annotated[list, add_messages]
    note: str
    human_confirm: str
builder = StateGraph(State)
# 注册节点：supervisor、doc_agent、code_agent
# 每个子agent节点内部可以返回Command实现跳转
# 底层逻辑和create_supervisor封装出来的逻辑完全一致
```

### 9.5 常见踩坑

1. ❌忘记写 `graph=Command.PARENT` ，报找不到节点：子图内部找不到目标节点，必须指定父图。
2. ❌直接 `return` 普通 `dict` 而不是 `Command` 对象：不会触发跳转，只是更新 `state` 。
3. ❌ `interrupt` 写在普通节点而不是工具：也可以，但一般放在 `tool` ，`agent` 可以自主决定何时需要人工介入。
4. ⚠️交接工具描述词要写清晰，否则 `LLM` 不会主动调用 `transfer` 工具。
5. ⚠️多 `agent` 一定要开启 `checkpointer` ，否则中断之后状态丢失。

### 9.6 架构总结

1. `Supervisor` ：总调度，负责任务拆解、分配、结果汇总；
2. **子 `Agent`** ：领域专用，通过 `Command` 工具做 `hand-off` 交接；
3. `Command.PARENT` ：实现跨子图跳转的核心；
4. `interrupt` ：实现人机协同，在任意 `agent` 节点中暂停，等待人类输入；
5. `checkpointer` ：保存会话状态，支持中断恢复、重试。

## 10. 源码

### 10.1 fetch_user_info_node.py

```python
from langchain_core.messages import AIMessage
from langchain_core.runnables import RunnableConfig
from langgraph.graph import MessagesState
from tools.flights_tools import fetch_user_flight_information
def format_flight_info(flight_data: list[dict]) -> str:
    """将航班数据格式化为中文字符串"""
    flight = flight_data[0]  # 假设返回的是单条航班信息
    return (
        f"已查询到您的航班信息：\n"
        f"- 机票号：{flight['ticket_no']}\n"
        f"- 预订编号：{flight['book_ref']}\n"
        f"- 航班号：{flight['flight_no']}（{flight['flight_id']}）\n"
        f"- 出发机场：{flight['departure_airport']}\n"
        f"- 到达机场：{flight['arrival_airport']}\n"
        f"- 计划起飞时间：{flight['scheduled_departure']}\n"
        f"- 计划到达时间：{flight['scheduled_arrival']}\n"
        f"- 座位号：{flight['seat_no']}\n"
        f"- 舱位条件：{flight['fare_conditions']}"
    )
def get_user_info(state: MessagesState, config: RunnableConfig):
    """
    获取用户的航班信息并更新状态字典。
    参数:
        state (State): 当前状态字典。
    返回:
        dict: 包含用户信息的新状态字典。
    """
    # return {"user_info": fetch_user_flight_information.invoke({})}
    if 'messages' in state:
        for message in state['messages']:
            # 如果已经查了航班信息，则直接返回
            if isinstance(message, AIMessage) and message.id == 'user_info_success':
                return
    flight_data = fetch_user_flight_information(config)
    if flight_data:
        flight_message = AIMessage(
            content=format_flight_info(flight_data),  # 中文格式化字符串
            additional_kwargs={},  # 按需留空
            id='user_info_success',  # 随机生成一个唯一的 ID
        )
    else:
        flight_message = AIMessage(
            content="未找到您的航班信息。请检查输入的旅客信息是否正确。",
            additional_kwargs={},
            id='user_info_fail',
        )
    # 返回更新部分，MessagesState 会自动处理消息追加
    return {
        "messages": [flight_message],  # 新增 AIMessage
    }
```

### 10.2 graph.py

```python
import uuid
from langgraph.constants import END, START
from langgraph.graph import MessagesState, StateGraph
from langgraph.types import Command
from graph_chat.all_agent import supervisor_agent, research_agent,
flight_booking_agent, hotel_booking_agent, \
    car_rental_booking_agent, excursion_booking_agent, memory
from graph_chat.draw_png import draw_graph
from graph_chat.fetch_user_info_node import get_user_info
from graph_chat.my_print import pretty_print_messages
from tools.init_db import update_dates
graph = (
    StateGraph(MessagesState)
    .add_node('fetch_user_info', get_user_info)
    # 添加一个主管agent节点
    .add_node(supervisor_agent, destinations=("research_agent",
'flight_booking_agent', 'hotel_booking_agent', 'car_rental_booking_agent',
'excursion_booking_agent' , END))
    .add_node(research_agent, destinations=(END,))
    .add_node(flight_booking_agent, destinations=(END,))
    .add_node(hotel_booking_agent, destinations=(END,))
    .add_node(car_rental_booking_agent, destinations=(END,))
    .add_node(excursion_booking_agent, destinations=(END,))
    .add_edge(START, 'fetch_user_info')
    .add_edge('fetch_user_info', 'supervisor')
    .compile(checkpointer=memory)
)
# draw_graph(graph, 'graph_supervisor.png')
session_id = str(uuid.uuid4())
# update_dates()  # 每次测试的时候：保证数据库是全新的，保证，时间也是最近的时间
# 配置参数，包含乘客ID和线程ID
config = {
    "configurable": {
        # passenger_id用于我们的航班工具，以获取用户的航班信息
        "passenger_id": "3442 587242",
        # 检查点由session_id访问
        "thread_id": session_id,
    }
}
def execute_graph(user_input: str) -> str:
    """ 执行工作流的函数"""
    result = ''  # AI助手的最后一条消息
    current_state = graph.get_state(config)
    if current_state.next:  # 出现了工作流的中断
        human_command = Command(resume={'answer': user_input})
        for chunk in graph.stream(human_command, config, stream_mode='values'):
            pretty_print_messages(chunk, last_message=True)
        return result
    else:
        for chunk in graph.stream({'messages': ('user', user_input)}, config):
            pretty_print_messages(chunk, last_message=True)
    current_state = graph.get_state(config)
    if current_state.next:  # 出现了工作流的中断
        result = current_state.interrupts[0].value
    return result
# 执行工作流
while True:
    user_input = input('用户：')
    res = execute_graph(user_input)
    if res:
        print('AI: ', res)
```

### 10.3 all_agent.py

```python
from typing import Annotated
from langchain_core.tools import tool, InjectedToolCallId
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import MessagesState
from langgraph.prebuilt import create_react_agent, InjectedState
from langgraph.types import Command
from graph_chat.my_llm import llm
from tools.car_tools import search_car_rentals, book_car_rental, update_car_rental, cancel_car_rental
from tools.flights_tools import search_flights, update_ticket_to_new_flight,
cancel_ticket
from tools.hotels_tools import search_hotels, book_hotel, update_hotel, cancel_hotel
from tools.retriever_vector import lookup_policy
from tools.search_tool import MySearchTool
from tools.trip_tools import search_trip_recommendations, book_excursion,
update_excursion, cancel_excursion
# 这是整个状态图的完整内存
memory = InMemorySaver()
# 网络搜索的 子智能体
research_agent = create_react_agent(
    model=llm,
    tools=[MySearchTool()],
    prompt=(
        "你是一个网络搜索的智能体(Agent)。\n\n"
        "指令：\n"
        "- 仅网络数据获取、网络查询、数据查询相关的任务\n"
        "- 回复时仅包含工作结果，不要包含任何其他文字"
    ),
    checkpointer=memory,
    name="research_agent",
)
# 定义安全工具（只读操作）和敏感工具（涉及更改的操作）
update_flight_safe_tools = [search_flights, lookup_policy]
update_flight_sensitive_tools = [update_ticket_to_new_flight, cancel_ticket]
# 合并所有工具
update_flight_tools = update_flight_safe_tools + update_flight_sensitive_tools
# 航班预订的 子智能体
flight_booking_agent = create_react_agent(
    model=llm,
    tools=update_flight_tools,
    prompt=(
        "您是专门处理航班查询，改签政策查询，改签和预定的智能体(Agent)。\n\n"
        "指令：\n"
        "- 在搜索航班时，请坚持不懈。如果第一次搜索没有结果，请扩大查询范围。\n"
        "- 如果您的工具都不适用或客户改变主意，直接回复，并给出理由。\n"
        "- 回复时仅包含工作结果，不要包含任何其他文字"
    ),
    checkpointer=memory,
    name="flight_booking_agent",
)
# 定义安全工具（只读操作）和敏感工具（涉及更改的操作）
book_hotel_safe_tools = [search_hotels]
book_hotel_sensitive_tools = [book_hotel, update_hotel, cancel_hotel]
# 合并所有工具
book_hotel_tools = book_hotel_safe_tools + book_hotel_sensitive_tools
# 酒店处理的 子智能体
hotel_booking_agent = create_react_agent(
    model=llm,
    tools=book_hotel_tools,
    prompt=(
        "您是专门处理酒店查询，酒店预定，酒店订单修改的智能体(Agent)。\n\n"
        "指令：\n"
        "- 在搜索时，请坚持不懈。如果第一次搜索没有结果，请扩大查询范围。\n"
        "- 根据用户的偏好搜索可用酒店，并与客户确认预订详情。\n"
        "- 如果您的工具都不适用或客户改变主意，直接回复，并给出理由。\n"
        "- 回复时仅包含工作结果，不要包含任何其他文字"
    ),
    checkpointer=memory,
    name="hotel_booking_agent",
)
# 定义安全工具（只读操作）和敏感工具（涉及更改的操作）
book_car_rental_safe_tools = [search_car_rentals]
book_car_rental_sensitive_tools = [
    book_car_rental,
    update_car_rental,
    cancel_car_rental,
]
# 合并所有工具
book_car_rental_tools = book_car_rental_safe_tools + book_car_rental_sensitive_tools
# 汽车租赁处理的 子智能体
car_rental_booking_agent = create_react_agent(
    model=llm,
    tools=book_car_rental_tools,
    prompt=(
        "您是专门处理汽车租赁查询，汽车租赁预定，汽车租赁订单修改的智能体(Agent)。\n\n"
        "指令：\n"
        "- 在搜索时，请坚持不懈。如果第一次搜索没有结果，请扩大查询范围。\n"
        "- 根据用户的偏好搜索可用租车，并与客户确认预订详情。\n"
        "- 如果您的工具都不适用或客户改变主意，直接回复，并给出理由。\n"
        "- 回复时仅包含工作结果，不要包含任何其他文字"
    ),
    name="car_rental_booking_agent",
)
# 定义安全工具（只读操作）和敏感工具（涉及更改的操作）
book_excursion_safe_tools = [search_trip_recommendations]
book_excursion_sensitive_tools = [book_excursion, update_excursion, cancel_excursion]
# 合并所有工具
book_excursion_tools = book_excursion_safe_tools + book_excursion_sensitive_tools
# 旅行推荐处理的 子智能体
excursion_booking_agent = create_react_agent(
    model=llm,
    tools=book_excursion_tools,
    prompt=(
        "您是专门处理旅行推荐查询，旅行产品预定，旅行订单修改的智能体(Agent)。\n\n"
        "指令：\n"
        "- 在搜索时，请坚持不懈。如果第一次搜索没有结果，请扩大查询范围。\n"
        "- 根据用户的偏好搜索可行的旅行推荐，并与客户确认预订详情。\n"
        "- 如果您的工具都不适用或客户改变主意，直接回复，并给出理由。\n"
        "- 回复时仅包含工作结果，不要包含任何其他文字"
    ),
    name="excursion_booking_agent",
)
def create_handoff_tool(*, agent_name: str, description: str | None = None):
    """
    创建一个用于将当前会话转接到指定代理的工具函数。
    该函数返回一个装饰器包装的工具函数，当调用时会生成一个工具消息并返回转接命令，
    指示流程控制器将控制权转移给指定的代理。
    参数:
        agent_name (str): 目标代理的名称，用于标识要转接的代理
        description (str | None): 工具的描述信息，如果未提供则使用默认描述
    返回:
        handoff_tool: 一个装饰器包装的工具函数，用于执行转接操作
    """
    name = f"transfer_to_{agent_name}"
    description = description or f"Ask {agent_name} for help."
    """
        两个参数都不是 LLM 传入的，而是 LangGraph 运行时自动注入的，核心是 Annotated 注解 + 注入标记：
        当前会话的完整状态，核心是 messages 对话历史列表。
        InjectedState 标记告诉框架：这个参数从图状态中注入，不需要 LLM 提供。
        MessagesState 是 LangGraph 内置的基础状态类型，默认包含消息历史。
        本次工具调用的唯一 ID，是 OpenAI 函数调用协议的标准字段。
        InjectedToolCallId 标记由框架自动注入，用于将工具返回结果和原调用一一对应，必须原样回传。
    """
    @tool(name, description=description)
    def handoff_tool(
            state: Annotated[MessagesState, InjectedState],
            tool_call_id: Annotated[str, InjectedToolCallId],
    ) -> Command:
        """
        执行实际的转接操作。
        创建一个工具消息表明转接成功，并返回一个命令对象指示流程控制器
        将控制权转移给指定代理，同时更新会话状态。
        参数:
            state (MessagesState): 当前会话状态，包含消息历史等信息
            tool_call_id (str): 工具调用的唯一标识符
        返回:
            Command: 包含转接指令和状态更新的命令对象
        """
        # 构造工具消息，记录转接操作的成功执行
        """
            生成一条符合 LangChain 消息协议的工具消息，作用是：
            记录「转接已执行」的事件，写入对话历史；
            携带 tool_call_id，让 LLM 能匹配到对应的工具调用；
            新的 Agent 接手后，能从历史中看到「之前已经转交给我了」
        """
        tool_message = {
            "role": "tool",
            "content": f"Successfully transferred to {agent_name}",
            "name": name,
            "tool_call_id": tool_call_id,
        }
        # 返回转接命令，指定目标代理和更新后的状态
        """
            Command 是 LangGraph 中控制流程跳转的核心对象，用来显式告诉流程控制器下一步该去哪。三个参数分别解析：
            goto=agent_name
            流程跳转目标：指定下一步要执行的 Agent 节点名称，框架收到后会将控制权移交给该 Agent。
            update={**state, "messages": ...}
            状态更新：以不可变方式更新会话状态，把新生成的工具消息追加到消息历史末尾。
            为什么用不可变方式？LangGraph 推荐状态不可变，便于回溯、调试和持久化。
            graph=Command.PARENT
            跳转作用域：表示 goto 的目标节点在父图中，而非当前子图。
            典型场景：分层多 Agent 架构（顶层总控图 + 多个子 Agent 子图），子 Agent 内部的转接工具需要跳转到父图的其他子 Agent，
            就必须指定 PARENT；如果是当前图内跳转则不需要。
        """
        return Command(
            goto=agent_name,
            update={**state, "messages": state["messages"] + [tool_message]},
            graph=Command.PARENT,
        )
    return handoff_tool
    """
        1. 语法本质：Python 字典解包
            **state 是 Python 的字典解包语法，作用是把 state 字典中所有键值对展开到新字典中。
            {**state, "messages": 新值} 的完整含义是：
            先完整复制 state 里的全部字段（比如 thread_id、user_id、业务上下文等）；
            再用后面的 "messages": ... 覆盖掉原来的 messages 字段；
            最终生成一个全新的字典（不修改原 state 对象，符合 LangGraph 推荐的状态不可变原则）。
        2. 核心目的：稳妥保留全量状态
            会话状态 state 通常远不止 messages 一个字段，还可能包含：
            会话元数据：thread_id、user_id、session_id
            业务上下文：用户画像、任务 ID、附件列表、权限信息
            控制变量：重试次数、步骤计数、临时缓存等
            如果直接写 update={"messages": state["messages"] + [tool_message]}，在全量替换模式下会直接丢失所有其他字段；即使在框架默认的合并模式下，显式解包也属于「防御式编程」—— 不依赖框架隐式的合并规则，无论 reducer 如何配置，都能保证状态完整、结果可预期。
        3. 什么情况不需要加 **state？
            LangGraph 默认是合并式更新：节点返回的字典只会更新指定字段，其余字段自动保留。当你明确使用合并语义、且只修改少数字段时，完全不需要解包整个 state。
    """
    """
        当 LLM 决定调用转接工具时，整个流程如下：
        注册工具：开发者调用 create_handoff_tool("support_agent")，生成
transfer_to_support_agent 工具，注册给当前 Agent。
        触发调用：对话中 LLM 判断需要转接，发起对 transfer_to_support_agent 的工具调用。
        框架注入：LangGraph 运行时自动注入当前 state 和本次 tool_call_id，执行工具函数。
        状态更新：函数生成转接成功的工具消息，追加到对话历史。
        流程跳转：函数返回 Command，流程控制器收到后跳转到目标 Agent 节点。
        接续处理：目标 Agent 拿到包含完整历史的新状态，继续处理用户请求。
    """
# Handoffs
assign_to_research_agent = create_handoff_tool(
    agent_name="research_agent",
    description="将任务分配给：research_agent智能体。",
)
assign_to_flight_booking_agent = create_handoff_tool(
    agent_name="flight_booking_agent",
    description="将任务分配给：flight_booking_agent智能体。",
)
assign_to_hotel_booking_agent = create_handoff_tool(
    agent_name="hotel_booking_agent",
    description="将任务分配给：hotel_booking_agent智能体。",
)
assign_to_car_rental_booking_agent = create_handoff_tool(
    agent_name="car_rental_booking_agent",
    description="将任务分配给：car_rental_booking_agent智能体。",
)
assign_to_excursion_booking_agent = create_handoff_tool(
    agent_name="excursion_booking_agent",
    description="将任务分配给：excursion_booking_agent智能体。",
)
# 主管 智能体
supervisor_agent = create_react_agent(
    model=llm,
    tools=[assign_to_research_agent, assign_to_flight_booking_agent,
assign_to_hotel_booking_agent, assign_to_car_rental_booking_agent,
assign_to_excursion_booking_agent],
    prompt=(
        "你是一个监督者或者管理者，管理五个智能体：\n"
        "- 网络搜索智能体：分配与网络搜索、数据查询相关的任务\n"
        "- 航班预订能体：分配与航班查询，预定，改签等相关的任务\n"
        "- 酒店预订智能体：分配与酒店查询，预定，修改订单等相关的任务\n"
        "- 汽车租赁预定智能体：分配与汽车租赁查询，预定，修改订单等相关的任务\n"
        "- 旅行产品预定智能体：分配与旅行推荐查询，预定，修改订单等相关的任务\n"
        "处理规则：\n"
        "1. 如果问题属于以下类别，直接回答：\n"
        "   - 可以根据上下文记录直接回答的内容（如'你的航班信息，起飞时间等'）。\n"
        "   - 不需要工具的一般咨询（如'你好'）。\n"
        "   - 确认类问题（如'你收到我的请求了吗'）。\n"
        "2. 其他情况按类型分配给对应智能体。\n"
        "3. 一次只分配一个任务给一个智能体。\n"
        "4. 不要自己执行需要工具的任务。\n"
    ),
    # checkpointer=memory,
    name="supervisor",
)
```

## 11. 父子图

### 11.1 先用人话讲清父图、子图、目标节点

#### 11.1.1 类比：公司组织架构

| LangGraph 概念 | 公司类比 | 说明 |
| --- | --- | --- |
| **父图（Parent Graph）** | 公司总部大楼 | 顶层调度器，里面摆着各个部门的“工位”，负责跨部门流转。 |

| LangGraph 概念 | 公司类比 | 说明 |
| --- | --- | --- |
| **子图（Child Graph）** | 某个部门的内部办公室 | 本身是一套完整的工作流程，作为一个“大节点”嵌在父图里。 |
| **节点（Node）** | 工位/工序 | 图里的最小执行单元，子图在父图里也只是一个节点。 |
| **目标节点** | 你要去的工位 | `goto=` 后面写的名字，就是你下一步要跳到的节点。 |

#### 11.1.2 核心规则

- 子图内部的 `goto` ，**默认只在当前子图里找目标节点**；
- 如果目标节点在**父图**里（比如要跳到另一个部门），就必须加 `graph=Command.PARENT` ，告诉框架：“去上一层找”。

### 11.2 完整可运行代码案例

我们做一个**客服→技术支持**的转接系统：

- 父图：总控台，有「客服Agent」和「技术Agent」两个子图节点；
- 客服子图：内部有自己的处理逻辑，判断是技术问题就发起转接；
- 技术子图：接收转接过来的问题，处理技术问题。

#### 11.2.1 导入依赖 + 定义状态

```python
from typing import Annotated
from langgraph.graph import StateGraph, Command, MessagesState, END
from langgraph.prebuilt import ToolNode
from langgraph.managed import InjectedState, InjectedToolCallId
from langchain_core.tools import tool
from langchain_core.messages import AIMessage
# 共享状态：使用 LangGraph 内置的消息状态
class State(MessagesState):
    pass
```

#### 11.2.2 复用你之前的转接工具工厂

```python
def create_handoff_tool(*, agent_name: str, description: str | None = None):
    name = f"transfer_to_{agent_name}"
    description = description or f"Ask {agent_name} for help."
    @tool(name, description=description)
    def handoff_tool(
            state: Annotated[State, InjectedState],
            tool_call_id: Annotated[str, InjectedToolCallId],
    ) -> Command:
        tool_message = {
            "role": "tool",
            "content": f"Successfully transferred to {agent_name}",
            "name": name,
            "tool_call_id": tool_call_id,
        }
        # 关键：目标 agent 在父图中，所以必须加 graph=Command.PARENT
        return Command(
            goto=agent_name,
            update={**state, "messages": state["messages"] + [tool_message]},
            graph=Command.PARENT,
        )
    return handoff_tool
```

#### 11.2.3 构建「客服Agent 子图」（子图1）

这是一个**完整的小工作流**：接收问题 → 判断是否转接 → 回复/转接。

```python
# 创建转接工具：从客服转去技术支持
transfer_to_tech = create_handoff_tool(agent_name="technical_agent")
# 客服的核心处理逻辑
def customer_service_node(state: State):
    user_msg = state["messages"][-1].content
    # 模拟判断：只要包含"技术"、"bug"、"代码"就转技术
    if any(keyword in user_msg for keyword in ["技术", "bug", "代码"]):
        # 跳转到子图内部的工具节点，执行转接
        return Command(goto="transfer_tool")
    # 普通问题直接回复
    return {"messages": [AIMessage(content="您好，这里是客服，请问有什么可以帮您？")]}
# 构建客服子图
customer_graph = StateGraph(State)
customer_graph.add_node("chat", customer_service_node)
customer_graph.add_node("transfer_tool", ToolNode([transfer_to_tech]))
# 子图内部的边
customer_graph.set_entry_point("chat")
customer_graph.add_conditional_edges(
    "chat",
    lambda x: "transfer_tool" if isinstance(x, Command) else END,
)
customer_graph.add_edge("transfer_tool", END)
# 编译子图，成为一个可执行的单元
customer_agent = customer_graph.compile()
```

#### 11.2.4 构建「技术Agent 子图」（子图2）

另一个独立的子图，专门处理技术问题。

```python
def technical_node(state: State):
    return {"messages": [AIMessage(content="您好，技术支持为您服务，正在排查问题...")]}
technical_graph = StateGraph(State)
technical_graph.add_node("process", technical_node)
technical_graph.set_entry_point("process")
technical_graph.add_edge("process", END)
technical_agent = technical_graph.compile()
```

#### 11.2.5 构建「总控父图」（最关键的一层）

把上面两个子图作为**节点**，加入父图，这就是「图嵌套」。

```
parent_builder = StateGraph(State)
# 把子图作为节点加入父图！
# 在父图视角下，customer_agent 和 technical_agent 都只是普通节点
parent_builder.add_node("customer_agent", customer_agent)
parent_builder.add_node("technical_agent", technical_agent)
# 父图入口：用户进来先进入客服
parent_builder.set_entry_point("customer_agent")
# 父图的边：技术Agent 处理完就结束整个流程
parent_builder.add_edge("technical_agent", END)
# 编译父图，得到最终可运行的应用
app = parent_builder.compile()
```

#### 11.2.6 运行测试

```
# 测试1：普通问题，不转接
result = app.invoke({"messages": [{"role": "user", "content": "你好，查一下订单"}]})
print("=== 普通问题结果 ===")
for msg in result["messages"]:
    print(f"{msg['role']}: {msg['content']}")
# 测试2：技术问题，触发转接
result = app.invoke({"messages": [{"role": "user", "content": "我的代码有bug，帮我看
看"}]})
print("\n=== 技术问题转接结果 ===")
for msg in result["messages"]:
    print(f"{msg['role']}: {msg['content']}")
```

### 11.3 关键位置详解

#### 11.3.1 为什么必须加 `graph=Command.PARENT`

我们看转接工具里的核心代码：

```
return Command(
    goto="technical_agent",  # 目标节点名
    ...
    graph=Command.PARENT,   # 告诉框架：去父图里找这个节点
)
```

##### 11.3.1.1 执行路径拆解

1. 代码运行到**客服子图内部**的 `transfer_tool` 节点；
2. 执行转接工具，返回 `Command(goto="technical_agent")` ；
3. **如果不加 `graph=PARENT`** ：框架只会在「客服子图」里找叫 `technical_agent` 的节点 → 找不到 → 直接报错 `Node 'technical_agent' not found in graph` ；
4. **加上 `graph=PARENT`** ：框架会跳出当前子图，去「上层父图」里查找 → 找到父图里的 `technical_agent` 节点 → 成功完成跨部门跳转。

#### 11.3.2 什么情况不用加？

如果跳转目标和当前节点在**同一个图里**，就完全不需要加。

比如在客服子图内部，从 `chat` 节点跳到 `transfer_tool` 节点：

```
# 同一个子图内的跳转，直接写 goto 即可
return Command(goto="transfer_tool")
```

两个节点都在客服子图的作用域内，默认就能找到，不需要指定层级。

### 11.4 可视化理解层级

```
父图（Parent Graph）作用域
├─ 节点：customer_agent（客服子图）
│   └─ 子图内部作用域：chat 节点、transfer_tool 节点
└─ 节点：technical_agent（技术子图）
    └─ 子图内部作用域：process 节点
```

- 从 `chat` → `transfer_tool` ：同个子图内部跳转，不用加 `PARENT` ；
- 从 `transfer_tool` → `technical_agent` ：跨子图跳转，目标在父图作用域，必须加 `graph=Command.PARENT` 。

### 11.5 对应补充：`**state` 的场景说明

在上面这个极简案例里，`state` 只有 `messages` 一个字段，所以加不加 `**state` 效果完全一样。

但如果你的状态扩展了业务字段，比如：

```python
class State(MessagesState):
    user_id: str    # 用户ID
    order_id: str   # 订单号
    priority: int   # 优先级
```

这时如果只写 `update={"messages": ...}` ，在 `Command` 的全量更新模式下会丢失 `user_id` 、`order_id` 等所有其他字段。

而 `{**state, "messages": ...}` 的写法会先把所有字段完整复制过来，再覆盖 `messages` 字段，永远不会丢数据，属于工业级代码的稳妥写法。

## 12. 并行父子图

```python
import asyncio
import operator
import time
from time import sleep
from typing import TypedDict, Annotated, Literal
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import MemorySaver
from langgraph.types import interrupt, Send, Command
from langgraph.errors import GraphInterrupt
from pydantic import BaseModel
from sqlalchemy.util import strip_outer_parens
from env_utils import LLM
llm = LLM
# ====================== 1. 定义状态（和范例一样，operator.add合并列表）
======================
class ParentState(TypedDict):
    user_query: str
    product_id: str
    sub_tasks: list[dict]
    sub_results: Annotated[list, operator.add]
    plan_reason: str
    current_task: dict | None
    final_answer: str
# 子图内部状态
class ChildAgentState(TypedDict):
    product_id: str
    task_type: str
    result: str | None
    error: str | None
# ====================== 2. 构建3个子图（库存 / 价格【带HITL】 / 物流）
======================
async def inventory_agent(state: ChildAgentState):
    await asyncio.sleep(10)
    resp = await llm.ainvoke(f"查询商品{state['product_id']}库存，返回库存数量，是否可下单，默认100件，可下单")
    return {"result": resp.content, "error": None}
def build_inventory_subgraph():
    builder = StateGraph(ChildAgentState)
    builder.add_node("query_inventory", inventory_agent)
    builder.add_edge(START, "query_inventory")
    builder.add_edge("query_inventory", END)
    return builder.compile()
async def price_agent(state: ChildAgentState):
    resp = await llm.ainvoke(f"查询商品{state['product_id']}当前售价，只返回数字价格，默认90")
    price_text = resp.content
    try:
        price_val = float(price_text)
    except Exception:
        return {"result": price_text, "error": "价格解析失败"}
    # HITL人工中断
    if price_val < 100:
        print("即将触发中断")
        human_input: str = interrupt(f"商品{state['product_id']}价格{price_val}元，低于阈值，请人工确认是否允许对外展示价格")
        if human_input != "approve":
            return {"result": "", "error": "人工拒绝展示价格"}
    return {"result": f"商品价格：{price_val}元", "error": None}
def build_price_subgraph():
    builder = StateGraph(ChildAgentState)
    builder.add_node("query_price", price_agent)
    builder.add_edge(START, "query_price")
    builder.add_edge("query_price", END)
    return builder.compile()
async def logistics_agent(state: ChildAgentState):
    await asyncio.sleep(10)
    resp = await llm.ainvoke(f"查询商品{state['product_id']}发货仓、预计送达时间，是否包邮，默认今天送达，包邮")
    return {"result": resp.content, "error": None}
def build_logistics_subgraph():
    builder = StateGraph(ChildAgentState)
    builder.add_node("query_logistics", logistics_agent)
    builder.add_edge(START, "query_logistics")
    builder.add_edge("query_logistics", END)
    return builder.compile()
# 预编译子图
inventory_graph = build_inventory_subgraph()
price_graph = build_price_subgraph()
logistics_graph = build_logistics_subgraph()
# ====================== 3. 顶层图节点 ======================
async def task_decompose(state: ParentState):
    """LLM任务分解节点，对应范例里 task_planner"""
    prompt = """你是任务分解器。
可选子任务：
- inventory：库存查询
- price：价格与优惠查询
- logistics：物流时效查询
输出JSON，包含 required_tasks 和 reasoning。
required_tasks：列表，只保留用户问题需要的任务。
"""
    class TaskPlan(BaseModel):
        required_tasks: list[Literal["inventory", "price", "logistics"]]
        reasoning: str
    planner = llm.with_structured_output(TaskPlan)
    plan: TaskPlan = await planner.ainvoke(state["user_query"])
    sub_tasks = [{"task_type": t, "product_id": state["product_id"]} for t in
plan.required_tasks]
    return {
        "sub_tasks": sub_tasks,
        "plan_reason": plan.reasoning
    }
def fan_out_send(state: ParentState) -> list[Send]:
    """动态分发并行分支，对应范例的动态路由"""
    sends = []
    for task in state["sub_tasks"]:
        sends.append(Send("worker", {"current_task": task}))
    return sends
async def worker(state: ParentState):
    print("worker执行")
    """并行执行的 worker 节点，每个 Send 启动一个 worker 实例"""
    task = state["current_task"]
    task_type = task["task_type"]
    pid = task["product_id"]
    child_input = {
        "product_id": pid,
        "task_type": task_type,
        "result": None,
        "error": None,
    }
    timeout_sec = 60
    try:
        if task_type == "inventory":
            sub_out = await asyncio.wait_for(
                inventory_graph.ainvoke(child_input),
                timeout=timeout_sec,
            )
        elif task_type == "price":
            sub_out = await asyncio.wait_for(
                price_graph.ainvoke(child_input),
                timeout=timeout_sec,
            )
        elif task_type == "logistics":
            sub_out = await asyncio.wait_for(
                logistics_graph.ainvoke(child_input),
                timeout=timeout_sec,
            )
        else:
            sub_out = {
                "result": "",
                "error": f"未知任务类型：{task_type}",
            }
        # 子图输出中补充任务类型，供 aggregate 使用
        sub_out = {
            "task_type": task_type,
            "result": sub_out.get("result", ""),
            "error": sub_out.get("error"),
        }
    except GraphInterrupt:
        # HITL人工中断：必须向上传播到顶层图，交给 __interrupt__ / Command(resume=...) 处理
        # 绝对不能在这里吞掉，否则中断形同虚设
        raise
    except asyncio.TimeoutError:
        sub_out = {
            "task_type": task_type,
            "result": "",
            "error": f"子任务[{task_type}]超时（{timeout_sec}s）",
        }
    except Exception as e:
        sub_out = {
            "task_type": task_type,
            "result": "",
            "error": f"子任务异常：{str(e)}",
        }
    return {
        "sub_results": [sub_out],
    }
async def aggregate(state: ParentState):
    """聚合结果，生成最终回答"""
    print("进入 aggregate")
    print("当前状态：", state)
    report_parts = []
    for item in state.get("sub_results", []):
        t_type = item.get("task_type", "unknown")
        err = item.get("error")
        res = item.get("result", "")
        if err:
            report_parts.append(
                f"【{t_type}】查询失败：{err}"
            )
        else:
            report_parts.append(
                f"【{t_type}】\n{res}"
            )
    report_text = "\n\n".join(report_parts)
    final_resp = await llm.ainvoke(
        f"""用户提问：{state["user_query"]}
下面是各模块查询结果：
{report_text}
请整理成友好的客服回答。
"""
    )
    print("aggregate 模型响应：", repr(final_resp))
    print("aggregate 模型响应内容：", repr(final_resp.content))
    return {
        "final_answer": final_resp.content,
    }
# ====================== 4. 组装图，结构完全对齐你的范例 ======================
def build_graph():
    builder = StateGraph(ParentState)
    builder.add_node("task_decompose", task_decompose)
    builder.add_node("worker", worker)
    builder.add_node("aggregate", aggregate)
    builder.add_edge(START, "task_decompose")
    # 动态并行Send：task_decompose输出N个Send，并行跑worker
    builder.add_conditional_edges("task_decompose", fan_out_send, ["worker"])
    # 所有worker分支全部跑完之后，统一进入aggregate
    builder.add_edge("worker", "aggregate")
    builder.add_edge("aggregate", END)
    memory = MemorySaver()
    return builder.compile(checkpointer=memory)
# ====================== 5. 主执行入口（含HITL捕获和resume） ======================
async def main():
    graph = build_graph()
    graph_info = graph.get_graph(xray=True)
    mermaid_code = graph_info.draw_mermaid()
    print("\n===== Mermaid Code =====")
    print(mermaid_code)
    config = {
        "configurable": {
            "thread_id": "thread_001",
        }
    }
    input_data = {
        "user_query": "我想买A001商品，帮我看下库存、价格优惠和多久送到",
        "product_id": "A001",
        "sub_tasks": [],
        "sub_results": [],
        "plan_reason": "",
        "current_task": None,
        "final_answer": "",
    }
    result = await graph.ainvoke(input_data, config=config)
    # LangGraph interrupt 会以 __interrupt__ 的形式返回
    interrupts = result.get("__interrupt__")
    if interrupts:
        print("\n===== HITL人工介入触发 =====")
        for interrupt_info in interrupts:
            print(interrupt_info.value)
        # 使用 Command(resume=...) 恢复图执行
        resume_result = await graph.ainvoke(
            Command(resume="approve"),
            config=config,
        )
        print("\n===== 恢复后任务拆解理由 =====")
        print(resume_result.get("plan_reason", ""))
        print("\n===== 恢复后最终回答 =====")
        print(resume_result.get("final_answer", ""))
        return
    print("===== 原始图结果 =====")
    print(result)
    print("\n===== 中断信息 =====")
    print(result.get("__interrupt__"))
    print("\n===== 子任务结果 =====")
    print(result.get("sub_results"))
    print("\n===== 最终回答原始值 =====")
    print(repr(result.get("final_answer")))
if __name__ == "__main__":
    asyncio.run(main())
```