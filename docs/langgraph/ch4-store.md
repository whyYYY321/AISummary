> 来源：https://cloud.fynote.com/share/d/PVGpWh0C  
> 抓取时间：2026-11-24  
> 说明：在线笔记导出为 Markdown，图片保留远程链接。

# 4. **Store长期记忆**

## 4.1. **什么是Store**

Store 是 LangGraph 的**跨线程长期记忆存储层**。它允许你将任意的键值数据持久化到命名空间中，并且这些**数据可以被任何线程（thread）访问**——无论是同一个用户的不同会话，还是整个应用的所有用户。

与 Checkpointer 保存图状态的完整快照不同，Store 保存的是**应用自定义的、结构化的键值数据**。你可以把它理解为一个带命名空间和语义搜索能力的 NoSQL 数据库，专为 Agent 记忆设计。

## 4.2. **Checkpointer与Store对比**

如下是短期记忆和长期记忆区别：

| **对比维度** | **短期记忆（Short-term Memory）** | **长期记忆（Long-term Memory）** |
| --- | --- | --- |
| **作用域** | 线程/会话范围记忆 (Thread-scoped)。与单个会话线程 (thread\_id) 绑定。 | 跨线程/会话记忆。存储在自定义命名空间 (namespace) 中，可被多个线程共享。 |
| **核心目的** | 保证单次对话的连贯性和上下文感知。 | 实现跨对话的个性化、知识积累和持续学习。 |
| **主要存储内容** | 图状态完整快照。 | 从交互中提炼的结构化知识（如用户事实、行为经验、优化规则）。 |
| **管理组件** | 检查点 (Checkpointer)，如 InMemorySaver、PyMySQLSaver。 | 存储 (Store)，如 InMemoryStore、PostgresStore。 |
| **访问方式** | 通过thread\_id 在config 中指定，每个super-step自动保存 | 在节点/工具中通过 Runtime.store 读写，需手动读写 |
| **典型应用场景** | 会话连续性、人机协同、时间旅行 | 用户偏好、知识积累、跨会话共享数据 |

## 4.3. **Store基本操作**

在将 Store 集成到 LangGraph 图之前，先理解 Store 本身的基本操作。**Store 可以脱离 LangGraph 图独立使用**——就像使用一个普通的键值数据库。

### **4.3.1. 初始化Store**

LangGrap中长期记忆通过存储（Store）组件来实现，Store允许你将记忆保存为JSON文档，并通过命名空间（namespace）和键（Key）进行组织和管理，便于后续的检索、更新与删除。

- **命名空间**（namespace）：类似于文件夹，用于对记忆进行逻辑分组（例如，按应用场景划分）。
- **键**（key）：命名空间内每个文档的唯一标识符。

Store存储支持基本的**put**（写入）、**get**（读取）、**search**（搜索）操作，如下案例中演示基于内存store存储的基本操作。

以上代码注意如下几点：

1. ("user\_001", "memories")是元组，元组的层级结构允许你用 ("user\_001",) 作为前缀匹配该用户的所有记忆类型，也可以精确匹配到 ("user\_001", "memories")。
2. 在同一个命名空间内，key 必须唯一；put 相同 key 会覆盖旧值。**推荐使用 UUID 作为 key**。
3. **value** 必须是**可以 JSON 序列化的字典结构**，不能存自定义 Python 对象。
4. InMemoryStore 在进程重启后数据丢失，仅适合开发测试，**生产环境应使用持久化 Store**。
5. store.search(ns) 默认 limit=10，最多返回 10 条；通过 limit 参数可以指定返回条数。
6. namespace 设计建议

namespace设计建议如下：

- 第一级用user\_id或org\_id，确保用户间天然隔离
- 第二级用语义化的分类名："memories"、"preferences"、"orders" 等
- 可以扩展到更多层级：("org\_1", "dept\_a", "projects")

### **4.3.2. 分页查询**

以上代码注意如下几点：

1. limit 和 offset 是控制返回数量的**标准分页参数**，和 SQL 的 LIMIT / OFFSET 语义一致。
2. 不同 Store 后端的默认排序不同，**InMemoryStore 按插入顺序返回**（最旧在前）；**PostgresStore 按 updated\_at 降序**（最新更新在前）。如果顺序重要，在客户端自行排序。
3. list\_namespaces 的 **max\_depth 用于控制命名空间层级深度**

### **4.3.3. 语义搜索**

除了通过 **key 精确查找**和 **namespace 前缀匹配**外，Store 还支持**语义搜索**——根据含义（而非精确文本）来查找相关记忆。比如用户问"我喜欢吃什么？"，不需要精确匹配"food"这个 key，Store 会根据语义找到最相关的记忆。

#### **4.3.3.1. 语义搜索原理-余弦相似度**

余弦相似度是一种**衡量两个向量方向相似程度的度量方法**，通过计算它们夹角的余弦值来评估相似性，广泛应用于文本分析、数据挖掘等领域‌。

余弦相似度的**数学本质是向量空间模型中夹角的余弦值**，计算公式为两个向量的点积除以它们的模长乘积。对于n维向量A和B，公式可表示为：

其值范围在-1到1之间，1表示完全相同，-1表示完全相反，0表示无关。

**余弦相似度典型应用场景**如下：

- **文本相似度计算‌**：将文档转化为词频向量后，通过余弦相似度比较内容相似性。‌‌
- **聚类分析‌**：衡量数据点在高维空间中的分布方向是否相近，常用于推荐系统或异常检测。

在LangGraph中，语义搜索的原理就是将**存入到Store中的文字通过Embedding Model（嵌入模型）转换成向量**，当用户进行查询时，将**用户的输入也转换成向量**，然后使用余弦相似度找出与用户输入最相似的内容。

特别注意：Store 在 put() 时立即计算并存储向量，search(query=...) 时只对查询文本做一次向量化，然后与已存储的向量做相似度匹配，存储在Store中的向量并不提供对外暴漏的API。

#### **4.3.3.2. 语义搜索代码**

在创建Store时通**过index参数配置并嵌入模型**，如下案例使用阿里云百炼（DashScope）的“text-embedding-v1”模型演示如何使用。

关于更多阿里云百炼提供的嵌入模型可以参考：<https://help.aliyun.com/zh/model-studio/embedding#ee47f9d186aa2>

以上代码注意如下几点：

1. 需要在env_utils.py文件中配置DASHSCOPE\_API\_KEY,可以通过“<https://bailian.console.aliyun.com/cn-beijing?tab=model#/api-key>” 获取apikey。
2. index 的三个参数：**embed**（嵌入模型实例）、**dims**（向量维度，必须和模型输出一致，text-embedding-v1 输出 1536 维）、**fields**（要嵌入的字段，"​" 表示整个 value 字典的所有值都会被嵌入，"" 会把整个 value 字典序列化成一条 JSON 字符串，生成一个向量）。
3. **query传入自然语言查询，Store 会自动将其转为向量**，与存储的记忆做余弦相似度计算。结果中**每条 SearchItem 多出一个 score 字段**（取值范围 -1 到 1，越大越相关）。
4. 不传 query 退化为普通列表查询,结果不带 score，按后端默认顺序返回，**不需要语义搜索时，不传 query 即可**，不需要额外配置。
5. 存数据时可以通过 **put(..., index=False) 让某条数据不参与语义搜索**（可被精确查询但不可被语义搜索命中），或通过 **put(..., index=["food\_preference"])** 只索引指定字段而非整个 value。

## 4.4. **在LangGraph中使用Store**

以上是 Store 的独立用法，下面演示在 LangGraph 图内部使用 Store ，在图执行时读写长期记忆。

如下案例构建的Graph通过 **builder.compile(store=store)** 将 Store 注入Graph图，**节点函数通过 Runtime 对象访问 Store**。

以上代码中注意如下几点：

1. Runtime 是自动注入的，只要在**节点函数参数中声明 runtime: Runtime[Context]**，LangGraph 会在执行时自动注入，不需要在 add\_node 时做任何特殊处理。
2. Context 是每次调用的动态数据，通过 **graph.invoke(..., context=Context(user\_id="..."))** 传入，**context 中的数据不会被 Checkpointer 持久化**，每次调用都需要显式传入。

## 4.5. **Store后端存储实现**

与 Checkpointer 类似，Store 也有相同的**后端实现**，例如InMemoryStore、PostgreStore、MongoDBStore、RedisStore，InMemoryStore适合开发、测试环境，后面的适合生产环境。

下面改造之前案例，使用PostgreStore存储Checkpoint和Store。

运行代码前，首先需要运行起来docker中的PostgreSQL:

然后运行代码效果与之前案例一样。

以上代码注意：各个Store存储使用方式与 InMemoryStore 完全相同，无论底层是什么存储后端，上层的 CRUD API 保持一致，切换后端只需修改初始化代码。

## 4.6. **Store综合案例**

前面各小节分别讲解了 Store 的基础 CRUD、语义搜索以及在 LangGraph 节点中通过 Runtime 读写 Store。本小节通过一个完整的业务案例，演示Checkpointer（短期记忆）+ Store（长期记忆）的配合使用，以及两种运行模式。

业务背景：一个电商平台的智能购物助手。用户在多轮对话中会透露自己的偏好（"我一般穿M码"、"预算2000以内"、"不喜欢红色"），助手需要将这些信息持久化为用户画像。下次用户换一个新会话再来，助手仍然能读取到之前的画像，给出个性化推荐，而不需要用户重复介绍自己。

### **4.6.2. langgraph dev部署运行**

在checkpointer中，我们启动langgraph dev使用自己的Checkpointer ，需要在langgraph.json中配置“checkpointer”，这样运行langgraph dev后会自动注入自己的checkpointer。

同样，如果想要使用Store，也需要在langgraph.json中配置“store”，这样运行langgraph dev后会自动注入自己的Store。

#### **4.6.2.2.** **checkpointer.py****代码**

checkpointer.py代码注意如下几点：

1. 自定义checkpointer中需要使用异步方式（因为langgraph dev服务启动后使用异步方式调用图，所以这里需要设置为异步），
2. @asynccontextmanager 装饰器将一个 async generator 函数转为异步上下文管理器，使得 get\_checkpointer() 可以用 async with 调用。yield checkpointer 之前的代码在进入 async with 块时执行（建立数据库连接），yield 之后的代码在退出 async with 块时执行（关闭连接）。

#### **4.6.2.3.** **store.py****代码**

和 checkpointer.py 结构完全一样，只是导入的是 AsyncPostgresStore，langgraph dev 同样走异步路径。

#### **4.6.2.4.** **graph.py****代码**

以上graph.py代码注意点如下：

1. compile() 既不传 checkpointer 也不传 store，两者都由 langgraph dev 从 langgraph.json 自动注入。
2. 在Graph首执行节点“process\_message”中从messages中获取数据时，需要注意messages 中的 Message 对象经过 HTTP 传输时被序列化为 dict，取 content 字段需要用 ["content"]。

#### **4.6.2.5.** **client.py****代码**

以上client.py代码注意如下几点：

1. 关于thread\_id，LangGraph dev中必须要求thread\_id是UUID格式。
2. thread\_id必须先在服务端注册然后再使用，“await client.threads.create(thread\_id=current\_thread\_id, if\_exists="do\_nothing")”就是 把 UUID 注册到服务端。
3. messages 中的 Message 对象经过 HTTP 传输时被序列化为 dict，取 content 字段需要用 ["content"]，Client传给Server端是这样，Server端把最终结果传给Client也是一样。
4. 可以通过“await client.store.search\_items(...)”获取长期记忆内容。其返回的是字典 {"items": [...]}，取结果列表需要用 resp["items"]。

#### **4.6.2.6. 案例运行**

**1. 启动PostgreSQL**

首先需要运行起来docker中的PostgreSQL:

**2. 启动LangGraph dev**

在项目中断启动LangGraph dev:

**3.** **启动client.py****，输入如下对话**

如果PostgreSQL中有表和数据，需要删除表，以免影响后续存储。
