> 来源：https://cloud.fynote.com/share/d/3VGfWhtJ  
> 抓取时间：2026-11-24  
> 说明：在线笔记导出为 Markdown，图片保留远程链接。

# 3. **Checkpointer短期记忆**

## 3.1. **Checkpointer介绍**

Checkpointer 是 LangGraph 的**线程级状态持久化机制**，它在图的每个步骤自动保存一份**图状态的完整快照**（checkpoint），并将这些快照组织在一个线程（thread）内。当图因为中断、故障或人工介入而暂停后，Checkpointer 负责从最近的 checkpoint 恢复状态，让图能从断点继续执行，而不是从头再来。

没有 Checkpointer 的 LangGraph 图，每次 invoke() 之间无法保持状态——上一次调用的消息历史、计算结果在调用结束后全部丢失，下一次调用只能在空白状态上从头开始。Checkpointer 让 LangGraph 图从"一次性脚本"变成了"有记忆、可恢复、可回溯的服务"。

特别注意：使用 LangGraph dev 部署时，平台会自动注入持久化的 Checkpointer，开发者不需要手动配置。本章的内容主要面向本地开发和自定义部署场景。

## 3.2. **核心概念**

在动手写代码之前，需要先理解三个相互关联的核心概念。它们之间的关系决定了 Checkpointer 的行为方式。

### **3.2.1. Thread(线程)**

**Thread 是组织 checkpoint 的基本容器**，用一个**唯一的 thread\_id 标识**，同一 thread 内的所有执行共享一份状态历史，不同 thread 之间完全隔离。

调用图时，通过 config 传入 thread\_id,这是使用 Checkpointer 的唯一入口:

注意：**thread\_id 是 Checkpointer 存储和检索 checkpoint 的主键**，没有它，Checkpointer 无法保存状态，也无法在中断后恢复执行。

### **3.2.2. checkpoint(检查点)**

Checkpoint 是图在执行过程中自动保存的状态快照。每执行完一步，LangGraph 就拍一张"照片"存下来，记录此刻**所有状态字段的值**、下一步要**执行节点**。我们不需要手动创建 checkpoint，只要编译图时传入了 Checkpointer，整个过程是**全自动**的。

StateSnapshot 关键字段如下：

| **字段**             | **类型**    | **含义**                                                    |
| ------------------ | --------- | --------------------------------------------------------- |
| **values**         | dict      | 此时所有状态channel 的值                                          |
| **next**           | tuple     | 下一步要执行的节点名，空 () 表示图执行完毕                                   |
| **config**         | dict      | 包含thread\_id、checkpoint\_id、checkpoint\_ns的checkpint信息    |
| **metadata**       | dict      | source（"input"/"loop"/"update"）、step（步号）、parents（父图的ck信息） |
| **parent\_config** | dict或None | 上一个checkpoint 的 config，第一个 checkpoint 为 None              |
| **tasks**          | tuple     | 此步待执行的任务                                                  |
| **interrupts**     | tuple     | 中断信号，常规执行完毕时为空，人机协同暂停时此处有内容                               |

Checkpointer 案例:编译带 Checkpointer 的图、指定 thread\_id、查看最新的checkpoint

以上代码需要注意如下几点：

1. InMemorySaver 是最简单的 Checkpointer 实现，将 checkpoint 存储在内存中，重启进程后这些 checkpoint 全部丢失。
2. 因为定义了 Annotated[list[str], add] 归并器，bar 的值是累积的。

### **3.2.3. Super-step(超级步)**

Super-step 是**图执行的"一拍"**，在这一拍内，**所有被调度的节点执行完毕（可能并行），然后 LangGraph 创建一个 checkpoint**，下一拍开始前，checkpoint 已经在存储中落盘。

以上代码还需注意如下几点：

1. get\_state\_history 返回顺序：最新 checkpoint 在最前面（**倒序**）。
2. 理解super-step的关键价值在于：时间旅行只能回到**super-step边界**（即checkpoint所在位置），不能回到某个节点执行到一半的状态。
3. 如果 A 和 B 是**并行**的（都从 START 出发），它俩就在同一拍里执行，都跑完这一拍才结束。如果其中 B 崩了而 A 成功了，A 的输出已经落盘（pending writes），恢复后只需重跑 B。

基于以上案例，**同一个thread\_id第二次调用时，图会从上次的状态继续追加**，而不是从空白状态开始。如下代码中直接使用相同的thread\_id继续进行invoke调用：

## 3.3. **状态的读取与修改**

LangGraph中还提供了**主动读取**和**手动修改**checkpoint状态的能力，这在实际业务中很重要：比如人工审批时，需要查看当前 Agent 的状态再决定是否放行；或者发现状态数据有问题，需要手动修正后让图继续执行。

### **3.3.1. 获取当前最新状态**

**graph.get\_state(config)** 返回该线程的最新 checkpoint 对应的 StateSnapshot。如果 config 中**指定了 checkpoint\_id**，则返回指定的 checkpoint。

### **3.3.2. 获取状态历史**

**graph.get\_state\_history(config)** 返回该线程所有 checkpoint 的迭代器，按时间倒序。实际业务中，get\_state\_history 最常见的用法是**按条件查找特定 checkpoint**——比如找到触发中断的那一步、找到某个节点执行前的状态等。

以上代码注意如下几点：

1. get\_state\_history **返回的是迭代器**，需要 list() 或 for 循环消费。
2. StateSnapshot 提供了 **next、metadata、tasks** 等结构化字段，条件筛选非常灵活。

### **3.3.3. 从历史Checkpoint重放状态**

除了查看历史状态，Checkpointer 还支持**时间旅行重放**：在 invoke() 时指定一个**历史的 checkpoint\_id**，图会从该 checkpoint 之后重新执行节点——之前节点的**结果直接复用**，之后的节点（包括 LLM 调用和中断）重新运行。

如下示例中是LangGraph中基于过去的某个checkpoint进行重放。

可以看到基于step1进行checkpoint重放，node\_a节点没有执行，只有node\_b节点执行。

### **3.3.4. 手动修改状态**

**graph.update\_state(config, values)** 创建一个新的 checkpoint，其中包含你指定的状态更新。它不修改原有 checkpoint（checkpoint 是不可变的），而是在**历史链上追加一个新 checkpoint**。

update\_state的**核心用途**：

- 人机协同：人工审批后，将审批结果注入图状态，然后让图从更新后的位置继续执行

案例：手动修改状态，并基于某个节点进行状态分支。

以上代码注意如下几点：

1. update\_state不修改原checkpoint,会创建一个新checkpoint，其metadata["source"]为"**update**"，parent\_config指向当前最新 checkpoint，原有 checkpoint 链完整保留。
2. **update\_state返回新的config**，这个config中包含了新checkpoint的checkpoint\_id可以继续用于后续操作。

## 3.4. **持久化模式（Durability Modes）**

持久化模式控制在图执行过程中，checkpoint 数据何时写入存储后端。LangGraph 提供了三种模式，在性能和可靠性之间提供不同的权衡。

持久化三种模式对比如下：

| **对比/模式**        | **exit**              | **async（默认）**            | **sync**                |
| ---------------- | --------------------- | ------------------------ | ----------------------- |
| **写入时机**         | 仅在图执行退出时（正常/异常/中断）    | 下一步执行时异步写入上一步的checkpoint | 每步开始前同步写入上一步的checkpoint |
| **性能**           | 最高                    | 中等                       | 最低                      |
| **checkpoint数量** | 只保留最终                 | 全部保留                     | 全部保留                    |
| **可靠性**          | 最低（中间状态全部丢弃，进程崩溃无法恢复） | 较高（进程崩溃可能丢最后一个）          | 最高（每步都确保落盘）             |

案例：演示三种模式使用。

以上代码注意如下几点：

1. **exit模式中间状态全部丢弃**，意味着 get\_state\_history 只能看到最后一个 checkpoint，时间旅行、容错恢复都无从谈起。
2. 对InMemorySaver来说，sync和async几乎没有性能差异（内存写入都是同步的），区别在 PostgreSQL 等远程后端上才会体现。
3. 生产环境建议不要用 exit，除非你的图是纯无状态的批处理任务且你确定永远不需要查看中间状态，对**时效性要求高的用"async"**，金融等关键业务用"sync"。

## 3.5. **Checkpoint存储实现**

在之前学习中，LangGraph将checkpint存储在内存中，使用的是InMemorySaver，这是LangGraph中checkpoint实现的一种方式，仅适用于开发测试场景，对于生成环境Checkpoint的持久化存储尤为重要。LangGraph 提供了如下几种主要的 Checkpointer 实现，分别对应不同的环境和使用场景。

| **实现**            | **使用场景**                                                |
| ----------------- | ------------------------------------------------------- |
| **InMemorySaver** | 将Checkpoint存储在内存中，适用于**开发测试**、实验场景                      |
| **SqliteSaver**   | 将Checkpoint存储在SQLite文件中，适用于**本地开发**、**单机部署LangGraph**场景 |
| **MySQLSaver**    | 将Checkpoint存储在MySQL中，适用于**生产环境**、**多实例部署**场景。           |
| **PostgresSaver** | 将Checkpoint存储在PostgreSQL中，适用于**生产环境**、**多实例部署**场景。      |

特别注意：持久化存储支持的数据库可以通过“https://pypi.org/search/[”查看，搜索“langgraph-checkpoint-\*”查看对应需要安装的依赖和使用方式。](https://pypi.org/search/?o=&q=langgraph-checkpoint&page=2”查看，搜索“langgraph-checkpoint-*”查看对应需要安装的依赖和使用方式。)

### **3.5.1. PostgreSQL搭建与操作**

PostgreSQL（简称 Postgres）是一个开源的对象-关系型数据库管理系统（ORDBMS），由全球开发者社区维护，拥有超过 35 年的活跃开发历史。它被广泛认为是"世界上最先进的开源关系型数据库"，以可靠性、功能丰富性和 SQL 标准兼容性著称。

PostgreSQL中有如下几个核心概念：

- Cluster（实例）:PostgreSQL 把一个由单个服务进程管理的所有数据库统称为一个实例，例如：在Docker中启动一个PostgreSQL容器就是一个实例。
- Database（数据库）:一个实例下可以有多个数据库，每个数据库之间物理隔离，与MySQL不同，PostgreSQL 中两个数据库之间不能直接 JOIN，需要通过 Foreign Data Wrapper 扩展才能跨库查询。
- **Schema**：Schema是数据库内部的一个逻辑命名空间。可以把它理解为数据库内部的"文件夹"。同一个数据库里，public.orders 和 archive.orders 是同名的两张表，因为它们在各自的 Schema 下，互不冲突。而在mysql同一个数据库中表名必须全局唯一。
- Table：数据表。
- Column:数据列。

#### **3.5.1.1. PostgreSQL搭建**

以上命令首次执行会先拉取postgresql的镜像，然后启动。以上命令解释如下：

| **参数** | **含义** |
| --- | --- |
| **docker run** | 创建并启动一个新容器 |
| **-d** | detach，后台运行容器，不占用当前终端 |
| **--name** | 给容器起个名字，后续用 docker stop​&lt;xx&gt;等命令操作它，不用记容器 ID |
| **-p** | port 端口映射。宿主机端口:容器内端口。PostgreSQL 的默认端口是 5432 |
| **-e** | environment，设置容器内环境变量。POSTGRES\_PASSWORD是必填项。POSTGRES\_DB表示首次启动时，自动创建一个名为langgraph\_db的数据库 |
| **-v** | volume，数据卷挂载。卷名:容器内路径。/var/lib/postgresql/data 是PostgreSQL 存放数据文件的目录。挂载后，即使docker rm删了容器，数据还在postgres\_data这个卷里。注意：postgre16版本前必须挂载这个具体路径，不能挂载其父目录/var/lib/postgresql |
| **--shm-size** | 共享内存大小。PostgreSQL 用共享内存做进程间通信，Docker 默认只给 64MB，不够用时会报错。 |
| **--restart** | 重启策略。unless-stopped= 容器异常退出时 Docker 自动重启它；除非你手动 docker stop。服务器重启后 Docker 也会自动拉起来这个容器 |
| **postgres:16** | 镜像名。16= PostgreSQL 16 版本 |

#### **3.5.1.2. 操作PostgreSQL命令**

psql连接数据库验证参数解释如下：

| **参数** | **含义** |
| --- | --- |
| **docker exec** | 在已运行的容器内执行一条命令 |
| **-it** | 进入可交互的命令行界面 |
| **postgres16** | 容器名，就是docker run时--name指定的 |
| **psql** | PostgreSQL自带的命令行客户端 |
| **-U postgres** | User，以postgres用户身份连接 |
| **-d langgraph\_db** | database，连接到langgraph\_db数据库 |

#### **3.5.1.3. Navicate操作PostgreSQL**

按照如下操作通过Navicate连接PostgreSQL。

### **3.5.2. InMemorySaver**

### **3.5.3. SqliteSaver**

SqliteSaver 将 checkpoint 持久化到本地的 SQLite 文件，重启不丢。适用于本地开发、单机部署的小型应用。不适用于多实例并发写入（SQLite 的写锁限制），生产级高并发场景建议用 PostgresSaver。

使用SqliteSaver需要安装如下依赖：

案例：使用SqliteSaver存储Checkpoint。

以上代码当运行第一次时，在当前代码目录下会生成“checkpoints.db”文件，当第二次运行后会从该文件中获取到上次运行的状态，基于上次状态进行更新状态。

以上代码需要注意“sqlite3.connect("checkpoints.db", check\_same\_thread=False)”中的check\_same\_thread参数设置为False表示允许多个线程安全地共享同一个连接对象。

### **3.5.4. MySQLSaver**

MySQLSaver 适合生产环境的多实例部署场景，可用于需要高可用和数据持久化的环境。使用MySqlSaver需要在对应环境中先安装如下依赖：

案例:使用MySqlSaver存储Checkpoint。

以上代码连续运行两次效果与SqliteSaver中的结果一样，但需要注意如下几点：

1. “with PyMySQLSaver.from\_conn\_string(DB\_URI) as checkpointer:”通过连接字符串DB\_URI创建与MySQL数据库的持久化连接，用于管理对话状态检查点的存储。
2. 使用mysql存储短期记忆需要提前在数据库中创建对应的数据库，然后代码首次运行执行“checkpointer.setup()”（首次运行需要，首次运行后可以不再执行该代码）会自动在该数据库中创建对应数据库表。

### **3.5.5. PostgreSaver**

PostgresSaver 适合生产环境的多实例部署场景，使用PostgreSaver之前需要在对应的python环境中安装如下依赖：

案例：使用PostgreSaver存储Checkpoint。

以上代码连续运行两次效果与MySQLSaver中的结果一样且代码编写方式与MySQLSaver几乎一样。

## 3.6. **Checkpoint案例**

前面各小节分别讲解了 Checkpointer 的核心概念、状态读写 API、持久化模式和checkpoint选型。本小节通过一个完整的业务案例，演示在langgraph中两种方式使用PostgreSQL存储checkpoint：直接 **Python 脚本运行**和使用 **langgraph dev 部署运行**。

业务背景：公司客服中心每天收到大量用户消息，包括退款投诉、技术问题、业务咨询、意见建议。人工客服处理不过来的核心痛点是：每条消息先要花时间判断"这人到底想干什么"。本案例做的事情就是：用户发消息 → LLM 自动识别意图 → 按意图路由到不同的处理部门 → LLM 生成回复。

整个流程是确定的，LLM 只在特定节点被调用（识别意图、生成回复），而不是自主决定整个流程，所以我们这里使用LangGraph来实现这个业务需求。

运行代码前，首先需要运行起来docker中的PostgreSQL:

如果PostgreSQL中有表和数据，需要删除表，以免影响后续存储。

### **3.6.1. python脚本直接运行**

这种模式适合本地开发和调试，所有组件（图定义、Checkpointer、调用逻辑）都在一个 .py 文件中。**Checkpointer 直接在代码里创建并传给 compile()**。

当多次重复运行代码后，可以看到最终每个thread\_id输出的result['messages']会有之前的状态。

### **3.6.2. langgraph dev 部署运行**

如果要对外提供服务（前端页面调用、其他微服务调用），需要部署为 HTTP API，可以通过langgraph dev 把编译好的 graph 暴露为 REST API，同时提供一个 Studio Web UI 用于可视化调试。

**langgraph dev 会自动注入一个 Checkpointer**，默认是存储在内存中，如果我们启动langgraph dev使用自己的Checkpointer 需要在langgraph.json中配置“checkpointer”，这样运行langgraph dev后会自动注入自己的checkpointer替换原有的内存Checkpointer。

#### **3.6.2.1. langgraph.json代码**

首先在langgraph.json中增加如下代码

以上配置注意如下几点：

1. graphs 下的 key（如 "langgraph\_checkpoint"）是客户端的Graph图名，后续client要调用该Graph图名来指定执行对应的Graph图。
2. checkpointer.backend配置为**custom**表示使用自己的checkpointer，**“path**”表示自己checkpointer实现的类以及获取自定义checkpointer的方法。增加的该配置就是告诉LangGraph用哪个文件提供 Checkpointer。

#### **3.6.2.2.** **checkpointer.py 代码**

checkpointer.py代码注意如下几点：

1. 自定义checkpointer中需要使用**异步**方式（因为langgraph dev服务启动后使用异步方式调用图，所以这里需要设置为异步），
2. **@asynccontextmanager 装饰器**将一个 async generator 函数转为异步上下文管理器，使得 get\_checkpointer() 可以用 async with 调用。yield checkpointer 之前的代码在进入 async with 块时执行（建立数据库连接），yield 之后的代码在退出 async with 块时执行（关闭连接）。

#### **3.6.2.3.** **graph.py 代码**

以上graph.py代码注意点如下：

1. compile()不传checkpointer，langgraph dev从langgraph.json读取配置自动注入。

#### **3.6.2.4.** **client.py 代码**

以上client.py代码注意如下几点：

1. 关于thread\_id，LangGraph dev中必须要求**thread\_id是UUID格式**。
2. thread\_id必须**先在服务端注册然后再使用**，“await client.threads.create(thread\_id=current\_thread\_id, if\_exists="do\_nothing")”就是 把 UUID 注册到服务端。

#### **3.6.2.5. 案例运行**

**1. 启动PostgreSQL**

首先需要运行起来docker中的PostgreSQL:

**2. 启动LangGraph dev**

在项目中断启动LangGraph dev:

**3.** **启动client.py****，输入如下对话**

重启client后，再次对话，只要thread\_id相同，之前保存的状态也可以看到。
