# 大数据

本模块收录「大数据阶段一」与「大数据阶段二」知识总结：

- **阶段一**：ZooKeeper 分布式协调 → Hadoop（HDFS / MapReduce / YARN）→ Hive 数据仓库 → Scala → Spark（Core / SQL / 优化），附[阶段一面试真题（47 题）](./interview.md)。
- **阶段二**：数仓维度建模 → Flume & DataX 数据采集同步 → Presto 查询引擎 → DolphinScheduler 工作流调度 → Redis 缓存与高可用，附[阶段二面试真题（37 题）](./interview-stage2.md)。

> 前置的 Linux 命令与 Shell 脚本已归入[运维与云原生](/ops/)模块：[Linux 命令分类总结](/ops/linux) · [Linux 命令速查表](/ops/linux-ref) · [Shell 脚本编程知识总结](/ops/shell) · [Linux & Shell 面试真题](/ops/linux-interview)。

## 阶段二：数仓与工具链

阶段目标：数据仓库建设方法论 —— 数据处理方式（OLTP / OLAP）→ 数仓概念与演变 → 数据建模与范式 → 维度建模（维度表 / 事实表 / 拉链表）→ 数据组织（星型 / 雪花 / 星座）→ 数仓分层（ODS / CDM / ADS）→ ETL 全流程 → 采集与同步工具（Flume / DataX）→ 查询引擎（Presto）→ 工作流调度（DolphinScheduler）→ 缓存与内存存储（Redis）。

### 阶段二学习路径

```mermaid
graph LR
    A["数仓建模理论<br/>OLTP vs OLAP / 范式<br/>维度表·事实表·拉链表"] --> B["数据组织<br/>星型 / 雪花 / 星座"]
    B --> C["数仓分层<br/>ODS → CDM(DWD/DWS/DIM) → ADS"]
    C --> D["指标与 ETL<br/>总线矩阵 / 指标体系<br/>抽取→清洗→转换→加载→监控"]
    D --> E["采集与同步<br/>Flume 日志采集<br/>DataX 离线同步"]
    E --> F["交互式查询<br/>Presto<br/>不存数据 / 多源接入 / 内存 OLAP"]
    E --> G["工作流调度<br/>DolphinScheduler<br/>DAG 编排 / 依赖与定时 / 监控"]
    F --> H["缓存与高可用<br/>Redis<br/>缓存三问题 / RDB·AOF / 主从·哨兵 / Slot 集群"]
    G --> H
    style A fill:#e3f2fd,stroke:#1e88e5,color:#1f2937
    style B fill:#e8f5e9,stroke:#43a047,color:#1f2937
    style C fill:#fff3e0,stroke:#ff9800,color:#1f2937
    style D fill:#bbdefb,stroke:#1565c0,color:#1f2937
    style E fill:#e0f7fa,stroke:#00acc1,color:#1f2937
    style F fill:#f3e5f5,stroke:#6a1b9a,color:#1f2937
    style G fill:#e1f5fe,stroke:#0288d1,color:#1f2937
    style H fill:#ffebee,stroke:#e53935,color:#1f2937
```

### 阶段二笔记目录

#### 数仓与建模

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| 数仓维度建模理论知识总结 | OLTP vs OLAP、数仓四大特征、范式与逆范式、维度表 / 事实表设计原则、拉链表、星型 / 雪花 / 星座、ODS–CDM–ADS 分层、指标体系、ETL 全流程、易错与辨析 | [开始阅读](./warehouse-modeling.md) |

#### 数据采集与同步

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| Flume & DataX 知识总结 | Flume Agent 架构与事务、Source / Sink / 拦截器配置、互连 / 故障转移 / 负载均衡；DataX Reader–Writer 框架、Job → Task → TaskGroup、作业配置与调优、易错辨析 | [开始阅读](./flume-datax.md) |

#### 查询引擎与调度

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| Presto 知识总结 | OLAP 定位与不存储特性、与 MySQL / Hive / MR 对比、Coordinator / Worker / Catalog / Connector 七大组件、SQL 执行四阶段、环境搭建与使用规则、易错辨析 | [开始阅读](./presto.md) |
| DolphinScheduler 知识总结 | 可视化 DAG 调度定位、MasterServer / WorkerServer / ZooKeeper / Task Queue / Alert 架构、安装与启停、工作流与数据源管理、易错辨析 | [开始阅读](./dolphinscheduler.md) |

#### 缓存与高可用

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| Redis 知识总结 | 缓存雪崩 / 击穿 / 穿透 / 一致性、五大数据类型命令、事务、RDB / AOF、主从复制、哨兵机制、一致性 Hash、Slot 槽集群、高可用四件套、易错辨析 | [开始阅读](./redis.md) |

#### 阶段二面试真题

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| 大数据阶段二面试真题 | 数仓分层与建模、Flume / DataX、Spark ETL、JSON 入仓、Cube、漏斗 / 归因 / 路径分析、DAU 表设计、项目架构，共 37 题 | [开始阅读](./interview-stage2.md) |

## 阶段一：Hadoop 生态与 Spark

### 阶段一学习路径

```mermaid
graph LR
    A["Linux 基础<br/>命令/文件/网络/权限"] --> B["Shell 脚本编程<br/>基础+高级语法+实战"]
    B --> C["ZooKeeper 分布式协调<br/>Paxos/ZAB/节点监听/分布式锁"]
    C --> D["HDFS 分布式存储<br/>HA架构/QJM/ZKFC/联邦/读写流程"]
    D --> E["MapReduce 分布式计算<br/>Split/Partition/KvBuffer/Shuffle/Combiner"]
    E --> F["YARN 资源调度<br/>架构(RM/NM/AM/Container)/工作流程/数据倾斜/调度队列"]
    F --> H["Hive 数据仓库<br/>MetaStore/HiveServer2/Driver七步/分区分桶/JOIN五策略/数据倾斜"]
    H --> G["Scala 基础语法<br/>函数式/val-var/方法-函数/Option"]
    G --> I["Scala 高阶函数<br/>至简原则13条/函数作参数与返回值/匿名函数与闭包"]
    G --> J["Scala 面向对象<br/>类与对象/样例类/继承/抽象类/匿名类/特质"]
    I --> K["Spark Core<br/>RDD/算子/Stage/Shuffle/内存"]
    J --> K
    K --> L["Spark SQL<br/>DataFrame/Dataset/Catalyst/Hive整合"]
    L --> M["Spark 优化<br/>Join/AQE/DPP/数据倾斜/资源调优"]
    style A fill:#e3f2fd,stroke:#1e88e5,color:#1f2937
    style B fill:#fce4ec,stroke:#e91e63,color:#1f2937
    style C fill:#fff3e0,stroke:#ff9800,color:#1f2937
    style D fill:#e8f5e9,stroke:#43a047,color:#1f2937
    style E fill:#f3e5f5,stroke:#8e24aa,color:#1f2937
    style F fill:#e0f2f1,stroke:#00897b,color:#1f2937
    style G fill:#fffde7,stroke:#fbc02d,color:#1f2937
    style H fill:#bbdefb,stroke:#1565c0,color:#1f2937
    style I fill:#fce4ec,stroke:#e91e63,color:#1f2937
    style J fill:#fff3e0,stroke:#ff9800,color:#1f2937
    style K fill:#e8eaf6,stroke:#3949ab,color:#1f2937
    style L fill:#ede7f6,stroke:#5e35b1,color:#1f2937
    style M fill:#fce4ec,stroke:#d81b60,color:#1f2937
```

> 图例：A、B 位于[运维模块](/ops/)（Linux / Shell），其余为本模块专题。

### 阶段一笔记目录

#### 分布式协调

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| ZooKeeper 知识总结 | 功能定位、集群与 CAP / BASE、一致性模型、拜占庭与 Paxos、ZAB 协议、zkCli 实操 | [开始阅读](./zookeeper.md) |

#### Hadoop（HDFS / MapReduce / YARN）

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| HDFS 知识总结 | 大数据思维、Hadoop 概述、HDFS 架构（HA / QJM / ZKFC / 联邦）、读写流程、元数据管理 | [开始阅读](./hdfs.md) |
| MapReduce 知识总结 | 概述与设计思想、常用排序算法、MR 工作流程、压缩、优化、易错点 | [开始阅读](./mapreduce.md) |
| YARN 知识总结 | 概述与架构（RM / NM / AM / Container）、工作流程、环境搭建、常用命令、数据倾斜、调度队列 | [开始阅读](./yarn.md) |

#### 数据仓库 Hive

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| Hive 知识总结 | 概念与架构（MetaStore / HiveServer2 / Driver 七步）、HQL 基础、高级特性（分区分桶 / 抽样 / 视图 / 窗口函数 / UDF）、存储格式、优化（JOIN 五策略 / RBO 与 CBO / 数据倾斜） | [开始阅读](./hive.md) |

#### Scala

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| Scala 基础语法 | 多范式与函数式编程、val / var、字符串插值、类型体系、流程控制、方法、方法与函数、Option | [开始阅读](./scala-basic.md) |
| Scala 面向对象 | 类与对象、成员属性、构造器、伴生对象、样例类、继承与重写、抽象类、匿名类、特质 | [开始阅读](./scala-oop.md) |
| Scala 高阶函数 | 函数式编程 7 要素、函数的本质、至简原则 13 条、函数作为参数 / 返回值、闭包、匿名函数 | [开始阅读](./scala-higher-order.md) |
| Scala 集合与泛型 | 集合体系（List / Set / Map / Tuple）、常用算子、泛型与类型边界 | [开始阅读](./scala-collection.md) |
| Scala 模式匹配 | 简单模式匹配、守卫、匹配类型 / 样例类 / 集合 / Option、结合函数使用 | [开始阅读](./scala-pattern-matching.md) |
| Scala IO 流与隐式 | IO 流、隐式转换与隐式参数、易错点与知识点辨析 | [开始阅读](./scala-io-implicit.md) |

#### Spark

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| Spark Core | 运行架构与提交流程、RDD 五大属性、算子体系、依赖与 Stage / Job / Task、广播变量与累加器、Shuffle、内存管理 | [开始阅读](./spark-core.md) |
| Spark SQL | Spark SQL 与 Shark、RDD / DataFrame / Dataset、Catalyst 执行流程、DSL、UDF / UDAF / UDTF、Hive 集成 | [开始阅读](./spark-sql.md) |
| Spark 优化 | 资源规划、EXPLAIN 执行计划、Join 四策略、RBO / CBO、AQE / DPP / Hint、数据倾斜、Shuffle 与代码优化 | [开始阅读](./spark-optimize.md) |

#### 阶段一面试真题

| 篇目 | 核心内容 | 入口 |
| --- | --- | --- |
| 大数据阶段一面试真题 | ZooKeeper 6 题 + Hadoop 8 题 + Hive 13 题 + Scala 2 题 + Spark 18 题，共 47 题，附易错点与知识点辨析 | [开始阅读](./interview.md) |

## 学习路径

1. **前置基础**：先在[运维模块](/ops/)掌握 Linux 命令与 Shell 脚本（集群启停、免密、批量执行的基础）。
2. **分布式协调**：ZooKeeper 的 Paxos / ZAB、节点监听与选主，是 HDFS HA、HiveServer2 HA 与 DolphinScheduler 的共同底座。
3. **Hadoop 集群**：HDFS（存储）→ MapReduce（计算）→ YARN（资源调度），按数据写入、计算、调度的链路串联。
4. **Hive 数仓**：理解 HQL 如何翻译为 MR 作业，再学分区分桶、JOIN 策略、RBO / CBO 与数据倾斜优化。
5. **Scala**：基础语法 → 面向对象 → 高阶函数 → 集合与泛型 / 模式匹配 / IO 流与隐式，为读 Spark 源码打底。
6. **Spark**：Spark Core（RDD / Stage / Shuffle）→ Spark SQL（DataFrame / Catalyst）→ Spark 优化（Join / AQE / 倾斜 / 资源）。
7. **阶段二数仓主线**：数仓维度建模（分层 / 维度表 / 事实表 / 拉链表）→ ETL 全流程，再用 Flume & DataX 落地采集同步、用 DolphinScheduler 编排调度、用 Presto 做交互式查询，最后掌握 Redis 缓存与高可用。
8. **考前自测**：用[阶段一面试真题](./interview.md)与[阶段二面试真题](./interview-stage2.md)遮住答案口述，再对照知识总结查漏补缺。
