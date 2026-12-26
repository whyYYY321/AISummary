# Presto 知识总结 - 2026-10-10

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段二面试真题](/bigdata/interview-stage2)

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段二](/bigdata/) | MOC 枢纽页 |
| [数仓维度建模理论知识总结](/bigdata/warehouse-modeling) | 上游：ADS 层交互式分析、OLAP 场景是 Presto 的典型落点 |
| [Hive 知识总结](/bigdata/hive) | 对比：Hive 管元数据与离线批处理，Presto 通过 Hive Connector 直接读 HDFS/Hive 表 |
| [MapReduce 知识总结](/bigdata/mapreduce) | 对比：MR 中间结果落磁盘，Presto 中间结果驻内存 |
| [YARN 知识总结](/bigdata/yarn) | 关联：集群资源与节点管理思路（Presto 用 Discovery Server，不走 YARN） |
| [HDFS 知识总结](/bigdata/hdfs) | 下游：Presto 自身不存储，数据最终仍在 HDFS |
| [Spark SQL](/bigdata/spark-sql) | 对比：同为 SQL on Hadoop 计算引擎，Spark 偏批处理、Presto 偏交互式查询 |

> 来源：用户材料 `Presto.md`（课堂整理稿）；主题：Presto 定位与 OLAP 场景 → 与 MySQL / Hive 的存储与计算差异 → 优缺点 → Coordinator / Discovery / Worker / Catalog / Connector / Schema / Table 七大组件 → SQL 执行四阶段 → MapReduce vs Presto → 环境搭建与使用。
>
> 范围说明：原文 §3「环境搭建」只给出官方 Connector 文档地址与端口，**未展开配置文件内容**；§4「使用规则」、§5「优化」为空标题。本文对这三处**不臆造内容**，仅在 §8 补充通用操作要点并明确标注为「课外补充」，待课堂补全后回填。
>
> 配套课件：原文 §3 给出的官方连接器文档 <https://prestodb.io/docs/current/connector.html>

---

## 1. Presto 的定位与 OLAP 场景 ★★★


Presto 是一个开源的**分布式 SQL 查询引擎**，用于对海量数据做**交互式分析查询**（现 Trino 的前身）。

| 维度 | 说明 |
|------|------|
| **本质** | **查询引擎**，不是存储系统、也不是完整的数据库 |
| **面向负载** | 数据仓库与分析：**数据分析、聚合大量数据、生成报告**，即**联机分析处理（OLAP）** |
| **不适用负载** | **不是**为**联机事务处理（OLTP）**设计的 |
| **存储能力** | **自身不具备存储功能**，直接读取外部数据源 |
| **数据源范围** | 可接入**多种数据源**，并支持**跨数据源的数据查询计算** |
| **对比参照** | **Spark 是计算引擎**（Presto 同样是计算引擎，差别在定位：Presto 走交互式低延迟查询） |

> 一句话记忆：**Presto = 只算不存 + 多源可连 + 内存交互式 OLAP。**
>
> ⚠️ 本节最容易失分的三个判断：① 把 Presto 当成数据库（它会存数据）；② 认为它能替代 MySQL 做业务库（它不做 OLTP，也无事务保证）；③ 认为它靠本地存储加速（它没有本地存储，数据仍在 HDFS / MySQL 等外部系统）。

---

## 2. 与 MySQL、Hive 的差异 ★★


### 2.1 Presto vs MySQL

| 维度 | Presto | MySQL |
|------|--------|-------|
| **存储** | 直接读取外部数据源，**自身不存数据**（可对接 HDFS、Hive、MySQL 等） | 自带**本地存储**，数据存在数据库本身 |
| **计算** | 分布式查询引擎，适合**大规模海量数据**的交互式分析 | 单机 / 主从架构，适合联机业务；大数据量分析性能差，**不适合海量大数据场景** |

### 2.2 Presto vs Hive

| 维度 | Presto | Hive |
|------|--------|------|
| **存储** | 自身不存储，直接读取外部数据源（HDFS、MySQL 等） | 数据存在 **HDFS**，Hive 只是**元数据管理** |
| **计算** | 自研分布式**内存计算**引擎，**纯内存执行**，交互式查询，速度快 | 底层依赖 **MapReduce / Tez / Spark**，磁盘 IO 多，延迟高，适合**离线批处理** |

> 对照记忆：
>
> - **对 MySQL**：Presto 的优势在「**算得动**」——同样的表，MySQL 单机分析跑不动。
> - **对 Hive**：Presto 的优势在「**算得快**」——不落盘、不等 MR 调度，做秒级到分钟级的交互查询。
> - **两者都不改变数据的存放位置**：Presto 只是把「读 + 算」这一段做成了分布式内存执行。

> 📌 课外补充（原文未展开，供选型参考）：Spark SQL 与 Presto 同为「SQL + 内存 + 分布式」，主要差别是 Spark 面向**批处理 / 迭代计算 / 复杂 ETL**（可落盘、可容错重算），Presto 面向**即席查询 / BI 报表**（低延迟、不适合超长跑批，任务失败通常整体重试）。

---

## 3. 优缺点 ★


### 3.1 优点

1. **速度快**：Presto 与 Hive 都能处理 PB 级数据分析，但 Presto **基于内存运算**，减少不必要的**硬盘 IO**。
2. **多源连表**：能够连接多个数据源，做**跨数据源连表查询**——例如从 Hive 查询大量网站访问记录，再从 MySQL 匹配设备信息。
3. **部署更简单**：Presto 不依赖 HDFS，而 Hive 基于 HDFS，**必须先部署 HDFS**。

### 3.2 缺点

1. **并非把 PB 级数据全放进内存**：Presto 是**边读边算**。像 `count`、`avg` 这类聚合，读完一批算一批、清掉内存再读下一批，**耗内存并不高**；但**连表查询**可能产生**大量临时数据**，此时速度会变慢，**反而 Hive 更擅长**。
2. **直连 MySQL 不会变快**：为了「实时查询」而用 Presto 直连 MySQL 操作查询，**效率并不会提升**——瓶颈依然在 MySQL，同时**额外引入网络瓶颈**，结果**比原本直接操作数据库更慢**。

> 记忆锚点：**Presto 的强项是"聚合扫描"，弱项是"大表连大表"与"给单机库加速"。**
>
> 选型启示：宽表聚合、指标计算、即席探索 → Presto；超大表多轮 JOIN、复杂 ETL 加工 → 交给 Hive / Spark。

---

## 4. 系统架构：七大组件 ★★


Presto 集群是 **master–worker 架构**：**一个 Coordinator + 多个 Worker**。

### 4.1 Coordinator（协调器）

- **接收 SQL，解析、生成执行计划，分发任务给 Worker，收集结果返回客户端。**
- **跟踪每个 Worker 的活动情况**并协调查询语句的执行。
- 为每个查询建立模型，模型包含**多个 Stage**，每个 Stage 再转为 **Task** 分发到不同的 Worker 上执行。

### 4.2 Discovery Server

- **只能有一个**，负责**维护 Coordinator 与 Worker 的节点关系**。
- Worker 节点启动后向 **Discovery Service 注册**。
- Coordinator 通过 Discovery Service **获取已注册的 Worker 节点以及 Catalog**。
- 通常**内嵌于 Coordinator 节点**中。

### 4.3 Worker

- **负责执行任务和处理数据**，从 **Connector** 获取数据。
- Worker 之间会**交换中间数据**；Coordinator 负责从 Worker 获取结果并返回最终结果给 Client。
- Worker 启动时会**广播自己去发现 Coordinator**，并告知 Coordinator 它可用、随时可以接受 Task。

### 4.4 Catalog → Connector → Schema → Table（四级层次）

| 组件 | 定义 |
|------|------|
| **Catalog** | 一个 Catalog **包含 Schema 和 Connector**，对应**某一类的数据源** |
| **Connector** | **适配器**，用于 Presto 与数据源（如 Hive、RDBMS）的连接；**每个 Catalog 都有一个特定的 Connector** |
| **Schema** | 用于**组织 table**；把 **Catalog 和 Schema 结合**在一起来包含一组表，Schema 对应**某一类数据源的数据库** |
| **Table** | 与关系型的表定义一样，但**数据和表的映射交给 Connector** |

> 层级记忆：**Catalog（数据源类型）⊃ Schema（库）⊃ Table（表）**，Catalog 内部挂着一个 **Connector** 负责真正对接外部系统；SQL 中写表名用 `catalog.schema.table` 三段式。

### 4.5 架构全景

```mermaid
flowchart LR
    Client[Client]:::client --> Coordinate[Coordinator]:::coord
    Discovery[Discovery Service]:::disc
    Discovery -.-> Coordinate
    Discovery -.-> Worker1[Worker]:::worker
    Discovery -.-> Worker2[Worker]:::worker
    Discovery -.-> Worker3[Worker]:::worker

    Coordinate --> Worker1
    Coordinate --> Worker2
    Coordinate --> Worker3

    subgraph Catalog1["Catalog"]
        direction LR
        HiveConnector["Hive Connector"]:::conn
        subgraph Hive
            HiveSchema["Schema"]
            HiveTable["Table"]
        end
    end
    Worker1 --> HiveConnector

    subgraph Catalog2["Catalog"]
        direction LR
        KafkaConnector["Kafka Connector"]:::conn
        subgraph Kafka
            KafkaSchema["Schema"]
            KafkaTable["Table"]
        end
    end
    Worker2 --> KafkaConnector

    subgraph Catalog3["Catalog"]
        direction LR
        MysqlConnector["Mysql Connector"]:::conn
        subgraph Mysql
            MysqlSchema["Schema"]
            MysqlTable["Table"]
        end
    end
    Worker3 --> MysqlConnector

    classDef client fill:#b3bcf5,stroke:#333
    classDef coord fill:#e64a4a,stroke:#333
    classDef disc fill:#f09c48,stroke:#333
    classDef worker fill:#86c452,stroke:#333
    classDef conn fill:#e284c6,stroke:#333
    classDef Catalog1,Catalog2,Catalog3 stroke-dasharray:5 5,stroke:#333
```

> 读图要点：**Client 只跟 Coordinator 说话**；**Coordinator 只派活、不扫数据**；**Worker 通过各自 Catalog 下的 Connector 读取不同数据源**，因此「跨源连表」本质是**不同 Worker 分别读不同源，再在内存里交换中间数据**。

---

## 5. SQL 执行流程 ★★


| 阶段 | 组件 | 说明 |
|------|------|------|
| 1 | **解析器** | Coordinator 接收到 SQL 后，通过解析器把 SQL 转换成**抽象语法树 AST** |
| 2 | **逻辑计划器** | SQL 语法正确时，通过 **Connector** 将 meta 表中的 **schema、列名、列的数据类型**与 SQL 中做对比是否一致，并对性能进行优化，生成**逻辑执行计划** |
| 3 | **分发计划器** | 把逻辑执行计划进行**分布式解析**，分发到执行器 |
| 4 | **执行器** | 把逻辑执行计划转换成**物理执行计划**，分发到对应的 **Worker** 中执行 |

```mermaid
flowchart LR
    SQL["SQL"] --> P["① 解析器<br/>生成 AST"] --> L["② 逻辑计划器<br/>元数据校验 + 优化"] --> D["③ 分发计划器<br/>分布式拆分"] --> E["④ 执行器<br/>物理计划 → Worker"]
    style SQL fill:#e3f2fd,stroke:#1e88e5,color:#1f2937
    style E fill:#e8f5e9,stroke:#43a047,color:#1f2937
```

> 关键点：**元数据校验发生在②**，也就是「表不存在 / 列名写错 / 类型不匹配」这类错误在**生成计划阶段**就报出来，而不是等到 Worker 扫描数据时——这也是 Presto 报错往往「出得快」的原因。

---

## 6. MapReduce vs Presto ★★


| 维度 | MapReduce | Presto |
|------|-----------|--------|
| **中间结果** | 每次执行任务**中间结果需要写磁盘**，计算时需要**从磁盘中拿** | 每个 Task 执行完后**数据存放在内存**中 |
| **Task 间数据交换** | 依赖磁盘落地，**速度很慢** | 多个 Task 之间需要交换数据时**直接从内存中拿** |
| **执行粒度** | 作业 / 多轮 MR 阶段 | **Task 在 Worker 上执行**，Stage 拆成 Task |

> 一句话记忆：**MR 每走一步踩一次磁盘，Presto 中间结果全程在内存里传递。** 这一条也是 §3.1「减少不必要的硬盘 IO」的技术根因。

---

## 7. 环境搭建 ★


- **官方 Connector 文档**：<https://prestodb.io/docs/current/connector.html>
- **端口**：`node01:28080`（Presto Web UI / 服务端口）
- **安装包目录示例**：`presto-server-0.279`

```bash
# 前台启动 Presto，控制台显示日志
[root@node123 presto-server-0.279]# bin/launcher run

# 后台启动 Presto
[root@node01 presto-server-0.279]# bin/launcher start
```

| 启动方式 | 命令 | 特点 |
|----------|------|------|
| 前台启动 | `bin/launcher run` | 日志直接输出到控制台，便于**排查启动失败** |
| 后台启动 | `bin/launcher start` | 以守护进程方式运行，日志落到安装目录下的 `var/log/` |

> 📌 待核实项：原文 `run` 示例中的主机名写作 `node123`，与端口示例的 `node01` 不一致，疑为笔误或环境切换，**以实际集群规划为准**。
>
> 📌 原文**未给出** `etc/` 下配置文件（`config.properties`、`jvm.config`、`node.properties`、`catalog/*.properties`）的内容，参见 §9 待核实项 1。

---

## 8. Presto 使用规则（课外补充）


**① 连接 CLI**（`presto-server` 发行版把 CLI 单独发布为 `presto-cli-<version>-executable.jar`）：

```bash
java -jar presto-cli-0.279-executable.jar \
  --server node01:28080 \
  --catalog hive \
  --schema default
```

**② 三段式表名与跨源查询**：Catalog 决定数据源，因此同一条 SQL 可以 JOIN 两个不同 Catalog：

```sql
-- 从 Hive 查访问记录，从 MySQL 匹配设备信息
SELECT h.user_id, h.url, m.device_model
FROM hive.default.access_log h
JOIN mysql.business.device_info m
  ON h.device_id = m.device_id
WHERE h.dt = '2026-10-10';
```

**③ Catalog 声明**（每个数据源一个 properties 文件，文件名即 Catalog 名）：

```properties
# etc/catalog/hive.properties
connector.name=hive-hadoop2
hive.metastore.uri=thrift://node01:9083
```

**④ 停止服务**：

```bash
bin/launcher stop
```

> ⚠️ 补充内容仅用于打通「怎么连、怎么写三段式表名」，**版本与参数以课程环境为准**，不要当作讲义考点。

---

## 9. 易错与辨析 ★★


### 9.1 易错点清单

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| Presto 的存储能力 | **自身不存数据**，直接读外部数据源 | 认为 Presto 会把数据加载进自己的存储 | 它是**查询引擎**，不属于存储层；数据始终留在 HDFS / Hive / MySQL |
| OLAP 与 OLTP | 面向 **OLAP**（分析、聚合、报表） | 拿它做业务库的增删改事务 | 它**不是**为 **OLTP** 设计的，无事务与高并发点查能力 |
| 直连 MySQL 提速 | 大数据分析走 Presto 读 Hive/HDFS | 用 Presto 直连 MySQL 做查询，指望变快 | 瓶颈仍在 MySQL，还**额外引入网络瓶颈**，比直连更慢 |
| 大表连表性能 | 大表 JOIN 交给 Hive / Spark | 认为 Presto 一定比 Hive 快，硬怼多表 JOIN | JOIN 产生**大量临时数据**，内存压力大，此时 **Hive 更擅长** |
| 「PB 级都在内存」 | 聚合是**边读边算、算完清内存** | 以为 Presto 需要把 PB 数据全装进内存 | 原文明确：`count`、`avg` 等聚合耗内存并不高 |
| Discovery Server 数量 | **只能有一个**，通常内嵌于 Coordinator | 给每个 Worker 都部署一个 Discovery | 它是**唯一的节点注册中心**，多个会导致注册关系分裂 |
| Discovery 与 Coordinator 分工 | Discovery **维护节点关系**；Coordinator **解析与调度查询** | 认为 Discovery 也负责生成执行计划 | 二者职责分离：Discovery 管注册，Coordinator 管查询 |
| Catalog 与 Connector 关系 | **一个 Catalog 对应一个特定 Connector** | 以为一个 Connector 可以挂在多个 Catalog 上共用配置 | Catalog = Schema + Connector，是**绑定关系** |
| 组件层级 | `Catalog ⊃ Schema ⊃ Table` | 把 Catalog 当成库、Schema 当成表 | Schema 对应数据源的**数据库**，Catalog 对应**数据源类型** |
| Worker 的启动发现 | Worker **广播自己**去发现 Coordinator 并注册可用 | 认为需要手工在 Coordinator 上逐个添加 Worker | 原文：Worker 启动时主动广播告知可接受 Task |
| 元数据校验时机 | 表 / 列 / 类型错误在**逻辑计划阶段**报出 | 以为错误要等数据扫描才暴露 | 逻辑计划器已通过 Connector 比对 meta 表 schema、列名、类型 |
| Stage / Task 归属 | 查询 → 多个 **Stage** → 每个 Stage 转 **Task** 分发到 Worker | 把 Stage 与 Task 混为一谈 | Stage 是查询计划的分段，Task 是 Worker 上的执行单元 |

### 9.2 知识点辨析

#### 9.2.1 Presto vs Hive

| 维度 | Presto | Hive |
|------|--------|------|
| 定义 | 分布式 SQL **查询引擎**，自研内存计算 | **元数据管理** + SQL on Hadoop 的离线计算框架 |
| 关键行为 | 纯内存执行、交互式查询，直接读外部数据源 | 底层依赖 MR / Tez / Spark，中间结果落磁盘 |
| 适用场景 | 即席查询、BI 报表、秒级到分钟级交互分析 | 离线批处理、大规模 ETL 加工、超大表多轮 JOIN |
| 常见误区 | 认为它能替代 Hive 做全部批处理 | 认为 Hive 自带存储（实际数据在 HDFS） |

#### 9.2.2 Presto vs MySQL

| 维度 | Presto | MySQL |
|------|--------|-------|
| 定义 | 无存储的分布式分析型查询引擎 | 自带本地存储的关系型数据库 |
| 关键行为 | 分布式并行扫描 + 内存计算，读外部数据源 | 单机 / 主从，本地存储引擎读写 |
| 适用场景 | 海量数据 OLAP 分析 | OLTP 联机业务、高并发点查与事务 |
| 常见误区 | 用它直连 MySQL 做「加速层」 | 用 MySQL 跑海量数据分析 |

#### 9.2.3 Coordinator vs Worker

| 维度 | Coordinator | Worker |
|------|-------------|--------|
| 定义 | 集群的**协调器**（master） | 集群的**执行节点**（worker） |
| 关键行为 | 接收 SQL → 解析 → 生成执行计划 → 分发 Task → 收集结果 | 执行 Task、处理数据、从 Connector 取数、**Worker 间交换中间数据** |
| 适用场景 | 一个集群一个（协调中枢） | 多个，随数据量与并发横向扩展 |
| 常见误区 | 认为 Coordinator 会参与数据扫描 | 认为 Worker 直接向 Client 返回结果（终态由 Coordinator 汇总） |

#### 9.2.4 MapReduce vs Presto

| 维度 | MapReduce | Presto |
|------|-----------|--------|
| 定义 | 批处理计算框架，按 map / reduce 阶段执行 | 分布式内存 SQL 查询引擎 |
| 关键行为 | **中间结果写磁盘**，下阶段从磁盘读 | 中间结果存**内存**，Task 间**直接从内存交换** |
| 适用场景 | 超大批量离线作业、可容忍高延迟 | 交互式分析、要求低延迟 |
| 常见误区 | 认为 MR 慢只是资源不够 | 忽略磁盘 IO 才是延迟主因 |

#### 9.2.5 Catalog vs Connector vs Schema

| 维度 | Catalog | Connector | Schema |
|------|---------|-----------|--------|
| 定义 | 某一类数据源的配置单元（含 Schema + Connector） | Presto 与数据源之间的**适配器** | 组织 table 的容器，对应数据源的**数据库** |
| 关键行为 | 以 `catalog.schema.table` 的**第一段**出现 | 实现真正的读写与元数据映射 | 三段式表名的**第二段** |
| 适用场景 | 每接一个数据源（Hive / MySQL / Kafka）配一个 | 每个 Catalog 绑定一个 | SQL 中指定位表所在库 |
| 常见误区 | 把 Catalog 当数据库 | 以为可以跨 Catalog 复用同一个 Connector 配置 | 把 Schema 当成表 |

#### 9.2.6 Discovery Server vs Coordinator

| 维度 | Discovery Server | Coordinator |
|------|------------------|-------------|
| 定义 | **节点注册与发现中心**，集群中**只能有一个** | 查询解析与调度的**协调器** |
| 关键行为 | 维护 Coordinator 与 Worker 的节点关系 | 通过 Discovery 获取已注册 Worker 与 Catalog，再调度查询 |
| 适用场景 | 常内嵌在 Coordinator 节点中 | 集群主节点角色 |
| 常见误区 | 认为它可以部署多个做高可用 | 认为节点注册由 Coordinator 自己维护 |

---

## 10. 复习要点速记

- **定位**：开源**分布式 SQL 查询引擎**，做**交互式 OLAP 分析**；**不是** OLTP，**不是**存储系统。
- **两大基本认识**：① 自身**不具备存储功能**；② 可接入**多种数据源**，支持**跨源查询计算**。
- **对 MySQL**：Presto 不存数据、分布式可扩展；MySQL 本地存储、单机 / 主从，不适合海量分析。
- **对 Hive**：Hive 数据在 HDFS、只管元数据、靠 MR/Tez/Spark 且**磁盘 IO 多**；Presto **纯内存执行**、低延迟、适合交互。
- **优点**：内存运算减少硬盘 IO、可跨源连表、部署比 Hive 简单（不依赖 HDFS）。
- **缺点**：并非把 PB 数据全装内存（聚合边读边算省内存，但 **JOIN 临时数据多会变慢**）；**直连 MySQL 不提速反而更慢**。
- **架构**：**一个 Coordinator + 多个 Worker**；Coordinator 解析与调度，Worker 执行与交换中间数据。
- **Discovery Server**：**唯一**，维护 Coordinator 与 Worker 的节点关系，Worker 启动即注册，通常内嵌于 Coordinator。
- **四级组件**：Catalog（含 Schema + Connector，对应一类数据源）⊃ Schema（对应库）⊃ Table；Connector 是数据源适配器。
- **执行流程**：解析器（生成 AST）→ 逻辑计划器（Connector 比对元数据 + 优化）→ 分发计划器 → 执行器（物理计划下发 Worker）。
- **vs MapReduce**：MR 中间结果**写磁盘**、速度慢；Presto 中间结果**驻内存**、Task 间直接内存交换。
- **环境**：官网 Connector 文档 <https://prestodb.io/docs/current/connector.html>；端口 `node01:28080`；`bin/launcher run` / `start` 前台与后台启动。

---


