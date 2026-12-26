# Flume & DataX 知识总结 - 2026-10-09

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段二面试真题](/bigdata/interview-stage2)

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段二](/bigdata/) | MOC 枢纽页 |
| [数仓维度建模理论知识总结](/bigdata/warehouse-modeling) | 前置：ETL 抽取环节的两种典型实现——Flume 负责日志类采集，DataX 负责异构数据源离线同步 |
| [HDFS 知识总结](/bigdata/hdfs) | 下游：Flume HDFS Sink、DataX HDFSWriter 的落地存储 |
| [Hive 知识总结](/bigdata/hive) | 下游：采集/同步数据最终入 Hive 表，供 ODS → DWD 加工 |
| [YARN 知识总结](/bigdata/yarn) | 关联：采集作业与数仓加工作业共享集群资源调度 |
| [Shell 脚本编程知识总结](/ops/shell) | 基础：Flume / DataX 的启动、配置检查与日志排查依赖 Shell |

> 来源：`01-课件/Flume&DataX/`（Flume.pdf、DataX.pdf）及其文本整理稿 `Flume&DataX.md`；主题：Flume 体系架构与事务机制 → Source/Sink/Interceptor 配置 → Flume 互连/故障转移/负载均衡 → 自定义 Interceptor → DataX 框架与作业配置 → DataX-Web。
>
> 范围说明：讲义开头标注「只需要掌握作用、操作、安装（省略）」，故本文**不收录安装步骤**，以**作用（是什么、为什么）**与**操作（配置与运行）**为主线。
>
> 配套课件：Flume.pdf、DataX.pdf

---

## 1. 两个工具的分工定位 ★

> 来源：原文 §1.1、§2.1.1

整个数据链路中，**采集**与**同步**是两类不同的问题，Flume 与 DataX 各占一头：

| 维度 | Flume | DataX |
|------|-------|-------|
| 定位 | 分布式**实时日志采集、聚合、传输**系统 | 阿里开源的**异构数据源离线同步**工具 |
| 数据形态 | **文本型数据**（日志），以 Event 为单位 | 结构化数据（表 / 文件），以 Record 为单位 |
| 驱动方向 | 数据源**主动流向**存储系统（流式） | Reader 拉取 → Writer 写入（批式同步） |
| 时效 | **实时 / 准实时**（Event 落地即传） | **离线**（按作业周期跑批） |
| 目标端 | HDFS、Kafka、HBase 等 | 任意 Reader/Writer 插件组合（关系库、HDFS、Hive 等） |
| 可靠性机制 | **事务**（putList / takeList）+ Channel 持久化 | 多层次**容错重试** + 脏数据探测 |
| 架构特点 | 流式架构，灵活简单；高可靠、高可用、可扩展 | 插件化框架（Reader / Framework / Writer） |

> 一句话记忆：**Flume 管"日志怎么流进来"，DataX 管"数据怎么搬过去"。**

---

## 2. Flume 体系架构与核心组件 ★★

> 来源：原文 §1.2

### 2.1 核心组件

| 组件 | 说明 |
|------|------|
| **Client** | 生产数据的客户端，运行在一个**独立的线程**中 |
| **Event** | **一个数据单元**，由**消息头（Header）+ 消息体（Body）** 组成；可以是日志记录、Avro 对象等 |
| **Flow** | Event 从源点到达目的点的**迁移的抽象** |
| **Agent** | 一个独立的 **Flume 进程**，内部包含 Source、Channel、Sink 三个组件 |

**Agent 三大件：**

| 组件 | 职责 | 线程模型 |
|------|------|----------|
| **Source** | 数据收集组件，从 Client 收集数据并**传递给 Channel** | 自身线程运行 |
| **Channel** | 中转 Event 的**临时存储**，连接 Source 与 Sink，**类似一个消息队列** | —— |
| **Sink** | 从 Channel 中**读取并移除** Event，传递到 Flow Pipeline 中的下一个 Agent（如果有的话） | **运行在一个独立线程** |

### 2.2 Interceptor（拦截器）

当需要对数据**过滤、处理**时，除了在 Source、Channel、Sink 中改代码，Flume 提供了拦截器；拦截器同样是 **chain 形式**（可串联多个）。

- **位置**：**Source 与 Channel 之间**。
- **机制**：为 Source 指定拦截器后，拦截器中会拿到 Event，可按需求决定**保留还是抛弃**——**被抛弃的数据不会进入 Channel**。

### 2.3 数据流全景

```mermaid
flowchart LR
    C["Client<br/>生产数据"] --> S["Source<br/>收集"]
    S --> I["Interceptor<br/>过滤/加工"]
    I --> CH["Channel<br/>临时存储（类消息队列）"]
    CH --> K["Sink<br/>读取并移除"]
    K --> T["HDFS / Kafka / HBase"]
    K -.->|Avro| S2["下一个 Agent 的 Source"]
    style I fill:#fff3e0,stroke:#ff9800,color:#1f2937
    style CH fill:#e3f2fd,stroke:#1e88e5,color:#1f2937
```

> 记忆锚点：**Source 只负责收，Channel 只负责存，Sink 只负责发；拦截器夹在 Source 与 Channel 中间做质检。**

---

## 3. Flume 事务与可靠性 ★★★

> 来源：原文 §1.3

Flume 可靠性的根基是**事务**：Source 把数据放进 Channel、Sink 从 Channel 取走数据，各自都在事务中完成，从而保证**点到点可靠传递**。

### 3.1 推送事务（Source → Channel）

| 步骤 | 动作 |
|------|------|
| **doPut** | 把**批数据**写入临时缓冲区 **putList** |
| **doCommit** | 检查 **Channel 容量是否足够**；足够则把 putList 里的数据发送到 Channel |
| **doRollBack** | 如果 Channel 容量不够，则把数据**回滚到 putList** |

### 3.2 拉取事务（Channel → Sink）

| 步骤 | 动作 |
|------|------|
| **doTake** | 把数据读取到临时缓冲区 **takeList** |
| **doCommit** | 检查**数据是否发送成功**；成功则把 Event 从 takeList 中移除 |
| **doRollBack** | 如果**发送失败**，则把 takeList 的数据**回滚到 Channel** |

> 对照记忆：**put 事务防"Channel 装不下"，take 事务防"Sink 发不出去"**；两者的回滚方向正好相反。

### 3.3 可靠性（Reliability）

- **只有当 Sink 接收到"数据落地完成"的信息之后，才会将数据从通道中删除。**
- Event 在**每个 Agent 上的一个 Channel 中上游**，然后被传递到流中的下一个 Agent 或终端存储库（如 HDFS）。
- **仅当 Event 存储在下一个 Agent 的 Channel 或终端存储库之后，才将其从当前 Channel 删除**——这就是 Flume **单条消息传递语义（点对点）** 提供**流端到端可靠性**的方式。
- 数据传输的单位**不是 byte，而是一个个 Event**；Source 与 Sink 分别在事务中封装"存入 Channel / 从 Channel 取出"的动作。
- **多条流的情况下**：上一条流的 **Sink** 与下一条流的 **Source** 都各自运行事务，确保数据安全地存储在下一条流的 Channel 中。

### 3.4 可恢复性（Recoverability）

> 数据一旦丢失，**只有以磁盘方式存储**才能找回。Event 在 Channel 中恢复，由该 Channel 管理故障恢复。

| Channel 类型 | 存储介质 | 特点 |
|--------------|----------|------|
| **File Channel**（持久化文件通道） | 本地文件系统 | **支持从故障中恢复**；进程死亡后数据仍可找回 |
| **Memory Channel**（内存通道） | 内存队列 | **速度更快**；但 Agent 进程死亡时，仍留在内存通道中的 Event **无法恢复** |

> 权衡口诀：**Memory 快但会丢，File 稳但稍慢**——生产日志采集通常选 File Channel 保证不丢数据。

---

## 4. Flume 操作：配置与 Source 选型 ★★

> 来源：原文 §1.4.1、§1.4.2

### 4.1 基本流程（两步）

**① 配置 Agent**（创建 `.conf` 文件并声明三大组件）

```properties
## 基础配置：定义 a1 的三个组件的名称
a1.sources = r1
a1.sinks = k1
a1.channels = c1

## 定义 Source 的类型
a1.sources.r1.type = netcat
a1.sources.r1.bind = localhost
a1.sources.r1.port = 44444
## 定义 Channel 的类型
a1.channels.c1.type = memory
a1.channels.c1.capacity = 1000
a1.channels.c1.transactionCapacity = 100
## 定义 Sink 的类型
a1.sinks.k1.type = logger

## 组装 source channel sink
a1.sources.r1.channels = c1
a1.sinks.k1.channel = c1
```

**② 启动 Flume**

```bash
flume-ng agent -n a1 -c conf -f ${FLUME_HOME}/options/配置文件名.conf -Dflume.root.logger=INFO,console
```

| 参数 | 含义 |
|------|------|
| `-n a1` | 指定 **Agent 名称**（必须与配置文件中前缀 `a1.` 一致） |
| `-c conf` | 指定 Flume 自身的 **conf 目录** |
| `-f xxx.conf` | 指定**自定义配置文件路径** |
| `-Dflume.root.logger=INFO,console` | 把日志级别设为 INFO 并**输出到控制台**，便于观察 |

### 4.2 Source 类型对比（文件读取）

| Source 类型 | 核心特点 | 缺点 | 适用场景 |
|-------------|----------|------|----------|
| **Exec** | **自定义读取命令**，比较灵活 | **无法断点续传** | 简单一次性采集，**生产不推荐** |
| **Spooling Dir** | **监控文件夹中的新文件**；读完文件后缀**追加 `.COMPLETE`** 标记 | 文件标记完成后，**即使追加新数据也不会读取**，不能实时监听文件增量 | 上传一次性完整文件，**不支持日志持续追加** |
| **TailDir** | 可**同时监控多个文件**，**实时拉取新增数据**；偏移量保存在 **position file**，重启后**断点续传、数据不丢失** | 配置项略多 | **生产环境日志采集首选** |

**TailDir Source 配置示例：**

```properties
## 定义 Source 的类型 -- TailDir Source
a1.sources.r1.type = TAILDIR
a1.sources.r1.positionFile = /var/yjx/flume/taildir2logger_position.json
a1.sources.r1.filegroups = f1 f2
a1.sources.r1.filegroups.f1 = /root/log1/baidu.log
a1.sources.r1.headers.f1.headerKey1 = baidu
a1.sources.r1.filegroups.f2 = /root/log2/.*log.*
a1.sources.r1.headers.f2.headerKey1 = f2key1
a1.sources.r1.headers.f2.headerKey2 = f2key2
a1.sources.r1.fileHeader = true
```

> 要点：`filegroups` 声明**组名列表**，`filegroups.f1` 用**正则**描述文件路径；`headers.f1.*` 为该组 Event 的 Header 打固定标记，便于下游按来源区分数据；**`positionFile` 是断点续传的关键**，丢失它等于丢失续传能力。

---

## 5. Flume 操作：拦截器与 HDFS Sink ★★

> 来源：原文 §1.4.3、§1.4.4

### 5.1 内置拦截器一览

**位置**：Source 与 Channel 之间，对数据做过滤、预处理。

| 拦截器 | 作用 | 修改位置 |
|--------|------|----------|
| **timestamp** | 添加时间戳 | Header |
| **host** | 添加主机名 / IP 地址 | Header |
| **static** | 添加固定字段 | Header |
| **UUID** | 生成唯一 ID | Header |
| **search_replace** | 替换内容 | **Body** |
| **regex_filter** | 过滤数据 | **Event** |

> 分类记忆：**前四个动 Header（打标记），search_replace 动 Body（改内容），regex_filter 决定 Event 的去留（存或弃）。**

```properties
## 定义拦截器（chain 形式，按声明顺序执行）
a1.sources.r1.interceptors = ts hn sc ud sr rf
## 时间戳拦截器
a1.sources.r1.interceptors.ts.type = timestamp
## 主机拦截器
a1.sources.r1.interceptors.hn.type = host
## 静态拦截器
a1.sources.r1.interceptors.sc.type = static
a1.sources.r1.interceptors.sc.key = master
a1.sources.r1.interceptors.sc.value = liyi
## UUID 拦截器
a1.sources.r1.interceptors.ud.type = org.apache.flume.sink.solr.morphline.UUIDInterceptor$Builder
a1.sources.r1.interceptors.ud.headerName = uuid
a1.sources.r1.interceptors.ud.prefix = why--
## 替换拦截器
a1.sources.r1.interceptors.sr.type = search_replace
a1.sources.r1.interceptors.sr.searchPattern = ^bigdata.*
a1.sources.r1.interceptors.sr.replaceString = yjxxt
## 正则拦截器
a1.sources.r1.interceptors.rf.type = regex_filter
a1.sources.r1.interceptors.rf.regex = .*message.*
a1.sources.r1.interceptors.rf.excludeEvents = true
```

### 5.2 HDFS Sink

**作用**：将 Event 写入 HDFS。目前支持**创建文本文件和序列文件**，且两种文件类型**均支持压缩**。

- **滚动（roll）**：文件可根据**经过的时间、数据大小或事件数量**定期滚动（关闭当前文件并创建新文件）。
- **分桶 / 分区**：可根据**时间戳或事件来源机器**等属性对数据分桶。
- **格式转义序列**：HDFS 目录路径可包含格式转义序列，HDFS Sink 会将其**替换为用于存储 Event 的目录 / 文件名**（如 `%Y%m%d/%H%M`）。

```properties
## 定义 Sink 的类型
a1.sinks.k1.type = hdfs
a1.sinks.k1.hdfs.path = hdfs://hdfs-yjx/flume/baidu/%Y%m%d/%H%M

## 每隔 60s 或者文件大小超过 10KB 的时候产生新文件
## hdfs 有多少条消息时新建文件，0 表示不基于消息个数
a1.sinks.k1.hdfs.rollCount = 0
## hdfs 创建多长时间新建文件，0 表示不基于时间
a1.sinks.k1.hdfs.rollInterval = 60
## hdfs 多大时新建文件，0 表示不基于文件大小
a1.sinks.k1.hdfs.rollSize = 10240

## 当目前被打开的临时文件在指定时间（秒）内没有任何数据写入，
## 则将该临时文件关闭并重命名成目标文件
a1.sinks.k1.hdfs.idleTimeout = 3
a1.sinks.k1.hdfs.fileType = DataStream
a1.sinks.k1.hdfs.useLocalTimeStamp = true

## 每五分钟生成一个目录：
## 是否启用时间上的“舍弃”，类似“四舍五入”；启用后会影响除 %t 外的其他所有时间表达式
a1.sinks.k1.hdfs.round = true
## 时间上进行“舍弃”的值
a1.sinks.k1.hdfs.roundValue = 5
## 时间上进行“舍弃”的单位，包含：second、minute、hour
a1.sinks.k1.hdfs.roundUnit = minute
```

> 三个 roll 参数是**并列触发条件**，任一条满足即滚动；把不需要的条件设为 `0` 即关闭该条件。上例实际含义是**满 60 秒或超过 10KB 就切文件**。

---

## 6. Flume 多 Agent 协作：互连 / 故障转移 / 负载均衡 ★★

> 来源：原文 §1.4.5、§1.4.6、§1.4.7

### 6.1 三者对比

| 模式 | 解决的问题 | 核心机制 | 数据走向 |
|------|------------|----------|----------|
| **Flume 互连** | 多级数据采集与传输 | **Avro Sink → Avro Source**（前一个 Agent 的 Sink 发，后一个的 Source 收） | 单链路串联 node01 → node02 |
| **故障转移**（failover） | **节点宕机导致服务不可用** | Sink Group + `processor.type = failover` + **优先级** | 同一条流只走**优先级最高**的可用 Sink |
| **负载均衡**（load_balance） | **单节点处理压力过大**、提升采集吞吐 | Sink Group + `processor.type = load_balance` + **selector 选择器** | Event **分发到多个下游 Agent** |

### 6.2 Flume 互连配置

**node01**（发送端：netcat Source → memory Channel → **Avro Sink**）

```properties
a1.sources = r1
a1.sinks = k1
a1.channels = c1
## Source 类型
a1.sources.r1.type = netcat
a1.sources.r1.bind = localhost
a1.sources.r1.port = 44444
## Channel 类型
a1.channels.c1.type = memory
a1.channels.c1.capacity = 1000
a1.channels.c1.transactionCapacity = 100
## Sink 类型：Avro，指向 node02
a1.sinks.k1.type = avro
a1.sinks.k1.hostname = node02-Ip
a1.sinks.k1.port = 22222
## 组装
a1.sources.r1.channels = c1
a1.sinks.k1.channel = c1
```

**node02**（接收端：**Avro Source** → memory Channel → logger Sink）

```properties
a1.sources = r1
a1.sinks = k1
a1.channels = c1
## Source 类型：Avro，监听端口需与上游 Sink 一致
a1.sources.r1.type = avro
a1.sources.r1.bind = node02-IP
a1.sources.r1.port = 22222
## Channel 类型
a1.channels.c1.type = memory
a1.channels.c1.capacity = 1000
a1.channels.c1.transactionCapacity = 100
## Sink 类型
a1.sinks.k1.type = logger
## 组装
a1.sources.r1.channels = c1
a1.sinks.k1.channel = c1
```

> 联调要点：**上游 Sink 的 `port` 必须等于下游 Source 的 `port`**；下游 Source 的 `bind` 必须是下游机器可被访问的地址。

### 6.3 故障转移配置

**目标**：保证**至少一个接收器可用**，解决节点宕机导致服务不可用的问题。

```properties
# 定义 a1 的三个组件的名称
a1.sources = r1
a1.channels = c1
a1.sinkgroups = g1
a1.sinks = k1 k2
# 定义 Source 的类型
a1.sources.r1.type = netcat
a1.sources.r1.bind = localhost
a1.sources.r1.port = 44444

# 设置 sink 组故障转移
a1.sinkgroups.g1.processor.type = failover
# 设置 sink 组中 sink 的优先级，绝对值越大优先级越高，较高优先级值的 Sink 较早被激活
a1.sinkgroups.g1.processor.priority.k1 = 100
a1.sinkgroups.g1.processor.priority.k2 = 200
# 失败的 sink 的最大退避时间（毫秒），默认 30000，即 30 秒
a1.sinkgroups.g1.processor.maxpenalty = 5000

# 定义 Sink 的类型
a1.sinks.k1.type = avro
a1.sinks.k1.hostname = node02-IP
a1.sinks.k1.port = 44102
a1.sinks.k2.type = avro
a1.sinks.k2.hostname = node03-IP
a1.sinks.k2.port = 44103
# 定义 Channel 的类型
a1.channels.c1.type = memory
a1.channels.c1.capacity = 1000
a1.channels.c1.transactionCapacity = 100
# 组装 source channel sink
a1.sources.r1.channels = c1
a1.sinkgroups.g1.sinks = k1 k2
a1.sinks.k1.channel = c1
a1.sinks.k2.channel = c1
```

> node02、node03 侧按 **6.2 的互连接收端**正常配置即可（Avro Source 监听各自端口 44102 / 44103）。

### 6.4 负载均衡配置

**目标**：通过**多个 Sink 将 Event 分发到多个下游 Agent**，解决单节点处理压力过大的问题，提高采集吞吐能力。

```properties
# 定义 a1 的三个组件的名称
a1.sources = r1
a1.channels = c1
a1.sinkgroups = g1
a1.sinks = k1 k2

# 定义负载均衡
a1.sinkgroups.g1.processor.type = load_balance
a1.sinkgroups.g1.processor.backoff = true
a1.sinkgroups.g1.processor.selector = round_robin

# 定义 Source 的类型
a1.sources.r1.type = netcat
a1.sources.r1.bind = localhost
a1.sources.r1.port = 44444
# 定义 Sink 的类型
a1.sinks.k1.type = avro
a1.sinks.k1.hostname = node02-IP
a1.sinks.k1.port = 33102
a1.sinks.k2.type = avro
a1.sinks.k2.hostname = node03-IP
a1.sinks.k2.port = 33103
# 定义 Channel 的类型
a1.channels.c1.type = memory
a1.channels.c1.capacity = 1000
a1.channels.c1.transactionCapacity = 100
# 组装 source channel sink
a1.sources.r1.channels = c1
a1.sinkgroups.g1.sinks = k1 k2
a1.sinks.k1.channel = c1
a1.sinks.k2.channel = c1
```

> 关键差异：故障转移靠**优先级 + 退避时间**（同一时刻只有一个 Sink 工作），负载均衡靠**选择器 + backoff**（多个 Sink 轮转分担）。

---

## 7. 自定义 Interceptor ★

> 来源：原文 §1.5

### 7.1 实现过程（五步）

Flume Interceptor 是用于在数据流传输期间对事件进行**修改或转换**的组件。

1. 实现 `org.apache.flume.interceptor.Interceptor` 接口。
2. 重写四个方法：`initialize()`（初始化）、`intercept(Event)`（处理**单个**事件）、`intercept(List<Event>)`（处理**多个**事件）、`close()`（关闭资源）。
3. 创建 `Builder` **内部类**，实现 `Interceptor.Builder` 接口，用于创建拦截器实例。
4. 把代码**打包成 JAR 包，放到 Flume 的 lib 目录下**。
5. 在 Flume 的**配置文件中指定拦截器的类型和参数**。

### 7.2 Maven 依赖与代码实现

```xml
<dependency>
    <groupId>org.apache.flume</groupId>
    <artifactId>flume-ng-core</artifactId>
    <version>1.11.0</version>
</dependency>
```

```java
import org.apache.flume.Context;
import org.apache.flume.Event;
import org.apache.flume.interceptor.Interceptor;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class Hello01Interceptor implements Interceptor {
    // 声明一个存放事件的 List
    private List<Event> eventList;

    @Override
    public void initialize() {
        // 声明对象
        eventList = new ArrayList<>();
    }

    @Override
    public Event intercept(Event event) {
        // 获取请求头信息
        Map<String, String> headers = event.getHeaders();
        // 获取请求体信息
        String body = new String(event.getBody());
        // 根据自己的需求处理数据
        headers.put("length", String.valueOf(body.length()));
        // 根据自己的需求操作数据
        event.setBody((body + "-yjxxt").getBytes());
        // 返回处理后的结果
        return event;
    }

    @Override
    public List<Event> intercept(List<Event> list) {
        // 清空历史记录
        eventList.clear();
        // 依次处理数据
        for (Event event : list) {
            eventList.add(intercept(event));
        }
        // 返回结果
        return eventList;
    }

    @Override
    public void close() {
    }

    /**
     * 通过该静态内部类来创建自定义对象供 flume 使用，
     * 实现 Interceptor.Builder 接口，并实现其抽象方法
     */
    public static class Builder implements Interceptor.Builder {

        /** 该方法主要用来返回创建的自定义类拦截器对象 */
        @Override
        public Interceptor build() {
            return new Hello01Interceptor();
        }

        /** 用来接收 flume 配置自定义拦截器参数 */
        @Override
        public void configure(Context context) {
            // 通过调用 context 对象的 getString 方法来获取拦截器的参数
            context.getParameters().entrySet().stream().forEach(System.out::println);
        }
    }
}
```

> 易错提示：配置文件填写的是 **`Builder` 全类名**，不是拦截器本体的全类名；且 Flume 通过**反射调用无参构造**，因此 `Builder` 通常写成 **`public static`** 内部类。

---

## 8. DataX 概述与优势 ★

> 来源：原文 §2.1

### 8.1 概述

DataX 是**阿里开源的异构数据源离线同步工具**，实现不同数据源之间的**数据交换**：**Reader 读取数据，Writer 写入数据**。

### 8.2 六大优势

| 优势                                                                                                          | 具体内容                                                                                         |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **可靠的数据质量监控**                                                                                               | ① 完美解决数据传输**个别类型失真**问题；② 提供作业**全链路的流量、数据量运行时监控**；③ 提供**脏数据探测**                               |
| **丰富的数据转换功能**                                                                                               | 支持在同步过程中做数据转换                                                                                |
| **精准的速度控制**                                                                                                 | 可对同步速度做精细化控制                                                                                 |
| **强劲的同步性能**                                                                                                 | 支撑大规模数据同步                                                                                    |
| **健壮的容错机制**                                                                                                 | DataX 3.0 可做到**线程级别、进程级别（暂时未开放）、作业级别**多层次**局部 / 全局重试**：**线程内部重试 → 线程级别重试**                   |
| **极简的使用体验**                                                                                                 | 运行日志打印大量信息：**传输过程中**打印传输速度、进度；打印进程相关 **CPU、JVM、GC** 情况；**任务结束后**打印总体运行情况（含 Reader、Writer 性能） |

> 记忆：**质量（监控 + 脏数据）、性能（速度控制 + 同步性能）、容错（多级重试）、易用（日志透明）。**

---

## 9. DataX 框架设计与核心模块 ★★

> 来源：原文 §2.2

### 9.1 三大角色

```mermaid
flowchart LR
    A["MySQL"] --> B["MysqlReader<br/>ReadPlugin"]
    B --> C["FrameWork<br/>（Channel）"]
    C --> D["HDFSWriter<br/>WritePlugin"]
    D --> E["HDFS"]

    classDef blue fill:#40a8e0,color:#fff
    classDef green fill:#73c95c,color:#000
    class A,C,E blue
    class B,D green

    subgraph DataX3.0
        B
        C
        D
    end
```

| 角色 | 职责 |
|------|------|
| **Reader** | 数据**采集**模块，负责采集数据源的数据，将数据发送给 Framework |
| **Writer** | 数据**写入**模块，负责**不断向 Framework 取数据**，并将数据写入目的端 |
| **Framework（Channel）** | 连接 Reader 与 Writer 的**数据传输通道**，并处理**缓冲、流控、并发、数据转换**等核心技术问题 |

### 9.2 核心模块与执行流程（五步）

| 步骤 | 模块 | 说明 |
|------|------|------|
| 1 | **Job** | DataX 完成单个数据同步的作业称为 **Job**；接收到 Job 后**启动进程 Data Job** 完成整个同步过程。Job 是单个作业的**中枢管理节点**，承担**数据清理、子任务切分（将单一作业计算转化为多个子 Task）、TaskGroup 管理** |
| 2 | **Task** | Job 启动后按**不同源端切分策略**把 Job **切分成多个子 Task**，以便**并发执行**。Task 是 DataX 作业的**最小单元**，每个 Task 负责一部分数据的同步 |
| 3 | **TaskGroup** | 切分后 Job 调用 **Scheduler 模块**，按配置的**并发数据量**把 Task **重新组合成 TaskGroup（任务组）**；每个 TaskGroup 以一定并发运行完分配好的所有 Task，**默认单个任务组并发数为 5** |
| 4 | **线程模型** | 每个 Task 都由 TaskGroup 启动；Task 启动后固定启动 **Reader → Channel → Writer 的线程**完成任务同步 |
| 5 | **退出条件** | Job **监控并等待多个 TaskGroup 任务完成**；**所有 TaskGroup 完成后 Job 成功退出**，否则**异常退出，进程退出值非 0** |

> 层级记忆：**1 个 Job → N 个 Task → 按并发组合成若干 TaskGroup（每组长 5 个 Task）→ 每个 Task 一条 Reader→Channel→Writer 线程链。**

---

## 10. DataX 作业配置与 DataX-Web ★

> 来源：原文 §2.3、§2.4

### 10.1 三步配置作业

**第一步：创建作业配置文件（JSON 格式）** —— 用官方模板快速生成：

```bash
python /opt/yjx/datax/bin/datax.py -r streamreader -w streamwriter
```

**第二步：修改配置文件** —— 参考 <https://github.com/alibaba/DataX>。

**第三步：启动 DataX**：

```bash
python {YOUR_DATAX_HOME}/bin/datax.py stream2stream.json
```

**调优建议：**

- 调优主要是调整 **channel、byte、record** 参数，不过具体性能还是取决于**源端数据库的表**。
- 例如是否**适合切分**、是否有**合适的切分字段**，**切分字段最好为数字**（便于按范围切分并发）。

### 10.2 DataX-Web

**DataX-Web** 是在 **DataX 之上开发的分布式数据同步工具**（提供可视化与调度能力）。

```bash
# 一键启动所有服务
cd /opt/yjx/datax-web-2.1.2/bin
./start-all.sh

# 一键停止所有服务
cd /opt/yjx/datax-web-2.1.2/bin
./stop-all.sh
```

---

## 11. 易错与辨析 ★★

> 来源：原文全篇，结合课程易错点整理

### 11.1 易错点清单

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| Agent 名称一致性 | 启动时 `-n a1` 必须与配置里 `a1.` 前缀**完全一致** | 配置写 `a1.`、启动写 `-n agent1` | Agent 名是配置项的命名空间，不一致则整个配置不生效 |
| Avro 拼写 | 组件名统一写 **Avro**（`a1.sinks.k1.type = avro`） | 写成 "ARVO" | 原文 §1.4.5 出现 "ARVO" 属笔误，配置值必须小写 `avro` |
| 互连端口对齐 | 上游 Sink 的 `port` = **下游 Source 的 `port`** | 上游写 22222、下游写别的端口 | 端口不匹配则连接被拒，Sink 反复重试 |
| TailDir 断点续传 | 必须配置 `positionFile` 并保证其可用 | 漏配 `positionFile` 或路径不可写 | 偏移量存在 position file 中，缺失则重启后**重复采集或丢数据** |
| Spooling Dir 增量 | 只用于**一次性完整文件**上传 | 期望它持续读取日志追加内容 | 读完即追加 `.COMPLETE` 后缀，**之后追加的新数据不会被读取** |
| Exec Source 使用 | 生产环境**不推荐** | 用 `tail -F` + Exec 做生产日志采集 | **无法断点续传**，进程重启后按当前命令重新读取，易丢易重 |
| HDFS Sink 滚动条件 | `rollCount`/`rollInterval`/`rollSize` **设 0 即关闭**该触发条件 | 以为必须三个都设置，或让三者同时生效导致小文件过多 | 三个条件是**并列的"任一满足即滚动"**，需按业务只留合适的 |
| 时间转义与 round | `%Y%m%d` 等转义序列生成目录；`round=true` 会**影响除 `%t` 外的所有时间表达式** | 开了 round 后仍按原始分钟写 `%H%M` 目录 | round 是"四舍五入"式时间舍弃，会改变目录粒度 |
| 拦截器丢弃语义 | 拦截器**不返回**的 Event 不会进入 Channel | 以为过滤只做标记、数据仍会入库 | 拦截器在 Source 与 Channel **之间**，抛弃发生在入 Channel 之前 |
| 自定义拦截器反射 | 配置中填 **Builder 的全类名**，Builder 需可反射实例化 | 填拦截器本体类名，或未打成 JAR 放进 lib | Flume 用反射创建 Builder 再 `build()` 出拦截器 |
| Memory vs File Channel | 需要**可恢复**时用 File Channel | 生产用 memory channel 并假设不丢数据 | Agent 进程死亡时内存通道中的 Event **无法恢复** |
| failover 优先级方向 | **值越大优先级越高**，越早被激活 | 认为数字小优先级高 | 原文明确"绝对值越大表示优先级越高"，与常见直觉相反 |
| 多级 Agent 的删除时机 | 只有**下游 Channel 或终端存储**确认落地后才从当前 Channel 删除 | 认为 Sink 发出去就删 | 这是 Flume **端到端可靠性**的核心，提前删除会丢数据 |
| DataX 并发调优 | 调 **channel / byte / record** 参数，并选**数字型切分字段** | 只加并发不改切分字段 | 源端无法切分时，加并发也不会提升（单 Task 无法拆分） |
| DataX 退出值判断 | 以**进程退出值是否为 0**判断作业成败 | 只看日志不检查退出码 | 有 TaskGroup 未完成时 Job **异常退出，退出值非 0** |
| 工具选型 | 日志 → Flume；异构数据源批量同步 → DataX | 用 DataX 做实时日志采集 | DataX 是**离线**同步工具，不具备 Flume 的实时流式采集能力 |

### 11.2 知识点辨析

#### 11.2.1 Flume vs DataX

| 维度 | Flume | DataX |
|------|-------|-------|
| 定义 | 分布式实时日志采集、聚合、传输系统 | 异构数据源离线同步工具 |
| 关键行为 | Event 流式传递，Source/Sink 各跑事务，Channel 缓存 | Job 切分 Task、组 TaskGroup、按 Reader→Channel→Writer 并发同步 |
| 适用场景 | 服务器日志、埋点等文本数据入 HDFS/Kafka/HBase | 关系库 ↔ HDFS/Hive/其他关系库的周期性批量同步 |
| 常见误区 | 用它同步结构化业务表（不如 DataX 高效） | 用它做实时日志采集（它是离线批处理） |

#### 11.2.2 Exec vs Spooling Dir vs TailDir（★★核心考点）

| 维度 | Exec | Spooling Dir | TailDir |
|------|------|--------------|---------|
| 定义 | 执行自定义命令获取数据 | 监控目录中新出现的文件 | 监控多个文件并实时读取增量 |
| 关键行为 | 单进程执行命令、读取标准输出 | 读完文件追加 `.COMPLETE` | 偏移量落 **position file**，支持断点续传 |
| 适用场景 | 简单一次性采集 | 一次性完整文件上传 | **生产日志采集首选** |
| 常见误区 | 用于生产持续采集 | 期望它读取文件追加内容 | 忘记配置 positionFile 导致重复采集 |

#### 11.2.3 推送事务 vs 拉取事务

| 维度 | 推送事务（Source → Channel） | 拉取事务（Channel → Sink） |
|------|------------------------------|----------------------------|
| 定义 | Source 把 Event 写入 Channel 的过程 | Sink 从 Channel 取走 Event 的过程 |
| 关键行为 | doPut 入 putList → doCommit 校验 Channel 容量 → 容量不足 doRollBack | doTake 入 takeList → doCommit 确认发送成功 → 失败 doRollBack |
| 适用场景 | 上游数据涌入、Channel 容量受限时 | 下游存储不可用、网络抖动时 |
| 常见误区 | 认为 put 失败会丢数据 | 认为 Sink 取出后即删除（实际需等**落地确认**） |

#### 11.2.4 故障转移 vs 负载均衡

| 维度 | 故障转移（failover） | 负载均衡（load_balance） |
|------|----------------------|--------------------------|
| 定义 | 保证**至少一个** Sink 可用 | 把 Event **分发**到多个下游 Agent |
| 关键行为 | `processor.type = failover` + **priority（越大越高）** + `maxpenalty` 退避 | `processor.type = load_balance` + `selector = round_robin` + `backoff` |
| 适用场景 | 节点宕机导致服务不可用 | 单节点处理压力过大、需提升吞吐 |
| 常见误区 | 把优先级高低记反 | 以为 backoff 是禁用节点（实为失败后的退避策略） |

#### 11.2.5 Memory Channel vs File Channel

| 维度 | Memory Channel | File Channel |
|------|----------------|--------------|
| 定义 | 内存队列存储 Event | 由**本地文件系统**支持的持久化通道 |
| 关键行为 | 读写快，容量受 `capacity` 限制 | 事件落磁盘，进程故障后可恢复 |
| 适用场景 | 对性能要求高、可容忍少量丢失 | 生产日志采集，要求**高可靠 / 可恢复** |
| 常见误区 | 生产中默认用它 | 忽略磁盘 IO 与容量规划 |

#### 11.2.6 DataX 的 Job vs Task vs TaskGroup

| 维度 | Job | Task | TaskGroup |
|------|-----|------|-----------|
| 定义 | 单个数据同步作业 | 作业切分后的**最小执行单元** | 按并发把 Task 重新组合成的**任务组** |
| 关键行为 | 数据清理、切分、TaskGroup 管理、等待全部完成 | 负责一部分数据的同步 | 以一定并发运行组内所有 Task，**默认并发 5** |
| 适用场景 | 一次同步任务的整体编排 | 源端可切分时并行提速 | 并发度控制与资源分配 |
| 常见误区 | 认为调大 channel 就会自动切分 | 把 Task 与 TaskGroup 混为一谈 | 忽略默认并发为 5 |

#### 11.2.7 DataX vs Sqoop

| 维度 | DataX | Sqoop |
|------|-------|-------|
| 定义 | 阿里开源的**异构数据源**离线同步工具 | Hadoop 生态的**关系库 ↔ HDFS/Hive** 批量传输工具 |
| 关键行为 | Reader/Writer 插件组合，Framework 处理缓冲、流控、并发、数据转换 | 生成 MapReduce 作业做导入导出 |
| 适用场景 | 多类型数据源互相同步（含 DataX-Web 可视化调度） | 传统关系库与 Hadoop 之间的批量搬运 |
| 常见误区 | 认为 DataX 依赖 MR 执行 | 认为 Sqoop 支持任意异构数据源 |

---

## 12. 复习要点速记

- **Flume 定位**：分布式**实时日志（文本数据）采集、聚合、传输**，最终写入 HDFS / Kafka / HBase。
- **Agent 三件套**：Source（收）→ Channel（存，类消息队列）→ Sink（发，独立线程）；拦截器夹在 **Source 与 Channel 之间**。
- **两套事务**：put 事务（doPut / doCommit / doRollBack，回滚到 putList）与 take 事务（doTake / doCommit / doRollBack，回滚到 Channel）。
- **可靠 vs 可恢复**：下游落地确认后才从 Channel 删除（端到端可靠）；File Channel 可恢复，Memory Channel 进程死亡即丢。
- **Source 选型**：生产日志采集用 **TailDir**（多文件 + 实时增量 + positionFile 断点续传）；Exec 不断点续传；Spooling Dir 不读追加。
- **拦截器**：timestamp / host / static / UUID 改 **Header**，search_replace 改 **Body**，regex_filter 决定**存弃**；自定义拦截器需实现接口 + Builder + 打 JAR 进 lib。
- **HDFS Sink**：`rollCount` / `rollInterval` / `rollSize` 任一满足即滚动（设 0 关闭），`round` 控制目录时间粒度。
- **多 Agent**：互连用 Avro Sink/Source；**failover 保可用**（优先级越大越先激活）；**load_balance 提吞吐**（selector + backoff）。
- **DataX 定位**：阿里开源**异构数据源离线同步**工具，Reader 读、Writer 写。
- **DataX 框架**：Job（切分 + 调度 + 管理）→ Task（最小单元）→ TaskGroup（默认并发 5）→ 每个 Task 一条 **Reader → Channel → Writer** 线程。
- **DataX 操作**：模板生成 JSON（`-r streamreader -w streamwriter`）→ 改配置 → 启动；调优看 **channel / byte / record** 与**切分字段**；DataX-Web 用 `start-all.sh` / `stop-all.sh`。

---

> 📌 **待核实项**：
>
> 1. 讲义开头标注「**安装（省略）**」，本文按要求未收录安装步骤，需要安装流程时请补充课件原文或课堂记录。
> 2. **UUID 拦截器**原文填写的类型为 `org.apache.flume.sink.solr.morphline.UUIDInterceptor$Builder`，与常见 Flume 版本中 `org.apache.flume.interceptor.UUIDInterceptor$Builder` 的包路径不一致，**以实际 JAR 内的类路径为准**，本文按讲义原样保留。
> 3. 原文 §1.4.5 出现的 "**ARVO**" 判定为 "**Avro**" 的笔误；配置项 `type` 的实际取值必须为小写 `avro`。
> 4. 原文示例中 `node02-Ip`、`node02-IP`、`node02-IP`、`node03-IP` 为占位写法，实际部署需替换为真实主机名或 IP。
> 5. §11.2.7 DataX vs Sqoop 为便于辨析补充的通用对照，**讲义未展开**，请与课堂口径核对后定稿。
