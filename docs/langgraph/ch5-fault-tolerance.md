> 来源：https://cloud.fynote.com/share/d/J0UqAXtU  
> 抓取时间：2026-11-24  
> 说明：在线笔记导出为 Markdown，图片保留远程链接。

# 5. **LangGraph 容错（Fault Tolerance）**

## 5.1. **LangGraph容错机制介绍**

生产环境中的 Agent 系统不可避免地会遇到各种异常：第三方 API 响应超时、网络瞬时抖动、支付网关暂时不可用。如果每次故障都让整个图执行崩溃，系统的可靠性将无从谈起。

LangGraph 为**节点级容错**提供了三种可组合的机制：**重试**（Retry）、**超时**（Timeout）和**错误处理**（Error Handling）。

| **机制** | **解决的问题** | **配置方式** |
| --- | --- | --- |
| **重试（RetryPolicy）** | 临时性故障，重试后可恢复 | add\_node(retry\_policy=...) |
| **超时（TimeoutPolicy）** | 节点执行时间过长/卡死 | add\_node(timeout=...) |
| **错误处理（error\_handler）** | 重试耗尽后的兜底补偿 | add\_node(error\_handler=...) |

它们按固定顺序协作：节点执行时可能被超时中断(抛 NodeTimeoutError)；节点抛异常后,重试策略决定是否重试；重试耗尽后,错误处理器接管,执行对应路由。

## 5.2. **重试策略（RetryPolicy）**

### **5.2.1. 重试策略配置参数**

重试策略（RetryPolicy）告诉 LangGraph：当一个节点因异常而失败时，是否应该自动重新执行该节点，以及如何重新执行。它是抵御临时性故障的第一道防线。

在 **add\_node 时通过 retry\_policy 参数配置**。一个典型的场景：调用外部订单查询 API，偶尔因网络抖动返回 ConnectionError，配置重试后 LangGraph 会自动重试，业务代码无需自己写 try/except 循环。

下面通过一个电商订单查询的案例演示 RetryPolicy 的基本用法。节点模拟调用不稳定的外部 API——前两次因网络问题失败，第三次成功。

以上代码注意点如下：

1. **max\_attempts**=3 表示最多执行 3 次（首次 + 2 次重试）。前两次抛出的 ConnectionError 被重试策略捕获并自动重试，第三次成功返回。
2. **initial\_interval**=0.5 设置首次重试前的等待时间为 0.5 秒，**backoff\_factor**=2.0 表示每次重试间隔翻倍（0.5s→1.0s→2.0s→4.0s->8.0s→16.0s...直到max\_interval 128s封顶）。
3. 重试过程中，失败尝试对状态的写入会被自动清除，只有**最终成功那次的状态更新会持久化**。这意味着你不会看到失败尝试产生的中间数据。

以上**RetryPolicy**参数有如下：

| **参数**                | **类型**          | **默认值**                   | **说明**                             |
| --------------------- | --------------- | ------------------------- | ---------------------------------- |
| **max\_attempts**     | int             | 3                         | 最大尝试次数（含首次）                        |
| **initial\_interval** | float           | 0.5                       | 首次重试前的等待时间（秒）                      |
| **backoff\_factor**   | float           | 2.0                       | 每次重试后**间隔的倍数**                     |
| **max\_interval**     | float           | 128.0                     | 重试间隔的**上限**（秒）                     |
| **jitter**            | bool            | True                      | 是否在间隔中加入随机抖动,可以避免多个节点同时重试导致服务器压力过大 |
| **retry\_on**         | type[Exception] | Sequence[type[Exception]] | Callable[[Exception], bool]        |

RetryPolicy 的 retry\_on 参数决定了哪些**异常触发重试**。如果不指定，LangGraph 使用内置的 default\_retry\_on，规则如下：

- 会重试的异常（default\_retry\_on 返回 True）：
  - 大多数通用异常及其子类。
  - NodeTimeoutError（超时产生的异常）
  - 对于requests和httpx等HTTP库的异常，仅 5xx 状态码触发重试
- 不会重试的异常（default\_retry\_on 返回 False）：
  - ValueError（传入的参数类型正确但值不合法(如 int("abc"))）
  - TypeError（对对象执行了类型不匹配的操作(如给 int 传字符串拼接)）
  - ArithmeticError（算术运算错误的基类(除零、溢出等)）
  - ImportError（import 失败——模块不存在或无法导入）
  - LookupError（通过键/索引访问不存在的元素(基类,含 KeyError、IndexError)）
  - NameError（引用了未定义的变量/函数名）
  - SyntaxError（代码语法错误,解释器无法编译）
  - RuntimeError（不属于其他具体类别的运行时通用错误）
  - ReferenceError（通过弱引用访问已被垃圾回收的对象）
  - StopIteration（迭代器已到末尾,无元素可继续取）
  - StopAsyncIteration（异步迭代器已到末尾）
  - OSError（操作系统层错误(文件不存在、权限不足、磁盘满等)）

这些异常被排除是因为它们通常表示代码**逻辑错误或不可恢复的系统错误**，重试无法解决。

### **5.2.2. 自定义重试逻辑**

当默认的重试判断无法满足需求时(比如要把某个自定义业务异常排除出重试范围),可以通过自定义 retry\_on 逻辑实现,不必完全依赖默认规则。

retry\_on 接受一个 **Callable[[BaseException], bool]**，返回 True 表示重试。可以导入 default\_retry\_on 来扩展而非完全替换默认行为。

业务场景：支付服务中，对于"余额不足"这类业务异常不应重试（重试也不会成功），只有网络超时等临时性故障才重试。

以上代码注意如下几点：

1. **default\_retry\_on** 是内置的默认重试判断函数:传入异常,返回 True 表示该异常应重试。它是 RetryPolicy 中 retry\_on 参数的默认值。
2. 对于以上自定义异常，由于custom\_retry\_on中设置了该异常所以会按照配置进行重试/不重试。若没有配置 custom\_retry\_on,InsufficientBalanceError 作为普通 Exception 子类会被默认策略判定为"可重试"(返回 True),会重试 max\_attempts 次后才抛出。

## 5.3. **节点超时（Timeouts）**

### **5.3.1. 运行超时（run\_timeout）**

重试策略解决了"失败了怎么办"的问题，但它不解决"**卡住了怎么办**"的问题。如果一个节点因为**死循环**、**LLM 长时间无响应**、**外部服务 hang 住而永不返回**，重试策略根本不会被触发——因为节点还没"失败"，它只是"没结束"。

TimeoutPolicy 正是为此设计的。它可以设定**单次节点执行的最大时长**，超时后 LangGraph **强制中断**该次执行，**抛出 NodeTimeoutError，清除失败尝试的写入，然后交给重试策略判断是否重试。**

特别注意：**超时仅支持异步（async）节点**，目前不支持同步节点。

业务：调用第三方支付接口，设置2秒硬超时,当一个节点执行超过2秒时就抛出NodeTimeoutError异常。

以上代码注意如下几点：

1. 注意图的调用必须使用 **graph.ainvoke()（异步调用）**，因为超时仅支持异步节点。
2. run\_timeout从**节点开始执行起倒计时**，到点就中断，无论节点是否在活跃工作。
3. add\_node的**timeout参数**接受三种形式：
- **数字**（秒）：timeout=60，等价于TimeoutPolicy(run\_timeout=60)
- **timedelta**：timeout=timedelta(minutes=2)
- **TimeoutPolicy对象**：timeout=TimeoutPolicy(run\_timeout=120,idle\_timeout=30)，支持分别配置运行超时和空闲超时

### **5.3.2. 空闲超时（idle\_timeout）**

idle\_timeout 与 run\_timeout 不同：它不是从开始算起，而是从"**节点最后一次发出进度信号**"算起，只要节点在持续产生进度（如 LLM 持续输出 token），时钟就会不断重置。

1. 该示例里 print 和 asyncio.sleep 都不产生进度信号,所以 idle 时钟从节点开始就持续计时:前 1 秒(两次 sleep(0.5)) + 后续 sleep(10) 的前 2 秒,累计满 3 秒触发超时。空闲时钟从最后一次进度信号开始累积计算，前面的子任务调度等行为会重置时钟。在默认的refresh\_on="auto"模式下，以下行为会**重置空闲时钟**：

2. 最后的asyncio.sleep(10)中，3秒内没有任何进度信号（如子任务调度、流式输出等），到达空闲超时上限。
3. idle\_timeout 和 run\_timeout 可以同时配置，哪个先到就触发哪个。

### **5.3.3. 超时与重试组合**

超时和重试可以组合在一起配置，即：超时后自动重试，每次重试都重置超时时钟。

以上代码中配置超时策略为2s，重试策略为3次。attempt\_counter ​< 4 意味着前 3 次尝试(attempt=1,2,3)都会 sleep(5) 触发 2 秒超时,而 max\_attempts=3 只有 3 次尝试机会,所以 3 次全超时后最终抛出 NodeTimeoutError。若把条件改成 attempt\_counter ​< 3,则前 2 次超时、第 3 次(最后一次)直接成功返回。

## 5.4. **错误处理（Error Handling）**

有了重试和超时，节点的大部分临时性故障都能被自动处理。但总有一些故障是重试无法解决的——所有重试都用完了，或者异常类型根本不匹配重试策略。此时，**错误处理器（error\_handler）提供最后的兜底机会。

错误处理器是一个在**节点失败且重试耗尽后执行的函数**。它接收当前状态和 NodeError（包含失败节点名和异常对象），可以**更新状态**或通过 **Command 路由**到其他节点。

下面通过支付扣款的案例演示错误处理用法：支付节点抛异常 → 重试策略不匹配该异常类型 → 错误处理器接管 → 记录失败信息 + 路由到通知节点。

以上代码注意如下几点：

1. charge\_payment抛出的是RuntimeError，本身RuntimeError不会重试，这里设置重试，目的是执行该节点时，遇到 RuntimeError 会重试 1 次(共 2 次尝试),仍失败后执行 error\_handler，不设置默认这个错误不重试，也会直接执行error\_handler
2. 错误处理器的第二个参数 **error**: NodeError 通过**类型注解注入**，和 runtime: Runtime 是同一套注入模式。
3. Command 的 **goto** 参数让错误处理器可以决定失败后的路由目标，不需要在图层面上单独定义条件边。

## 5.5. **容错默认值（set\_node\_defaults）**

在实际项目中，大多数节点往往需要相同的容错配置，比如所有节点都重试3次，所有调用LLM的节点超时30秒。如果在每个add\_node上重复配置，不仅代码冗长，还容易遗漏。

set\_node\_defaults 可以一次性**设置图级别的默认 retry\_policy、timeout、error\_handler**，之后注册的所有**节点自动继承**。

业务场景：客服工单系统中，**所有节点共享相同的重试策略和超时策略**，外加一个**全局默认的错误处理器**，个别节点可以按需覆盖。

以上代码需要注意如下几点：

1. set\_node\_defaults设置了全局的retry\_policy、timeout和error\_handler。classify\_ticket 节点没有单独配置，所以使用全局默认。该错误处理可以直接返回dict表示出现错误直接更新错误就中断，也可以返回Command指定跳转到哪些节点。
2. charge\_fee在add\_node时传入了自己的error\_handler=charge\_error\_handler，覆盖了全局默认的 default\_error\_handler，该错误处理返回Command会路由到finalize节点。
3. **默认值在compile()时解析**，因此set\_node\_defaults和add\_node的调用顺序不影响结果。
