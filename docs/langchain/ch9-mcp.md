> 来源：https://cloud.fynote.com/share/d/jT2QUpAA  
> 抓取时间：2026-11-24  
> 说明：枫叶云笔记原文导出；已删除全部代码与运行结果截图，仅保留文字笔记。

# 9\. **Model Context Protocol (MCP)模型上下文协议**

## 9.1. MCP 介绍

### **9.1.1. 什么是MCP？**

Model Context Protocol（MCP）是一套**开放协议**，规定了LLM应用与外部工具、数据源之间的**标准化通信方式**。它为"模型如何发现工具有哪些能力、怎么调用工具、工具怎么返回结果"这个问题，提供了一套通用规范。MCP由 Anthropic于2024年11月发布并开源，至今已获得几乎所有主流 AI 平台的支持。

没有MCP之前，开发者每接入一个外部服务，就要写一套适配代码：定义工具 Schema、处理认证、解析返回值、写工具描述让LLM理解怎么用。100个工具 × 3个Agent = 300次重复劳动，这个场景被称为 "N×M 问题"。

MCP把**复杂度从N×M降到了N+M**。每个服务只实现一次MCP服务器，所有支持MCP的客户端都能直接使用。换个角度说：写一次工具，到处可用。

LangChain Agent场景下，这直接解决了两个痛点：

1) **工具复用**：一个MCP服务器写好之后，可以被多个Agent共享，不需要在每个项目里重新定义工具。
2) **工具与Agent解耦**：工具提供方（比如后端团队）只维护MCP服务器，Agent开发者只负责组装和使用——职责边界清楚

### **9.1.2. MCP架构角色**

可以将 MCP 理解为 AI 世界里的“USB-C标准”，为模型接入各种数据源和工具提供了统一接口，确保连接便捷且安全。

MCP 采用经典的客户端-服务器架构，包含三个核心角色：

* **MCP Host**：用户直接交互的 **AI 应用**（如 Claude Desktop、LangChain Agent）。
* **MCP Client**：与 MCP Server 建立一对一连接的**客户端**，负责解析模型请求并转发到对应的 MCP Server。
* **MCP Server**：实际运行外部工具（如访问文件系统、发送邮件、查询日历）的**服务端**，负责处理请求并将结果返回给 Client。

MCP Client与MCP Server之间有**两种通信机制**：Stdio（标准输入/输出）和Streamable HTTP(服务器发送事件)，两种机制介绍如下：

* **Stdio**（标准输入/输出）：当服务器和客户端**同时运行在本机**时，可以使用Stdio机制。
* **Streamable HTTP**：当服务器部署在**远程服务器**上，客户端通过HTTP 请求发送消息使用这种方式。

## 9.2. LangChain Agent 集成 MCP

LangChain Agent集成MCP**核心组件**就两个：MCP Server（提供工具的一方）和 MultiServerMCPClient（消费工具的一方）。

* 创建**MCP Server**可以使用FastMCP 库（需要安装fastmcp），该库是目前最流行的python MCP Server框架。
* **MultiServerMCPClient** 是 LangChain 接入 MCP 的入口，它管理一个或多个 MCP Server 的连接，并将 Server 暴露的工具注册到 LangChain 中供 Agent 使用。

LangChain 通过 **langchain-mcp-adapters 库**将 **MCP Tool 转换为 LangChain 的 BaseTool 实例**,从 Agent 的角度看，使用 MCP Tool 和使用普通 LangChain Tool 没有任何区别，可以像使用本地工具一样使用远程 MCP 服务——因为 MCP Tool 已经被"适配"成了 LangChain Tool。

### **9.2.1. 传输方式**

Langchain集成mcp同样支持两种传输方式来承载客户端与服务器之间的通信：stdio和HTTP。

#### **9.2.1.1. stdio传输**

stdio 传输让客户端以**子进程的方式**启动 MCP 服务器，通过**标准输入/标准输出通信**。适合本地工具和简单场景——**不需要网络配置，开箱即用**。

以上参数解释如下：

* my_server:自定义Server名称。
* transport:传输模式，固定为 "stdio"。
* command：启动命令（如 "python" 或 "node"）。
* args:命令参数列表，第一个通常是Server脚本的绝对路径。

关于Stdio更多可配参数参考：[https://reference.langchain.com/python/langchain-mcp-adapters/sessions/StdioConnection](https://reference.langchain.com/python/langchain-mcp-adapters/sessions/StdioConnection)

#### **9.2.1.2. Streamable HTTP 传输**

HTTP 传输（官方称为 streamable-http）是**远程 MCP 服务器**的标准选择。服务器作为一个**独立的 HTTP 服务运行**在某台机器上，**客户端通过 HTTP 请求与它通信**。适用场景： **生产环境、多客户端共享、远程部署、需要认证鉴权**的场景。

关于 SSE 的历史： 早期 MCP 协议版本（2024-11-05）使用独立的 HTTP+SSE 传输——客户端通过 HTTP POST 发送请求，通过 SSE 连接接收服务端推送。在 2025-03-26 版本中被 Streamable HTTP 替代，统一使用同一个 HTTP 端点处理所有请求和流式响应。新版本兼容旧版，但推荐所有新项目使用 Streamable HTTP。Streamable HTTP相比之前的HTTP+SSE方式可以更**灵活处理请求，并不需要长连接**，可以根据需要进行流式传输或者一次请求。

以上参数解释如下：

* my_server:自定义Server名称。
* transport:传输模式，固定为 "http"。
* url：MCP服务器的HTTP端点。
* headers:可选，自定义HTTP请求头（认证Token等）

关于HTTP模式更多可配参数参考：[https://reference.langchain.com/python/langchain-mcp-adapters/sessions/StreamableHttpConnection](https://reference.langchain.com/python/langchain-mcp-adapters/sessions/StreamableHttpConnection)

#### **9.2.1.3. 传输方式对比**

| **特性**         | **Stdio**          | **Streamable HTTP** |
| ---------------------- | ------------------------ | ------------------------- |
| **通信方式**     | 标准输入/输出（子进程）  | HTTP POST/GET             |
| **部署位置**     | 本地（客户端启动子进程） | 独立部署的Web 服务        |
| **多客户端共享** | 不支持（一对一）         | 支持（一对多）            |
| **认证支持**     | 不适用（本地进程）       | Header 认证 / OAuth2      |
| **适用场景**     | 本地开发、单机工具       | 生产环境、共享服务        |

### **9.2.2. 创建MCP服务器**

以上stdio、http两种方式创建MCP服务器注意点如下：

* **@mcp.tool() 装饰器**将普通 Python 函数注册为 MCP 工具。函数的类型注解（a: int, b: int -> int）自动转化为 MCP 工具的 JSON Schema，客户端可以据此进行参数校验。“ @**mcp**.tool() ”中的 “mcp” 名称要和“**mcp** = FastMCP("Weather")”变量名称一样。
* 函数的 **docstring** 会被用作工具的描述信息。LLM 根据这段描述理解工具的用途并决定何时调用。所以工具描述要写得清晰、准确——这是影响 Agent 行为质量的关键因素。
* FastMCP **不需要额外的手动配置**即可将类型注解映射为 JSON Schema。int 映射为  number ， str 映射为 string ，复杂的 Pydantic 模型也能自动识别。
* 这里使用了 async def get_weather ——FastMCP 同时支持**同步和异步**函数。
* mcp.run中除了transport参数外，还支持如下**常见参数**

| **参数**      | **类型**    | **说明**                                                     |
| ----------- | --------- | ---------------------------------------------------------- |
| transport   | str       | mcp传输协议，默认“stdio”，支持“stdio”、“http”、“sse”、“streamable-http” |
| host        | str/None  | HTTP模式专属参数，表示监听地址，默认值为“127.0.0.1”，生产环境可以改为“0.0.0.0”        |
| port        | int/ None | HTTP模式专属参数，表示监听端口，默认8000                                   |
| path        | str/ None | HTTP模式专属参数，表示MCP端点路径，默认为“/mcp”                             |
| show_banner | bool      | 是否在启动时打印FastMCP 横幅 Logo。默认值True                            |
| log_level   | str/ None | 默认值None，日志级别，如 "DEBUG"、"INFO"、"WARNING"                    |

### **9.2.3. Agent配置MCP工具**

以上代码需要注意如下几点：

* MultiServerMCPClient 接收一个**字典**，**key 是 Server 的自定义名称，value 是连接配置**，你可以只连接一个 Server，也可以同时连接数十个。字典中的每个 Server 都有独立的传输配置——stdio 用于本地子进程，http 用于远程服务。
* **await client.get_tools()** 会遍历已配置的 Server，发起 MCP 协议的 tools/list 请求，**获取每个 Server 的完整工具列表**，然后将它们全**部转换为 LangChain 的 BaseTool**。**get_tools() 的底层行为是异步 I/O**，无论是 stdio（进程间通信）还是 HTTP（网络请求），都需要等待外部进程/服务响应，所以这里需要使用await。
* “"PYTHONIOENCODING": "utf-8"”参数设置在“env”中，表示启动**子进程所使用的环境变量**，这里设置为utf-8编码，否则会出现乱码。

### **9.2.4. LangChain Agent Tools与MCP Tools 区别**

LangChain Tool 是一个框架内的工具定义方式，MCP Tool 是一个跨框架的工具标准协议，两者对比如下：

| **维度**   | **LangChain Tool**        | **MCP Tool**                                 |
| -------- | ------------------------- | -------------------------------------------- |
| **本质**   | **框架级别**的抽象（Python 对象）    | **协议级别**的定义                                  |
| **定义方式** | **@tool 装饰器**或 BaseTool子类 | FastMCP **@mcp.tool() 装饰器**                  |
| **运行位置** | Agent 同一进程内               | 独立的MCP Server 进程                             |
| **通信方式** | 直接函数调用                    | stdio 或 HTTP 远程调用                            |
| **跨框架**  | 仅限LangChain/LangGraph     | 所有MCP 客户端（Claude、ChatGPT、LangChain、Cursor 等） |
| **复用性**  | 每换一个**框架需重写**             | 一次编写，随处使用（**复用**）                            |

使用LangChain Tool场景：工具逻辑简单，与 Agent 运行在同一进程即可；工具只有在本项目中用，不需要被其他 AI 应用消费。

使用MCP Tool场景：工具需要被多个 AI 应用共享（如公司统一的订单查询服务）；工具有独立的**认证、权限、限流**要求。

在实际项目中，两者往往不是非此即彼的关系。一个常见的模式是：

* 将**通用业务能力封装为 MCP Server**（订单服务、库存服务、通知服务）
* 将**特定 Agent 逻辑保留为普通 LangChain Tool**（格式化输出、Prompt 构建、内部状态读写）

这样既获得了 MCP 的标准化和跨平台能力，又保留了 LangChain 框架的开发灵活性。

## 9.3.  MCP认证与安全

MCP（Model Context Protocol）的**认证机制主要用于 HTTP 传输层的安全保护**。当 MCP 服务器通过 HTTP/SSE 对外暴露时，必须确保只有经过**授权的客户端才能调用其中的工具和资源**。FastMCP 和 MCP Python SDK 共同提供了一套基于 **OAuth 2.0** 和 **JWT**（JSON Web Token）标准的认证体系，支持从简单的 Bearer Token 验证到完整的 OAuth 2.0 授权服务器等多种认证模式。

注意：认证仅对 HTTP 传输（http、sse、streamable_http）生效，stdio 传输依赖本地进程隔离来保证安全，不需要额外的认证层。

### **9.3.1. 什么是OAuth&JWT(了解)**

OAuth 2.0是一个"**授权委托**"协议，**解决的核心问题**是：如何让第三方应用在不知道用户密码的情况下，以**用户的身份访问受保护资源**。OAuth2.0定义了四个角色：

| **角色**                             | **在MCP中的对应**           |
| ------------------------------------------ | --------------------------------- |
| **Resource Owner（使用资源者）**     | 当前使用Agent的用户               |
| **Client(客户端)**                   | AI Agent / MCP 客户端             |
| **Authorization Server(授权服务器)** | Auth0 / 自建Token服务             |
| **Resource Server（资源服务器）**    | MCP Server（验证Token后提供工具） |

Owner登录Client后想要访问Resource Server中的资源，**核心流程为：Client 首先去找 Authorization Server 拿 Token，然后带着 Token 访问 Resource Server，Resource Server 验证 Token 后放行**。

JWT（JSON Web Token）是一种紧凑、自包含的 Token 格式，即Token 的“身份证”格式。它的结构是**三段 Base64 编码的字符串**，用 . 分隔：

* **Header**：描述签名算法（如 RS256）。
* **Payload**：存放"声明"（Claims），即 Token 里写了什么信息，例如谁签发的（iss）、给谁用的（aud）、谁持有的（sub）、有什么权限（scope）、什么时候过期（exp）。
* **Signature**：用私钥对前两部分做的数字签名，只能用对应的公钥来验证。签名保证了 Token 内容没有被篡改过。

JWT 的关键特性是**无状态**——服务器不需要存任何 Session，拿到 Token 后用公钥验证签名即可知道它是否合法。

### **9.3.2. MCP 认证架构**

下图清晰地展示了MCP认证全流程，该图包含完整的 MCP 认证序列图，展示了 Client、MCP Server、Authorization Server三者之间的交互流程。

官网：[https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization)

以上各个角色的职责如下：

1\. **Authorization Server**（授权服务器 / Token 签发者）

* 持有**私钥**（Private Key），用来给 JWT 签名。
* 决定给谁发 Token、Token 里写什么权限（scopes）、Token 有效期多长。
* 在企业中通常是**自建认证服务**，也可以是一个简单的自建签发脚本。

2\. **MCP Server**（资源服务器）

* 持有**公钥**（Public Key），用来验证 JWT 的数字签名，MCP Server 从不接触私钥，它只负责验证。
* 配置 JWTVerifier（或更高级的 OAuthProvider），对每个请求自动执行认证。
* 验证 Token 的签名、签发方（issuer）、接收方（audience）、过期时间（exp）、权限范围（scopes）。
* 认证通过后，将用户身份信息注入到请求上下文中，供工具函数使用。

3\. **MCP Client**（AI Agent）

* 从授权服务器获取 JWT Token。
* 在建立 HTTP 连接时，通过 headers 参数将 Token 作为 Authorization: Bearer &#x3c;token> 传入。
* 无需理解 Token 的内部结构，只需持有并传递即可。

**MCP 认证流程分为三个核心阶段：**

阶段一：**认证发现**（步骤 ①~④）——Client 第一次访问 MCP Server 时，Server 返回 401 并告知"你应该去找哪个授权服务器拿 Token"。Client 通过标准化的 .well-known 路径自动发现授权服务器的端点。

阶段二：**获取 Token**（步骤 ⑤~⑥）——Client 向授权服务器发起 OAuth 的授权码流程，拿到一个有时限的 JWT Access Token。

阶段三：**携带 Token 访问**（步骤 ⑦~⑨）——Client 把 Token 放在 HTTP 请求头 Authorization: Bearer &#x3c;token> 中发给 MCP Server，Server 用公钥验证 Token 合法后提供工具服务。

特别提示：以上是 MCP 规范的完整 OAuth 流程，适合多用户、需要动态授权的场景。在实际企业内部的机器对机器（M2M）场景中，流程可以大大简化——授权服务器直接为 Agent 签发 Token，Client 拿到 Token 后直接访问 MCP Server 即可（跳过步骤 ①~④）。后续的实战案例就是这种简化模式。

### **9.3.3. MCP认证案例**

某公司有一个内部 MCP 服务器，对外提供员工信息查询和部门预算查询两个工具。公司已经有一个统一的认证中心（这里简化为一个 Token 生成脚本），Agent 需要先从**认证中心获取 JWT Token**，然后**携带 Token 访问 MCP 服务器**。

我们将代码分为三个文件：

| **文件**            | **角色**                      | **职责**                                           |
| ----------------- | --------------------------- | ------------------------------------------------ |
| **gen_token.py**  | Authorization Server（简化版）   | 生成RSA 密钥对，用私钥签发 JWT Token，输出公钥和 Token 供另外两个文件使用。 |
| **mcp_server.py** | MCP Server（Resource Server） | 配置 JWTVerifier 用公钥验证 Token，对外暴露受保护的工具。           |
| **mcp_client.py** | MCP Client（AI Agent）        | 将Token 放入 HTTP 请求头，连接 MCP Server 并调用工具。          |

**第一步，生成公钥和Token。**

gen_token.py，运行如下代码将生成：RSA 密钥对；一份公钥（后续复制到 mcp_server.py 中）；一个 JWT Token（后续复制到 mcp_client.py中）。

以上代码注意如下几点：

1) 模拟企业认证中心签发 JWT Token，在实际企业中，这一步通常由**自建认证服务完成**，Agent 通过登录接口获取 Token。
2) subject（sub）：**Token 代表的主体身份**，通常是用户 ID 或 Agent ID。MCP Server 验证通过后可以通过 AccessToken.client_id 获取这个值，实现"知道是谁在调用工具"。
3) issuer（iss）：**签发方标识**，是一个你自己定义的字符串或 URL。Server 端的 JWTVerifier 会严格比对，只有 iss 匹配的 Token 才被接受。这防止了"拿一个由其他认证中心签发的 Token 来冒充"。
4) audience（aud）：**接收方标识**，表示这个 Token 是签发给谁用的。Server 端会检查 Token 的 aud 中是否包含自己配置的值。这是防止 Token 跨服务滥用的关键机制：即使攻击者拿到了一个合法 Token，如果它不是签发给这个 MCP Server 的，也无法使用。

**第二步:服务端配置认证，使用公钥认证Token。**

以上代码注意：

1) PUBLIC_KEY 就是将 gen_token.py 输出的公钥内容完整粘贴到这里（包含 BEGIN/END 行）
2) JWTVerifier 中的issuer、audience要与 gen_token.py 中的 issuer一致，否则后续认证报错。

**第三步：客户端携带Token连接访问MCP Server。**

mcp_client.py：

1. 运行 gen_token.py 生成公钥和 Token，将公钥复制到 mcp_server.py 中，将 Token 复制到 mcp_client.py 中，
2. 依次启动 mcp_server.py 和 mcp_client.py 即可。

## 9.4. **工具拦截器（Tool Interceptor）**

理解拦截器之前，先看清 MCP 的架构限制：**MCP Server 以独立的子进程或远程服务运行，与 Agent 所在的进程完全隔离**。这意味着：

* Server 不知道当前用户是谁，如：查询订单时无法判断"谁在查"
* Server 不知道 Agent 的状态，无法根据对话上下文决定是否执行操作
* Server 无法访问 LangChain中Store，不能读取跨会话的用户偏好数据

一种直接的做法是：把认证、权限、日志这些逻辑写在每个 **Tool 函数内部**，但这会导致：

1) Server 代码膨胀：工具函数被认证、限流、审计等"横切逻辑"填满，业务代码淹没在基础设施代码中
2) 逻辑重复：每写一个新的 MCP Server，都要重新实现一遍认证和日志
3) 职责混乱：Server 应该关心"做什么"，不应该关心"谁来做"和"有没有权限做"

**拦截器**（Interceptor）在适配器层解决了这个问题，它位于"Agent 发出工具调用请求"和"MCP Server 收到请求"之间，在**不修改 Server 代码**的前提下完成**运行时上下文的注入和横切逻辑的统一处理**。

拦截器的核心能力如下：

| **能力**             | **说明**                                 |
| -------------------------- | ---------------------------------------------- |
| **注入运行时上下文** | 如将用户ID、API Key、会话信息等传递给 MCP 工具 |
| **横切逻辑统一管理** | 如认证、权限、限流、日志集中在拦截器中实现     |
| **修改请求与响应**   | 在调用工具前后加工参数、头部或返回值           |
| **流程控制**         | 短路拦截（直接返回结果而不调用工具）、路由跳转 |

特别提示：拦截器是 langchain-mcp-adapters 提供的扩展能力，不属于 MCP 协议本身。

### **9.4.1. 拦截器使用案例**

**工具拦截器是一个异步函数**，在LangChain 应用（MCP Client端）中实现，接收 MCPToolCallRequest 和 handler，在**调用工具前后做自定义操作**，使用示例如下：

如下案例构建MCP Server端和Client端，**调用工具前，通过工具拦截器进行日志输出**，使用方式。

首先运行Server端代码，然后运行Client端代码，可以看到如下日志：

以上就是拦截器的基本形态：一个异步函数，接收请求和处理器，在调用 handler(request) 前后执行自定义逻辑。

### **9.4.2. 拦截器访问runtime**

当 MCP 工具在 create_agent 中使用时，拦截器可以通过 **request.runtime** 访问四种运行时信息，这些信息来自 LangChain Agent 进程内部——MCP Server 本身是拿不到的。

| 属性                       | 说明                        |     |
| ------------------------ | ------------------------- | --- |
| **runtime.context**      | 每次**ainvoke**调用时传入的上下文对象  |     |
| **runtime.state**        | Agent 的当前会话状态，含消息历史及自定义字段 |     |
| **runtime.store**        | LangChain 的长期持久化存储，跨会话共享  |     |
| **runtime.tool_call_id** | 当前工具调用的唯一ID               |     |

**案例一：注入用户上下文（Context）**

场景： 客服系统需要记录"谁在执行操作"，MCP Server 不知道用户身份，通过拦截器在每次工具调用时自动将用户 ID 注入参数。

以上代码注意如下几点：

* 两个场景使用同一组工具，但通过不同的 context 传入了不同的用户身份，MCP Server 完全不需要知道"认证"这件事——它只是在参数中**接收 caller_id**。
* Client端headers“Authorization: Bearer sk-xxx”内容用于Nginx / API Gateway接收进行校验身份后转发给MCP Server，本案例中Server中没有任何中间件去读 header，这里把 headers 写进去是为了演示"拦截器可以改 header"这个能力，实际生效需要 Server 那边配合验证。

**案例二：读取State/Store中的用户偏好**

场景： 用户搜索商品时，希望 Agent 根据用户的偏好语言和地域自动调整搜索行为。这些偏好存在 LangChain Store 中（跨会话持久化），拦截器在工具调用前从 Store 读取并注入到请求参数。

Server端（search_server.py）：

Client端（read_store_demo.py）

先运行Server然后运行client，可以看到如下结果， 同一个工具 search_product，同一个关键词，但 u_001（美国用户）返回英文描述和 US 定价，u_002（中文用户）返回中文描述和人民币定价。

### **9.4.3. 拦截器进行状态更新**

拦截器不仅可以**读取状态**，还可以**写入状态**和**控制执行流**，这通过**返回 Command 对象实现**。

Command 的核心用法：

| **用法**         | **语法**                                  | **效果**              |
| -------------- | --------------------------------------- | ------------------- |
| **更新Agent 状态** | Command(update={"key": value})          | 往Agent 状态字典中写入自定义字段 |
| **提前终止**       | Command(update={...}, goto="__end__")   | 立即结束Agent 执行        |
| **路由跳转**       | Command(update={...}, goto="node_name") | 跳转到图中指定节点（需自定义图）    |

注意：goto="node_name" 需要图中存在对应节点，create_agent 构建的标准图只有 model 和 tools 两个节点，所以非 **end** 的跳转仅在自定义图中有意义。日常最常用的是 update 更新状态和 goto="__end__" 提前终止。

**案例：售后客服 —— 退款后立即终止**

业务场景： AI 客服处理用户的退款请求，先查订单确认是否可退，可退则执行退款，退款成功后 Agent 应立即停止（用户只想要退款，不需要 AI 再问"还有什么可以帮您？"或做多余的说明）。同时，操作记录到 Agent State 中，方便后续使用。

## 9.5. **MCP 核心特性**

### **9.5.1. 调用工具错误处理**

client.get_tools() 从所有已配置的 Server 加载工具，默认情况下，当 MCP 工具执行失败时，langchain-mcp-adapters不抛出异常，而是将错误信息包装为 **status="error" 的 ToolMessage** 返回给模型，这样 Agent 能**读到错误内容，自行判断是否需要重试**。

如下示例中，Agent调用MCP 工具出现错误时，自主决定是否重试：

* **error_server.py**

以上代码注意点如下：

1) 大多数情况对于**永久性错误**（缺少必填字段、权限不足）Agent不重试，对于**临时性错误**（连接超时、系统繁忙）Agent会进行重试，判断逻辑由LLM自主决定，也有可能对于临时性错误也不重试。
2) 如果想要在**调用工具时直接抛出异常**可以在MultiServerMCPClient中加入“handle_tool_errors=False”，当工具执行出现异常时，程序直接报错。

### **9.5.2. Resource&Prompt**

MCP 协议定义了三种核心抽象，**Tools**（工具）、**Resources**（资源）、**Prompts**（提示模板）。Tools 是 MCP 中**最核心、最常用的抽象**，它允许 Server 将能力以"函数"的形式暴露给 Agent，Agent 在推理过程中根据需要自主决定是否调用，之前Agent集成MCP部分重点讲解了Tool，下面重点演示Mcp Resource 和Prompt的使用和案例。

#### **9.5.2.1. Resources（资源）**

**Resource 是 MCP Server** 向外暴露只读数据的机制，可以把它理解为"Server 端托管的数据文件"——每个 Resource 由一个**唯一的 URI 标识**，客户端通过该 URI 读取内容。与 Tools 最大的区别在于：Resources 不是给 LLM 调用的，而是给**客户端（我们编写的代码）主动读取**的，可以将 配置文件、公司政策文档、数据库 schema 说明、帮助文档、静态数据等内容设置在MCP Server端，供各个客户端使用。

在创建MCP Server时，可以通过 **@mcp.resource(uri)** 装饰器注册Resource，常见有如下两种写法。

**1) 静态资源（固定URI，固定内容）**

注意：“URI:config://tags”客户端通过这个**地址读取**；mime_type 是**返回内容类型**，客户端根据此类型决定如何渲染，`mimeType` 没有预定义的可选值列表，任意标准 MIME type 字符串均可，常见用法如 `text/plain`、`text/markdown`、`application/json`、`image/png`。

**2) 模版资源（URI中包含参数）**

注意：URI stock://{symbol} 中的 {symbol} 是占位符，函数参数 symbol: str 与之对应，客户端读取时传入实际值，可同时有多个参数：order://{user_id}/{order_id}/detail。

关于以上URI Schema内容（stock://、config://、file://、company://）是用户自定义的，MCP协议没有强制权限，scheme 的作用是命名空间隔离，方便客户端分类展示，但不是随便乱写——要符合 scheme://path 的 URI 格式规范。常见约定如下：

| **Schema**   | **含义** | **示例**                 |
| ------------------ | -------------- | ------------------------------ |
| **file://**  | 文件系统资源   | file:///etc/config.json        |
| **https://** | Web资源        | https://api.example.com/doc    |
| **自定义**   | 业务领域划分   | stock://、order://、company:// |

在LangChain中可以直接通过“**client.get_resources...**”或者**指定的Resource URI**来使用Resource，示例如下：

总结：Resource 不是给 Agent 自动用的，是给你的代码用的，你读完之后怎么用，完全由你决定。

#### **9.5.2.2. Prompts(提示词模版）**

Prompt 是 MCP Server **暴露的可复用提示模板**，它预先定义了提示的结构和内容，客户端加载后可以直接作为消息发送给 LLM。适用于管理提示词模版（代码审查模板、翻译模板、Bug 报告模板、周报生成模板），这样可以在不同的客户端中使用。

为什么需要 Prompt，而不是直接写在代码里？如下三点原因：

1) **统一管理**：所有客户端使用同一个提示模板，修改一处即可
2) **版本管理**：提示模板可以在 Server 端更新，客户端不需要重新部署
3) **跨平台共享**：同一个模板在 LangChain、Claude Desktop、VS Code 中都能用。

#### **9.5.2.3. 综合案例**

下面通过一个完整的案例，展示 Resources、Prompts、Tools 三者如何在同一个业务场景中各司其职。

需求场景： 构建一个金融股票分析助手，用户询问某只股票时，Agent 能基于公司标准的分析方法论进行分析，并按照固定模板输出报告。

* **Resources** 提供"背景知识"（方法论 + 热门板块行情），将client读取这些信息后注入 System Prompt，让 Agent 知道怎么分析。
* **Prompts** 提供"输出格式"（报告模板），client读取后也加载到System Prompt中作为格式要求，让 Agent 统一输出。
* **Tools** 提供"操作能力"（搜索、查价），Agent 自主调用

以上代码注意：

* **Resources** 使用方式：**client.get_resources("server_name", uris=\[...\])** 按 URI 读取指定资源。**blob.as_string()** 获取文本内容，**blob.metadata\["uri"\]** 获取资源 URI。
* **Prompts** 使用方式：**client.get_prompt("server_name", "prompt_name", arguments={...})** 加载模板并传入参数。返回的 Message 列表通过 **msgs\[0\].content** 获取模板文本。同样可以注入 System Prompt，让 Agent 的输出统一格式。

### **9.5.3. 进度通知与日志**

#### **9.5.3.1. 进度通知**

MCP 协议允许 Server 在**执行耗时工具**时向客户端发送进度通知，客户端通过自定义的回调函数接收这些通知，用于渲**染进度条、展示当前阶段**等。

使用进度通知时需要注意如下几点：

1) 在MCP Server端通过“ctx.report_progress()”将信息发送到Client端，该方法是一个**异步方法**，必须“**await ctx.report_progress()**”方式使用。
2) “report_progress()”方法有固定的三个参数：**progress**(Server 传来的当前进度值)、**total**(Server 传来的总进度值)、**message**(Server 传来的步骤描述)。
3) MCPClient端通过“langchain-mcp-adapters” 通过 **Callbacks.on_progress 回调**来接收这些通知。“on_progress”方法中除了接收以上三个参数外，还可以插入一个context:CallbackContext类型，该类型包含 server_name（MCP Server 名称）和 tool_name（正在执行的工具名）

#### **9.5.3.2. 日志回调**

MCP 协议支持 Server 向客户端**发送分级日志消息**，这些日志不是 Server 自己的 stdout/stderr 打印，而是通过 **MCP 协议传输给客户端的结构化消息**。

使用日志回调时，可以在**MCP Server**端定义工具函数中声明 ctx: Context 参数，用 **ctx.debug(...) / ctx.info(...)/ ctx.warning(...)/ ctx.error(...)** 发送不同级别的日志：

**client**端通过 Callbacks.on_logging_message 回调接收，方便**调试和监控服务器端**行为:

以上代码注意：params.level是获取服务端日志级别，如 "info"、"warning"、"error"、"debug"；params.data是获取日志内容。

#### **9.5.3.3. 进度和日志使用案例**

案例场景： 运营人员需要从zip文件批量导入订单数据到系统，导入数据分三个阶段：解压文件 → 校验字段 → 写入数据库，每个阶段耗时不同，通过进度通知和日志让MCP Cleint端实时展示导入状态。

以上代码注意：

1) MCP Server端定义工具中“ctx.info”...和“ctx.report_progress”必须加上await，因为这些方法底层实现是异步的。
2) MCP Client端 Callbacks 指定的两个方法“on_progress”和“on_logging_message”也需要指定为异步方法，底层调用这些方法时也是异步调用，否则报错。

### **9.5.4. 交互式信息收集（Elicitation）**

Elicitation 是 MCP 协议 2025-11-25 版本引入的能力——允许 MCP 服务器在工具执行过程中，主动向用户请求额外信息。传统工具调用是单向的：Agent 给参数，服务器返回结果。如果服务器发现自己缺少某些信息，只能返回错误、让 Agent 重新调用——来回好几轮。

Elicitation 把这个问题从**多轮对话变成了单次调用内的交互**。服务器可以通过 **ctx.elicit()** 向客户端发出一个带 Schema 的请求，客户端（或用户）响应后，工具继续执行。

**Elicitation用法如下：**

**Server**端创建的工具逻辑中通过 **ctx.elicit()** 向 Client 端发送询问：

**Client**端通过在Callbacks中指定**on_elicitation回调处理**询问：

**Server**端**ctx.elicit**(参数...) 常见参数说明如下：

| **参数**          | **类型**                | **说明**                                                 |
| ----------------------- | ----------------------------- | -------------------------------------------------------------- |
| **message**       | str                           | 向用户展示的提示消息，告诉用户需要提供什么                     |
| **response_type** | BaseModel / list[str]/str/int | 定义期望的响应格式,list[str]用于单选、BaseModel 用于多字段表单 |

**Client**端回调函数中必须返回ElicitResult对象，该对象中包含两个字段：**action**（用户相应给Server端的动作）、**content**（提交给Server的数据）。

action可以填写的值如下：

| **值**          | **含义** | **Server端收到的结果**                    |
| --------------------- | -------------- | ----------------------------------------------- |
| **“accept”**  | 用户提交了数据 | result.action == "accept"，result.data 有值     |
| **“decline”** | 用户拒绝       | result.action == "decline"，result.data 为 None |
| **“cancel”**  | 用户取消       | result.action == "cancel"                       |

只有当action=“accept” 时，content才需要返回用户填写的内容，内容格式取决于Server端response_type的类型：

| **Server端response_type** | **content的格式**       | **示例**                  |
| ------------------------------- | ----------------------------- | ------------------------------- |
| **list[str]单选列表**     | {"value": "选中的字符串"}     | {"value": "覆盖已有文件"}       |
| **BaseModel 多字段表单**  | {"字段1": 值1, "字段2": 值2}  | {"email": "a@b.com", "age": 25} |
| **str 单值**              | {"value": "用户输入的字符串"} | {"value": "同意"}               |
| **int 单值**              | {"value": 42}                 | {"value": 42}                   |

注意： 不管 response_type 是什么，FastMCP 都帮你包装，Server 端工具里直接 result.data 拿到解包后的值，在 on_elicitation 回调里构造 ElicitResult 时，必须按对应格式塞 content。

案例：文件导入冲突确认，导入文件时检测到同名文件，通过 Elicitation 在控制台让用户选择"覆盖"还是"跳过"。

Client端代码（elicitation_demo.py）:

运行代码时，先运行Server，然后运行Client端，运行后根据用户输入的数字返回对应内容。

以上代码关于定义的“on_elicitation”方法的参数解释如下：

1) “**mcp_context: RequestContext**”:MCP SDK原始请求上下文，这是 MCP 协议层的底层对象，绝大多数情况下用不到它。 它包含当前 MCP 连接的底层信息（session、request_id 等），仅在需要直接操作 MCP session 时才用到，比如发送额外的协议消息。
2) “**params: ElicitRequestParams**”：Server端发来的询问内容，包含 Server 端 ctx.elicit() 发来的所有信息。
3) “**context: CallbackContext**”:LangChain 适配器的回调上下文，包含 server_name（MCP Server 名称）和 tool_name（正在执行的工具名）。

## 9.6. **综合案例-电商智能售后客服系统**

本案例构建了一个电商平台智能售后客服系统。用户通过自然语言对话即可完成订单查询、退款申请、批量退款等操作。系统根据退款金额自动分级处理：退款经由HITL人工介入确认处理，如果退款金额大于500，进行二次人工确认。整个案例涵盖了 MCP 多服务聚合、本地与远程工具混用、工具拦截器、Resource 与 Prompt、进度通知与日志、Elicitation 交互确认、HITL 人工审批等核心知识点。

涉及到的工具及组件如下:

| **组件**                        | **来源**           | **说明**                   |
| ----------------------------- | ---------------- | ------------------------ |
| **query_order**               | MCP Server(订单服务) | 查询订单详情，不存在时抛异常           |
| **process_refund**            | MCP Server(订单服务) | 单笔退款，含Elicitation + HITL |
| **batch_refund**              | MCP Server(订单服务) | 批量退款，含进度通知+ 日志           |
| **send_sms**                  | MCP Server(通知服务) | 发送短信通知                   |
| **validate_phone**            | 本地工具             | 校验手机号格式                  |
| **company://policies/return** | MCP Resource     | 公司退换货政策文档                |
| **refund_response**           | MCP Prompt       | 退款回复模板                   |
| **auth_inject**               | 拦截器              | 将用户身份注入MCP 工具参数          |
| **audit_log**                 | 拦截器              | 记录每次工具调用的审计日志            |
| **HumanInTheLoopMiddleware**  | 中间件              | 退款操作人工审批                 |
| **on_progress**               | 回调               | 接收批量退款的进度通知              |
| **on_logging**                | 回调               | 接收Server 端的日志消息          |
| **on_elicitation**            | 回调               | 处理中额退款的确认交互              |

整体交互流程如下：

1) 控制台输入自然语言指令。
2) Agent 调用 query_order（经拦截器链 auth_inject → audit_log）查询订单 → 订单不存在时返回永久性错误，LLM 不重试。
3) Agent 调用 process_refund 退款 → HITL 中间件先拦截（approve/reject）→ 放行后走拦截器链 → 金额 >= 500 元时 ctx.elicit() 二次确认。
4) Agent 调用 batch_refund 批量退款（不经 HITL，不经 Elicitation）→ ctx.report_progress + ctx.info /warning 实时推送进度和日志。
5) 退款成功后 Agent 询问是否发短信 → 先调 validate_phone（本地工具，不经拦截器）校验 → 再调 send_sms（经拦截器链）发送。
6) Agent 输出回复及审计日志，等待下一轮输入，输入 quit/exit/退出 结束。

首先运行两个Server，然后再运行Client，进行如下实时对话：

以上对话过程中可以看到Client端每次对话都有审计日志输出，且Server端对应的日志也会输出到Client端。
