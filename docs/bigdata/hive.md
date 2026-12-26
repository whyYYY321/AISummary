# Hive 知识总结 - 2026-09-16

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段一面试真题](/bigdata/interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [MapReduce 知识总结](/bigdata/mapreduce) | 前置：MapReduce（Hive 本质就是把 HQL 翻译成 MR 程序；Common Join / Map Join / 倾斜加盐全部建立在 Shuffle 之上） |
| [YARN 知识总结](/bigdata/yarn) | 前置：YARN（Hive 生成的作业提交到 YARN 执行；资源优化就是调 Container 的内存/CPU） |
| [HDFS 知识总结](/bigdata/hdfs) | 前置：HDFS（数据落地位置、LOCATION 指向的目录、小文件问题） |
| [ZooKeeper 知识总结](/bigdata/zookeeper) | 前置：ZooKeeper（HiveServer2 HA 依赖 ZK 做服务发现） |
| [大数据阶段一面试真题](/bigdata/interview) | 同级：§4 的 13 道 Hive 面试题，在本篇展开为完整原理与配置 |

---

## 1. Hive 概念 ★

> 来源：Hive.md §1 / Hive.pdf §1

### 1.1 Hive 简介

> 来源：Hive.pdf §1.1

Hive 前身属于 **Facebook**，用于解决**海量结构化数据的统计分析**，现在属于 **Apache 软件基金会**。它是一个**构建在 Hadoop 之上的数据分析工具**。

| 属性 | 说明 | 取值 |
|------|------|------|
| 定位 | 解决什么问题 | 海量**结构化**数据的**统计分析**（数据仓库 / OLAP） |
| 存储能力 | 能否存数据 | **没有**，只有「使用数据」的能力，存储交给底层 |
| 数据 | 存在哪里 | **HDFS** |
| 元数据 | 存在哪里 | Derby（默认，单用户）/ **MySQL（推荐）** |
| 本质 | 做了什么 | 把 **HQL 翻译成 MapReduce 程序** |
| 计算 | 底层实现 | MapReduce（可切换 Tez / Spark） |
| 执行 | 程序运行在哪 | **YARN** |
| 交互 | 查询语言 | HQL（Hive Query Language，类 SQL） |

**一句话记忆**：

> Hive 没有存储数据的能力，只有使用数据的能力；本质是把 HQL 转化成 MapReduce 程序。
> 甚至更进一步说 —— **Hive 就是一个 MapReduce 客户端**。

课件总结的五个「存放位置」，考选择 / 填空必背：

| 内容 | 位置 |
|------|------|
| 交互方式 | SQL |
| 元数据 | Derby 或 MySQL |
| 数据 | HDFS |
| 分析数据的底层实现 | MapReduce |
| 执行程序运行 | YARN |

### 1.2 Hive vs 数据库

> 来源：Hive.pdf §1.2（课件开篇就是这张 9 维度对照表）

Hive 采用了类似 SQL 的查询语言 HQL，**很容易被误解为数据库**。其实从结构上看，两者除查询语言相似之外**再无类似之处**。

| 维度   | Hive                                             | 关系型数据库（MySQL 等）                     |
| ---- | ------------------------------------------------ | ----------------------------------- |
| 查询语言 | HQL（专为 Hive 特性设计的类 SQL）                          | SQL                                 |
| 数据存储 | **HDFS**                                         | 块设备或本地文件系统                          |
| 数据更新 | **不支持修改和删除**（读多写少，加载时确定）                         | 支持修改和删除                             |
| 执行方式 | **MapReduce**                                    | 数据库自有的执行引擎                          |
| 执行延迟 | **高**（无索引需扫全表 + MR 本身延迟高）                        | 低（数据量小的前提下）                         |
| 可扩展性 | **高**（与 Hadoop 一致，Yahoo! 2009 年已有约 4000 节点）      | 有限（受 ACID 严格限制，Oracle 理论扩到 100 台左右） |
| 数据规模 | **大**（集群 + 并行计算）                                 | 小                                   |
| 索引   | 0.8 版本加位图索引，**3.0.0 又移除**；靠分区 / 分桶 / 列存替代        | 支持多种索引                              |
| 事务   | 0.14 版本后支持（**必须 ORC + 分桶 + transactional=true**） | 原生支持                                |

三条必须理解的因果链：

1. **为什么延迟高**：Hive 加载数据时不做任何处理、甚至不扫描数据，因此**没有索引**，查询特定值要**暴力扫描全表**；再叠加 MapReduce 本身的高延迟。
2. **为什么规模大还能快**：虽然没有索引，但底层是 MapReduce，**可以并行访问数据**，所以大数据量下 Hive 反而占优 —— 数据量一旦超过单库处理能力，Hive 的并行计算就赢了。
3. **为什么扩展性强**：Hive 的可扩展性 = Hadoop 的可扩展性；而数据库受 **ACID 语义**约束，横向扩展非常困难。

> 结论：延迟高这一点**决定了 Hive 不适合在线数据查询**，只适合离线分析。

### 1.3 为什么使用 Hive（为什么不直接用 Hadoop）

> 来源：Hive.pdf §1.3

直接写 MapReduce 面临两个问题：

| # | 问题 | 具体表现 |
|---|------|---------|
| 1 | **学习成本高** | 要学 Java 或 Python 才能写 MR 程序 |
| 2 | **复杂逻辑开发难度大** | 需要约束 Key/Value 类型、自定义排序规则、自定义分区器等 |

Hive 开发效率更高的原因：

- 操作接口采用类似 SQL 的语法，提供**快速开发**的能力
- **免去了写 MapReduce 的过程**，减少开发人员的学习成本
- **功能扩展方便**（UDF / UDAF / UDTF）

### 1.4 Hive 优缺点

> 来源：Hive.pdf §1.4 / Hive.md §1.3

**优点**

| # | 优点 |
|---|------|
| 1 | 操作接口采用类似 SQL 的语法，提供快速开发的能力（简单、容易上手） |
| 2 | 免去了写 MapReduce 的过程，减少开发人员的学习成本 |
| 3 | 支持用户自定义函数，可按照自己的需求实现函数 |
| 4 | 集群可自由拓展，且具有良好的容错性（节点出问题，SQL 仍可完成执行） |
| 5 | 适合**离线数据分析**，对实时性要求不高的场合 |
| 6 | **优势在于处理大数据**，对于处理小数据没有优势 |

> 注意：课件把「执行延迟高」也列在优点里（原话：*Hive 的执行延迟比较高，因此常用于离线数据分析*）。这其实是**定位说明**而不是优点 —— 正确理解是：**延迟高是限制条件，由此推出它的适用场景是离线**。第 5、6 条同理，属于「定位 + 边界」。

**缺点**

| # | 缺点 | 补充说明 |
|---|------|---------|
| 1 | HQL 表达能力有限，逻辑特别复杂时**还要借助 MapReduce** | **迭代式算法无法表达**、**数据挖掘方面不擅长** |
| 2 | 默认基于 MapReduce 引擎，相比 Spark 等引擎**慢、延迟高、不适合交互式查询** | 讲的是默认引擎，Hive 可以换成其他引擎（Tez / Spark） |
| 3 | 自动生成的 MapReduce 作业**通常不够智能化** | — |
| 4 | **调优比较困难，粒度较粗** | — |

### 1.5 应用场景

> 来源：Hive.pdf §1.5

| 场景 | 说明 |
|------|------|
| **日志分析** | 大部分互联网公司用 Hive 做日志分析，包括百度、淘宝等 |
| **PV / UV 统计** | 统计网站一个时间段内的 PV、UV |
| **多维度数据分析** | 按多个维度下钻、上卷的报表统计 |
| **海量结构化数据离线分析** | 一次写入、多次读取的批处理分析 |

### 1.6 选型边界（什么时候不该用 Hive）

| 不该用 Hive 的场景 | 原因 |
|-------------------|------|
| 实时 / 交互式查询 | 延迟高，最小的 MR 作业也要几十秒起步 |
| 行级增删改 | Hive 是「写一次读多次」，不支持修改和删除（事务表除外，但限制很多） |
| 迭代式计算 | HQL 表达能力有限，算法迭代无法表达（Spark 的强项） |
| 数据挖掘 | Hive 不擅长，需借助 MR 或其他框架 |
| 小数据量计算 | 优势在大数据，小数据下启动开销远超收益（可用本地模式缓解） |

---

## 2. Hive 架构 ★★★

> 来源：Hive.md §2 / Hive.pdf §2、§3
> 配图：`01-课件/Hive 架构.png`

### 2.1 整体架构（文字版）

```text
                          +--------------+
   Client                 |  MetaStore   |---> MySQL / Derby（元数据）
   (5 种连接方式)  ------>|  (Thrift)    |
        |                 +--------------+
        v                        ^
  +---------------+              |
  |  HiveServer2  |--------------+
  |   (Thrift)    |
  +-------+-------+
          v
     +---------+    +------------------------------+
     | Driver  |--->| 解析 -> 编译 -> 优化 -> 执行  |
     +----+----+    +------------------------------+
          v
     +---------+    +------------------------------+
     |  YARN   |--->| MapReduce / Tez / Spark 作业 |
     +----+----+    +------------------------------+
          v
     +---------+
     |  HDFS   |（数据存储）
     +---------+
```

| 组件 | 职责 | 关键点 |
|------|------|--------|
| **Client** | 提供多种连接入口 | 5 种连接方式，连接对象只有两类：MetaStore 或 HiveServer2 |
| **Thrift Server** | 底层 RPC 通信服务端 | **只负责网络通信，不处理 SQL** |
| **MetaStore** | 元数据服务 | 默认端口 **9083**；屏蔽 MySQL 的账号密码 |
| **HiveServer2** | 对外 SQL 服务 | 默认端口 **10000**；生产环境推荐入口 |
| **Driver** | 解析、编译、优化、执行 HQL | 4 个角色、7 个步骤 |
| **HDFS** | 数据存储 | 与 MapReduce 是**源码级别整合**，两者结合最佳 |

### 2.2 Client（5 种连接方式）

> 来源：Hive.pdf §2.1

| # | 连接方式 | 连接对象 | 说明 |
|---|---------|---------|------|
| 1 | **Hive CLI** | HiveMetaStore | Hive Shell，即 `hive` 命令 |
| 2 | **Beeline CLI** | HiveServer2 | **√ 推荐**，生产环境最常用 |
| 3 | **JDBC / ODBC** | HiveServer2 | 比如 Java 访问 Hive |
| 4 | **WEBUI** | HiveServer2 | 浏览器访问 Hive |
| 5 | **GUI** | HiveServer2 | 图形化客户端，比如 DataGrip、DBeaver |

> 记忆：**只有第 1 种连 MetaStore，其余 4 种全部连 HiveServer2**。
> 提示：Hive 4.0.0 版本开始，`hive shell` 也改为了 beeline 的连接方式。

### 2.3 Thrift Server

> 来源：Hive.pdf §2.2

**Thrift 是一个轻量级、跨语言的 RPC 框架**，主要用于各个服务之间的 RPC 通信。**Thrift Server** 就是该框架中的服务端组件，负责监听端口、接收请求、处理 RPC 调用并返回结果。

#### 2.3.1 作用

1. 让外部程序（Java / Python / Beeline / DataGrip / DBeaver）能**远程调用 Hive**
2. 它**不处理 SQL**，只负责**网络通信、接口暴露、跨语言调用**

#### 2.3.2 四者关系

| 名词 | 是什么 |
|------|--------|
| Thrift | 一个轻量级、跨语言的 **RPC 框架** |
| Thrift Server | 底层 RPC 通信框架中的**服务端** |
| HiveMetaStore | **基于 Thrift 实现**的 Hive 服务（元数据服务） |
| HiveServer2 | **基于 Thrift 实现**的 Hive 服务（对外 SQL 服务） |

#### 2.3.3 MetaStore vs HiveServer2

| 维度 | HiveMetaStore（HMS） | HiveServer2（HS2） |
|------|---------------------|-------------------|
| 进程 | **独立进程**，各自启动 / 停止 | **独立进程**，各自启动 / 停止 |
| 默认端口 | **9083** | **10000** |
| 协议 | Thrift | Thrift |
| 管什么 | **元数据** | **SQL 执行**（提交查询） |
| 启动命令 | `hive --service metastore` | `hiveserver2` |

> 两者只是**底层都用 Thrift 做网络通信**，本身是完全独立的两件事。

#### 2.3.4 为什么 Hive 要用 Thrift

| 原因 | 说明 |
|------|------|
| 跨语言 | Java / Python / Go 都能连 Hive |
| 远程连接 | 不在服务器本机也能操作 Hive |
| 高效二进制协议 | 比 HTTP / JSON 快很多 |
| 支持多客户端并发 | 生产环境必须用 |

> 没有它，外部工具进不来，**只能用本地 Hive CLI 命令行**。

### 2.4 MetaStore ★★

> 来源：Hive.md §2.3 / Hive.pdf §2.3

**元数据 = 数据的数据**。Hive 的元数据包括：

| 元数据内容 | 举例 |
|-----------|------|
| 表名、表结构信息 | 字段名与类型 |
| 表所属的数据库 | 默认是 **default** 库 |
| 表的拥有者（权限信息） | owner |
| 列 / 分区字段 | 分区键、分区值 |
| 表的类型 | 是否是外部表 |
| 表的数据所在目录 | HDFS 路径 |

**存放位置**：元数据的存放需要借助其他数据载体（**Derby** 或 **MySQL**），连接数据库需要提供：`uri`、`username`、`password`、`driver`。

| 存储介质 | 特点 | 结论 |
|---------|------|------|
| **Derby（默认）** | **仅支持单线程操作**，一个用户在操作其他人无法使用；切换目录后重新进入 Hive **会找不到原来创建的库和表** | 只适合实验 |
| **MySQL（推荐）** | 支持多客户端并发，元数据独立于启动目录 | 生产使用 |

**MetaStore 服务的作用**：

> 客户端连接 MetaStore 服务，MetaStore 服务再去连接 MySQL 数据库来存取元数据。

有了 MetaStore 服务的好处：

1. **可以有多个客户端同时连接**
2. 客户端**不需要知道 MySQL 的用户名和密码**，**只需要连接 MetaStore 服务即可**
3. 对上层屏蔽了数据库访问的驱动、URL、用户名、密码等细节 —— 这也是它更安全、设计上更合理的原因

### 2.5 Driver ★★★

> 来源：Hive.md §2.4 / Hive.pdf §2.4

#### 2.5.1 四个角色

| 角色      | 英文              | 做什么                                                                    |
| ------- | --------------- | ---------------------------------------------------------------------- |
| **解析器** | SQL Parser      | 把 SQL 字符串转换成**抽象语法树 AST**（一般用 ANTLR 等第三方工具库）；对 AST 做语法分析，检查 **SQL 语法** |
| **编译器** | Compiler        | 获取元数据，检查**表是否存在、字段是否存在**，把 AST **编译成逻辑执行计划**（检查 SQL 语义）                |
| **优化器** | Query Optimizer | 对**逻辑执行计划**进行优化（RBO / CBO）                                             |
| **执行器** | Execution       | 把优化后的计划转换成**物理计划**，生成底层代码执行（对 Hive 来说就是 MR / Spark）                    |

> 关键分工：**解析器管语法 -> 编译器管语义（查元数据）-> 优化器管效率 -> 执行器管落地**。

#### 2.5.2 Hive SQL 执行流程（7 步）★★★

| 步骤  | 组件                          | 做什么                                            |
| --- | --------------------------- | ---------------------------------------------- |
| 1   | **Parser**                  | 将 HQL 语句解析成**抽象语法树（AST：Abstract Syntax Tree）** |
| 2   | **Semantic Analyzer**       | 将抽象语法树**编译成查询块**（Query Block）                  |
| 3   | **Logic Plan Generator**    | 将查询块转换成**逻辑查询计划**                              |
| 4   | **Logic Optimizer**         | 重写逻辑查询计划，优化逻辑执行计划（**RBO**：谓词下推、列裁剪、常量折叠）       |
| 5   | **Physical Plan Generator** | 将优化后的逻辑计划转化成**物理计划（MapReduce Jobs）**           |
| 6   | **Physical Optimizer**      | 选择**最佳的 Join 策略**，优化物理执行计划（**CBO**）            |
| 7   | **Execution**               | 根据优化后的物理执行计划**生成底层代码并执行**                      |

```text
HQL -> AST -> 查询块 -> 逻辑计划 -> RBO 优化 -> 物理计划(MR) -> CBO 优化 -> 执行
```

> 面试标准答法（对应 [大数据阶段一面试真题](/bigdata/interview) §4.1）：**客户端提交 HQL -> 解析成 AST -> 语义分析（结合 MetaStore 绑定表名字段）得到逻辑计划 -> 逻辑优化 -> 生成物理计划（MR / Tez / Spark 的 DAG）-> 提交 YARN 执行 -> 返回结果**。

### 2.6 HDFS

> 来源：Hive.md §2.5

Hive 的数据存储在 HDFS 中，计算由 MapReduce 完成。**HDFS 和 MapReduce 是源码级别上的整合，两者结合最佳**。

解释器、编译器、优化器完成 HQL 查询语句的：词法分析 -> 语法分析 -> 编译 -> 优化 -> 查询计划生成。

### 2.7 工作原理 ★★★

> 来源：Hive.pdf §3

1. **建表时建立映射**：创建表时需要指定 HDFS 文件路径，表和其文件路径会保存到 **MetaStore**，从而**建立表和数据的映射关系**。
2. **加载数据时按映射导入**：当数据加载入表时，根据映射获取到对应的 HDFS 路径，将数据导入。
3. **查询时翻译并提交**：用户输入 SQL 后，Hive 会将其转换成 **MapReduce 或 Spark 任务**，提交到 **YARN** 上执行，执行成功返回结果。
4. **底层是模板匹配**：搭建 Hive 数据仓库时，就把 SQL 的常用指令操作（`SELECT`、`FROM`、`WHERE` 以及函数等）**用 MapReduce 写成模板**并封装到 Hive 中；我们只需要按业务需求写 SQL，Hive **自动到封装好的 MR 模板中匹配**，匹配完运行 MR 程序生成分析结果反馈给我们。

> 一句话：**Hive = 「SQL 语句 -> MR 模板」的匹配器 + 元数据映射表**。做离线数据分析时，Hive 比直接使用 MapReduce 开发效率更高。

### 2.8 三种部署模式

> 来源：Hive.pdf §4.1（大纲未收录，但课件讲了，三种模式的差别是常见考点）

| 模式 | 元数据存储 | MetaStore 服务位置 | 客户端连接数 | 适用 |
|------|-----------|-------------------|-------------|------|
| **内嵌模式** | 内嵌 **Derby** | 与 Hive Server **同一个进程** | **一次只能一个** | 实验，**不适用生产** |
| **本地模式** | 外部数据库（MySQL 等） | 与 Hive **同一个进程**里（启动 Hive 就默认带一个 MetaStore） | 多客户端 | 单机开发 |
| **远程模式** | 外部数据库（MySQL 等） | **独立进程**，单独启动 | 多客户端 | **生产环境**（课程搭建的就是这种） |

内嵌模式的致命缺点：

> **不同路径启动 Hive，每一个 Hive 都拥有一套自己的元数据，无法共享。**

本地模式的判断依据：

> Hive 会根据 `hive.metastore.uris` 参数值来判断 —— **如果为空，则为本地模式**。

---

## 3. Hive 交互方式

> 来源：Hive.md §3 / Hive.pdf §5

课件把交互方式分成三种，**记住每种连的是谁**：

| # | 方式 | 命令 | 连接对象 | 说明 |
|---|------|------|---------|------|
| 1 | Shell 交互 | `hive` | **HiveMetaStore** | 启动一个 Hive 的 Shell 命令行 |
| 2 | 服务端交互 | `hiveserver2` + `beeline` | **HiveServer2** | **生产环境使用最多的方式** |
| 3 | 非交互执行 | `hive -e` / `hive -f` | 同第 1 种 | 直接执行 HQL 语句或 SQL 文件 |

### 3.1 第一种：Shell 交互（连 HiveMetaStore）

用 `hive` 命令启动一个 Hive 的 Shell 命令行，在命令行中输入 SQL 或命令与 Hive 交互。

> `default` 是默认的数据库，路径为 `/hive/warehouse`。

```bash
[root@node03 ~]# hive
...
hive (default)> SHOW DATABASES;
OK
database_name
default
Time taken: 0.633 seconds, Fetched: 1 row(s)
hive (default)> exit;
```

### 3.2 第二种：HiveServer2 对外提供服务（生产推荐）

Hive 单独启动 HiveServer2 对外提供服务，其他机器通过客户端使用不同的协议连接到服务器，完成访问操作。

**单节点方式**（`10000` 为 `hive.server2.thrift.port` 的默认值，即 Thrift Server 的 TCP 端口默认 10000）：

```bash
# 启动 MetaStore 服务
[root@node01 ~]# hive --service metastore

# 启动 HiveServer2 服务
[root@node01 ~]# hiveserver2

# 客户端连接
[root@node03 ~]# beeline -u jdbc:hive2://node01:10000 -n root
```

**HA 方式**（HiveServer2 注册至 ZooKeeper 后，JDBC 连接 URL 格式如下）：

```text
jdbc:hive2://<zookeeper quorum>/<db>;serviceDiscoveryMode=zooKeeper;zooKeeperNamespace=hiveserver2-ha
```

| 占位符 / 参数 | 含义 |
|--------------|------|
| `<zookeeper quorum>` | ZooKeeper 服务器列表，例如 `node01:2181,node02:2181,node03:2181` |
| `<db>` | 要连接至 Hive 的哪个数据库，默认为 `default` |
| `serviceDiscoveryMode` | 指定模式为 `zooKeeper` |
| `zooKeeperNamespace` | 指定 ZooKeeper 中的 Namespace，即参数 `hive.server2.zookeeper.namespace` 所定义的值 |

```bash
[root@node03 ~]# beeline -u "jdbc:hive2://node01:2181,node02:2181,node03:2181/;serviceDiscoveryMode=zooKeeper;zooKeeperNamespace=hiveserver2-ha" -n root
...
[main]: INFO jdbc.HiveConnection: Connected to node01:10000
Connected to: Apache Hive (version 3.1.3)
Driver: Hive JDBC (version 3.1.3)
```

### 3.3 第三种：`-e` / `-f` 参数

- 使用 **`-e`** 参数来**直接执行 HQL 语句**
- 使用 **`-f`** 参数通过**指定文本文件**来执行 HQL 语句

```bash
# 单节点 -e
bin/beeline -u "jdbc:hive2://node01:10000/default" -n root hive -e "SHOW DATABASES;"
# HA 方式 -e
bin/beeline -u "jdbc:hive2://node01:2181,node02:2181,node03:2181/default;serviceDiscoveryMode=zooKeeper;zooKeeperNamespace=hiveserver2-ha" -n root hive -e "SHOW DATABASES;"

# 单节点 -f
bin/beeline -u "jdbc:hive2://node01:10000/default" -n root hive -f "default.sql"
# HA 方式 -f
bin/beeline -u "jdbc:hive2://node01:2181,node02:2181,node03:2181/default;serviceDiscoveryMode=zooKeeper;zooKeeperNamespace=hiveserver2-ha" -n root hive -f "default.sql"
```

### 3.4 为什么推荐第二种

> 课件 §5.4 总结原文：

1. **MetaStore 服务实际上就是一种 Thrift 服务**，通过它我们可以获取到 Hive 元数据；这种方式**屏蔽了数据库访问需要的驱动、URL、用户名、密码等细节**。
2. **HiveServer2（HS2）是一个服务端接口（也是一种 Thrift 服务）**，使远程客户端可以执行对 Hive 的查询并返回结果。
3. 一般来讲，我们认为 **HiveServer2 是用来提交查询的，而 MetaStore 才是真正用来访问元数据的** —— 所以**推荐使用第二种**，这种方式更加安全，从设计上来讲也更加合理。

### 3.5 端口速查表

| 服务 | 默认端口 | 作用 |
|------|---------|------|
| **HiveMetaStore** | **9083** | 元数据服务（Thrift 协议） |
| **HiveServer2** | **10000** | 对外 SQL 服务（Thrift 协议） |
| MySQL | 3306 | 元数据实际存放的数据库 |
| ZooKeeper | 2181 | HiveServer2 HA 的服务发现 |
| HDFS NameNode | 9870 | HDFS Web UI（HA 下注意区分 active/standby） |
| YARN ResourceManager | 8088 | 资源调度 Web UI |
| JobHistoryServer | 19888 | MR 作业历史 |

> 口诀（沿用 YARN 篇）：**9870 存、8088 调、19888 史**；再加 Hive 自己的 **9083 元数据、10000 查 SQL**。

---

## 4. Hive 元数据 / 数据类型

> 来源：Hive.md §4 / Hive.pdf §6

### 4.1 元数据表分类（7 类）

> 大纲只写了类别名，这里按课件补全**表名 + 存什么**。

| 分类 | 关键表 | 存什么 |
|------|--------|--------|
| **版本表** | `VERSION` | Hive 版本号与版本说明 |
| **数据库相关表** | `DBS`、`DATABASE_PARAMS` | 所有数据库的基本信息、库属性（`WITH DBPROPERTIES` 指定的参数） |
| **视图相关表** | `TBLS`、`TABLE_PARAMS`、`TBL_PRIVS` | 表 / 视图 / 索引表基本信息、表属性、授权信息 |
| **文件存储信息相关表** | `SDS`、`SD_PARAMS`、`SERDES`、`SERDE_PARAMS` | 输入输出格式、是否压缩、分桶数、LOCATION、序列化类、行列分隔符 |
| **表字段相关表** | `COLUMNS_V2` | 字段名、字段类型、注释、字段顺序 |
| **分区相关表** | `PARTITIONS`、`PARTITION_KEYS`、`PARTITION_KEY_VALS`、`PARTITION_PARAMS` | 分区基本信息、分区字段、分区值、分区属性 |
| **其他表** | `DB_PRIVS`、`IDXS`、`INDEX_PARAMS`、`TBL_COL_STATS`、`TBL_COL_PRIVS`、`PART_PRIVS`、`PART_COL_STATS`、`FUNCS`、`FUNC_RU` | 权限、索引、统计信息、注册的函数与函数资源 |

### 4.2 关键表的字段与用途

| 表 | 关键字段 | 说明 |
|----|---------|------|
| **`VERSION`** | `VER_ID`、`SCHEMA_VERSION`、`VERSION_COMMENT` | **这张表很重要**：如果它出现问题，**根本进入不了 Hive-Cli**。比如该表不存在，启动 Hive-Cli 时会报错 `Table 'hive.version' doesn't exist` |
| **`DBS`** | `DB_ID`、`DESC`、`DB_LOCATION_URI`、`NAME`、`OWNER_NAME`、`OWNER_TYPE`、`CTLG_NAME` | 数据库基本信息，`DB_LOCATION_URI` 即 `hdfs://xxx/hive/warehouse` |
| **`DATABASE_PARAMS`** | `DB_ID`、`PARAM_KEY`、`PARAM_VALUE` | 通过 `DB_ID` 与 `DBS` 关联 |
| **`TBLS`** | `TBL_ID`、`DB_ID`、`TBL_NAME`、`TBL_TYPE`、`OWNER`、`SD_ID`、`CREATE_TIME`、`VIEW_EXPANDED_TEXT`、`VIEW_ORIGINAL_TEXT` | 存储 Hive 表、视图、索引表的基本信息；`TBL_TYPE` 例 `EXTERNAL_TABLE` |
| **`TABLE_PARAMS`** | `TBL_ID`、`PARAM_KEY`、`PARAM_VALUE` | 表 / 视图的属性，如 `totalSize`、`numRows`、`EXTERNAL` |
| **`TBL_PRIVS`** | `TBL_GRANT_ID`、`PRINCIPAL_NAME`、`TBL_PRIV`、`TBL_ID` | 表 / 视图的授权信息 |
| **`SDS`** | `SD_ID`、`CD_ID`、`INPUT_FORMAT`、`OUTPUT_FORMAT`、`IS_COMPRESSED`、`LOCATION`、`NUM_BUCKETS`、`SERDE_ID` | 文件存储的基本信息；`NUM_BUCKETS` 就是分桶数 |
| **`SERDES`** | `SERDE_ID`、`SLIB`、`SERIALIZER_CLASS`、`DESERIALIZER_CLASS` | 序列化使用的类信息 |
| **`SERDE_PARAMS`** | `SERDE_ID`、`PARAM_KEY`、`PARAM_VALUE` | 序列化属性与格式信息，比如 `field.delim` 就是行列分隔符 |
| **`COLUMNS_V2`** | `CD_ID`、`COLUMN_NAME`、`TYPE_NAME`、`INTEGER_IDX`、`COMMENT` | 表对应的字段信息 |
| **`PARTITIONS`** | `PART_ID`、`PART_NAME`、`SD_ID`、`TBL_ID` | 分区基本信息，`PART_NAME` 形如 `hour=15/last_msisdn=0` |
| **`PARTITION_KEYS`** | `TBL_ID`、`PKEY_NAME`、`PKEY_TYPE`、`INTEGER_IDX` | 分区字段信息 |
| **`PARTITION_KEY_VALS`** | `PART_ID`、`PART_KEY_VAL`、`INTEGER_IDX` | 分区字段值 |
| **`PARTITION_PARAMS`** | `PART_ID`、`PARAM_KEY`、`PARAM_VALUE` | 分区属性，如 `numFiles`、`numRows` |

> 记忆锚点：**`DBS` 管库、`TBLS` 管表、`SDS` 管存储、`COLUMNS_V2` 管字段、`PARTITIONS` 管分区、`SERDE_PARAMS` 管分隔符**。
> 其中的 **`TBL_COL_STATS`（非分区表列统计）与 `PART_COL_STATS`（分区表列统计）** 后面在 CBO 优化里还会出现。

### 4.3 基础数据类型

| 类型 | 对应 Java 类型 | 描述 |
|------|---------------|------|
| `TINYINT` | Byte | 8 位有符号整型，取值范围 **-128 ~ 127** |
| `SMALLINT` | Short | 16 位有符号整型，取值范围 **-32768 ~ 32767** |
| `INT` | Integer | 32 位有符号整型，取值范围 -2^31 ~ 2^31-1 |
| `BIGINT` | Long | 64 位有符号整型，取值范围 -2^63+1 ~ 2^63-1 |
| `BINARY` | — | 二进制数据类型，目前长度限制为 **8MB** |
| `FLOAT` | Float | 32 位二进制浮点型 |
| `DOUBLE` | Double | 64 位二进制浮点型 |
| `DECIMAL(precision,scale)` | — | 10 进制精确数字类型。`precision` 表示最多可以表示多少位的数字，范围 **1 <= precision <= 38**；`scale` 表示小数部分的位数，范围 **0 <= scale <= 38**。**不指定时默认为 `decimal(10,0)`** |
| `VARCHAR(n)` | — | 变长字符类型，n 为长度，取值范围 **1 ~ 65535** |
| `CHAR(n)` | — | 固定长度字符类型，**最大取值 255**；长度不足则会**填充空格，但空格不参与比较** |
| `STRING` | String | 字符串类型，目前长度限制为 **8MB** |
| `DATE` | — | 日期类型，格式为 `yyyy-mm-dd`，取值范围 0000-01-01 ~ 9999-12-31 |
| `DATETIME` | — | 日期时间类型，取值范围 0000-01-01 00:00:00.000 ~ 9999-12-31 23.59:59.999，**精确到毫秒** |
| `TIMESTAMP` | — | **与时区无关**的时间戳类型，精确到**纳秒**。对部分时区相关的函数（例如 `CAST(<a timestamp> AS string)`），要求 `TIMESTAMP` 按与当前时区相符的方式展现 |
| `BOOLEAN` | Boolean | 取值 True、False |

### 4.4 复杂数据类型

> Hive 有三种复杂数据类型：**`ARRAY`、`MAP` 和 `STRUCT`**。`ARRAY` 和 `MAP` 与 Java 中的 Array 和 Map 类似，而 `STRUCT` 与 C 语言中的 Struct 类似 —— 它封装了一个**命名字段集合**。
> **复杂数据类型允许任意层次的嵌套。**

| 类型 | 定义方法 | 构造方法 |
|------|---------|---------|
| `ARRAY` | `array<int>` / `array<struct<a:int,b:string>>` | `array(1, 2, 3)` / `array(array(1, 2), array(3, 4))` |
| `MAP` | `map<string, string>` / `map<smallint, array<string>>` | `map("k1", "v1", "k2", "v2")` / `map(1S, array("a","b"), 2S, array("x","y"))` |
| `STRUCT` | `struct<x:int, y:int>` / `struct<field1:bigint, field2:array<int>, field3:map<int,int>>` | `named_struct("x", 1, "y", 2)` / `named_struct("field1", 100L, "field2", array(1,2), "field3", map(1,100,2,200))` |

**取值语法**（建表与查询都会用到）：

```sql
-- ARRAY：下标从 0 开始
SELECT tags[0] FROM t_array;
-- MAP：用 key 取值
SELECT props["name"] FROM t_map;
-- STRUCT：用 . 取字段
SELECT addr.city FROM t_struct;
```

> 注意：`MAP` 的 key 只允许**基本数据类型**（`map<primitive_type, data_type>`），而 value 可以是任意类型。

### 4.5 数据类型易错点预告

`CHAR` 的补空格、`DECIMAL` 的默认精度、复杂类型的取值语法是本节高频错点，详见 **§9 易错 / 薄弱点**。

---

## 5. Hive 基础

> 来源：Hive.md §5 / Hive.pdf §7

### 5.1 数据库

> 来源：Hive.md §5.1 / Hive.pdf §7.1

**创建数据库**

```sql
CREATE DATABASE shop;
CREATE DATABASE IF NOT EXISTS crm;
-- 指定数据库在 HDFS 上的存储路径
CREATE DATABASE IF NOT EXISTS school LOCATION '/hive/school.db';
```

- 数据库在 HDFS 上**默认的存储路径是 `/hive/warehouse/*.db`**
- 避免「要创建的数据库已经存在」报错，使用 `IF NOT EXISTS` 判断（**标准写法**）

**查看数据库详情**

```sql
SHOW DATABASES;                    -- 显示所有数据库
SHOW DATABASES LIKE 's*';          -- 通过 like 进行过滤
DESC DATABASE school;              -- 查看数据库详情
DESCRIBE DATABASE school;          -- 等价写法
USE school;                        -- 切换数据库
```

**修改数据库**

```sql
ALTER DATABASE school SET DBPROPERTIES('createtime'='20220803');
```

> 使用 `ALTER DATABASE` 命令为某个数据库的 `DBPROPERTIES` 设置键 - 值对属性值，来描述这个数据库的属性信息。
> **数据库的其他元数据信息都是不可更改的，包括数据库名和数据库所在的目录位置。**

**删除数据库**

```sql
DROP DATABASE school;
DROP DATABASE IF EXISTS school;
DROP DATABASE IF EXISTS school CASCADE;   -- 库非空时强制删除
```

| 场景 | 报错 / 写法 |
|------|------------|
| 删除不存在的库 | `FAILED: SemanticException [Error 10072]: Database does not exist: school` |
| 删除**非空**的库 | `FAILED: Execution Error, return code 40000 ... InvalidOperationException(message:Database school is not empty. One or more tables exist.)`，需加 **`CASCADE`** |

### 5.2 数据表

> 来源：Hive.md §5.2（大纲只列了 6 个动作名）/ Hive.pdf §7.2

**建表语法（精简版）**

```sql
CREATE [TEMPORARY] [EXTERNAL] TABLE [IF NOT EXISTS] [db_name.]table_name
  [(col_name data_type [COMMENT col_comment], ...)]
  [COMMENT table_comment]
  [PARTITIONED BY (col_name data_type [COMMENT col_comment], ...)]
  [CLUSTERED BY (col_name, col_name, ...) [SORTED BY (col_name [ASC|DESC], ...)] INTO num_buckets BUCKETS]
  [ROW FORMAT row_format]
  [STORED AS file_format]
  [LOCATION hdfs_path]
  [TBLPROPERTIES (property_name=property_value, ...)]
  [AS select_statement];

-- 只复制表结构
CREATE [TEMPORARY] [EXTERNAL] TABLE [IF NOT EXISTS] [db_name.]table_name
  LIKE existing_table_or_view_name [LOCATION hdfs_path];
```

| 关键字 | 作用 |
|--------|------|
| `CREATE TABLE` | 创建一个指定名称的表；同名表已存在则抛异常，可用 `IF NOT EXISTS` 判断 |
| `EXTERNAL` | 让用户创建一个**外部表**，建表时可同时用 `LOCATION` 指定指向实际数据的路径 |
| `PARTITIONED BY` | 分区 |
| `CLUSTERED BY ... SORTED BY ... INTO n BUCKETS` | 分桶 |
| `ROW FORMAT` | 行格式，`DELIMITED`（`FIELDS TERMINATED BY`、`COLLECTION ITEMS TERMINATED BY`、`MAP KEYS TERMINATED BY`、`LINES TERMINATED BY`）或 `SERDE` |
| `STORED AS` | 文件格式：`SEQUENCEFILE`、`TEXTFILE`（默认）、`RCFILE`、`ORC`、`PARQUET`、`AVRO`、`JSONFILE`（4.0.0 起） |
| `TBLPROPERTIES` | 表属性，如事务表要写 `('transactional'='true')` |

**数据表的 6 个常用操作**

```sql
-- 1. 表详情
DESC t_user;
DESC FORMATTED t_user;             -- 详细（含存储格式、LOCATION、分隔符）

-- 2. 重命名
ALTER TABLE t_user RENAME TO t_user_new;

-- 3. 修改列（CHANGE 可同时改名 + 改类型 + 挪位置）
ALTER TABLE t_user CHANGE old_col new_col STRING;
ALTER TABLE t_user CHANGE a a1 INT;             -- 只改名
ALTER TABLE t_user CHANGE a1 a2 STRING AFTER b; -- 改名 + 改类型 + 放到 b 之后
ALTER TABLE t_user CHANGE c c1 INT FIRST;       -- 改名 + 放到第一列
ALTER TABLE t_user ADD COLUMNS (addr STRING);   -- 加列

-- 4. 清空表（只删数据，保留表结构）
TRUNCATE TABLE t_user;

-- 5. 删除表（元数据 + 数据一起删，**内部表**）
DROP TABLE t_user;
```

### 5.3 内外部表 ★★

> 来源：Hive.md §5.3 / Hive.pdf §7.3

**内部表（Managed Table）**

| 维度 | 说明 |
|------|------|
| 谁管理 | **Hive 管理**的表，既包含逻辑与语法上的管理，也包含**实际物理意义**上的管理 |
| 数据位置 | 创建内部表时，**数据将真实存在于表所在的目录内** |
| 删除行为 | 删除内部表时，**物理数据和文件也一并删除** |
| 默认 | **默认创建的就是内部表**，英文名 `MANAGED TABLE` |
| 适用 | **个人**独享的中间结果、临时分析表 |

**外部表（External Table）**

| 维度 | 说明 |
|------|------|
| 谁管理 | 管理**仅仅在逻辑和语法意义上**，新建表只是**指向一个外部目录**而已 |
| 数据位置 | 建表时可指定（也可不指定）；**删除时不物理删除外部目录**，只把引用和定义删除 |
| 关键字 | `EXTERNAL TABLE` |
| 适用 | **公共**数据、多人共享的原始数据 |

> 企业里一般都用外部表：多人操作数据仓库，可能产生**数据表误删**，为了数据安全性、也为了方便数据共享，通常使用外部表。外部表的数据创建和删除**完全由自己控制，Hive 不管理这些数据**。

**外部表的两种建法（大纲只写了"外部分区表"，这里补全方案对比）**

| 方案 | 做法 | HDFS 结果 | 推荐度 |
|------|------|----------|--------|
| **方案一：创建时指定数据位置** | `CREATE EXTERNAL TABLE ... LOCATION '/bd/user'` | **不会**在 `/hive/warehouse/test.db` 下创建 `t_user` 目录 | **推荐**（数据不会被随意移动，更易于团队使用） |
| **方案二：先建表再导入** | 先建外部表（不指定 LOCATION），再 `LOAD DATA` | **会**在 `/hive/warehouse/test.db` 下创建 `t_user2` 目录，并把文件**移动**进去 | 不如方案一 |

```sql
-- 方案一
CREATE EXTERNAL TABLE IF NOT EXISTS test.t_user (
  id int, username string, password string, gender string, age int
)
ROW FORMAT DELIMITED FIELDS TERMINATED BY ',' LINES TERMINATED BY '\n'
LOCATION '/bd/user';
```

> `LOCATION` 的三个限制（易考）：**使用通配符 `*` 无效**（例如 `/bd/teacher/*/*`）；**可以指定到某个目录**（该目录下的文件都会被扫描到，但**不会递归扫描子目录**）；**无法指定到具体的文件**。
> 提示：如果 `/bd/user` 目录不存在，**Hive 会帮我们自动创建**，我们只需把数据上传到该目录即可；或者数据已存在于 HDFS 某个目录，建外部表时直接指定即可。
> 方案二下的关键区别：外部表执行 `LOAD DATA` 后文件同样被**移动**到表路径下，但此时再 `DROP`，**只会删除元数据**，`t_user2` 目录和 `user.txt` 数据并不会被删除。

### 5.4 载入数据 ★★

> 来源：Hive.md §5.4 / Hive.pdf §7.4

**基本语法**

```sql
LOAD DATA [LOCAL] INPATH 'datapath' [OVERWRITE] INTO TABLE student [PARTITION (partcol1=val1, ...)];
```

| 语法块 | 含义 |
|--------|------|
| `LOAD DATA` | 加载数据 |
| `[LOCAL]` | 声明是**本地**；**不加 `LOCAL` 就是从 HDFS 获取** |
| `INPATH` | 数据的路径 |
| `'datapath'` | 具体路径，要区分本地还是 HDFS；**支持通配符 `*`**，例如 `/bd/user/*/*` |
| `[OVERWRITE]` | **覆盖**；不加 `OVERWRITE` 则**追加**数据 |
| `INTO TABLE` | 加入到表（也可以是 `OVERWRITE INTO TABLE`） |
| `[PARTITION (...)]` | 静态分区时在载入语句里直接指定分区值 |

**三种典型写法**

```sql
-- 1. 加载本地数据：关键字 LOCAL
LOAD DATA LOCAL INPATH '/root/user.txt' INTO TABLE t_user;
-- 2. 加载 HDFS 数据：默认（不加 LOCAL）
LOAD DATA INPATH '/bd/user.txt' INTO TABLE t_user;
-- 3. 加载并覆盖已有数据
LOAD DATA INPATH '/bd/user.txt' OVERWRITE INTO TABLE t_user;
```

> 易错：**加载的数据文件必须和 HiveServer2 在同一个节点**，否则报错 `SemanticException Line 1:23 Invalid path ''/root/test.txt'': No files matching path file`。

**通过查询插入（追加 / 覆盖）数据**

```sql
-- 追加
INSERT INTO t_user1 SELECT id, username FROM t_user;
-- 覆盖
INSERT OVERWRITE TABLE t_user1 SELECT id, username FROM t_user;

-- 多重模式：将查询结果一次性存放到多张表（只扫一次源表）
FROM t_user
INSERT INTO t_user1 SELECT id, username
INSERT INTO t_user2 SELECT id, password;

FROM t_user
INSERT OVERWRITE TABLE t_user3 SELECT id, username
INSERT OVERWRITE TABLE t_user4 SELECT id, password;
```

> `FROM ... INSERT ...` 这种**多重模式**写法就是 §8.6「多重模式优化」的实战形式。

### 5.5 导出数据

> 来源：Hive.md §5.5（大纲只有标题）/ Hive.pdf §7.5

课件把导出方式分成三类，加上面试常答的「其他方式」一共四种：

| # | 方式 | 命令关键字 | 适用 |
|---|------|-----------|------|
| 1 | **通过 SQL 导出** | `INSERT OVERWRITE [LOCAL] DIRECTORY` | 把**查询结果**导出到本地或 HDFS |
| 2 | **通过 HDFS 导出** | `hdfs dfs -cp` | 直接把表目录的文件拷走 |
| 3 | **元数据 + 数据同时导出** | `EXPORT TABLE` / `IMPORT FROM` | **表迁移 / 备份恢复** |
| 4 | 其他 | `hive -e` 重定向、Sqoop、BI 工具 JDBC | 导出到关系库或本地文本 |

**5.5.1 通过 SQL 操作**

```sql
-- (1) 导出到本地（需要先在 HiveServer2 节点上创建目录）
mkdir -p /root/user
INSERT OVERWRITE LOCAL DIRECTORY '/root/user' SELECT * FROM t_user;
-- 结果文件：/root/user/000000_0

-- (2) 导出到本地并按指定格式（自定义分隔符）
mkdir -p /root/person
INSERT OVERWRITE LOCAL DIRECTORY '/root/person'
ROW FORMAT DELIMITED FIELDS TERMINATED BY ','
COLLECTION ITEMS TERMINATED BY '-'
MAP KEYS TERMINATED BY ':'
LINES TERMINATED BY '\n'
SELECT * FROM t_person;

-- (3) 导出到 HDFS（需要先在 HDFS 上创建目录）
hdfs dfs -mkdir -p /bd/export/user
INSERT OVERWRITE DIRECTORY '/bd/export/user'
ROW FORMAT DELIMITED FIELDS TERMINATED BY ','
SELECT * FROM t_user;
-- 结果文件：/bd/export/user/000000_0
```

> 记忆：**加 `LOCAL` 落本地磁盘，不加 `LOCAL` 落 HDFS** —— 与 `LOAD DATA` 的方向相反但规则一致。

**5.5.2 通过 HDFS 操作**

```bash
hdfs dfs -mkdir -p /bd/export/person
hdfs dfs -cp /hive/warehouse/test.db/t_person/* /bd/export/person
```

**5.5.3 将元数据和数据同时导出（EXPORT / IMPORT）**

```sql
-- 导出（表结构 + 数据）
EXPORT TABLE t_person TO '/bd/export/person';

-- 测试恢复：先删除表
DROP TABLE t_person;

-- 恢复表结构和数据
IMPORT FROM '/bd/export/person';
```

> **注意：时间不同步会导致导入导出失败。**

**5.5.4 其他导出方式（面试补充）**

```sql
-- hive -e 重定向
hive -e "select * from t_user" > result.txt
```

- `INSERT OVERWRITE [LOCAL] DIRECTORY`：见上
- `EXPORT TABLE`：元数据 + 数据
- `hdfs dfs -get`：直接从 HDFS 拉到本地
- Sqoop：导出到关系型数据库
- BI 工具通过 JDBC 直连导出

### 5.6 基本查询

> 来源：Hive.md §5.6 / Hive.pdf §7.6

#### 5.6.1 内置运算符与函数

> 大纲此处只有标题，按课件 §7.6.1 补全。
> 官方文档：`https://cwiki.apache.org/confluence/display/Hive/LanguageManual+UDF`

**帮助命令**

```sql
SHOW FUNCTIONS;                        -- 查看系统自带函数
DESC FUNCTION UPPER;                   -- 显示某个函数的用法
DESC FUNCTION EXTENDED UPPER;          -- 详细显示某个函数的用法
```

**数学函数**

```sql
SELECT ABS(-1);              -- 求绝对值
SELECT MOD(10, 3);           -- 取余
SELECT FLOOR(3.666);         -- 向下取整
SELECT CEILING(3.666);       -- 向上取整
SELECT ROUND(3.666);         -- 四舍五入
SELECT ROUND(3.666, 2);      -- 四舍五入，保留两位小数
SELECT POW(3, 2);            -- x 的 y 次方
SELECT PI();                 -- 圆周率
SELECT RAND();               -- 生成 0~1 的随机小数
```

**字符串函数**

```sql
SELECT ASCII('A');                            -- 字符转 ASCII 码
SELECT CHR(97);                               -- ASCII 码转字符
SELECT BASE64(ENCODE('abcde', 'UTF8'));       -- 二进制转 base64
SELECT UNBASE64('YWJjZGU=');                  -- base64 转二进制
SELECT LENGTH('123456'), CHAR_LENGTH('123456'), CHARACTER_LENGTH('123456');  -- 字符串长度
SELECT LTRIM('  ABCDE  '), RTRIM('  ABCDE  '), TRIM('  ABCDE  ');            -- 去除指定位置空格
SELECT SPACE(5);                              -- 产生 n 个空格
SELECT SUBSTR('ABCDEFG', 2, 3);               -- 从哪开始截取几个
SELECT REPLACE('ABCDE', 'AB', '12');          -- 替换字符串
SELECT UPPER('abcde'), LOWER('ABCDE');        -- 大小写转换
SELECT SPLIT('这个杀手不太冷 , 剧情 - 动作', '-');  -- 按指定字符拆分字符串（**重要**）
SELECT CONCAT('A', ',', 'B');                 -- 拼接
SELECT CONCAT_WS(',', 'A', 'B', 'C');         -- 用分隔符拼接
```

> `CONCAT` vs `CONCAT_WS` 的三点区别（**高频易错**，详见 §10）：
> 1. `CONCAT` 可以把 `INT` 直接拼成 `STRING`；`CONCAT_WS` **不可以**直接拼 `INT`，只支持 `STRING` 或 `ARRAY`。
> 2. `CONCAT` 只要有一个参数为 `NULL`，结果就是 `NULL`；`CONCAT_WS` 会**忽略** `NULL`。
> 3. `CONCAT_WS` 的第一个参数是分隔符。

**时间日期函数**

```sql
SELECT CURRENT_DATE();                                  -- 当前日期
SELECT CURRENT_TIMESTAMP();                             -- 当前日期时间
SELECT DATE_FORMAT('2020-06-01 14:52:21', 'yyyy-MM-dd'); -- 格式化（日期字符串必须满足 yyyy-MM-dd HH:mm:ss 格式）
SELECT UNIX_TIMESTAMP();                                -- 当前时间的 UNIX 时间戳
SELECT UNIX_TIMESTAMP('01/06/2020 14:52:21', 'dd/MM/yyyy HH:mm:ss');  -- 指定时间的 UNIX 时间戳
SELECT FROM_UNIXTIME(UNIX_TIMESTAMP(), 'yyyy-MM-dd HH:mm:ss.SSS');    -- 时间戳转当前时区时间格式

-- 取特定值
SELECT YEAR(CURRENT_TIMESTAMP()), MONTH(CURRENT_TIMESTAMP()), DAY(CURRENT_TIMESTAMP()),
       HOUR(CURRENT_TIMESTAMP()), MINUTE(CURRENT_TIMESTAMP()), SECOND(CURRENT_TIMESTAMP());

SELECT DATE_SUB('2022-08-05 12:12:12.0', 1);            -- 返回日期前 n 天
SELECT DATE_ADD('2022-08-05 12:12:12.0', 1);            -- 返回日期后 n 天
SELECT DATEDIFF('2022-08-05', '2022-07-05');            -- 开始日期减结束日期的天数
SELECT NEXT_DAY('2022-08-05 12:12:12.0', 'SUNDAY');     -- 下周几的具体日期
SELECT LAST_DAY('2022-08-05');                          -- 当月最后一天
```

**URL 解析函数**

```sql
SELECT PARSE_URL('https://search.jd.com/Search?keyword=huawei&enc=utf-8', 'PROTOCOL'); -- https
SELECT PARSE_URL('...', 'HOST');      -- search.jd.com
SELECT PARSE_URL('...', 'PATH');      -- /Search
SELECT PARSE_URL('...', 'QUERY');     -- keyword=huawei&enc=utf-8
SELECT PARSE_URL('...', 'QUERY', 'wq'); -- QUERY 中指定参数的值

-- 一次返回多条（**配合 LATERAL VIEW 做一列变多列**）
SELECT PARSE_URL_TUPLE('...', 'HOST', 'PROTOCOL', 'PATH', 'QUERY', 'QUERY:wq');
```

| 取值 | 含义 |
|------|------|
| `PROTOCOL` | 协议 |
| `HOST` | 主机 |
| `PATH` | 路径 |
| `QUERY` | 参数整体 |
| `QUERY:name` | 具体参数的值 |

**正则函数**

| 函数 | 语法 | 返回值 | 说明 |
|------|------|--------|------|
| `REGEXP_EXTRACT` | `REGEXP_EXTRACT(str, regexp[, idx])` | String | 将 `str` 按 `regexp` 规则拆分，返回 `idx` 指定的字符（`1` 表示返回正则中第 1 个 `()` 的结果，以此类推） |
| `REGEXP_REPLACE` | `REGEXP_REPLACE(str, regexp, rep)` | String | 将 `str` 中符合 `regexp` 的部分替换为 `rep` |

```sql
-- 从日志中抽取时间戳（取第 1 个捕获组）
SELECT REGEXP_EXTRACT('2022-08-11 14:15:25.326 [gateway-server,,] DEBUG',
       '([\\d\\x20-:\\.]*) (.*) (.*) ([a-zA-Z]*)', 1);
-- 结果：2022-08-11 14:15:25.326

-- 把非单词字符统一替换成空格
SELECT REGEXP_REPLACE("Mr. and Mrs. Dursley", "[^\\w'-]+", " ");
```

#### 5.6.2 查询语法与执行顺序

```sql
SELECT [ALL | DISTINCT] select_expr, select_expr, ...
FROM table_reference
[WHERE where_condition]
[GROUP BY col_list]
[HAVING having_condition]
[CLUSTER BY col_list | [DISTRIBUTE BY col_list] [SORT BY col_list]]
[ORDER BY col_list]
[LIMIT [offset,] rows];
```

**Hive 语句的实际执行顺序（括号里是书写序号）**：

| 执行顺序 | 子句 | 书写位置 |
|---------|------|---------|
| 1 | `FROM <left_table>` | (1) |
| 2 | `ON <join_condition>` | (2) |
| 3 | `<join_type> JOIN <right_table>` | (3) |
| 4 | `WHERE <where_condition>` | (4) |
| 5 | `GROUP BY <group_by_list>` | (5) |
| 6 | `HAVING <having_condition>` | (6) |
| 7 | `SELECT` | (7) |
| 8 | `DISTINCT <select_list>` | (8) |
| 9 | `ORDER BY <order_by_condition>` | (9) |
| 10 | `LIMIT <limit_number>` | (10) |

> 这张顺序表解释了两件事：**为什么 `WHERE` 里不能用 `SELECT` 的别名**（WHERE 先执行），而 **`ORDER BY` 里可以用别名**（ORDER BY 后执行）；以及**为什么 `HAVING` 能过滤聚合结果而 `WHERE` 不能**。
> 课件原话：HQL 与 SQL 大部分语法一致，个别会有不一样的地方，所以「**SQL 玩得溜，HQL 自来熟**」。

#### 5.6.3 基本查询

```sql
-- 比较运算符 / 范围
SELECT * FROM emp WHERE sal > 2000;
SELECT * FROM emp WHERE sal BETWEEN 1000 AND 3000;

-- NULL 判断（必须用 IS NULL / IS NOT NULL，不能用 = NULL）
SELECT * FROM emp WHERE comm IS NULL;
SELECT ename, sal + IF(comm IS NULL, 0, comm) FROM emp;

-- LIKE
SELECT * FROM emp WHERE ename LIKE 'S%';

-- IN 与 EXISTS
SELECT * FROM emp WHERE empno IN (7369, 7788, 7881);
SELECT * FROM emp WHERE empno NOT IN (7369, 7788, 7881);

SELECT * FROM emp WHERE deptno IN (
  SELECT deptno FROM dept WHERE dname IN ('SALES', 'ACCOUNTING')
);
SELECT * FROM emp e WHERE EXISTS (
  SELECT deptno FROM dept d WHERE dname IN ('SALES', 'ACCOUNTING') AND e.deptno = d.deptno
);

-- 分页
SELECT * FROM emp LIMIT 0, 5;    -- 第 1 页
SELECT * FROM emp LIMIT 5, 5;    -- 第 2 页
SELECT * FROM emp LIMIT 10, 5;   -- 第 3 页
-- 分页公式
SELECT * FROM emp LIMIT (page_num - 1) * page_size, page_size;
```

**`IN` 与 `EXISTS` 的差别（课件原文）**

| 算子 | 执行方式 | 适用 |
|------|---------|------|
| `IN` | 相当于用 `OR` 的多个等值查询；**先查询子查询的表**，然后将内表和外表做笛卡尔积，再按条件筛选 | 少量定值判断；**内表比较小时速度较快** |
| `EXISTS` | **检测行的存在**，循环遍历外表，看外表中的记录有没有和内表的数据一样 | 外表较小时更合适 |

#### 5.6.4 排序 ★★

> 配图：`01-课件/Hive JOIN 优化.jpg`

Hive 中有**四种排序**：

| 排序 | 中文 | 底层行为 | Reducer 数 | 结果 |
|------|------|---------|-----------|------|
| **`ORDER BY`** | 全局排序 | **在一个 Reduce 中进行排序** | **1** | 全局有序（数据大易 OOM） |
| **`SORT BY`** | 内部排序 / 局部排序 | 每个 Reducer 产生一个排序文件，**只在每个 Reducer 内部排序** | 多个 | 局部有序，不保证全局 |
| **`DISTRIBUTE BY`** | 分区排序 | 根据指定字段将数据分到不同的 Reducer，**类似 MR 中的 PARTITION（自定义分区）**，分发算法是 **Hash 散列** | 多个 | 不排序，只决定去哪 |
| **`CLUSTER BY`** | 组合排序 | = `DISTRIBUTE BY` + `SORT BY`（**字段相同时**） | 多个 | **升序**有序 |

```sql
-- 全局排序：按工资降序（默认 ASC，DESC 为降序）
SELECT * FROM emp ORDER BY sal DESC;

-- NULL 问题：ORDER BY 字段 ASC 时 NULL 值会在最前面
SELECT * FROM emp ORDER BY comm ASC;

-- 排序可以使用别名
SELECT ename, (sal + IF(comm IS NULL, 0, comm)) * 12 AS salComm FROM emp ORDER BY salComm DESC;

-- 多字段排序：先按 salComm 升序，相同则按 ename 降序
SELECT ename, deptno, sal + IF(comm IS NULL, 0, comm) salComm
FROM emp WHERE deptno IN (20, 30)
ORDER BY salComm, ename DESC;

-- 查看 / 设置 Reduce 个数
SET mapred.reduce.tasks;
SET mapred.reduce.tasks=3;

-- 局部排序
SELECT * FROM emp SORT BY sal DESC;

-- 分区排序 + 内部排序（DISTRIBUTE BY 必须在 SORT BY 之前）
SELECT * FROM emp DISTRIBUTE BY deptno SORT BY sal DESC;

-- 组合排序（只能升序，写 DESC 会报错）
SELECT * FROM emp CLUSTER BY deptno;
```

> 三条常考结论：
> 1. **`ORDER BY` 只有一个 Reduce**，所以它是全局排序、也是最大瓶颈；`SET mapred.reduce.tasks=3` 对 `ORDER BY` 无效。
> 2. **测 `DISTRIBUTE BY` 的效果一定要分配多 Reduce**，否则看不到分区效果。
> 3. **`CLUSTER BY` 只能升序**，写 `CLUSTER BY deptno DESC` 会报错：`FAILED: ParseException line 1:35 extraneous input 'DESC' expecting EOF near '<EOF>'`。

#### 5.6.5 组函数与分组

**组函数**

```sql
SELECT COUNT(*) FROM emp;        -- 统计所有行（包含 NULL）
SELECT COUNT(1) FROM emp;        -- 与 COUNT(*) 结果一致
SELECT COUNT(empno) FROM emp;    -- COUNT(字段) **不计算 NULL 值**
SELECT MAX(sal), MIN(sal), SUM(sal), AVG(sal) FROM emp;

-- 每个部门的最高工资、最低工资、总工资、平均工资
SELECT deptno, MAX(sal), MIN(sal), SUM(sal), AVG(sal) FROM emp GROUP BY deptno;
```

> **`COUNT` 的大小关系**：`COUNT(可空字段) < COUNT(非空字段) < COUNT(主键) < COUNT(1) = COUNT(*)`。
> 官方说明：InnoDB 以同样的方式处理 `SELECT COUNT(*)` 和 `SELECT COUNT(1)`，**没有性能差异**。
> 阿里数据库规范【强制】：**不要使用 `COUNT(列名)` 或 `COUNT(常量)` 来替代 `COUNT(*)`**，`COUNT(*)` 是 SQL92 定义的标准统计行数的语法。

**`GROUP BY` 与 `HAVING`**

```sql
-- 按部门查询平均工资（把多条查询变成一条）
SELECT AVG(sal), deptno FROM emp GROUP BY deptno;

-- 多字段分组：每个部门每种工作的平均工资
SELECT deptno, job, AVG(sal) FROM emp GROUP BY deptno, job;

-- WHERE 在分组前过滤（不能跟聚合函数）
SELECT deptno, AVG(sal) FROM emp WHERE deptno = 20 GROUP BY deptno;

-- HAVING 在分组后过滤（可以跟聚合函数 / 别名）
SELECT AVG(sal) avgsal, deptno FROM emp GROUP BY deptno HAVING avgsal > 2000;
SELECT deptno FROM emp GROUP BY deptno HAVING AVG(sal) > 2000;

-- 不用 HAVING 的等价写法（子查询）
SELECT deptno FROM (
  SELECT AVG(sal) avgsal, deptno FROM emp GROUP BY deptno
) t WHERE t.avgsal > 2000;
```

**经典综合题：查询平均工资最低的部门的员工信息**

```sql
-- 思路一：三层子查询
SELECT * FROM emp WHERE deptno = (
  SELECT t1.deptno FROM (
    SELECT AVG(sal) avgsal, deptno FROM emp GROUP BY deptno
  ) t1
  WHERE t1.avgsal = (
    SELECT MIN(t2.avgsal) FROM (
      SELECT AVG(sal) avgsal FROM emp GROUP BY deptno
    ) t2
  )
);

-- 思路二：排序取第一（更简洁）
SELECT AVG(sal) avgsal, deptno FROM emp GROUP BY deptno ORDER BY avgsal ASC LIMIT 1;

SELECT * FROM emp e LEFT JOIN (
  SELECT AVG(sal) avgsal, deptno FROM emp GROUP BY deptno ORDER BY avgsal ASC LIMIT 1
) t ON e.deptno = t.deptno WHERE e.deptno = t.deptno;
```

> 坑点：用 `HAVING AVG(sal) = (…)` 比较浮点数时**存在精度问题**，解决办法是套一层 `ROUND()`。

### 5.7 多表查询

> 来源：Hive.md §5.7 / Hive.pdf §7.7

#### 5.7.1 子查询

子查询是**嵌入在其他 SQL 语句中的 SELECT 语句**，也叫**嵌套查询**。

```sql
-- 显示 'SCOTT' 的上级领导是谁（标量子查询）
SELECT * FROM emp WHERE empno = (SELECT mgr FROM emp WHERE ename = 'SCOTT');

-- 查询与 'SMITH' 同一部门的所有员工
SELECT * FROM emp WHERE deptno = (SELECT deptno FROM emp WHERE ename = 'SMITH');

-- 查询和部门 10 的工作相同的雇员
SELECT * FROM emp WHERE job IN (SELECT DISTINCT job FROM emp WHERE deptno = 10);

-- 派生表（FROM 后面的子查询必须起别名）
SELECT e.empno, e.ename, t.deptno, t.maxsal FROM emp e INNER JOIN (
  SELECT deptno, MAX(sal) maxsal FROM emp GROUP BY deptno
) t ON e.deptno = t.deptno AND e.sal = t.maxsal;
```

#### 5.7.2 连接查询

**（1）笛卡尔积**

> 笛卡尔积（Cartesian Product）指两个集合 X 和 Y 的笛卡尔积，又称直积，表示为 X * Y，第一个对象是 X 的成员而第二个对象是 Y 的所有可能有序对的其中一个成员。

**（2）交叉连接**

只是**单纯地连接多张表，并没有任何条件限制**，就会产生笛卡尔积，也叫交叉连接。

```sql
-- 结果 = emp 表记录数 * dept 表记录数
SELECT ename, sal, dname FROM emp, dept;
SELECT ename, sal, dname FROM emp CROSS JOIN dept;
```

**（3）内连接**

> `ON` 和 `WHERE` 的区别：两个表在 JOIN 时，**首先做一个笛卡尔积**，`ON` 后面的条件是对这个笛卡尔积做一个过滤形成一张**临时表**；如果没有 `WHERE` 就直接返回结果，如果有 `WHERE` 就对上一步的临时表**再进行过滤**。

```sql
-- 不推荐（隐式连接）
SELECT e.ename, e.sal, d.dname, e.deptno
FROM emp e, dept d
WHERE e.deptno = d.deptno AND e.deptno = 10;

-- 推荐（显式 INNER JOIN）
SELECT d.dname, e.ename, e.sal, e.deptno
FROM emp e INNER JOIN dept d ON e.deptno = d.deptno
WHERE e.deptno = 10;

-- 非等值连接
SELECT e.ename, e.sal, s.grade
FROM emp e INNER JOIN salgrade s ON e.sal BETWEEN s.losal AND s.hisal;
```

**（4）自连接**

```sql
-- 显示 'SCOTT' 的上级领导是谁
SELECT e1.ename AS 员工, e2.ename AS 领导
FROM emp e1 INNER JOIN emp e2 ON e1.empno = e2.mgr AND e2.ename = 'SCOTT';
```

**（5）外连接**

> 内连接只会查询出**条件对等**的信息（两边都有的信息）；外连接除此之外，还会查询出**主表条件不对等**的信息。

```sql
-- 左外连接：保留左表（主表）不匹配的行
SELECT e.ename, d.deptno FROM emp e LEFT OUTER JOIN dept d ON e.deptno = d.deptno ORDER BY e.deptno;
SELECT e.ename, d.deptno FROM emp e LEFT JOIN dept d ON e.deptno = d.deptno ORDER BY e.deptno;  -- OUTER 可省略

-- 右外连接：保留右表（主表）不匹配的行
SELECT e.ename, d.deptno FROM emp e RIGHT JOIN dept d ON e.deptno = d.deptno ORDER BY e.deptno;
```

**（6）全连接与 UNION**

```sql
-- 全外连接（Oracle 用 FULL JOIN）
SELECT e.ename, d.deptno FROM emp e FULL JOIN dept d ON e.deptno = d.deptno;

-- MySQL 等用 UNION 模拟全连接
SELECT e.ename, d.deptno FROM emp e LEFT JOIN dept d USING (deptno)
UNION
SELECT e.ename, d.deptno FROM emp e RIGHT JOIN dept d USING (deptno);
```

| 算子 | 行为 | 效率 |
|------|------|------|
| **`UNION`** | 对多个 SQL 的查询结果做合并，**还会默认排序**，同时**去除重复行** | **低** |
| **`UNION ALL`** | 只是简单地把两个结果合并后返回（**不排序**），有重复数据也会保留 | **高** |

> 结论：**`UNION ALL` 要比 `UNION` 快很多**。如果可以确认合并的结果集中不包含重复数据且不需要排序，就用 `UNION ALL`。

---

## 6. Hive 高级

> 来源：Hive.md §6 / Hive.pdf §8

### 6.1 分区 / 分桶 ★★

#### 6.1.1 Hive 的四种数据模型

> 来源：Hive.pdf §8.1.1

| # | 模型 |
|---|------|
| 1 | 单独的一个表 |
| 2 | 对表进行**分区** |
| 3 | 对表进行**分区，再分桶** |
| 4 | 对表**直接分桶** |

> 大数据中最常见的思想就是**分治** —— 把大文件切割成一个个小文件，这样每次操作小文件时就会容易许多。在 Hive 中，可以把大的数据**按天或按小时切分成一个个小文件**，这就是分区、分桶的意思。
> 例：公司一天产生 3 亿数据量 → 先按日期、部门等具体业务**分区**；分区后数据还是很大 → 再对数据进行**分桶**。电商每天 1 千万订单 → 按**用户 ID 分桶**，以便分析每个用户的购买行为。

#### 6.1.2 分区

**作用**：1. 避免 Hive **全表扫描**，提升查询效率；2. 减少数据冗余，进而提高特定（指定分区）查询分析的效率。

> **逻辑上分区表与未分区表没有区别**；**物理上**分区表会将数据按照分区键的键值存储在表目录的**子目录**中，目录名为「**分区键=键值**」。可以把建立分区想象成建了个文件夹，把相似（相同类型）的数据存放到文件夹中。
> 使用分区表时，**尽量利用分区字段进行查询**；如果不使用分区字段查询，就会全部扫描，**这样就失去了分区的意义**。

**单分区、多分区**：创建表时添加分区关键字 `PARTITIONED BY (字段名 字段数据类型)`。

> 注意：`PARTITIONED BY ()` 括号中指定的**分区字段名不能和表中的字段名一样**。

```sql
-- 单分区
CREATE TABLE IF NOT EXISTS t_student (
  sno int,
  sname string
)
PARTITIONED BY (grade int)
ROW FORMAT DELIMITED FIELDS TERMINATED BY ',';

-- 多分区写法：PARTITIONED BY (grade int, clazz int)

-- 添加分区（也可以在载入数据时添加分区）
ALTER TABLE t_student ADD IF NOT EXISTS PARTITION (grade=1);

-- 查看分区
SHOW PARTITIONS t_student;

-- 删除分区
ALTER TABLE t_teacher DROP IF EXISTS PARTITION (grade=1, clazz=1);

-- 外部分区表：添加分区时直接指向已存在的数据目录
ALTER TABLE t_teacher ADD IF NOT EXISTS PARTITION (grade=1, clazz=1) LOCATION '/bd/teacher/grade=1/clazz=1';

-- 分区裁剪查询
SELECT * FROM t_teacher WHERE grade=2 AND clazz=3;
```

**静态分区 vs 动态分区（区别与流程）**

| 维度 | 静态分区 | 动态分区 |
|------|---------|---------|
| 分区值来源 | **手动指定**；列是在**编译时期**通过用户传递来决定的 | **通过数据来判断**；**只有在 SQL 执行时才能决定** |
| 建表语句 | **两者完全一样** | 同左 |
| 载入流程 | 创建表（决定分区）→ 载入数据（**数据文件会转移走**） | 创建表（决定分区）→ 载入数据（**执行 MapReduce 任务，数据文件不会转移走**） |
| 分区多时 | 需逐个 `ADD PARTITION`，不可行 | **唯一可行** |

> 分区查询会将分区中**所有的数据**都查询出来，所以**如果文件中的数据本身已经出问题了，那么查询的结果也会出问题**。

```sql
-- 开启动态分区支持（默认 true）
SET hive.exec.dynamic.partition=true;
-- 是否允许所有分区都是动态的；strict 要求至少包含一个静态分区列，nonstrict 则无此要求（默认 strict）
SET hive.exec.dynamic.partition.mode=nonstrict;
-- 每个 Mapper 或 Reducer 可以创建的最大动态分区个数（默认 100）
SET hive.exec.max.dynamic.partition.pernode=100;
-- 一个动态分区创建可以创建的最大动态分区个数（默认 1000）
SET hive.exec.max.dynamic.partitions=1000;
-- 全局可以创建的最大文件个数（默认 100000）
SET hive.exec.max.created.files=100000;
-- 当有空分区产生时，是否抛出异常（默认 false）
SET hive.error.on.empty.partition=false;
```

> 易错：源数据中包含一年的数据、按天分区（`day` 字段有 365 个值），而 `hive.exec.max.dynamic.partition.pernode` 默认 **100** → 直接报错，必须把该参数调大。

#### 6.1.3 分桶

**作用**：将数据集**分解为更容易管理的若干部分**（更细粒度的数据范围划分），把数据按字段划分到多个**文件**中去。

> 为什么需要分桶：分区提供了一个隔离数据和优化查询的便利方式，但**并非所有的数据都能形成合理的分区**，尤其是需要确定合适大小的分区划分方式；不合理的数据分区划分方式可能会导致有的分区数据过多、而某些分区没什么数据的尴尬情况。
> **注意：分区针对的是数据的存储路径（目录），分桶针对的是数据文件。**
> 使用分桶表时，**尽量利用分桶字段进行查询**，否则同样会全部扫描，失去分桶的意义。

**原理**：Hive 采用对列值**哈希**，然后**除以桶的个数求余**的方式决定该条记录要存放在哪个桶中。

```text
bucket num = hash_function(bucketing_column) mod num_buckets
```

> 例：将表按 ID 分成 100 个桶，算法是 `hash(id) % 100` —— `hash(id) % 100 = 0` 的数据放到第 1 个桶，`= 1` 的记录放到第 2 个桶，以此类推。

**优势**

| # | 优势 | 说明 |
|---|------|------|
| 1 | **方便抽样** | 使抽样（Sampling）更高效。在处理大规模数据集时，如果能在数据集的一小部分数据上试运行查询，会带来很多方便 |
| 2 | **提高 JOIN 查询效率** | 桶为表加上了额外的结构。连接两个在（包含连接列的）**相同列上划分了桶**的表，可以使用 **Map 端连接（Map-side Join）** 高效实现：把保存相同列值的桶进行 JOIN 就可以，**大大减少 JOIN 的数据量** |

**语法**

```sql
CREATE TABLE 表名(字段1 类型1, 字段2 类型2)
CLUSTERED BY (表内字段)
SORTED BY (表内字段)
INTO 分桶数 BUCKETS
```

**实践步骤**：创建表并设置分桶 → 从 HDFS 或本地磁盘 Load 数据至**中间表** → 通过**从中间表查询**的方式完成数据导入（导入桶）。

```sql
-- 开启分桶功能，默认为 false
SET hive.enforce.bucketing=true;
-- 设置 Reduce 的个数，默认 -1；-1 时会通过计算得到 Reduce 个数，一般与表中 BUCKETS 数量一致
SET mapred.reduce.tasks=-1;

-- 创建表并设置分桶（BUCKETS 个数决定 HDFS 目录下生成几个文件；桶的个数尽可能多地拥有因数）
CREATE TABLE IF NOT EXISTS t_citizen_bucket (
  idcard int,
  username string,
  province int
)
CLUSTERED BY (idcard) SORTED BY (username DESC) INTO 12 BUCKETS
ROW FORMAT DELIMITED FIELDS TERMINATED BY ',' LINES TERMINATED BY '\n';

-- 载入数据至中间表 / 外部表
LOAD DATA INPATH '/bd/citizen/citizen.txt' INTO TABLE t_citizen_bucket;

CREATE EXTERNAL TABLE IF NOT EXISTS t_citizen_e (
  idcard int, username string, province int
)
ROW FORMAT DELIMITED FIELDS TERMINATED BY ',' LINES TERMINATED BY '\n'
LOCATION '/bd/citizen';
```

> **两条关键结论（大纲原文，极易考）**
> 1. **Bucket 决定「最终数据分成几份存」；ReduceTask 决定「计算时有多少个工人干活」。**
> 2. 分桶写入时，为了让计算输出能够覆盖各个桶，**通常希望 Reduce 并行度覆盖 Bucket 数**。

### 6.2 数据抽样

> 来源：Hive.md §6.2 / Hive.pdf §8.2

根据一定规则**抽取一小部分数据**进行分析及建模操作。

| 方式 | 语法 | 优点 | 缺点 |
|------|------|------|------|
| **数据块抽样**（Block Sampling） | `TABLESAMPLE(n PERCENT)` | **速度快**（**走 MR**） | **不随机**：实际上是按照文件中的顺序返回数据；对分区表从头开始抽取，可能造成只有前面几个分区的数据 |
| **分桶抽样**（Sampling Bucketized Table） | `TABLESAMPLE(BUCKET x OUT OF y [ON colname])` | **随机且速度最快**（**不走 MR**） | 是否有代表性**取决于分桶字段** |
| **随机抽样**（Random Sampling） | `DISTRIBUTE BY RAND() SORT BY RAND() LIMIT n` | 提供**真正的随机抽样** | **速度慢** |

```sql
-- 1. 数据块抽样：按数据大小比例抽取，并保存到新的 Hive 表中
SELECT * FROM t_citizen TABLESAMPLE(50 PERCENT);

-- 2. 分桶抽样：x 是要抽样的桶编号（桶编号从 1 开始），colname 表示抽样的列，y 表示桶的数量
-- 假设 Table 总共分了 64 个桶
SELECT * FROM t_citizen_bucket TABLESAMPLE(BUCKET 1 OUT OF 64 ON idcard);   -- 取一桶且只取第一桶
SELECT * FROM t_citizen_bucket TABLESAMPLE(BUCKET 1 OUT OF 128 ON idcard);  -- 取半桶且只取第一桶的半桶
SELECT * FROM t_citizen_bucket TABLESAMPLE(BUCKET 2 OUT OF 4 ON idcard);    -- 取 16 桶（第 2、6、10 ... 62 桶）

-- 3. 随机抽样：RAND() 前的 DISTRIBUTE 和 SORT 保证数据在 Mapper 和 Reducer 阶段随机分布
SELECT * FROM t_citizen_bucket DISTRIBUTE BY RAND() SORT BY RAND() LIMIT 10;
-- ORDER BY RAND() 也能获得同样效果，但性能会有所降低
SELECT * FROM t_citizen_bucket WHERE col = xxx ORDER BY RAND() LIMIT 10;
```

> **`y` 的取值规则**：`y` **必须是 Table 总 Bucket 数的倍数或者因子**。Hive 会根据 `y` 的大小决定抽样的比例 —— 例如 Table 总共分了 64 个桶，`y=32` 时抽取 `64/32 = 2` 个 Bucket 的数据，`y=128` 时抽取 `64/128 = 1/2` 个 Bucket 的数据。
> **分桶字段的选择**：分桶抽样是否具有代表性**取决于分桶字段**。**低基数字段如性别不适合作为分桶字段**；通常选择**高基数、分布较均匀且与分析目标弱相关**的字段，如**用户 ID**。

### 6.3 事务（了解）

> 来源：Hive.md §6.3 / Hive.pdf §8.3

#### 6.3.1 为什么会有事务

Hive 在设计之初是不支持事务操作的，因为：

1. Hive 的核心目标是**将已存在的结构化数据文件映射成表**，然后提供基于表的 SQL 分析处理 —— 是一款**面向分析**的工具
2. 映射的文件存在 HDFS 中，**HDFS 本身也不支持随机修改文件的数据**

这个定位就意味着**早期的 HQL 本身就不支持 `UPDATE`、`DELETE` 语法**，也就没有所谓的事务支持。

**从 Hive 0.14 版本开始**引入事务特性，能够在 Hive 表上实现 **ACID** 语义，包括 `INSERT/UPDATE/DELETE/MERGE` 语句，以解决**缓慢变化维表**或**部分数据不正确、需要更正**的情况。**Hive 3.0** 又对该特性进行了优化：改进了底层的文件组织方式、减少了对表结构的限制、支持了谓词下推和向量化查询。

#### 6.3.2 五条局限（大纲原文）

- **不支持 `BEGIN`、`COMMIT`、`ROLLBACK`，所有操作自动提交**
- 事务表**仅支持 ORC 文件格式**
- 表参数 `transactional` 必须为 `true`
- **外部表不能成为 ACID 表**；不允许从非 ACID 会话读取/写入 ACID 表（例如会话开启了事务才可以查询事务表，否则查询就会报错）
- **默认事务关闭**，需要额外配置

```sql
-- 开启 Hive 并发
SET hive.support.concurrency=true;
-- 配置事务管理类
SET hive.txn.manager=org.apache.hadoop.hive.ql.lockmgr.DbTxnManager;
-- 事务表配合分区分桶一起使用建议开启以下参数
SET hive.exec.dynamic.partition.mode=nonstrict;
SET hive.enforce.bucketing=true;
-- 启用自动压缩（如果表未分区，则处理整个表）
SET hive.compactor.initiator.on=true;
-- 压缩线程数，理想状态和分桶数一致
SET hive.compactor.worker.threads=2;

-- 创建事务表
CREATE TABLE IF NOT EXISTS test.t_user (
  id int, name string, age int
)
STORED AS ORC
TBLPROPERTIES('transactional'='true');

-- 事务表 + 分区分桶
CREATE TABLE IF NOT EXISTS test.t_user (
  id int, name string, age int
)
PARTITIONED BY (times string)
CLUSTERED BY (id) INTO 2 BUCKETS
STORED AS ORC
TBLPROPERTIES('transactional'='true');

INSERT INTO test.t_user VALUES (1, "张三", 18), (2, "李四", 19), (3, "王五", 20);
```

#### 6.3.3 delta 目录与 `row__id`

- **所有 `INSERT` 语句都会创建 delta 目录**，存放事务的信息和表的数据
- `UPDATE` 语句**也会创建 delta 目录，但会先创建一个 delete 目录**，即**先删除、后插入**；delete 目录的前缀是 `delete_delta`
- 目录名称格式为 **`delta_minWID_maxWID_stmtID`**，即 delta 前缀、写事务的 ID 范围、以及语句 ID
- Hive 会为**所有的事务**生成一个**全局唯一的 ID**（包括读操作和写操作）；针对**写事务**（INSERT、DELETE 等）Hive 还会创建一个**写事务 ID（Write ID）**，该 ID 在**表范围内唯一**，并会编码到 delta 和 delete 目录的名称中
- **语句 ID（Statement ID）** 是当一个事务中有多条写入语句时使用的，用作唯一标识
- 文件中的数据会按 `(originalTransaction, bucket, rowId)` 进行排序，可以通过 **`row__id` 虚拟列**查看分桶信息

| `row__id` 字段 | 含义 |
|---------------|------|
| `currentTransaction` | **当前**的写事务 ID |
| `originalTransaction` | 该条记录的**原始**写事务 ID。对于 INSERT 操作，该值和 currentTransaction 一致；对于 DELETE，则是该条记录**第一次插入**时的写事务 ID |
| `bucket` | 一个 32 位整型，由 `BucketCodec` 编码：**1-3 位**编码版本（当前是 001）、**4 位**保留、**5-16 位**分桶 ID（由 0 开始，由 `CLUSTERED BY` 指定字段与分桶数量决定）、**17-20 位**保留、**21-32 位**语句 ID |
| `rowId` | 一个**自增的唯一 ID**，在**写事务和分桶的组合中唯一** |

```sql
SELECT row__id, id, name, age FROM test.t_user;
-- {"writeid":1,"bucketid":536870912,"rowid":0}  | 1 | 张三 | 18

UPDATE test.t_user SET name = "老张", age = 58 WHERE id = 1;
DELETE FROM test.t_user WHERE id = 1;
```

> 例：整型 `536936448` 的二进制为 `00100000000000010000000000000000`，即按版本 1 编码、分桶 ID 为 1。

#### 6.3.4 合并（MERGE）

`MERGE` 语句和 MySQL 的 `INSERT ON UPDATE` 功能类似，它可以将来源表的数据合并到目标表中。

```sql
CREATE TABLE IF NOT EXISTS test.t_user2 (id int, name string, age int) STORED AS ORC;
-- 非事务表仅支持 INSERT INTO
INSERT INTO test.t_user2 VALUES (3, 'wangwu', 30), (4, 'zhaoliu', 21);

MERGE INTO test.t_user AS a
USING test.t_user2 AS b ON a.id = b.id
WHEN MATCHED THEN UPDATE SET a.name = b.name, a.age = b.age
WHEN NOT MATCHED THEN INSERT VALUES (b.id, b.name, b.age);
```

> 这条语句会更新「王五」的姓名和年龄字段，并插入一条 zhaoliu 的新记录。**多条 `WHEN` 子句会被视为不同的语句，有各自的 Statement ID**：`INSERT` 子句会创建 `delta_` 文件（内容是 zhaoliu 的数据）；`UPDATE` 语句则会创建 `delete_delta_` 和 `delta_` 两个文件（删除并新增 wangwu 的数据）。

#### 6.3.5 压缩（Compaction）

随着写操作的积累，表中的 delta 和 delete 文件会越来越多。事务表的读取过程中需要**合并所有文件**，数量一多势必会影响效率；此外，**小文件对 HDFS 这样的文件系统也不够友好**。因此 Hive 引入了**压实（Compaction）**的概念，分为 **Minor** 和 **Major** 两类。

| 类型 | 行为 | 结果文件名 |
|------|------|-----------|
| **Minor Compaction** | 将所有的 **delta 文件压实为一个**文件，delete 也压实为一个 | 包含写事务 ID 范围，同时**省略掉语句 ID** |
| **Major Compaction** | 将**所有文件合并为一个**文件，**已删除的数据将在这个过程中被剔除**，`row__id` 则按原样保留 | `base_N`，其中 N 表示**最新的写事务 ID** |

```sql
ALTER TABLE test.t_user COMPACT 'minor';
ALTER TABLE test.t_user COMPACT 'major';
```

> 压实过程是在 **Hive Metastore 中运行**的，会根据一定阈值**自动触发**，也可以人工触发（如上）。
> 注意：在 Minor 或 Major Compaction 执行之后，**原来的文件不会被立刻删除** —— 这是因为删除的动作是在另一个名为 **Cleaner** 的线程中执行的。因此，**表中可能同时存在不同事务 ID 的文件组合**，这在读取过程中需要做特殊处理。

#### 6.3.6 读取

ACID 事务表中最终会包含三类文件：**base、delta、delete**。文件中的每一行数据都会以 `row__id` 作为标识并排序。从 ACID 事务表中读取数据就是**对这些文件进行合并**，从而得到最新事务的结果 —— 这一过程是在 `OrcInputFormat` 和 `OrcRawRecordMerger` 类中实现的，本质上是一个**合并排序的算法**。

合并过程：

1. 对所有数据行按照 `(originalTransaction, bucketId, rowId)` **正序**排列，`(currentTransaction)` **倒序**排列
2. 获取第一条记录
3. 如果当前记录的 `row__id` 和上条数据一样，则**跳过**
4. 如果当前记录的操作类型为 **DELETE**，也**跳过**
5. 如果没有跳过，记录将被输出给下游
6. 重复以上过程

### 6.4 索引（已废弃）

> 来源：Hive.md §6.4（大纲只有标题）/ Hive.pdf §8.4
> 提示：**Hive 3.0.0 版本中索引已被废弃。**

#### 6.4.1 原理

Hive 在指定列上建立索引时，会产生一张**索引表**（Hive 的一张**物理表**），里面的字段包括：

| 字段 | 含义 |
|------|------|
| **索引列的值** | 被索引的列值 |
| **HDFS 文件路径** | 该值对应的文件路径 |
| **文件中的偏移量** | 该值在文件中的位置 |

执行索引字段查询时：

1. 首先**额外生成一个 MapReduce Job**，根据对索引列的过滤条件，从索引表中过滤出索引列对应的 **HDFS 文件路径及偏移量**，输出到 HDFS 上的一个文件中
2. 然后根据这些文件中的 HDFS 路径和偏移量，**筛选原始 Input 文件，生成新的 Split**，作为整个 Job 的 Split —— 达到**不用全表扫描**的目的

#### 6.4.2 为什么废弃

| # | 原因 |
|---|------|
| 1 | Hive 针对海量数据存储，**创建索引需要占用大量的空间**；最主要的是 **Hive 索引无法自动刷新** —— 当新的数据加入时，无法为这些数据自动加入索引 |
| 2 | Hive 索引**使用过程繁杂，且性能一般** |
| 3 | 在可以预见到分区数据非常庞大的情况下，**分桶和索引常常是优于分区的**；而分桶由于 **SMB Join 对关联键要求严格**，所以并不是总能生效 |
| 4 | Hive 的索引与关系型数据库中的索引**并不相同**，比如 **Hive 不支持主键或者外键** |
| 5 | 很多时候会优先考虑使用**物化视图**和**列式存储文件格式**来加快查询速度，大表则分区分桶、使用 **SMB Join** |

> 工作建议：**优先考虑物化视图 + 列式存储文件格式**；大表**分区分桶 + SMB Join**。只有当**分区数量过多、或查询字段不是分区字段**时，索引才可作为补充方案同时使用，且**推荐使用 ORC 文件格式的索引类型**进行查询。

### 6.5 视图 / 物化视图

> 来源：Hive.md §6.5 / Hive.pdf §8.5

#### 6.5.1 视图

**总结（大纲原文 5 条）**

1. Hive 中的视图是一种**虚拟表**，**只保存定义，不实际存储数据**
2. 操作视图时会根据创建视图的 SELECT 语句生成一张虚拟表，然后在**虚拟表上做 SQL 操作**
3. 通常从真实的物理表查询中创建生成视图，也可以从已经存在的视图上创建新视图
4. 创建视图时会**冻结视图的结构** —— 如果删除或更改基础表，则视图将失败
5. 视图是用来**简化操作**的，**不缓冲记录**，也**不会提高查询性能**

**优点**

| # | 优点 |
|---|------|
| 1 | 通过视图可以**提高数据的安全性**：将真实表中特定的列提供给用户，保护数据隐私 |
| 2 | 上层的业务查询和底层数据表**解耦**：业务上可以查的一张表，但底层可能映射的是三张或多张表的数据 |
| 3 | 修改底层数据模型**只需要重建视图**即可，不需要上层业务修改业务逻辑 |
| 4 | **降低查询复杂度，优化查询语句**（注意不是提高查询效率） |

**缺点**

- 无法再对视图进行优化，而且**并没有提升查询速度**，只是使上层的业务逻辑变得更清晰简洁

#### 6.5.2 物化视图

**作用**：1. **预先计算**并保存表连接或聚集等**耗时较多**的操作结果；2. **提高查询性能**。

> 注：**物化视图是会真正创建表的**（对比视图只存定义）。

**刷新方式**：**增量刷新**、**定时刷新**、**全量刷新**。

**查询重写**：若 Query 经过重写后可以**命中已经存在的物化视图**，则直接通过物化视图查询数据返回结果，以实现**查询加速**。

**View vs Materialized View（大纲原文）**

| 对比 | View | Materialized View |
|------|------|-------------------|
| **保存什么** | SQL 定义 | **SQL + 查询结果** |
| **是否保存结果** | 否 | **是** |
| 是否占存储 | 很少 | 需要 |
| 查询时是否需要重新计算 | 通常需要 | 可以直接使用已物化结果 |
| **查询性能** | 通常没有额外提升 | **通常更快** |
| 数据实时性 | 通常更实时 | 可能存在刷新延迟 |
| **需要刷新** | 否 | **是，通常需要维护/刷新** |

### 6.6 高级查询

> 来源：Hive.md §6.7 / Hive.pdf §8.6

#### 6.6.1 行转列（一行变多行）

- **`EXPLODE()`** 可以将 Hive 一行中复杂的 **Array 或者 Map 结构拆分成多行**
- 配合 **`SPLIT`** 函数可以将某个列的数据转为**数组**

```sql
-- 原始数据：1,这个杀手不太冷,剧情-动作-犯罪
-- 目标：拆成多行
SELECT id, name, tag
FROM t_movie
LATERAL VIEW EXPLODE(SPLIT(tags, '-')) t AS tag;
```

#### 6.6.2 列转行（多行变一行）

- **`COLLECT_SET()`** 和 **`COLLECT_LIST()`** 可以将多行数据转成一行数据
- **`LIST`：元素可重复；`SET`：元素去重**

```sql
SELECT id, name, CONCAT_WS('-', COLLECT_LIST(tag)) AS tags
FROM t_movie
GROUP BY id, name;
```

#### 6.6.3 URL 解析

**侧视图 `LATERAL VIEW` 配合 `PARSE_URL_TUPLE` 函数可以实现 URL 字段的一列变多列。**

```sql
SELECT id,
       url_tuple.protocol,
       url_tuple.host,
       url_tuple.path,
       url_tuple.query,
       url_tuple.kw
FROM t_url
LATERAL VIEW PARSE_URL_TUPLE(
  url, 'PROTOCOL', 'HOST', 'PATH', 'QUERY', 'QUERY:keyword'
) url_tuple AS protocol, host, path, query, kw;
```

| 取值 | 含义 |
|------|------|
| `PROTOCOL` | 协议 |
| `HOST` | 主机 |
| `PATH` | 路径 |
| `QUERY` | 参数 |
| `QUERY:name` | 具体参数的值 |

#### 6.6.4 JSON 解析

Hive 提供两种解析 JSON 的方式：

**方式一：使用 JSON 函数处理（查询时解析）**

```sql
-- GET_JSON_OBJECT(json_txt, path)
SELECT GET_JSON_OBJECT(json_txt, '$.column_name') FROM t_json;

-- JSON_TUPLE(jsonStr, p1, p2, ..., pn)：一次取多个字段
SELECT JSON_TUPLE(json_txt, '$.id', '$.name', '$.age') FROM t_json;
```

| 函数 | 参数说明 |
|------|---------|
| `GET_JSON_OBJECT(json_txt, path)` | 第一个参数：指定要解析的 **JSON 字符串**；第二个参数：指定要返回的字段，通过 `$.column_name` 的方式指定 |
| `JSON_TUPLE(jsonStr, p1, p2, ..., pn)` | 第一个参数：要解析的 JSON 字符串；第二个参数起：指定要返回的第 1 个字段…… |

**方式二：使用 `JsonSerDe`（读表时自动解析）**

> 建表时指定 JSON 序列化器，加载 JSON 文件到表中时会**自动解析**为对应的表格式。

**两种方式对比（大纲原文）**

| 方式 | `GET_JSON_OBJECT` / `JSON_TUPLE` | `JsonSerDe` |
|------|----------------------------------|-------------|
| 本质 | **查询时解析 JSON** | **读表时自动解析 JSON** |
| JSON 数据 | 仍然作为字符串存储 | 按表结构映射成字段 |
| 使用位置 | `SELECT` 时 | `CREATE TABLE` 建表时 |
| 适合 | 临时提取少量字段 | JSON 数据长期作为表使用 |
| 优点 | 灵活、简单，不需要重新建表 | 查询时直接使用字段，SQL 更方便 |
| 缺点 | 每次查询都要解析 JSON | 建表时需要设计好字段映射 |

### 6.7 窗口函数 ★★

> 来源：Hive.md §6.8 / Hive.pdf §8.7

#### 6.7.1 语法

```sql
函数名() OVER (
  PARTITION BY 分组字段
  ORDER BY 排序字段
  窗口范围
)
```

| 子句 | 作用 |
|------|------|
| **`OVER()`** | 窗口函数，**决定开窗** |
| **`PARTITION BY`** | **分组**，后跟分组的字段，划分的范围被称为**窗口** |
| **`ORDER BY`** | **排序**，决定窗口范围内数据的排序方式 |

#### 6.7.2 移动窗口（滑动窗口）

**移动方向**

| 关键字 | 含义 |
|--------|------|
| `CURRENT ROW` | 当前行 |
| `PRECEDING` | 向当前行**之前**移动 |
| `FOLLOWING` | 向当前行**之后**移动 |
| `UNBOUNDED` | 起点或终点（一般结合 PRECEDING、FOLLOWING 使用） |
| `UNBOUNDED PRECEDING` | 表示该窗口**第一行（起点）** |
| `UNBOUNDED FOLLOWING` | 表示该窗口**最后一行（终点）** |

**移动范围**

定义窗口**从哪里开始**（包括当前行），与 `BETWEEN ... AND ...` 搭配可以表示范围。

| 关键字 | 计算规则 |
|--------|---------|
| **`ROWS`** | 根据 ORDER BY **排序后**，按分组后排序列的**顺序**取前 N 行或后 N 行进行计算（**当前行也参与计算**） |
| **`RANGE`** | 根据 ORDER BY **排序后**，按分组后排序列的**值的整数区间**取前 N 行或后 N 行进行计算（**相同排序值的行均参与计算**） |

**示例**：当前行 `id = 5`

| id | salary |
|----|--------|
| 1 | 100 |
| 2 | 200 |
| 5 | 500 |
| 6 | 600 |

| 写法 | 结果 |
|------|------|
| `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` | `id = 5` **及其前面两行**，即 id = 1、id = 2、id = 5 **三行** |
| `RANGE BETWEEN 2 PRECEDING AND CURRENT ROW` | `5-2 <= id <= 5` 的行数，即 **id = 5 这一行** |

> 一句话记住区别：**`ROWS` 按「行数」数，`RANGE` 按「值域」圈**。`RANGE` 会把与当前行排序值相同的行一起算进来。

#### 6.7.3 聚合性窗口函数

| 函数 | 作用 |
|------|------|
| `SUM()` | 求和 |
| `MAX()` | 最大值 |
| `MIN()` | 最小值 |
| `AVG()` | 平均值 |
| `COUNT()` | 计算总数 |

#### 6.7.4 分析性窗口函数（排名类）

| 函数                   | 特点                                                          | 示例（排序值 1,1,1,2 时）      |
| -------------------- | ----------------------------------------------------------- | ---------------------- |
| **`RANK()`**         | **间断**，**同值同序号**，比赛排名                                       | 1、2、2、2、5              |
| **`DENSE_RANK()`**   | **不间断**，**同值同序号**，第 N 高 / 分档位                               | 1、2、2、2、3              |
| **`ROW_NUMBER()`**   | **不间断**，**序号不重复**                                           | 1、2、3、4、5（2、3 可能是相同的值） |
| **`PERCENT_RANK()`** | **小于**当前行的值占总行数的比例，快速记忆：**`(rank - 1) / (total_rows - 1)`** | 0.0 ~ 1.0              |
| **`CUME_DIST()`**    | **小于等于**当前行的值占总行数的比例，快速记忆：**`rank / total_rows`**           | 0.0 ~ 1.0              |
| **`NTILE(N)`**       | 如果把数据按行数分为 **N 份**，那么该行所属的份数是第几份。**N 必须为 INT 类型**           | 1 ~ N                  |

> 高频辨析：**`DENSE_RANK()` vs `ROW_NUMBER()`**、**`PERCENT_RANK()` vs `CUME_DIST()`**（详见 §10）。

#### 6.7.5 取值型窗口函数

| 函数 | 含义 |
|------|------|
| `FIRST_VALUE(EXPR)` | 分组内的第一个值，但**不是真正意义上的第一个，而是截至到当前行的第一个** |
| `LAST_VALUE(EXPR)` | 分组内的最后一个值，但**不是真正意义上的最后一个，而是截至到当前行的最后一个** |
| `LAG(COL, N, DEFAULT_VAL)` | **往前**第 N 行数据，没有数据的话用 `DEFAULT_VAL` 代替 |
| `LEAD(COL, N, DEFAULT_VAL)` | **往后**第 N 行数据，没有数据的话用 `DEFAULT_VAL` 代替 |

> 易错点：`FIRST_VALUE` / `LAST_VALUE` 默认的窗口范围是 `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`，所以 **`LAST_VALUE` 取到的是「截至当前行的最后一个」而不是分组最后一个** —— 想取全组最后一个要显式写 `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`。

### 6.8 自定义函数

> 来源：Hive.md §6.9 / Hive.pdf §8.8

#### 6.8.1 三种类型

| 类型 | 全称 | 数据流向 | 例子 |
|------|------|---------|------|
| **UDF** | User Defined Function | **一进一出**（普通函数） | `UPPER`、自定义脱敏函数 |
| **UDAF** | User Defined Aggregation Function | **多进一出**（聚合函数） | `SUM`、`AVG` |
| **UDTF** | User Defined Table-Generating Function | **一进多出**（表生成函数） | `EXPLODE` |

#### 6.8.2 实现方式（UDF）

1. **继承 `UDF` 类**，通过 `evaluate` 方法实现（**已过时**）
2. **继承 `GenericUDF`**，重写三个方法：

| 方法 | 作用 |
|------|------|
| `initialize` | 实例化 UDF 对象，判断传参 |
| `evaluate` | 数据处理 |
| `getDisplayString` | 获取 HQL 执行计划与流程 |

```java
// 方式一（已过时）：继承 UDF 类，重写 evaluate
public class MyUpper extends UDF {
    public Text evaluate(Text str) { return new Text(str.toString().toUpperCase()); }
}
```

#### 6.8.3 自定义函数完整流程

| 步骤 | 做什么 |
|------|--------|
| 1 | **UDF（自定义函数）用 Java 编写实现** |
| 2 | **Jar 打包，上传到 HDFS** |
| 3 | **Hive 中注册自定义函数**（`CREATE FUNCTION` / `ADD JAR`） |
| 4 | **SQL 调用**：重新加载函数、测试函数、移除函数 |

```sql
ADD JAR /path/xx.jar;
CREATE TEMPORARY FUNCTION my_upper AS 'com.xx.MyUpper';
SELECT my_upper(name) FROM t_user;
```

> **注：客户端有缓存，自定义函数失败可以重启客户端。**
> 作用：内置函数不满足需求时扩展，如**字段脱敏**、**复杂格式解析**、**JSON 转多行**。

---

## 7. Hive 压缩 / 存储

> 来源：Hive.md §7 / Hive.pdf §10

### 7.1 压缩

#### 7.1.1 概述

- 压缩技术能够**有效减少存储系统的读写字节数**，**提高网络带宽和磁盘空间的效率**
- **Hive 相当于 MapReduce 的客户端，所以 Hive 的压缩分两部分完成**：一部分是 **MapReduce 的压缩**，一部分是 **Hive 的压缩**
- 在 MapReduce 中，当数据规模很大、工作负载非常密集时，**I/O 操作和网络数据传输需要花费大量时间**，Shuffle 与 Merge 过程同样面临巨大的 I/O 压力；在 Hive 中则体现在**数据文件最终存储的格式是否启用压缩**
- 鉴于**磁盘 I/O 和网络带宽是 MapReduce 的宝贵资源**，数据压缩对于节省资源、最小化磁盘 I/O 和网络传输非常有帮助，**但其性能的提升和资源的节省并非没有代价（增加了 CPU 的运算负担）**

> **注意：压缩特性运用得当能提高性能，但运用不当也可能降低性能。**

#### 7.1.2 条件与优缺点

| 项目 | 内容 |
|------|------|
| **压缩的条件** | **空间和 CPU 要充裕**。如果机器 CPU 比较紧张，慎用压缩 |
| **优点（为什么使用压缩）** | 减少存储系统读写字节数、提高网络带宽和磁盘空间的效率 |
| **缺点** | 使用数据时需要先对文件解压，**加重 CPU 负载**；压缩算法越复杂，解压时间越长 |

**压缩技术分类**

| 分类 | 含义 | 使用场景 |
|------|------|---------|
| **有损压缩**（LOSSY COMPRESSION） | 压缩和解压的过程中数据**有丢失** | 视频 |
| **无损压缩**（LOSSLESS COMPRESSION） | 压缩和解压的过程中数据**没有丢失** | **日志数据** |
| **对称压缩** | 压缩和解压的时间**一致** | — |
| **非对称压缩** | 压缩和解压的时间**不一致** | — |

> 补充（课件原文）：CPU 核心数是指一个 CPU 由几个核心组成，**核心数越多 CPU 运行速度越快**（单核 = 一个人处理，双核 = 两个人处理）。

#### 7.1.3 基本原则

| 作业类型 | 特点 | 压缩策略 |
|---------|------|---------|
| **计算密集型**（CPU-Intensive） | 要进行大量计算、消耗 CPU 资源（如计算圆周率、视频高清解码）。任务越多，花在任务切换的时间越多，CPU 效率越低 | **少用压缩** |
| **IO 密集型**（IO-Intensive） | CPU 消耗很少，任务的大部分时间都在等待 IO 操作完成（网络、磁盘 IO 任务，如 Web 应用） | **多用压缩** |

#### 7.1.4 Mapper 压缩（3 步）

```bash
# 第 0 步（前置）：查看是否有相应压缩算法的库，显示 false 则需要额外安装
hadoop checknative

# 1. 开启 Hive 传输数据压缩（Hive 中间传输数据压缩功能）
SET hive.exec.compress.intermediate=true;
# 2. 开启 Mapper 输出压缩
SET mapreduce.map.output.compress=true;
# 3. 设置 Mapper 输出压缩的压缩方式
SET mapreduce.map.output.compress.codec=org.apache.hadoop.io.compress.SnappyCodec;
```

#### 7.1.5 Reducer 压缩（3 步）

```bash
# 1. 开启 Hive 结果数据压缩
SET hive.exec.compress.output=true;
# 2. 开启 Reducer 输出压缩
SET mapreduce.output.fileoutputformat.compress=true;
# 3. 设置 Reducer 输出压缩的压缩方式
SET mapreduce.output.fileoutputformat.compress.codec=org.apache.hadoop.io.compress.BZip2Codec;

# SequenceFiles 输出可用的压缩类型：NONE、RECORD 或者 BLOCK
# 默认 RECORD（针对每条记录压缩）；改为 BLOCK 则针对一组记录压缩，**推荐 BLOCK**（压缩效率更高）
SET mapreduce.output.fileoutputformat.compress.type=BLOCK;
```

#### 7.1.6 压缩实践结论

| 情况 | 结论 |
|------|------|
| 同步数据**已被压缩** | 依旧**可以被解析、查询**（建外部表时指定对应的压缩格式） |
| 同步数据**未被压缩** | **可以转压缩**（建外部表读原数据 → 开启压缩 → `INSERT` 到新的 ORC/内部表） |

### 7.2 存储方式

#### 7.2.1 OLTP 与 OLAP

| 数据处理类型 | 面向用户 | 功能实现 | 数据模型 | 处理数据量 | 操作类型 |
|-------------|---------|---------|---------|-----------|---------|
| **OLTP**（联机事务处理） | 业务开发人员 | **事务处理** | 关系模型 | 几条或几十条 | 增删查改 |
| **OLAP**（联机分析处理） | 分析决策人员 | **分析决策** | 多维模型 | 百万或上千万 | **查询为主** |

**OLTP 事务处理**

- 传统关系型数据库的主要应用：数据库记录的**增、删、查、改**等
- 数据计算和数据存储分开，所有用户请求都是一个**事件 Event**
- 特点：**实时性好**，来一个事件处理一个事件
- **最大问题是能够同时处理的数据有限，数据库做连表查询的代价很高**

**OLAP 分析处理**

- 分布式数据库的主要应用：复杂的**动态报表系统**
- 对**实时性要求不高**，但处理的数据量大
- 不会直接在事务数据库上运行分析查询，而是**复制数据到数据仓库**；这个复制过程称为 **ETL**（Extract-Transform-Load）：提取 → 转换为通用结构表示（验证、规范化、编码、去重、模式转换）→ 加载
- ETL 过程需要**定期运行**以保持数据仓库中的数据同步

> 一般 **OLTP 都是使用行式存储**（实时性要求高 + 大量更新操作）；**OLAP 都是使用列式存储**（实时性要求不高，主要要求性能好）。近些年基于实时查询的 OLAP 数据库和计算引擎也迅速崛起，例如 **ClickHouse**。

#### 7.2.2 行式存储 vs 列式存储

**行式存储（Row-oriented）**

- 查询满足条件的**一整行数据**时，只需要找到其中一个值，其余的值都在相邻地方，所以此时**行存储查询的速度更快**
- 传统关系型数据库（Oracle、DB2、MySQL、SQL SERVER 等）都采用行式存储；**TextFile 和 SequenceFile 的存储格式都是基于行存储的**
- **方便进行 `INSERT/UPDATE` 操作**
- 不足：如果查询只涉及某几个列，**它会把整行数据都读出来，不能跳过不必要的列读取**；数据量大时影响性能
- 每一行中**列的数据类型不一致，导致不容易获得一个极高的压缩比**，空间利用率不高

**列式存储（Column-oriented）**

| # | 特性 |
|---|------|
| 1 | 行存模式下**不参与计算的列在 IO 时也要全部读出，读取操作被严重放大**；列存模式下**只需要读取参与计算的列**即可，极大降低了 IO Cost，加速了查询 |
| 2 | **同一列中的数据属于同一类型，压缩效果显著**。列存往往有着**高达十倍甚至更高**的压缩比，节省大量存储空间、降低存储成本 |
| 3 | 更高的压缩比意味着更小的 Data Size，**从磁盘中读取相应数据耗时更短** |
| 4 | **自由的压缩算法选择**：不同列的数据具有不同的数据类型，适用的压缩算法也就不尽相同，可以针对不同列类型选择最合适的压缩算法 |
| 5 | 高压缩比意味着**同等大小的内存能够存放更多数据，系统 Cache 效果更好**。官方数据显示，通过使用列存，在某些分析场景下能够获得 **100 倍甚至更高的加速效应** |
| 6 | 不足：**`INSERT/UPDATE` 很麻烦或者不方便，不适合扫描小量的数据** |

> 新兴的 HBase、HP Vertica、EMC Greenplum、ClickHouse 等分布式数据库均采用列式存储。

### 7.3 存储格式

> 大纲只列了 ORC 和 Parquet，这里按课件 §10.2.2 补全全部 7 种格式。

| 格式 | 存储类型 | 简介 | 优缺点 |
|------|---------|------|--------|
| **TextFile** | **行式** | 数据一行一行排列，每行是一条记录，以换行符 `\n` 终止；**默认格式**，数据不做压缩 | 优点：**简单易读、轻量级**。缺点：**读写速度慢**；**不支持块压缩**（压缩/解压成本高，需整个文件压缩或解压）；压缩时必须使用**支持切分的压缩编解码器**（如 BZip2），否则只会被一个 MR 程序处理 |
| **SequenceFile** | **行式** | 最初**为 MapReduce 设计**，集成很好；每个数据以 **Key 和 Value** 序列化存储，使用 Hadoop 标准 `Writable` 接口；二进制格式，所需存储空间小于文本 | 优点：比文本文件**更紧凑**，**支持块级压缩**；**压缩的同时支持文件切分**；与 Hadoop/Spark 兼容好；**可以作为大量小文件的容器**。缺点：**对具有 SQL 类型的 Hive 支持不好**，需要读取和解压缩所有字段；**不存储元数据**，Schema 扩展的唯一方式是在末尾添加新字段 |
| **MapFile** | **行式** | **排序后的 SequenceFile**，由 `data` 和 `index` 两部分组成；`index` 记录每个 Record 的 Key 值及其在文件中的偏移位置 | 访问时索引文件被加载到内存，可迅速定位，**检索效率高**；缺点是**消耗一部分内存存储 index 数据**。默认每隔 **128 条记录**存一个索引映射（可通过 `setIndexInterval()` 或 `io.map.index.interval` 修改）；**KeyClass 必须实现 `WritableComparable` 接口** |
| **AvroFile** | **行式** | 与语言无关的序列化系统，由 Hadoop 创始人 **Doug Cutting** 开发；**在每个文件中包含 JSON 格式的 Schema 定义**，提高互操作性并允许 Schema 变化（删除列、添加列）；支持可切分与块压缩；**自描述格式** | 优点：Schema 用 JSON 存储，易于被任何程序读取和解释；数据本身为二进制，**紧凑且高效**；**序列化/反序列化速度快**；**可切分、可压缩**。缺点：**行式存储效率较低**（读 15 列中的 2 列也要读整行）；压缩率低于列式 |
| **RCFile** | **列式** | 为基于 MapReduce 的数据仓库系统设计，**结合了行存储和列存储的优点**（先水平划分数据，再垂直划分）：先把行水平划分为 **Row Group**，再按列垂直划分 | 优点：**更好的压缩比**；利用元数据存储来支持数据类型；**支持 Split**；保证同一行数据位于同一节点，元组重构成本低。缺点：**不支持 Schema 扩展**（加列必须重写文件）；**无法直接将数据加载到 RCFile 中**，需先加载到另一张表再查询写入 |
| **ORCFile** | **列式** | Apache ORC（**Optimized Row Columnar**，优化行列）是面向列的开源数据存储格式；以比 RC 更优化的方式存储数据；**将原始数据的大小最多减少 75%**，数据处理速度大大提高 | 优点：比 TextFile、SequenceFile 和 RCFile **具备更好的性能**；**列数据单独存储**；带类型的数据存储格式，**使用类型专用的编码器**；**轻量级索引**。缺点：**不支持列扩展**（加列必须重写文件）；**无法直接将数据加载到 ORCFile 中** |
| **ParquetFile** | **列式** | 由 **Twitter + Cloudera 开源**，被 Hive、Spark、Drill、Impala、Pig 等支持，现为 Apache 顶级项目；基于列的二进制存储格式，**可以存储嵌套的数据结构**；支持块压缩 | 优点：非常适合压缩，**具有出色的查询性能**，尤其是从特定列查询数据时效率很高；**支持有限的 Schema 扩展**（可在结构的末尾添加新列）。缺点：**写入速度通常较慢** |

**ORC 文件结构（课件重点）**

| 组成 | 内容 |
|------|------|
| **Stripe（条带）** | 每个 ORC 文件由 1 个或多个 Stripe 组成，每个 Stripe 一般为 **HDFS 的块大小**；每个 Stripe 包含多条记录，记录按列独立存储。Stripe 内有三部分：**Index Data**、**Row Data**、**Stripe Footer**。**每个条带仅包含整行，因此行不会跨越条带边界** |
| **Postscript** | 提供解释文件其余部分的必要信息，包括**文件的页脚和元数据部分的长度、文件的版本、所使用的常规压缩类型**（none、zlib、LZO、LZ4、Zstd 或 Snappy） |
| **File Footer** | 包含**文件正文的布局、类型架构信息、行数以及每个列的统计信息** |
| **列统计** | 对每个列记录计数，并按类型记录有用字段：对于大多数原始类型记录**最小值和最大值**；对于数字类型还存储**总和** |

> 读取顺序是**从后往前读**：Seek 到文件尾部读 **Postscript** → 解析出 File Footer 长度 → 读 **File Footer** → 解析出各个 Stripe 信息 → 读各个 **Stripe**。
> 因为索引和数据部分**都按列分割**，所以**只需要读取所需列的数据**。

**Parquet 文件结构**

| 组成 | 内容 |
|------|------|
| **行组（Row Group）** | 每一个行组包含一定的行数，在一个 HDFS 文件中至少存储一个行组，**类似于 ORC 的 Stripe** |
| **列块（Column Chunk）** | 在一个行组中，每一列保存在一个列块中；**一个列块中的值都是相同类型的，不同的列块可以使用不同的算法进行压缩** |
| **页（Page）** | 每一个列块划分为多个页，**一个页是最小的编码的单位**，在同一个列块的不同页可以使用不同的编码方式 |

> 通常按 **Block 大小**设置行组的大小 —— 因为一般情况下**每一个 Mapper 任务处理数据的最小单位是一个 Block**，这样可以把每一个行组由一个 Mapper 任务处理，增大任务执行并行度。
> Parquet 有三种类型的页：**数据页**（存储当前行组中该列的值）、**字典页**（存储该列值的编码字典，每个列块最多包含一个）、**索引页**（存储当前行组下该列的索引）。
> **重要注意事项：Parquet 列名必须小写。** 如果 Parquet 文件包含大小写混合的列名，则 **Hive 将无法读取该列**。

**Parquet vs ORC（课件原文 7 条）**

| # | 结论 |
|---|------|
| 1 | **ORC 文件格式压缩比 Parquet 要高** |
| 2 | Parquet 文件的数据格式 **Schema 要比 ORC 复杂**，占用的空间也就越高 |
| 3 | **ORC 文件格式的读取效率要比 Parquet 文件格式高** |
| 4 | 如果数据中有**嵌套结构**的数据，则 **Parquet 会更好** |
| 5 | **Hive 对 ORC 的支持更好**，对 Parquet 支持不好 —— **ORC 与 Hive 关联紧密** |
| 6 | **ORC 还可以支持 ACID、Update 操作** |
| 7 | **Spark 对 Parquet 支持较好**，对 ORC 支持不好；**为了数据能够兼容更多的查询引擎，Parquet 也是一种较好的选择** |

### 7.4 存储实践

> **在实际的项目开发中，Hive 表的数据存储格式一般选择 ORC 或 Parquet；压缩方式一般选择 Snappy 或 LZO。**
> 表的文件存储格式尽量采用 Parquet 或 ORC，不仅**降低存储量**，还**优化了查询、压缩、表关联等性能**。

```sql
-- 建表时用 STORED AS 指定存储格式
CREATE TABLE IF NOT EXISTS t_weather_orc (
  id int, province string, city string
)
STORED AS ORC
TBLPROPERTIES ('orc.compress'='SNAPPY');

CREATE TABLE IF NOT EXISTS t_weather_parquet (
  id int, province string, city string
)
STORED AS PARQUET;
```

---

## 8. Hive 优化 ★★★

> 来源：Hive.md §8 / Hive.pdf §11

### 8.0 优化总纲

```text
SQL 层 -> Join -> 数据存储 -> 分区分桶 -> MapReduce/Tez/Spark -> 参数调优
```

> **核心：减少数据扫描量 + 减少 Shuffle + 减少计算量 + 减少任务数量 + 避免数据倾斜。**

五种手段的定位：

| 层面 | 手段 | 主要解决 |
|------|------|---------|
| SQL 层 | 列裁剪、分区裁剪、谓词下推、常量折叠 | **减少数据扫描量** |
| JOIN 层 | Map Join / Bucket Map Join / SMB Join | **减少 Shuffle** |
| 数据存储 | ORC + Snappy、小文件合并 | 减少 I/O |
| 分区分桶 | 分区裁剪、分桶对齐 | 减少扫描 + 加速 JOIN |
| 引擎 / 参数 | Tez/Spark 替换 MR、向量化、并行执行、YARN 调参 | 减少计算量/任务数 |
| 专项 | Skew Join、加盐两阶段聚合、`skewindata` | **避免数据倾斜** |

### 8.1 EXPLAIN 执行计划 ★★

#### 8.1.1 语法与作用

```sql
EXPLAIN [EXTENDED|CBO|AST|DEPENDENCY|AUTHORIZATION|LOCKS|VECTORIZATION|ANALYZE] query
```

| 参数 | 说明 |
|------|------|
| `EXTENDED` | 提供一些**额外信息**，通常是像文件名这样的物理信息 |
| `CBO` | 输出由 **Calcite 优化器**生成的计划（Cost Based Optimizer，对查询进行动态评估、获取最佳物理计划） |
| `AST` | 输出查询的抽象语法树。**AST 在 Hive 2.1.0 版本删除了**（存在 Bug，转储 AST 可能导致 OOM 错误，将在 4.0.0 版本修复） |
| `DEPENDENCY` | 以 **JSON 格式**返回查询所依赖的表和分区信息 |
| `AUTHORIZATION` | 显示执行查询需要授权的条目 |
| `LOCKS` | 了解系统将获得哪些锁（**Hive 3.2.0 开始支持**） |
| `VECTORIZATION` | 显示是否启用了向量化查询，以及**为什么没有启用**的原因 |
| `ANALYZE` | 用实际的行数注释计划（**Hive 2.2.0 开始支持**） |

**作用**：帮助分析 SQL 语句，进行 SQL 语句优化。Hive 与 SQL 的不同之处在于 **Hive 会根据底层计算引擎将其转化为 MR/Tez/Spark 的 Job 去运行**，所以 Hive SQL 的 EXPLAIN 也可以看到 MR 相关的执行流程。

#### 8.1.2 三个组成部分

| 组成 | 内容 |
|------|------|
| **The Abstract Syntax Tree for the query** | 抽象语法树 |
| **The dependencies between the different stages of the plan** | 计划不同阶段之间的**依赖关系** |
| **The description of each of the stages** | **阶段描述** |

#### 8.1.3 读执行计划：常见 Operator 及其属性

一个 MR 的执行计划分为两部分：**Map Operator Tree**（Map 端执行计划树）和 **Reduce Operator Tree**（Reduce 端执行计划树）。

| Operator | 作用 | 常见属性 |
|----------|------|---------|
| **`TableScan`** | 表扫描（Map 端第一个操作肯定是加载表） | `alias`（表名称）、`Statistics`（表统计信息：数据条数、数据大小等） |
| **`Select Operator`** | 查询操作 | `expressions`（需要的字段名称及字段类型）、`outputColumnNames`（输出的列名称）、`Statistics` |
| **`Group By Operator`** | 分组聚合操作 | `aggregations`（聚合函数信息）、`mode`（聚合模式：`hash` 随机聚合、`partial` 局部聚合、`final` 最终聚合）、`keys`（分组字段，没有分组则无此字段）、`outputColumnNames`、`Statistics` |
| **`Reduce Output Operator`** | 输出到 Reduce 的操作 | `sort order`（**空 = 不排序；`+` = 正序；`-` = 倒序；`+-` = 两列，第一列正序第二列倒序**）、`value expressions` |
| **`Filter Operator`** | 过滤操作 | `predicate`（过滤条件，如 `WHERE id >= 1` 则显示 `(id >= 1)`） |
| **`Map Join Operator`** | Join 操作 | `condition map`（Join 方式，如 `Inner Join 0 to 1`、`Left Outer Join 0 to 2`）、`keys`（Join 条件字段）、`outputColumnNames`、`Statistics` |
| **`File Output Operator`** | 文件输出操作 | `compressed`（是否压缩）、`table`（表信息：输入输出文件格式化方式、序列化方式） |
| **`Fetch Operator`** | 客户端获取数据操作 | `limit`（**-1 表示不限制条数**，其他值表示限制的条数） |

#### 8.1.4 用 EXPLAIN 得出的三条结论

```sql
EXPLAIN SELECT * FROM emp e INNER JOIN dept d ON e.deptno = d.deptno;
```

| # | 结论 |
|---|------|
| 1 | **`INNER JOIN` 会自动过滤掉关联字段为 null 值的情况**（执行计划中能看到 `predicate: deptno is not null`），但 **`LEFT JOIN` / `RIGHT JOIN` / `FULL JOIN` 不会自动过滤** |
| 2 | **`GROUP BY` 分组语句会进行排序**；提高效率可以**添加 `ORDER BY NULL`** |
| 3 | Hive 底层会**自动进行谓词下推**（过滤条件尽早执行）优化，但**对于复杂的 SQL 可能不会进行优化** |

> 由第 1 条可以直接推出两个优化实践：**只有 `INNER JOIN` 才会自动过滤 NULL**；如果是 `LEFT JOIN` 且希望过滤 NULL，需要**显式加 `WHERE deptno IS NOT NULL`**（或改写成子查询），否则 NULL 会全部落到一个 Reducer 上造成倾斜。

### 8.2 JOIN 优化 ★★

> 配图：`01-课件/Hive JOIN 优化.jpg`

#### 8.2.1 五种 JOIN 方案总览

| 方案 | 一句话定位 | 内存/磁盘 | 适用场景 |
|------|-----------|----------|---------|
| **Common Join**（Reduce Join / Shuffle Join） | 通用但**代价最高**的基础方案 | — | 适用于**任意大小**的表 |
| **Map Join**（Broadcast Join） | **避免 Shuffle** 的小表（< 25M）关联利器 | **数据加载到内存** | **大小表** JOIN |
| **Bucket Map Join** | 利用分桶特性扩展 Map Join 适用范围 | **数据加载到内存** | 小表无法装入内存、但两表都按 Join Key 分桶且桶数相同或成倍数 |
| **Sort Merge Bucket（SMB）Join** | 基于分桶排序的**无 Shuffle、低内存消耗**关联 | **数据加载到磁盘** | 两表 Join Key 分桶**且**排序，**桶数必须完全相同** |
| **Skew Join** | 针对性解决**数据倾斜** | 倾斜部分走 Map Join | JOIN 时某些 Key 数据特别集中 |
| **采样倾斜 Key 并拆分 JOIN** | Skew Join 的**手动挡**版本 | — | 需要自己控制倾斜 Key 的处理逻辑 |

> 记忆锚点：**Common Join 全走网络 → Map Join 小表进内存 → Bucket Map Join 桶级进内存 → SMB Join 流式比较走磁盘 → Skew Join 只把倾斜部分拎出来**。

#### 8.2.2 Common Join

**原理**

| 阶段 | 做什么 |
|------|--------|
| **Map 阶段** | 每个 MapTask 读取输入表（或分区）的数据。为每条记录**打上标签（Tag）标明来源表**（或分区），将 **Join Key 作为输出 Key**，将 **Tag + 记录值作为输出 Value** |
| **Shuffle 阶段** | 根据 Join Key 对所有 MapTask 的输出进行**排序和分区**，确保**相同 Key 的所有记录被发送到同一个 ReduceTask** |
| **Reduce 阶段** | 每个 ReduceTask 接收到所有表中具有相同 Join Key 的记录集合，并在内存中根据 Tag 将记录分组，然后执行**笛卡尔积（Cartesian Product）** 或根据 Join 类型（INNER、LEFT、RIGHT、FULL）组装最终结果 |

**优点**：通用性强，可处理任意大小的表，**支持所有 Join 类型**。

**缺点**

| # | 缺点 |
|---|------|
| 1 | **Shuffle 开销大**：需要通过网络传输所有参与 Join 的数据，并在 Reducer 端进行全排序，I/O 和网络压力大 |
| 2 | **Reducer 内存压力大**：如果某个 Key 对应的记录非常多（数据倾斜），会导致单个 Reducer **内存溢出（OOM）** |
| 3 | **性能相对较低**：未做任何优化处理，通常是最慢的 |

**触发**：其余优化未执行时，进入 Common Join。

#### 8.2.3 Map Join

> 为**大表 Join 小表**的场景设计，**核心思想：避免 Shuffle**。

**原理**

| 步骤 | 做什么 |
|------|--------|
| **小表广播** | 先将小表**广播复制到所有节点** |
| **内存哈希表** | 再将**小表**的数据完全**加载进内存**，并构建成哈希表（Hash Table）：**Key = Join Key，Value = 小表记录** |
| **Map 阶段（仅大表）** | 大表的 MapTask 会对每条输入记录的 Join Key **去内存中的哈希表查找**匹配的小表记录 |
| **结果生成** | 一旦找到匹配项，MapTask 会**立即**将大表记录与小表记录合并，该过程**没有 Shuffle，也不需要网络 IO** |
| **Reduce 阶段** | 若无聚合等后续操作，**会跳过 Reduce 阶段**直接输出结果；如果 Reduce 阶段存在，MapTask 会根据聚合 Key 对所有 MapTask 的输出进行排序（Sort）和分区（Partition） |

**优点**

- 可以**完全避免 Shuffle 和 Reduce**：作业没有聚合、排序等操作时，Map 阶段完成 Join 即可输出结果
- **减少网络和磁盘 I/O**：只有小表数据需要广播（通常一次），大表数据在本地处理

**缺点**

| # | 缺点 |
|---|------|
| 1 | **小表必须能完全装入内存**（硬性要求）：如果小表过大，会导致内存溢出或频繁 GC，性能反而下降 |
| 2 | **不支持 `FULL OUTER JOIN`**：无法确定哪张表作为「内存小表」（两张表都可能有未匹配的数据需要输出） |

```sql
-- 手动提示走 Map Join
SELECT /*+ MAPJOIN(t1) */ * FROM big_table b JOIN small_table t1 ON b.id = t1.id;
-- 或依赖自动转换
SET hive.auto.convert.join=true;
```

#### 8.2.4 Bucket Map Join

> 解决**小表无法装入 MapTask 节点的内存**，但两个表都根据 **Join Key 进行了分桶**，且**桶数量相同或成倍数关系**的场景。

**原理**

| 步骤 | 做什么 |
|------|--------|
| **分桶对齐** | 两个表的分桶机制确保了**相同 Join Key 的记录必然落在相同编号的桶中**（或具有映射关系的桶） |
| **MapTask 处理对应桶** | 每个 MapTask **只处理两个表中相同桶编号的数据**（或具有映射关系的桶）。`MapTask 数量 = MAX{ 大表的分桶数, 大表的 HDFS 分片数 }`，MapTask 仅处理单表的单个桶 / 或单表的单个桶的单个分片 |
| **内存哈希表（桶级别）** | MapTask 会将小表**对应桶的数据加载到内存**中构建哈希表 |
| **Join 执行** | 遍历大表（相同编号的桶或具有映射关系的桶）的记录去匹配内存中的哈希表完成 Join |
| **结果生成** | 匹配到即合并，该过程**没有 Shuffle，也不需要网络 IO** |
| **Reduce 阶段** | 同 Map Join：无聚合可跳过 Reduce；有 Reduce 则按聚合 Key 排序分区 |

**优点**

- 可以完全避免 Shuffle 和 Reduce
- **可处理更大的「小表」**：因为每个 MapTask 只需要加载小表的**一个桶**（或多个有映射关系的桶），而非整个小表

**缺点**

| # | 缺点 |
|---|------|
| 1 | **严格依赖分桶**：两个表必须在 Join Key 上预先进行分桶，且桶数量满足条件（相同或成倍数） |
| 2 | **桶内数据仍需能装入内存**：如果某个桶的数据量很大，该 MapTask 仍可能 OOM |
| 3 | **需要额外存储开销**：数据表需要预先分桶存储 |

**触发条件**

```sql
SET hive.optimize.bucketmapjoin=true;   -- 默认为 false
```

1. 所有要 JOIN 的表**必须根据 Join Key 分桶**（Bucket 列 == JOIN 列）
2. **大表的 Bucket 数是小表的 Bucket 数的整数倍或相等**
3. 小表的单个桶（或需加载的 N 个桶）数据量**要能装入内存**

#### 8.2.5 Sort Merge Bucket（SMB）Join

> 两个表不仅在 Join Key 上分桶，而且**每个桶内的数据需在 Join Key 上排序（`SORTED BY`）**，且**桶数量必须完全相同**。

**原理**

| 步骤 | 做什么 |
|------|--------|
| **分桶对齐且排序** | 相同 Join Key 的记录必然落在相同编号的桶中，且需在 Join Key 上排序 |
| **MapTask 处理对应桶** | 每个 MapTask 处理两个表中**编号相同**的桶。`MapTask 数量 = 表 A 的分桶数或 HDFS 分片数 + 表 B 的分桶数或 HDFS 分片数` |
| **排序数据流** | 每个桶内数据已按 Join Key 排序，使用**归并排序（Merge Sort）**的方式处理两个桶的数据 |
| **Join 执行** | MapTask 使用**两个游标（指针）**分别指向两个桶的当前记录，根据 Join Key 比较移动游标 |
| **结果生成** | 匹配到数据时输出结果。**整个过程不需要在内存中构建哈希表，只需要维护两个游标和少量缓冲区** |
| **Reduce 阶段** | 同前：无聚合可跳过 Reduce；有 Reduce 则按聚合 Key 排序分区 |

**优点**

- **可以完全避免 Shuffle 和 Reduce**
- **内存消耗极低**：不需要加载整个桶到内存哈希表，只需**流式读取和比较排序后的数据**，适合处理**桶内数据较大**的情况
- 高效利用分桶和排序特性

**缺点**

| # | 缺点 |
|---|------|
| 1 | **要求严格**：两个表必须在 Join Key 上**分桶且排序**，**桶数量必须完全相同** |
| 2 | **需要额外存储和处理开销**：数据表需要**预先分桶并排序存储** |

**触发条件**

```sql
SET hive.optimize.bucketmapjoin=true;
SET hive.optimize.bucketmapjoin.sortedmerge=true;
SET hive.auto.convert.sortmerge.join=true;
```

1. 所有要 JOIN 的表必须根据 Join Key **分桶且排序**（Bucket 列 == JOIN 列 == SORT 列）
2. **两表桶数相同**（联表的桶数相同）

#### 8.2.6 Skew Join

> 解决 **Common Join 中的数据倾斜**（某些 Join Key 对应的记录数非常多）。

**原理**

| 步骤 | 做什么 |
|------|--------|
| **采样识别倾斜 Key** | Hive（通过配置）会识别出那些**出现频率特别高**的 Join Key（倾斜 Key）。可以通过 `hive.skewjoin.key` 设置倾斜 Key 的**阈值（默认 100000）**，用 `hive.skewjoin.mapjoin.map.tasks` 控制处理倾斜 Key 的 MapTask 数 |
| **倾斜 Key 处理** | 将大表中属于**倾斜 Key 的记录单独拆分**出来，**启动一个作业并使用 Map Join 的策略**，在 MapTask 内存中进行 Join |
| **非倾斜 Key 处理** | 不属于倾斜 Key 的记录，**启动另一个作业**进行常规的 **Common Join**（Reduce-Side Join / Shuffle Join）流程 |
| **结果合并** | 最后将倾斜 Key 的 Join 结果和非倾斜 Key 的 Join 结果进行**合并** |

**优点**

- **有效缓解数据倾斜**：防止单个 Reducer 因处理海量倾斜数据而 OOM 或成为瓶颈
- **提升整体稳定性**：避免作业因倾斜而失败

**缺点**

- **增加作业复杂度**：作业需要额外的采样、拆分、广播等步骤
- **需要额外资源**：处理倾斜 Key 的 Map Join 可能消耗更多内存（广播小表倾斜部分数据）
- **需要识别倾斜 Key**：自动识别可能不准确，需要人工指定（通过 `hive.skewjoin.key` 或 CBO 统计信息）

**触发**：设置 Key 阈值。

#### 8.2.7 采样倾斜 Key 并拆分 JOIN（手搓 Skew Join）

**原理（5 步）**

1. 将存在倾斜的表，先进行**数据抽样，查找 Big Key**
2. 根据抽样结果，将两张**表拆分**（SQL 过滤）为**倾斜 Key（Skew 表）**和**没有倾斜 Key（Normal 表）**的两个数据集
3. 将大表 Skew 表的 Key **全部加上随机前缀（加盐打散）**；对中小表的「Skew」表数据集（与大表倾斜 Key 相同的数据集）整体与**随机前缀集（盐）做笛卡尔积**（即将数据量扩大 N 倍，得到 **New 表**）
4. **加盐打散的 Skew 表 JOIN 扩容的 New 表**，**Normal 表 JOIN Normal 表**
5. 最后将这两部分结果 **`UNION ALL`**

> 另一种做法（课件补充）：把 Skew 表分为若干份（假设三份），每一份都去 JOIN 中小表（**此种情况下中小表不需要扩容**），最后将所有结果 `UNION ALL`。

### 8.3 SQL 优化

#### 8.3.1 分区分桶

即 **§6.1 分区 / 分桶**：分区裁剪减少扫描量，分桶 + 排序打开 Map Join / Bucket Map Join / SMB Join 的大门。

#### 8.3.2 RBO 优化

**RBO**（Rule-Based Optimization，基于规则优化的优化器）：一种**经验式、启发式**的优化思路，**优化规则都已经预先定义好了，只需要将 SQL 往这些规则上套即可**。

> 课件比喻：**RBO 就像是一个经验丰富的老司机，基本优化套路全都知道。**

**8.3.2.1 谓词下推（Predicate Pushdown）—— 针对 WHERE 条件**

| 项目 | 内容 |
|------|------|
| **谓词** | 返回 Boolean 值（true/false）的函数，或是隐式转换为 Boolean 的函数。SQL 中的谓词主要有 `LIKE`、`BETWEEN`、`IS NULL`、`IS NOT NULL`、`IN`、`EXISTS` 等；Spark 中的 `input.filter(x => x >= 5)` 同理 |
| **主要思想** | **过滤条件下推到 Map 端，提前执行过滤**，以减少 Map 到 Reduce 的传输数据，提升整体性能。简而言之：**在不影响结果的情况下，尽量将过滤条件提前执行** |
| **更广的收益** | 将过滤表达式尽可能移动至**靠近数据源**的位置；在文件格式使用 **Parquet 或 ORC** 时，**甚至可能整块跳过不相关的文件** |

```sql
-- 优化前：JOIN 之后再过滤，JOIN 的输入数据是完整的两张表
SELECT COUNT(1) FROM A JOIN B ON A.id = B.id WHERE A.a > 10 AND B.b < 100;

-- 优化后：过滤条件下推到各自的 TableScan，大幅降低 JOIN 的输入数据
SELECT COUNT(1)
FROM (SELECT * FROM A WHERE a > 10) A1
JOIN (SELECT * FROM B WHERE b < 100) B1
ON A1.id = B1.id;
```

**实验结论（课件原文）**

| 场景 | 结论 |
|------|------|
| `JOIN`（INNER JOIN）、`FULL OUTER JOIN` | 条件写在 `ON` 后面还是 `WHERE` 后面，**性能上没有区别** |
| `LEFT OUTER JOIN` | **右侧**的表写在 `ON` 后面、**左侧**的表写在 `WHERE` 后面，**性能上有提高** |
| `RIGHT OUTER JOIN` | **左侧**的表写在 `ON` 后面、**右侧**的表写在 `WHERE` 后面，**性能上有提高** |
| 条件分散在两个表 | 谓词下推可按上述结论 2 和 3 **自由组合** |

> **例外**：如果在表达式中含有**不确定函数**，整个表达式的谓词**将不会被 Pushed**，例如 `RAND()` —— 因为不确定函数在编译的时候无法得知。

```sql
SET hive.optimize.ppd=true;   -- 开启 PPD，默认为 true
```

> Hive 会自动帮助我们优化 SQL 实现谓词下推，但**当 SQL 很复杂的时候可能会导致谓词下推失效** —— 所以打铁还需自身硬，不能总想着依靠别人。

**8.3.2.2 列裁剪（Column Pruning）—— 针对数据表**

列裁剪也叫**投影下推**，表示扫描**数据源**的时候，**只读取那些与查询相关的字段**。

```sql
-- 优化前：整个查询只用到 t1 的 id/value、t2 的 id，却读出了 t2 的全部字段
SELECT t1.id, 1 + 2 + t1.value AS v
FROM t1, t2
WHERE t1.id = t2.id AND t2.id < 1000;

-- 优化后：把投影下推到表，先去 t2 的多余字段
SELECT t1.id, 1 + 2 + t1.value AS v
FROM t1, (SELECT t2.id FROM t2) t2
WHERE t1.id = t2.id AND t2.id < 1000;
```

> 这样可以去掉 `t2` 表的多余字段，**极大地节省了 I/O 开销**。

**8.3.2.3 常量折叠（Constant Folding）—— 针对计算过程**

常量折叠也叫**表达式折叠**，表示将**表达式提前计算出结果**，然后使用结果对表达式进行替换。

```sql
-- 优化前：deptno > 5 + 5
-- 优化后：Calcite 使用 ConstantFolding 规则，自动把条件变成 deptno > 10
SELECT e.empno, e.ename, e.sal, d.deptno, d.dname
FROM emp AS e INNER JOIN dept AS d ON e.deptno = d.deptno AND d.deptno = 5 + 5;
```

> 同理，`SELECT` 语句中掺杂的常量表达式（如 `1 + 2 + t1.value`），Calcite 也会自动用表达式的结果进行替换。

#### 8.3.3 CBO 优化

**CBO**（Cost-Based Optimization，基于代价优化的策略）：需要**计算所有可能执行计划的代价**，并挑选出**代价最小**的执行计划。

> RBO 就像一个老司机，基本优化套路全都知道；然而世界上有一种东西叫做 —— **不按套路出牌**。
> 传统数据库的成本优化器做出最优执行计划是**依据统计信息**来计算的，Hive 的成本优化器也一样：**Hive 在提供最终执行前，优化每个查询的执行逻辑和物理执行计划**，根据查询成本执行进一步的优化，从而产生潜在的不同决策：**如何排序连接、执行哪种类型的连接、并行度**等等。
> 用于优化 **JOIN 顺序、JOIN 策略**等，从而减少数据扫描、Shuffle 和中间结果。

```sql
SET hive.cbo.enable=true;                            -- 开启 CBO 优化，默认 true
SET hive.compute.query.using.stats=true;             -- 统计 SQL 的查询结果是否从统计信息中获取，默认 true
SET hive.stats.fetch.column.stats=true;              -- 是否统计列信息，默认 false
SET hive.stats.autogather=true;                      -- 新建表/分区插入数据时是否统计其信息，默认 true
```

**统计信息存在哪**

| 表 | 存什么 |
|----|--------|
| `TBL_COL_STATS` | **非分区表**列的 Statistics 信息 |
| `PART_COL_STATS` | **分区表**列的 Statistics 信息 |

```sql
-- 对于已经存在的表或分区，可以通过 ANALYZE 命令手动更新其 Statistics 信息
ANALYZE TABLE 表名 COMPUTE STATISTICS;
-- 只统计文件数和文件大小，不扫描文件行数，执行较快
ANALYZE TABLE 表名 COMPUTE STATISTICS NOSCAN;
-- 统计指定字段的信息
ANALYZE TABLE 表名 COMPUTE STATISTICS FOR COLUMNS 列名1, 列名2;
-- 统计指定分区的信息
ANALYZE TABLE 表名 PARTITION(分区列1=值1, 分区列2=值2) COMPUTE STATISTICS;
```

#### 8.3.4 GROUP BY 优化

**问题**：默认情况下，Map 阶段**同一 Key 数据会分发给一个 Reduce**，当一个 Key 数据过大时就会产生**数据倾斜**。

**核心思路**：**并不是所有的聚合操作都需要在 Reduce 端完成** —— 很多聚合操作也可以**先在 Map 端进行部分聚合**，最后再在 Reduce 端得出最终结果。

```sql
-- 是否开启 Map 端聚合，默认为 true
SET hive.map.aggr=true;
-- Map 端进行聚合操作的条目数上限，默认为 100000
SET hive.groupby.mapaggr.checkinterval=100000;
-- 开启该参数后，当前程序会自动通过两个作业来运行任务，实现数据倾斜的负载均衡处理，默认为 false
SET hive.groupby.skewindata=true;
```

**`hive.groupby.skewindata` 的两阶段原理**

> 例如在 `student` 表中，假设 `age` 有数据倾斜，可以通过开启 `hive.groupby.skewindata` **将作业拆解成两个作业**：
> 1. **第一个作业**会尽可能将 Map 的数据**平均分发到不同的 Reduce**，每个 Reduce 实现**预聚合** —— 这样处理的**结果是相同的 Key 会被分发到不同的 Reduce 中**，从而达到负载均衡的目的；
> 2. **第二个作业**在第一个作业处理的数据基础上，**按 Key 分发到 Reduce** 中 —— 这个过程可以保证**相同的 Key 会被分发到同一个 Reduce**，完成**最终聚合**。

> ⚠ 注意（课件原文）：`hive.groupby.skewindata` 的核心作用在于生成的第一个作业能够有效减少数据量；而**对于 `COLLECT_LIST` 这类要求全量操作所有数据的函数（收集 `score` 的所有结果）来说，明显起不到作用**，反而因为引入新的作业增加了磁盘和网络 IO 的负担，而导致**性能变得更为低下**。
> 解决这类问题最直接的方式是**调整 Reduce 所执行的内存大小**（`mapreduce.reduce.memory.mb`；Map 任务内存用 `mapreduce.map.memory.mb`）。但还要注意：如果 Hive 客户端连接的 **HiveServer2 一次性需要返回处理的数据很大，超过了启动 HiveServer2 设置的 Java（Xmx 最大内存），也会导致 HiveServer2 服务内存溢出**。

#### 8.3.5 ORDER BY 优化

**问题**：`ORDER BY` 会将结果按某字段**全局排序**，导致**所有 Map 端数据都进入一个 Reducer**，数据量大时可能长时间计算不完。

**核心思路**：**能不用全局排序就不用，优先 `SORT BY`；Top-N 使用 `LIMIT`。**

| 手段 | 说明 |
|------|------|
| **改用 `SORT BY`** | 会视情况**启动多个 Reducer** 进行排序，保证每个 Reducer 内局部有序，**常与 `DISTRIBUTE BY` 搭配使用**（`DISTRIBUTE BY` 保证相同 Key 的记录被划分到一个 Reduce 中；不使用则会随机分配） |
| **配合指定 Reduce 个数** | `SET mapred.reduce.tasks=<number>` |
| **`SORT BY` 后再 `ORDER BY`** | `SORT BY` 结束后，`ORDER BY` 对输出的数据执行**归并排序**，最终全局有序 |
| **`SORT BY col LIMIT n`** | 取 **Top-N** 的最佳写法（见下） |

```sql
-- SORT BY + ORDER BY 达到全局有序（注意必须外面再嵌套一层）
SELECT * FROM (
  SELECT * FROM emp DISTRIBUTE BY deptno SORT BY sal
) t
ORDER BY t.sal DESC;
```

> **能否利用 `SORT BY` 与 `CLUSTER BY` 达到 `ORDER BY` 一样的功能？答案是不能** —— 因为 `SORT BY` 是局部有序，**必须外面再嵌套一层**。

**并行 `ORDER BY`（`hive.optimize.sampling.orderby`）**

> Hive 默认的 `ORDER BY` 实现只会用 **1 个 Reduce** 做全局排序，数据量大时 Job 运行效率非常低。Hive 在 **0.12 版本**引入了 **parallel order by**，也就是通过 **sampling** 的方式实现并行（即基于 **`TotalOrderPartitioner`**），通过参数 `hive.optimize.sampling.orderby=true` 开启。但使用这个参数很可能碰到问题：
> 1. 如果 **`ORDER BY` 字段本身取值范围过少**，会造成 **`Split points are out of order`** 错误 —— 假设 Job 中 Reduce 数量为 `r`，那么 `TotalOrderPartitioner` 需要 `ORDER BY` 字段的取值**至少要有 `r - 1` 个**；这样一来还需要关心 Reduce 数量，增加了开发负担，而且如果把 Reduce 数量设得很小，优化的效果就不太明显了。
> 2. 其次，设置这个参数**有可能会造成聚合函数出错**（该问题在比较新的 Hive 版本中已被解决）。

**Top-N 的正解：`SORT BY col LIMIT n`**

| `LIMIT n` 做的事 | 说明 |
|-----------------|------|
| 第一件 | 使得并行排序时**每个 Reduce 的输出记录数只是 `n`**，也就是先在每个 Reduce 内部做 **Top-N**（可以 EXPLAIN 看执行计划） |
| 第二件 | 等局部 Top-N 完成之后，**再起一轮 Job，用 1 个 Reduce 做全局 Top-N**；这时虽然不是并行排序，但**处理的数据量已大大减少**，不会造成效率问题 |

```sql
SET mapred.reduce.tasks=10;
EXPLAIN SELECT * FROM (
  SELECT * FROM emp SORT BY sal DESC LIMIT 3
) t
ORDER BY t.sal DESC LIMIT 3;
```

> 假设启动了 `M` 个 Reduce，第二个 Job 再对 `M` 个 Reduce 分别局部排好序的数据做全局排序，总计 `M * N` 条数据，再取最终的 Top-N，从而得到想要的结果 —— **这样就可大大提高 Select Top N 的效率**。

#### 8.3.6 COUNT(DISTINCT) 优化

**问题**：`COUNT(DISTINCT)` 操作**需要用 一个 ReduceTask 来完成**，所以这个 Reduce 需要处理的数据量可能会非常大，会导致整个 Job 很难完成。

**核心思路**：**分阶段聚合 / 先去重再 COUNT**，即改写为**先 `GROUP BY` 再 `COUNT`**。

```sql
-- 改写前
SELECT COUNT(DISTINCT job) FROM emp;
-- 改写后
SELECT COUNT(*) FROM (SELECT job FROM emp GROUP BY job) t;

-- 改写前
SELECT deptno, COUNT(DISTINCT job) FROM emp GROUP BY deptno;
-- 改写后
SELECT deptno, COUNT(*) FROM (
  SELECT deptno, job FROM emp GROUP BY deptno, job
) t GROUP BY deptno;
-- 或者
SELECT deptno, SUM(n) FROM (
  SELECT deptno, job, 1 AS n FROM emp GROUP BY deptno, job
) t GROUP BY deptno;
```

> 注意：改写后要**留意 `GROUP BY` 是否会造成数据倾斜**（必要时配合 `hive.groupby.skewindata=true`）。

### 8.4 数据倾斜 ★★

#### 8.4.1 定义

**数据倾斜**，即**单个节点任务所处理的数据量远大于同类型任务所处理的数据量**，导致该节点成为整个作业的瓶颈，这是**分布式系统不可避免的问题**。

> 在 MapReduce 模型中，数据倾斜问题很常见 —— 因为**同一个 Key 的 Values** 在进行分组聚合、统计或 Join 等操作时，**一定是分配到某一个节点上的一个 Task 中进行处理的**。如果某个 Key 对应的数据量特别大，就会造成某个节点的**堵塞甚至宕机**。
> **在并行计算的作业中，整个作业的进度是由运行时间最长的那个 Task 决定的** —— 出现数据倾斜时，整个作业的运行将会非常缓慢，甚至会发生 **OOM 异常**。

#### 8.4.2 原因

**从本质来说，导致数据倾斜有两种原因：**

1. **任务读取大文件**，最常见的就是**读取压缩的不可分割的大文件**
2. **任务需要处理大量相同键的数据**

具体表现：

| # | 场景 |
|---|------|
| 1 | **单表聚合操作**，部分 Key 数据量较大，且大 Key 分布在很多不同的切片 |
| 2 | **两表进行 JOIN**，都含有大量相同的倾斜数据键 |
| 3 | **分组列的数据含有大量无意义的数据**，例如空值（NULL）、空字符串等 |
| 4 | 含有倾斜数据在进行**聚合计算时无法聚合中间结果**，大量数据都需要经过 **Shuffle 阶段**的处理 |

#### 8.4.3 解决方案总览（大纲原表）

| 解决方式 | 核心思路 | 适用场景 | 本质 |
|---------|---------|---------|------|
| **过滤空值 / 特殊值** | 直接过滤掉 `NULL`、特殊值 | 空值 / 特殊值本身**没有业务意义** | **减少数据量** |
| **打散空值 / 特殊值** | 给空值 / 特殊值**增加随机前缀**，使其分散到不同 Reducer | 空值 / 特殊值**有业务意义，不能删除** | **打散热点 Key** |
| **拆分空值 / 特殊值** | 正常数据和空值 / 特殊值**分开处理**，最后合并 | 空值 / 特殊值**数据量特别大** | **拆分计算** |
| **JOIN 数据倾斜优化** | 对倾斜 Key 单独处理，或使用 **Map Join** 等 | JOIN 时某些 Key 数据特别集中 | **避免单个 Reducer 过载** |
| **压缩引发的数据倾斜** | 调整压缩 / 数据处理方式，避免某些数据集中 | 特定压缩处理导致数据分布不均 | **改善数据分布** |
| **单表聚合数据倾斜** | 对 `GROUP BY` 的热点 Key 进行**拆分 / 预聚合** | `GROUP BY` 某些 Key 数据量极大 | **分散聚合压力** |

#### 8.4.4 逐项展开

**（1）压缩引发的数据倾斜（Map 读取文件的数据倾斜）**

> 当对文件使用 **GZIP 等不支持文件分割操作的压缩方式**，日后有作业涉及读取压缩后的文件时，**该压缩文件只会被一个任务所读取**。如果该压缩文件很大，则处理该文件的 Map 需要花费的时间会远多于读取普通文件的 Map 时间，**该 Map 任务会成为作业运行的瓶颈**。
> **解决办法**：为避免因不可拆分大文件而引发数据读取的倾斜，在数据压缩的时候可以采用 **BZip2 和 Zip 或 LZO 等支持文件分割的压缩算法**。

**（2）单表聚合数据倾斜优化**

> 为了减少 Shuffle 数据量以及 Reduce 端的压力，通常 SQL 会在 **Map 端做一个 Partial Aggregate**（被称为**预聚合或偏聚合**），即在 Shuffle 前将同一分区内相同 Key 的记录先进行一个预计算，再将结果进行 Shuffle，发送到 Reduce 端做汇总，比如 **MapTask 的提前 Combiner**（对应 §8.3.4 的 `hive.map.aggr=true`）。

| 项目 | 内容 |
|------|------|
| **适用场景** | 聚合类的 Shuffle 操作，部分 Key 数据量较大，且**大 Key 的数据分布在很多不同的切片** |
| **解决逻辑** | **两阶段聚合（加盐局部聚合 + 去盐全局聚合） + Map-Side 聚合**（开启 Map 端聚合或自定义 Combiner） |
| **限制** | **仅适用于聚合类的 Shuffle 操作**，适用范围相对较窄；如果是 **JOIN 类的 Shuffle 操作**，还得用其他解决方案 |

```sql
-- 加盐打散 Key -> 局部聚合 -> 去盐全局聚合
WITH emp_with_salt AS (
  SELECT
    -- 0~9_deptno
    CONCAT(CAST(RAND() * 10 AS INT), '_', deptno) AS rand_deptno,
    sal
  FROM emp
),
part_agg AS (
  SELECT rand_deptno, SUM(sal) AS part_sal FROM emp_with_salt GROUP BY rand_deptno
),
global_agg AS (
  SELECT
    SUBSTR(rand_deptno, INSTR(rand_deptno, '_') + 1) AS deptno,
    SUM(part_sal) AS total_sal
  FROM part_agg
  GROUP BY SUBSTR(rand_deptno, INSTR(rand_deptno, '_') + 1)
)
SELECT * FROM global_agg;
```

> 也可以使用 **UDF 自定义函数**实现（`random_prefix` 加前缀 / `remove_prefix` 去前缀）。
> 用到的三个字符串函数：`SUBSTR(str, start)` 从 start 位置截取到末尾（起始索引为 1）；`SUBSTR(str, start, length)` 截取 length 个字符；`INSTR(str, substr)` 返回 `substr` 第一次出现的索引（起始索引为 1）。

**（3）JOIN 数据倾斜优化**

> 根据不同的场景选择合适的 JOIN 方式，详见 **§8.2 JOIN 优化**（Map Join / Bucket Map Join / SMB Join / Skew Join / 采样倾斜 Key 并拆分 JOIN）。

**（4）业务无关数据引发的数据倾斜**

> 实际业务中有些大量的 **NULL 值（空 Key）** 或者一些**无意义的数据**参与到计算作业中 —— 这些数据可能来自业务为了上报、或因数据规范将某类数据进行归一化变成**空值或空字符**等形式。这些与业务无关的数据导致在进行**分组聚合**或者在执行**表连接**时发生数据倾斜。对于这类问题，**在计算过程中排除含有这类「异常」数据即可**。

**4.1 过滤空值 / 特殊值**

```sql
-- 只有使用 INNER JOIN，Hive 才会自动过滤 NULL 值
-- 通过执行计划可以看到 predicate: deptno is not null (type: boolean)
SELECT e.empno, e.sal, d.deptno FROM emp e INNER JOIN dept d ON e.deptno = d.deptno;

-- 如果使用 LEFT JOIN 则会保留 NULL 值（expressions: deptno (type: int)）
SELECT e.empno, e.sal, d.deptno FROM emp e LEFT JOIN dept d ON e.deptno = d.deptno;

-- 可以将 LEFT JOIN 语句改为：显式先过滤掉 NULL
SELECT e.empno, e.sal, d.deptno FROM (
  SELECT empno, sal, deptno FROM emp WHERE deptno IS NOT NULL
) e
LEFT JOIN dept d ON e.deptno = d.deptno;
```

**4.2 打散空值 / 特殊值**

```sql
-- 子查询：对 NULL 的 deptno 拼接随机数，避免大量 NULL 记录导致 JOIN 倾斜
SELECT e.empno, e.sal, e.rand_deptno, d.dname
FROM (
  SELECT
    empno,
    sal,
    NVL(CAST(deptno AS STRING), CONCAT('NULL_', CAST(RAND() * 100 AS INT))) AS rand_deptno
  FROM emp
) e
LEFT JOIN dept d
-- 非 NULL 值正常关联，NULL 值因随机后缀无法关联（符合业务），且已分散
ON e.rand_deptno = CAST(d.deptno AS STRING);
```

**4.3 拆分空值 / 特殊值**

```sql
-- Skew Join 也可以解决这种问题
-- 步骤 1：处理非空值（正常聚合，无倾斜）
WITH normal_data AS (
  SELECT deptno, SUM(sal) AS total_sal FROM emp WHERE deptno IS NOT NULL GROUP BY deptno
),
-- 步骤 2：单独处理空值（无聚合压力）
null_data AS (
  SELECT 'NULL' AS deptno, SUM(sal) AS total_sal FROM emp WHERE deptno IS NULL
)
-- 合并结果
SELECT * FROM normal_data
UNION ALL
SELECT * FROM null_data;
```

**（5）无法消减中间结果的数据量引发的数据倾斜**

> 对于 `COLLECT_LIST` 这类**必须全量处理所有数据**的函数，`hive.groupby.skewindata=true` **不能解决问题，反而因为引入新作业增加 IO 负担导致性能更差** —— 正确做法是**调整 Reduce 内存**（`mapreduce.reduce.memory.mb`）或调整 HiveServer2 的最大堆内存（`-Xmx`），避免 OOM。

### 8.5 资源优化

#### 8.5.1 向量化执行

> **向量化执行，可以简单地看作一项消除程序中循环的优化。**

**比喻（课件原文）**：张三经营果汁店，只有 1 台榨汁机，每次从篮子里拿出 1 个苹果放进去等出汁。8 个客户各点一杯，就要重复循环 8 次；制作一杯需 5 分钟，全部做完要 40 分钟。后来他把榨汁机从 1 台增加到 8 台，一次性拿出 8 个苹果分别放入 8 台同时榨 —— 只需 5 分钟就能做出 8 杯。
> **为了制作 n 杯果汁：非向量化执行是用 1 台榨汁机重复循环制作 n 次，而向量化执行是用 n 台榨汁机只执行 1 次。**

**技术本质**：利用 CPU 的 **SIMD 指令**。**SIMD** 全称 **Single Instruction Multiple Data**（单指令多数据流），即用**单条指令操作多条数据**，是数据并行以提高性能的一种实现方式（其他还有指令级并行和线程级并行），原理是在 **CPU 寄存器层面实现数据的并行操作**。

> 距离 CPU 越近，访问数据的速度越快：**从寄存器访问数据的速度是从内存的 300 倍，是从磁盘的 3000 万倍。**

**为什么分析场景收益巨大**

| # | 传统按行计算的问题 |
|---|------------------|
| 1 | 对每一行数据都要调用相应的函数，**函数调用开销占比高** |
| 2 | 存储层按列存储数据、内存中也按列组织，但**计算层按行处理**，无法充分利用 CPU Cache 的预读能力，造成 **CPU Cache Miss 严重** |
| 3 | **按行处理无法利用高效的 SIMD 指令** |

> Hive 实现了**向量执行引擎（Vectorized Execution Engine）**：对内存中的列式数据，**一个 Batch 调用一次 SIMD 指令**（而非每一行调用一次），不仅减少了函数调用次数、降低了 Cache Miss，而且可以充分发挥 SIMD 指令的并行能力，**通常能够带来数倍的性能提升**。
> 总结：**让计算更多地停留在函数内，而不是频繁交互切换，提高了 CPU 的流水线并行度。数据不仅按列式存储，而且按列（Batch Data）计算。**

**使用限制与配置**

| 项目 | 内容 |
|------|------|
| **前提** | **必须把要查询的数据存储为列式格式**：磁盘列式存储格式 **ORC、Parquet**；内存列式存储格式 **Arrow** |
| **批大小** | 向量化查询执行可以**一次性处理 1024 行的数据块**，以减少底层操作系统处理数据时的指令和上下文切换 |
| **版本** | Hive **0.13.0 及以后**版本可用，**默认开启** |
| **支持的数据类型** | `TINYINT`、`SMALLINT`、`INT`、`BIGINT`、`BOOLEAN`、`FLOAT`、`DOUBLE`、`DECIMAL`、`DATE`、`TIMESTAMP`、`STRING`。**如果使用了其他数据类型，查询将不会使用向量化执行**，而是每次只查询一行数据 |
| **怎么验证** | 可以通过 `EXPLAIN` 查看是否使用了向量化 —— 如果输出信息中 **Execution mode 的值为 `vectorized`**，说明使用了向量化查询 |

```sql
SET hive.vectorized.execution.enabled=true;          -- 开启向量化查询，默认为 true
SET hive.vectorized.execution.reduce.enabled=true;   -- 开启 Reduce 任务的向量化执行模式，默认为 true
-- 注意：MR 计算引擎不支持 Reduce 向量化，需要配置 Tez/Spark 计算引擎使用
```

#### 8.5.2 存储优化（小文件合并）

> Hive 的存储本质还是 HDFS，而 **HDFS 是不利于小文件存储的**，因为每个小文件都会产生一条元数据信息。小文件也不利于 MapReduce 的处理 —— **MapReduce 中每个小文件都会启动一个 MapTask**，导致资源浪费，所以在使用 Hive 处理时要**尽量避免小文件的生成**。
> Hive 中提供了一个特殊机制，可以**自动判断是否是小文件，如果是小文件就将小文件进行合并**。底层由 **`CombineHiveInputFormat`** 类专门用于小文件合并（**默认启用**）。

```sql
-- 在 Map-Only 任务结束时合并小文件，默认为 true
SET hive.merge.mapfiles=true;
-- 在 Map-Reduce 任务结束时合并小文件，默认为 false
SET hive.merge.mapredfiles=true;
-- 合并文件的大小，默认约 244M
SET hive.merge.size.per.task=256000000;
-- 平均每个文件的大小，如果小于该值则进行合并，默认约 15M
SET hive.merge.smallfiles.avgsize=16000000;
-- 指定输入格式为合并小文件的 InputFormat
SET hive.input.format=org.apache.hadoop.hive.ql.io.CombineHiveInputFormat;
```

#### 8.5.3 YARN 优化

> **修改容器分配资源大小：内存、CPU 等。**

| 参数 | 含义 | 默认值 |
|------|------|--------|
| `yarn.scheduler.minimum-allocation-mb` | 单个容器可申请的**最小内存**。如果容器请求的资源小于该值，会以该值进行分配；如果 NodeManager 可被分配的内存小于该值，则该 NodeManager 将会被 ResourceManager 给**关闭** | **1024MB** |
| `yarn.scheduler.maximum-allocation-mb` | 单个容器可申请的**最大内存**。如果容器请求的资源超过该值，程序会抛出 `InvalidResourceRequestException` 异常 | **8192MB** |
| `yarn.scheduler.minimum-allocation-vcores` | 单个容器可申请的**最小虚拟 CPU 核数** | **1** |
| `yarn.scheduler.maximum-allocation-vcores` | 单个容器可申请的**最大虚拟 CPU 核数** | **4** |
| `yarn.nodemanager.resource.percentage-physical-cpu-limit` | 配置一个节点内**所有容器所能使用的物理 CPU 的占比** | **100%** |
| `yarn.nodemanager.linux-container-executor.cgroups.strict-resource-usage` | 是否开启 CPU 的**共享模式** —— 共享模式告诉系统容器除了能使用被分配的 CPU 资源外，**还能使用空闲的 CPU 资源** | **false** |

> 如果开发者提交的作业需要处理的数据量较大，需要关注以上配置项。

#### 8.5.4 并行执行

> Hive 在实现 HQL 计算运行时，会解析为**多个 Stage**。有时候 Stage 彼此之间有依赖关系，只能挨个执行；但**有些 Stage 之间是没有依赖关系的**，例如 **UNION 语句、JOIN 语句**等等 —— 这些 Stage 没有依赖关系，但 Hive 依旧会挨个执行每个 Stage，这样会导致性能非常差。

```sql
-- 开启任务并行执行，默认为 false
SET hive.exec.parallel=true;
-- 同一条 SQL 的并行化线程数，默认为 8
SET hive.exec.parallel.thread.number=8;
```

> **资源空闲开并行，资源紧张关并行**：在共享集群中，如果 Job 中并行阶段增多，那么集群利用率就会增加 —— **系统资源比较空闲的时候才会有优势；如果系统资源比较吃紧，没资源意味着并行也无法启动**。

#### 8.5.5 Shuffle 优化

两条路径：

1. **压缩中间数据**，减少磁盘操作和网络传输数据量 → 见 **§7.1 压缩**（`hive.exec.compress.intermediate` + `mapreduce.map.output.compress`）
2. **选择合适的 Join 优化策略**，从根上避免 Shuffle → 见 **§8.2 JOIN 优化**

### 8.6 其他优化

| 优化项 | 含义 | 关键配置 |
|--------|------|---------|
| **Fetch 模式** | 对于**不需要 MapReduce/Tez 等计算任务的简单查询**，直接从存储中读取数据返回，不启动计算任务 | `hive.fetch.task.conversion`，默认值 **`more`**；如果设置为 **`none`**，那么每次执行 HQL 都会执行 MapReduce 程序 |
| **多重模式** | **从一张表读取数据，做多次不同的逻辑**（即 `FROM ... INSERT INTO ... INSERT INTO ...`），只扫一次源表 | — |
| **关联优化** | **操作彼此之间有关联性的时候，可以放在一个 MapReduce 中完成** | `hive.optimize.correlation=true`，默认为 **false** |
| **本地模式** | **本地计算模式**，允许程序**不提交给 YARN，直接在本地运行**，以便于提高**小数据量**程序的性能。对数据量比较小的操作，在本地执行要比提交任务到集群执行快很多 | `hive.exec.mode.local.auto=true` |
| **严格模式** | **限制一些可能导致大量数据扫描的 SQL** | `hive.mapred.mode`，取值 `strict` / `nostrict`（默认） |
| **推测执行** | **慢任务启动一个备份任务，本质资源换时间** | `mapreduce.map.speculative`（默认 true）、`mapreduce.reduce.speculative`（默认 true） |

**本地模式的三个判定条件**（开启后 Hive 会判断当前作业执行的前置环境，满足条件才在本地执行）

| 条件 | 参数 | 默认 |
|------|------|------|
| Job 的输入数据大小必须小于 | `hive.exec.mode.local.auto.inputbytes.max` | **128M** |
| Job 的 Map 数必须小于 | `hive.exec.mode.local.auto.tasks.max` | **4** |
| Job 的 Reduce 数必须为 1 或 0 | `mapred.reduce.tasks` | **-1** |

> 验证方法：执行后打印信息中出现 **`job_local`** 字样，例如 `Submitting tokens for job: job_local1426600698_0001`。

**严格模式禁止的三类查询**

| # | 禁止项 | 原因 |
|---|--------|------|
| 1 | **分区表查询时必须在 `WHERE` 后指定分区字段**，否则不允许执行 | 不指定分区查询会**全表扫描**，而分区表通常数据量非常大，全表扫描非常消耗资源 |
| 2 | **`ORDER BY` 查询必须带有 `LIMIT` 语句**，否则不允许执行 | `ORDER BY` 会进行**全局排序**，会把处理结果分配到一个 Reduce 中处理，处理时间长且影响性能 |
| 3 | **笛卡尔积查询**（多使用 `JOIN` 和 `ON` 语句查询） | 数据量非常大时，笛卡尔积查询会出现不可控的情况 |

```sql
SET hive.mapred.mode=strict;
-- 报错样式：FAILED: Error in semantic analysis: In strict mode, XXX is not allowed.
--          If you really want to perform the operation, +set hive.mapred.mode=nonstrict+
```

**推测执行的注意事项**

> 推测执行（Speculative Execution）是 Hadoop 集群运行 MapReduce 任务时的一种优化机制。实际场景中，由于程序 Bug、节点负载不均或其他异常问题，同一 Job 下的多个 Task 执行速度往往不一致：有的任务早已完成，而有的任务可能仅执行了 10%。根据**木桶原理**，这些执行缓慢的任务会成为整个作业的性能瓶颈。
> **本质是一种用更多资源换取执行时间的优化策略。但在集群资源紧张的场景下，开启推测执行反而可能无法带来性能提升，甚至导致作业整体耗时变长。**
> 举例：测试环境中 DataNode 总内存 40G，每个 Task 可申请 1G；一个任务输入数据 5G、HDFS 块大小 128M，可得 **MapTask 数量为 40 个**，刚好基本占满所有可用资源。此时若部分 MapTask 运行缓慢，集群为其启动备份 Speculative Task，就会**进一步抢占资源**，可能影响 ReduceTask 的正常启动与执行，最终导致整个 Job 执行时间被拉长。

### 8.7 优化速查（一句话版）

| 方向 | 一句话优化 |
|------|-----------|
| 少扫数据 | **列裁剪**（别 `select *`）+ **分区裁剪**（`where` 带分区字段）+ **谓词下推** |
| 少 Shuffle | 小表用 **Map Join**；两表都分桶用 **Bucket Map Join** / **SMB Join** |
| 少 Reduce | **Map 端预聚合**（`hive.map.aggr`）、无聚合直接跳过 Reduce |
| 防倾斜 | 空值**过滤 / 打散 / 拆分**；`hive.groupby.skewindata`；**Skew Join**；两阶段加盐聚合 |
| 提速引擎 | 换 **Tez / Spark** 引擎 + **向量化执行**（`vectorized`）+ **并行执行** |
| 存储层 | **ORC/Parquet + Snappy/LZO** + **小文件合并** |
| 资源层 | 调 **Container 内存/CPU**（`yarn.scheduler.*`）、`mapreduce.reduce.memory.mb` |
| 小作业 | **本地模式**（`job_local`）+ **Fetch 模式**（不启 MR） |
| 防误伤 | **严格模式**（禁全表扫、无 LIMIT 的 ORDER BY、笛卡尔积） |

---

## 9. 易错 / 薄弱点 ★★

> 按「概念架构 / 表与数据 / 查询 / 高级特性 / 优化」五组归纳，全部来自本篇正文，可当自测清单用。

### 9.1 概念与架构类

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| Hive 能不能存数据 | **没有存储数据的能力，只有使用数据的能力** | 认为 Hive 自己存数据 | 存储交给底层 **HDFS**，Hive 只是把结构化文件**映射**成表 |
| Hive 的本质 | 把 **HQL 翻译成 MapReduce 程序** | 认为 Hive 有独立执行引擎 | 所以才有「Hive 就是一个 MapReduce 客户端」的说法 |
| 默认元数据库 | **Derby**（默认）/ **MySQL**（推荐） | 认为默认就是 MySQL | Derby **仅支持单线程**，换目录后还会找不到已建的表 |
| 两个服务的端口 | MetaStore = **9083**，HiveServer2 = **10000** | 9083/10000 张冠李戴 | 记「**9083 管元数据、10000 管 SQL**」 |
| 5 种客户端连谁 | **1 种连 MetaStore（Hive CLI），4 种连 HiveServer2** | 认为 Beeline 也连 MetaStore | 只有 Hive Shell 直接连 HiveMetaStore |
| Thrift 的职责 | **只负责网络通信、接口暴露、跨语言调用，不处理 SQL** | 认为 Thrift Server 负责执行 SQL | Thrift 只是 RPC 框架，HMS 和 HS2 都是「基于 Thrift 实现的服务」 |
| Driver 四角色顺序 | 解析器（**语法**）→ 编译器（**语义，查元数据**）→ 优化器 → 执行器 | 认为编译器只管语法 | 语法分析在 Parser，语义检查（表/字段是否存在）才在 Compiler |
| RBO 与 CBO 的落点 | RBO 优化**逻辑计划**，CBO 优化**物理计划** | 认为两者都在物理层 | 第 4 步 Logic Optimizer 用 RBO；第 6 步 Physical Optimizer 用 CBO |
| 为什么推荐第 2 种交互方式 | **HiveServer2 提交查询、MetaStore 访问元数据**，屏蔽驱动/URL/账号密码 | 认为 Hive CLI 更方便所以生产用它 | 设计上更合理、更安全，支持多客户端并发 |
| 三种部署模式 | 内嵌（Derby + 同进程）、本地（外部库 + 同进程）、**远程（外部库 + 独立进程，生产）** | 认为本地模式也是独立进程 | 本地模式的 MetaStore **与 Hive 同进程**；判断依据是 `hive.metastore.uris` 是否为空 |

### 9.2 表与数据类

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| 内外部表 drop 后 | 内部表**元数据 + HDFS 数据一起删**；外部表**只删元数据，数据保留** | 认为外部表 drop 也会删数据 | 外部表只管理**逻辑与语法意义**，Hive 不管理其数据 |
| 外部表 LOCATION 写法 | 只能指定到**某个目录**（不递归扫描子目录）；**不支持通配符 `*`**；**不能指定到具体文件** | `LOCATION '/bd/teacher/*/*'` | 通配符在 LOCATION 中无效 |
| `LOAD DATA` 加不加 LOCAL | **加 `LOCAL` = 从本地拷进 HDFS；不加 = 从 HDFS 移动** | 都认为是复制 | HDFS 内是**移动**（原路径文件消失），本地是**拷贝** |
| 本地载入数据的节点要求 | 文件必须**与 HiveServer2 在同一个节点** | 任意节点上传即可 | 否则报 `Invalid path ... No files matching path file` |
| 建库的默认路径 | **`/hive/warehouse/*.db`** | `/user/hive/warehouse` 之类的想当然路径 | 课件默认路径就是 `/hive/warehouse` |
| 修改数据库 | 只能改 **`DBPROPERTIES`**；**库名和目录不可改** | 用 `ALTER DATABASE ... RENAME` | 其他元数据信息都是不可更改的 |
| 删除非空库 | 必须加 **`CASCADE`** | 直接 `DROP DATABASE` | 否则报 `Database school is not empty` |
| 分区字段的命名 | **分区字段名不能和表中的字段名一样** | 重复命名 | `PARTITIONED BY` 的字段是**表外**的伪列 |
| 动态分区字段的位置 | **必须放在 select 列表的最后** | 放在中间 | 否则 Hive 无法按位置对应分区列 |
| 动态分区分区数上限 | 每个 Mapper/Reducer 默认只能建 **100** 个动态分区 | 直接按天分区 365 天 | 需调大 `hive.exec.max.dynamic.partition.pernode` |
| `CHAR(n)` 的长度行为 | 长度不足会**填充空格，但空格不参与比较** | 认为 `CHAR(4)` 存 `'ab'` 会比 `'ab  '` 小 | 空格不参与比较 |
| `DECIMAL` 的默认精度 | 不指定参数时默认 **`decimal(10,0)`** | 认为默认保留小数 | 默认 scale = 0，小数会被截断 |
| `MAP` 的 key 类型 | key **只能是基本数据类型** | 用复杂类型做 key | 定义语法为 `map<primitive_type, data_type>` |
| 复杂类型取值语法 | `arr[0]`、`map['k']`、`struct.field` | 用 `arr(0)` 或 `map.k` | ARRAY 用下标、MAP 用 key、STRUCT 用点号 |

### 9.3 查询类

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| `ORDER BY` 的并行度 | **只有 1 个 Reduce**，`SET mapred.reduce.tasks` 对它无效 | 以为设多 Reduce 就能并行全局排序 | 全局排序必须汇总到一个 Reduce 才能保证全局有序 |
| `DISTRIBUTE BY` 的测试 | 必须**分配多 Reduce** 才能看到效果 | 默认 Reduce 数下测不出效果 | 单 Reduce 时分区结果全落一处 |
| `CLUSTER BY` 的排序方向 | **只能是升序**，写 `DESC` 会报 ParseException | `CLUSTER BY deptno DESC` | `CLUSTER BY` = `DISTRIBUTE BY` + `SORT BY`，不支持指定方向 |
| `ORDER BY` 里的 NULL | 升序时 **NULL 排在最前面** | 认为 NULL 排最后 | 联合 `IF(comm IS NULL, 0, comm)` 处理 |
| `CONCAT` 遇 NULL | `CONCAT` 有一个参数为 NULL **结果就是 NULL**；`CONCAT_WS` **忽略 NULL** | 认为两者行为一致 | `CONCAT_WS` 会跳过 NULL 参数 |
| `CONCAT_WS` 拼 INT | **不能直接拼 INT**（只支持 STRING 或 ARRAY）；`CONCAT` 可以 | `CONCAT_WS(',', 1, 2)` | 会直接报错 |
| `COUNT` 的 NULL 行为 | `COUNT(*)` / `COUNT(1)` **包含 NULL**；`COUNT(字段)` **不计算 NULL** | 认为三者等价 | `COUNT(可空字段) < COUNT(非空字段) < COUNT(主键) < COUNT(1) = COUNT(*)` |
| WHERE 与 SELECT 别名 | `WHERE` **不能用别名**；`ORDER BY` **可以** | 在 WHERE 里用别名 | 执行顺序：WHERE (4) 早于 SELECT (7)，ORDER BY (9) 晚于 SELECT |
| `INNER JOIN` 对 NULL | **只有 `INNER JOIN` 自动过滤 NULL**，LEFT/RIGHT/FULL JOIN 不会 | 认为所有 JOIN 都会过滤 NULL | 执行计划中 INNER JOIN 才有 `predicate: deptno is not null` |
| `UNION` vs `UNION ALL` | 需要**去重 + 排序**用 `UNION`；否则用 **`UNION ALL`** | 无脑用 `UNION` | `UNION` 去重且排序，效率低；`UNION ALL` 只是合并 |
| 分页语法 | `LIMIT (page_num - 1) * page_size, page_size`（**先偏移、后条数**） | 写成 `LIMIT page_size OFFSET ...` | Hive 支持 `LIMIT offset, rows` |
| 浮点聚合比较 | 比较平均工资时要用 **`ROUND()`** | 直接比较 `AVG(sal)` 是否相等 | 浮点数存在**精度问题** |

### 9.4 高级特性类

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| 分区分桶的物理形态 | **分区 = 目录，分桶 = 文件** | 混为一谈 | 分区按字段值分目录（`dt=2026-09-10`），分桶按 `hash % n` 分文件 |
| 分桶字段的选择 | 选**高基数、分布均匀、与分析目标弱相关**的字段（如用户 ID） | 用**性别**等低基数字段作分桶字段 | 低基数字段分桶抽样没有代表性 |
| 分桶抽样的 `y` | `y` **必须是总桶数的倍数或因子** | 随便给一个数 | 例：共 64 桶，`y=32` 抽 2 个桶，`y=128` 抽半个桶 |
| Bucket 与 ReduceTask | **Bucket 决定数据分成几份存，ReduceTask 决定计算时多少工人干活** | 认为两者是同一件事 | 分桶写入时通常希望 Reduce 并行度覆盖 Bucket 数 |
| 视图能不能提速 | 视图**只简化操作，不会提高查询性能** | 认为视图能加速 | 视图不缓冲记录，查询时仍按定义改写 SQL 访问实表 |
| 物化视图 | **会真正创建表**，需要**刷新**，可**查询重写**加速 | 认为物化视图也是虚拟表 | 物化视图保存的是 SQL + **查询结果** |
| 事务表的三个硬性要求 | **ORC 格式 + 分桶 + `transactional=true`** | 用 TextFile 建事务表 | 外部表**不能**成为 ACID 表 |
| 事务的提交方式 | **所有操作自动提交**，不支持 BEGIN/COMMIT/ROLLBACK | 手写 COMMIT | Hive 事务与传统关系型数据库的事务级别不同 |
| 压实后的文件 | Minor/Major 压实后**原文件不会立刻删除** | 认为压实后文件立刻清理 | 删除动作在 **Cleaner 线程**中执行，所以可能同时存在不同事务 ID 的文件 |
| 索引的现状 | **Hive 3.0.0 已移除索引功能** | 认为 Hive 还能建索引提升查询 | 索引无法自动刷新、使用繁杂、性能一般 |
| 窗口函数 `LAST_VALUE` | 默认只到**当前行**，要取全组最后一个必须写 `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` | 直接 `LAST_VALUE(x) OVER(PARTITION BY ... ORDER BY ...)` | 默认窗口范围是 `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` |
| `ROWS` 与 `RANGE` | **`ROWS` 按行数、`RANGE` 按值域** | 认为两者等价 | 相同排序值的行在 `RANGE` 下会**一起被算进来** |
| UDF/UDAF/UDTF | 一进一出 / 多进一出 / **一进多出** | UDAF 和 UDTF 搞反 | 记「**F = function 一进一出、AF = aggregation 聚合、TF = table-generating 炸裂**」 |
| 自定义函数失败 | 客户端有缓存，**可以重启客户端** | 反复重写代码 | 缓存导致注册/加载不生效 |

### 9.5 优化类

| 易错点                             | 正确                                                                                        | 错误                            | 原因分析                                                                        |
| ------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------- |
| Map Join 的限制                    | **小表必须能完整装入内存**；**不支持 `FULL OUTER JOIN`**                                                 | 认为任何 JOIN 都能走 Map Join        | FULL JOIN 无法确定哪张表当「内存小表」                                                    |
| Bucket Map Join 的桶数             | **相同或成整数倍**                                                                               | 认为必须完全相同                      | **SMB Join 才要求桶数完全相同**，且要求桶内按 Join Key 排序                                   |
| 谓词下推的例外                         | 表达式中含**不确定函数**（如 `RAND()`）时**整个表达式不会被下推**                                                 | 认为所有过滤条件都会下推                  | 不确定函数在编译时无法得知                                                               |
| 左外连接的条件位置                       | LEFT JOIN 时**右表的条件放 ON、左表条件放 WHERE** 性能更好                                                 | 条件位置随便放                       | 放错位置会破坏谓词下推                                                                 |
| `hive.groupby.skewindata` 的适用范围 | 只对**能减少数据量**的聚合有效                                                                         | 对 `COLLECT_LIST` 也开           | `COLLECT_LIST` **要求全量数据**，两阶段反而增加 IO 拖慢性能                                   |
| 向量化的前提                          | 数据必须是**列式格式**（ORC/Parquet/Arrow），且类型在支持列表内                                                | 用 TextFile 也期待向量化加速           | 只支持 TINYINT ~ STRING 等 11 种类型；`EXPLAIN` 里 `Execution mode: vectorized` 才算生效 |
| 数据倾斜的加盐方向                       | **先加随机前缀打散 → 局部聚合 → 再去前缀全局聚合**（两阶段）                                                       | 只打散不聚合                        | 只打散会导致结果不完整，必须有第二个阶段去盐汇总                                                    |
| 压缩引发的数据倾斜                       | 用 **BZip2 / LZO / Zip** 等**可分割**压缩                                                        | 用 **GZIP** 压大文件               | GZIP 不支持切分，整个文件只会被**一个 Map** 读取，成为瓶颈                                        |
| 小文件合并默认值                        | `hive.merge.mapfiles=true`（Map-Only 结束合并）；**`hive.merge.mapredfiles=false`**（MR 结束合并需手动开） | 认为两者都默认开启                     | 记住后者默认**关闭**                                                                |
| Fetch 模式设为 none                 | 每次执行 HQL **都会执行 MapReduce 程序**                                                            | 认为不影响                         | 默认是 `more`，简单查询直接读存储返回                                                      |
| 推测执行的开销                         | **资源换时间**；集群资源紧张时开启反而**拉长作业**                                                             | 无脑开启                          | 备份任务会抢占资源，影响 ReduceTask 启动                                                  |
| 严格模式的三禁                         | 禁**无分区字段的全表扫**、禁**无 LIMIT 的 ORDER BY**、禁**笛卡尔积**                                          | 只记得 `hive.mapred.mode=strict` | 三条都要能说出原因                                                                   |
| 优化手段的选择顺序                       | **先减少数据量（裁剪）→ 再减少 Shuffle（Join）→ 最后调参数**                                                  | 一上来就调 YARN 参数                 | 参数调优是收益最小、成本最高的一环                                                           |

---

## 10. 知识点辨析 ★★

> Hive vs 关系型数据库的 9 维度对照见 **§1.2**，此处不再重复。

### 10.1 内部表 vs 外部表

| 维度 | 内部表（Managed Table） | 外部表（External Table） |
|------|------------------------|-------------------------|
| 定义 | Hive **全权管理**（逻辑 + 语法 + 物理） | 只在**逻辑和语法意义上**管理，表只**指向一个外部目录** |
| 数据生命周期 | 数据真实存在于表所在目录内 | 数据的创建和删除**完全由自己控制，Hive 不管理** |
| drop 效果 | **元数据 + HDFS 数据一起删** | **只删元数据（引用与定义），数据保留** |
| 建表关键字 | `CREATE TABLE` | `CREATE EXTERNAL TABLE ... LOCATION` |
| 适用场景 | **个人**独享的中间结果、临时分析表 | **公共**数据、多组件共享的原始数据（防止误删） |
| 生产建议 | 中间表可选 | **生产上多建外部表** |

### 10.2 分区 vs 分桶

| 维度 | 分区 partition | 分桶 bucket |
|------|---------------|------------|
| 物理形态 | **目录**（`/table/dt=2026-09-10/`） | **文件** |
| 切分依据 | **按字段值**直接分目录 | `hash(字段) % 桶数` |
| 语法 | `PARTITIONED BY (dt string)` | `CLUSTERED BY (id) INTO 4 BUCKETS` |
| 主要作用 | **裁剪扫描范围**（`where dt=`）、减少冗余 | **数据均匀、JOIN 提效、方便抽样** |
| 典型字段 | 日期 `dt`、部门 | 用户 `id`、编号等**高基数字段** |
| 桶/目录数要求 | 数量不固定 | 桶数尽量**多含因数**；分桶写入时 Reduce 并行度最好覆盖桶数 |
| 使用前提 | 查询要带分区字段 | 查询要带分桶字段 + 用于同列 JOIN 才生效 |

### 10.3 静态分区 vs 动态分区

| 维度 | 静态分区 | 动态分区 |
|------|---------|---------|
| 分区值来源 | **手动写死字面值**（编译期由用户传递决定） | 由**查询结果字段**自动确定（**只有 SQL 执行时才能决定**） |
| 语句 | `INSERT ... PARTITION (dt='2026-09-10')` | `INSERT ... PARTITION (dt)`，分区字段放 select **最后** |
| 载入数据的行为 | 数据文件**会转移走** | **执行 MapReduce 任务，数据文件不会转移走** |
| 灵活性 | 低 | 高，**分区多时唯一可行** |
| 配置 | 无 | 需开 `hive.exec.dynamic.partition=true` + `mode=nonstrict` |
| 建表语句 | **两者完全一样** | 同左 |

### 10.4 ORDER BY / SORT BY / DISTRIBUTE BY / CLUSTER BY

| 维度 | `ORDER BY` | `SORT BY` | `DISTRIBUTE BY` | `CLUSTER BY` |
|------|-----------|-----------|-----------------|--------------|
| 中文名 | 全局排序 | 内部排序 / 局部排序 | 分区排序 | 组合排序 |
| 是否排序 | 是（全局） | 是（**每个 Reduce 内**） | **否**，只决定去哪个 Reducer | 是（**升序**） |
| Reduce 数 | **1** | 多个 | 多个 | 多个 |
| 底层类比 | 全局 sort | 局部 sort | MR 的 **PARTITION（自定义分区）** | `DISTRIBUTE BY` + `SORT BY` 同字段 |
| 能否指定 ASC/DESC | 能 | 能 | — | **不能**（只能升序） |
| 典型场景 | 需要全局有序、数据量小 | 大数据集局部有序 | 控制某行去哪个 Reducer（为后续聚集） | 分组且组内有序 |

### 10.5 视图 vs 物化视图

| 维度       | 视图 VIEW       | 物化视图 MATERIALIZED VIEW    |
| -------- | ------------- | ------------------------- |
| 本质       | **虚拟表**，只保存定义 | **实体表**，保存 SQL **+ 查询结果** |
| 是否占存储    | 很少            | 需要                        |
| 查询时是否重算  | 通常需要          | 直接用已物化结果                  |
| 查询性能     | **没有额外提升**    | **通常更快**                  |
| 数据实时性    | 更实时           | 可能有刷新延迟                   |
| 是否需刷新    | 否             | **是**（增量 / 定时 / 全量）       |
| 能否查询重写加速 | 不能            | **能**                     |
| 场景       | 简化复杂查询、权限隔离   | 高频重复的聚合查询提速               |

### 10.6 Common Join vs Map Join vs Bucket Map Join vs SMB Join

| 维度 | Common Join | Map Join | Bucket Map Join | SMB Join |
|------|-------------|----------|----------------|----------|
| 是否 Shuffle | **是** | **否** | **否** | **否** |
| 是否有 Reduce | 有 | 无聚合则可跳过 | 无聚合则可跳过 | 无聚合则可跳过 |
| 小表放哪 | 不适用 | **内存**（整张小表） | **内存**（小表的**桶**） | **磁盘**（流式比较，几乎不占内存） |
| 分桶要求 | 无 | 无 | 两表按 Join Key 分桶，**桶数相同或成倍数** | 两表按 Join Key 分桶**且排序**，**桶数必须完全相同** |
| 关联方式 | Reduce 端按 Tag 分组后笛卡尔积 | **内存哈希表**查找 | **桶级哈希表**查找 | **双游标归并排序** |
| 支持 FULL JOIN | 是 | **否** | 否 | 否 |
| 主要风险 | **数据倾斜 → 单 Reducer OOM** | 小表装不进内存 | 单桶装不进内存 | 建表维护成本高 |

### 10.7 ROW_NUMBER vs RANK vs DENSE_RANK

| 维度 | `ROW_NUMBER()` | `RANK()` | `DENSE_RANK()` |
|------|----------------|----------|----------------|
| 序号是否重复 | **不重复** | 可重复（**同值同序号**） | 可重复（**同值同序号**） |
| 序号是否连续 | 连续 1,2,3,4,5 | **间断** | **不间断** |
| 排序值 1,1,1,2 时 | 1,2,3,4 | 1,1,1,4 | 1,1,1,2 |
| 适用 | **取每组的第 N 条**（不重复） | 排名、允许并列占位 | 排名、并列不占位 |

### 10.8 PERCENT_RANK vs CUME_DIST

| 维度 | `PERCENT_RANK()` | `CUME_DIST()` |
|------|------------------|---------------|
| 统计口径 | **小于**当前行的值 | **小于等于**当前行的值 |
| 计算公式 | `(rank - 1) / (total_rows - 1)` | `rank / total_rows` |
| 取值 | 0.0 ~ 1.0 | 0.0 ~ 1.0 |
| 记忆 | 减 1 除 n 减 1 | rank 直接除 n |

### 10.9 ROWS vs RANGE（窗口范围）

| 维度 | `ROWS` | `RANGE` |
|------|--------|---------|
| 依据 | ORDER BY 排序后的**行序列顺序** | ORDER BY 排序后的**值的整数区间** |
| 相同排序值的行 | **不一起算**（严格按行数） | **全部一起算进来** |
| 例（当前行 id = 5，`BETWEEN 2 PRECEDING AND CURRENT ROW`） | id = 1、2、5 **三行** | `5-2 <= id <= 5`，即 **id = 5 一行** |
| 适用 | 按「前 N 行」做滑动窗口（如近 N 天） | 按「值的范围」做区间聚合 |

### 10.10 COLLECT_LIST vs COLLECT_SET

| 维度 | `COLLECT_LIST()` | `COLLECT_SET()` |
|------|------------------|-----------------|
| 是否去重 | **不去重，元素可重复** | **去重** |
| 顺序 | 保存收集顺序 | 不保证顺序 |
| 内存 | 可能很大（重复值都留） | 相对小 |
| 典型用途 | 保留全部明细（如全部标签） | 统计去重后的集合 |

### 10.11 CONCAT vs CONCAT_WS

| 维度 | `CONCAT(a, b, ...)` | `CONCAT_WS(sep, a, b, ...)` |
|------|---------------------|------------------------------|
| 分隔符 | 需要**手动把分隔符当参数传入** | **第一个参数就是分隔符** |
| 支持类型 | 可**直接把 INT 拼成 STRING** | **只支持 STRING 或 ARRAY**，拼 INT 直接报错 |
| 遇到 NULL | **只要有一个参数为 NULL，结果就是 NULL** | **忽略 NULL** |
| 示例 | `CONCAT(1, ',', 2)` → `1,2`；`CONCAT(1, null, 2)` → `null` | `CONCAT_WS(',', '1', null, '2')` → `1,2` |

### 10.12 UNION vs UNION ALL

| 维度 | `UNION` | `UNION ALL` |
|------|---------|-------------|
| 去重 | **去重** | **不去重** |
| 排序 | **默认排序** | **不排序** |
| 效率 | **低** | **高** |
| 使用建议 | 需要去重、且不介意排序时 | **确认无重复且不需排序时优先用** |

### 10.13 行式存储 vs 列式存储

| 维度 | 行式（TextFile、SequenceFile） | 列式（ORC、Parquet、RCFile） |
|------|-------------------------------|------------------------------|
| 存储方式 | 按**行**连续存储 | 按**列**连续存储（同一列同类型） |
| 读整行 | **快** | 慢（要拼接列） |
| 读部分列 | **慢**（整行读出再丢弃，读取被严重放大） | **快（只读所需列）** |
| 压缩比 | **低**（一行内列类型不一致） | **高**（可达十倍甚至更高） |
| INSERT/UPDATE | **方便** | 麻烦或不方便 |
| 典型场景 | **OLTP**、写多、事务 | **OLAP**、分析查询（Hive 数仓主力） |

### 10.14 ORC vs Parquet

| 维度 | ORC | Parquet |
|------|-----|---------|
| 压缩比 | **更高** | 较低 |
| Schema 复杂度 | 简单 | **更复杂，占用空间更高** |
| 读取效率 | **更高** | 较低 |
| 嵌套结构 | 一般 | **更好**（适合嵌套数据） |
| 与 Hive 关系 | **Hive 对 ORC 支持更好，关联紧密** | Hive 支持较弱 |
| ACID / Update | **支持** | 不支持 |
| 与 Spark 关系 | Spark 支持较差 | **Spark 对 Parquet 支持较好** |
| Schema 扩展 | **不支持**（加列需重写文件） | **支持有限的 Schema 扩展**（末尾加列） |
| 列名要求 | — | **必须小写**，否则 Hive 读不到该列 |
| 选择建议 | 纯 Hive 数仓 + 需要事务 | **需要兼容更多查询引擎时选 Parquet** |

### 10.15 UDF vs UDAF vs UDTF

| 维度 | UDF | UDAF | UDTF |
|------|-----|------|------|
| 全称 | User Defined Function | User Defined **Aggregation** Function | User Defined **Table-Generating** Function |
| 数据流向 | **一进一出** | **多进一出** | **一进多出** |
| 定位 | 普通函数 | 聚合函数 | 表生成函数 |
| 内置例子 | `UPPER`、`SUBSTR` | `SUM`、`AVG`、`COUNT` | `EXPLODE` |
| 实现方式 | 继承 `GenericUDF`（重写 `initialize` / `evaluate` / `getDisplayString`），旧的 `UDF` 类已过时 | 需实现聚合逻辑 | 需实现炸裂逻辑 |

### 10.16 RBO vs CBO

| 维度 | RBO（Rule-Based Optimization） | CBO（Cost-Based Optimization） |
|------|-------------------------------|-------------------------------|
| 依据 | **预先定义好的规则**（经验式、启发式） | **统计信息 + 代价估算** |
| 典型规则 | 谓词下推、列裁剪、常量折叠 | JOIN 顺序、JOIN 策略、并行度 |
| 优化对象 | **逻辑执行计划** | **物理执行计划** |
| 是否依赖统计信息 | 不依赖 | **依赖**（`TBL_COL_STATS` / `PART_COL_STATS`，用 `ANALYZE` 更新） |
| 开关与默认 | 自动生效 | `hive.cbo.enable`，默认 **true** |
| 局限 | 复杂 SQL 时规则可能失效（如 `RAND()` 使谓词无法下推） | 统计信息不准时可能选错计划 |
| 记忆 | **老司机，套路全知道** | **算账的，比成本选最优** |

### 10.17 三种数据抽样方式

| 维度 | 数据块抽样 | 分桶抽样 | 随机抽样 |
|------|-----------|---------|---------|
| 语法 | `TABLESAMPLE(n PERCENT)` | `TABLESAMPLE(BUCKET x OUT OF y ON col)` | `DISTRIBUTE BY RAND() SORT BY RAND() LIMIT n` |
| 是否随机 | **不随机**（按文件顺序返回） | **随机** | **真正随机** |
| 速度 | 快（**走 MR**） | **最快（不走 MR）** | **慢** |
| 依赖 | 文件物理顺序 | **必须已分桶 + 分桶字段合理** | 无 |
| 坑 | 分区表从头抽取，可能只有前几个分区的数据 | 分桶字段低基数（如性别）时**没有代表性** | 性能最差 |

### 10.18 内部表 vs 外部表在「载入数据后 drop」的行为对比

| 场景 | 内部表 | 外部表（方案二：先建表再 LOAD） |
|------|--------|--------------------------------|
| `LOAD DATA` 后文件位置 | 移动到**表目录**（`/hive/warehouse/test.db/t_user/`） | 同样**移动**到**表目录**（`/hive/warehouse/test.db/t_user2/`） |
| 再 `DROP` | **目录 + 数据 + 元数据全部删除** | **只删元数据，`t_user2` 目录和 `user.txt` 数据不会被删除** |

---

> 📌 **本篇在整个阶段中的位置**：阶段一的「存储 → 调度 → 计算」链路在 [MapReduce 知识总结](/bigdata/mapreduce) 与 [YARN 知识总结](/bigdata/yarn) 已经收官；**Hive 是这条链路的第一个「SQL 描述计算」的入口** —— 它把 §2.5 的 7 步 Driver 流程、§8.2 的 5 种 JOIN 策略、§8.4 的倾斜处理，全部翻译成跑在 YARN 上的 MapReduce 作业。后续 Scala 与 Spark 的算子（`map` / `filter` / `reduceByKey`）正是把 [Scala 基础语法](/bigdata/scala-basic) 里的**函数**作为参数传进去，而 Hive 里的**窗口函数 / UDF** 也会在 Spark SQL 中以同样的语义出现。
>
> 🔗 与 [大数据阶段一面试真题](/bigdata/interview) §4 的 13 道 Hive 面试题一一对应：4.1 → §2.5.2；4.2 → §6.8；4.3 → §6.1 / §10.2；4.4 → §1.2；4.5 → §6.5 / §10.5；4.6 → §5.3 / §10.1；4.7 → §5.5；4.8 → §6.1.2 / §10.3；4.9 → §5.6.4 / §10.4；4.10 → §7.2 / §10.13；4.11 → §8.3；4.12 → §8.4；4.13 → §8.7。
