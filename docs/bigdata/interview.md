# 大数据阶段一面试真题

> 摘自《第一阶段面试题答案知识总结》大数据部分，共 47 题：ZooKeeper 6 题、Hadoop 8 题、Hive 13 题、Scala 2 题、Spark 18 题，附易错点与知识点辨析。
> 配套笔记：[大数据模块首页](/bigdata/) · [ZooKeeper 知识总结](/bigdata/zookeeper) · [HDFS 知识总结](/bigdata/hdfs) · [MapReduce 知识总结](/bigdata/mapreduce) · [YARN 知识总结](/bigdata/yarn) · [Hive 知识总结](/bigdata/hive) · [Spark Core](/bigdata/spark-core) · [Spark SQL](/bigdata/spark-sql) · [Spark 优化](/bigdata/spark-optimize)
> Linux / Shell 部分见[Linux & Shell 面试真题](/ops/linux-interview)（10 题）。

---

## 1. ZooKeeper 面试题答案（6 题）

### 1.1 ZooKeeper 集群中有哪些角色，分别有什么作用 ★★

| 角色           | 是否参与投票 | 作用                                                        |
| ------------ | ------ | --------------------------------------------------------- |
| **Leader**   | —      | 集群同一时刻唯一；**处理所有事务请求（写）**，发起并维护各节点数据一致性                    |
| **Follower** | 参与     | 处理非事务请求（读）；参与 Leader 选举投票和事务提案投票（过半机制）                    |
| **Observer** | 不参与    | 只提供**读服务**，不投票；用于**扩展读吞吐**而不影响写性能（如 Hive/HBase 元数据查询节点多时） |

> 集群规则：**过半存活即可用**（3 台挂 1 台可用，4 台也是挂 1 台可用 → 奇数台更划算）。

### 1.2 说说 ZooKeeper Znode 的特点 ★

- **树形命名空间**：节点既存数据又是路径（`/app1/p_1`），像文件系统。
- **数据存储的最小单元**，每个节点存储数据**默认上限 1MB**，不适合存大数据。
- 节点类型：

| 类型 | 创建 | 生命周期 |
|------|------|---------|
| 持久节点 `PERSISTENT` | `create /a data` | 客户端断开后仍存在 |
| 临时节点 `EPHEMERAL` | `create -e /a data` | **客户端会话断开自动删除**（分布式锁/选主基础） |
| 持久顺序节点 | `create -s` | 持久 + 自动追加递增序号（10 位） |
| 临时顺序节点 | `create -e -s` | 临时 + 递增序号（**分布式锁、选主排队**） |

- **版本机制**：每个 Znode 有 `version`（数据版本）、`cversion`（子节点版本）、`aversion`（ACL 版本），CAS 更新防止并发覆盖。
- 节点上有 **stat 状态信息**（czxid、mzxid、mtime 等事务 id）。

### 1.3 说说 ZooKeeper 的监听通知机制 ★★

**注册一次、触发一次（一次性）**：

1. 客户端在某个 Znode 上注册 **Watcher**（如 `get /a watch`）。
2. 该节点**数据变化 / 子节点变化**时，服务端向客户端发送通知事件。
3. 客户端回调 process 方法执行自己的逻辑。
4. **Watcher 触发后即失效**，想继续监听必须重新注册（循环 watch）。

| 特性    | 说明                                               |
| ----- | ------------------------------------------------ |
| 一次性   | 触发一次就移除，需重新注册                                    |
| 轻量    | 通知只带事件类型（如 NodeDataChanged），**不回传数据本身**，需自己再 get |
| 异步    | 通知异步发送，先注册再改数据才能收到                               |
| 客户端串行 | 同一客户端回调按顺序执行                                     |

> 典型应用：HA 中 ZKFC 监听 `/hadoop-ha/ns1/ActiveStandbyElectorLock` 抢主；Kafka 早期用 ZK 监听 broker 上下线。

### 1.4 说一下 CAP 原则以及如何选择 ★★

| 字母 | 含义 | 说明 |
|------|------|------|
| **C**（Consistency） | 一致性 | 所有节点同一时刻看到相同数据 |
| **A**（Availability） | 可用性 | 每个请求都能得到响应（不保证最新数据） |
| **P**（Partition tolerance） | 分区容错性 | 网络分区时系统仍能运行 |

- **P 在分布式系统中必须选择**（网络故障不可避免），所以实际是 **CP 还是 AP 二选一**。
- **ZooKeeper 是 CP**：过半机制保证一致，少数派分区不可用时**拒绝服务**（牺牲 A）。
- Eureka 是 AP：保可用返回旧数据。
- 如何选择：金融/协调场景要强一致选 CP；注册中心等优先不中断服务选 AP。

### 1.5 ZooKeeper 的选主过程 ★★

LOOKING 阶段，发生在**集群启动**或 **Leader 宕机**时（ZAB 协议的崩溃恢复）：

1. 每台服务器投自己一票：`(myid, zxid)`。
2. 票互换后**比较：先比 zxid（谁数据新），zxid 相同比 myid（谁编号大）**，把票改成更优者。
3. 若超过半数机器投同一台，该机成为 **Leader**，其余变 Follower。
4. **过半即选出**——3 台机器 2 票即可当选，不用全票。

> 关键记忆：**zxid > myid**（数据新优先），投票比的是"我看到的最新票"。

### 1.6 ZooKeeper 如何帮助其他组件选主

利用**临时节点的自动删除**特性实现"抢占式选主"：

- 组件启动时都去创建**同一个临时节点**（如 `/hadoop-ha/ns1/ActiveStandbyElectorLock`）。
- **谁创建成功谁是主**（ZK 保证全局唯一路径）；失败的成为备，并 **watch 该节点**。
- 主宕机 → 会话结束 → 临时节点自动删除 → 触发监听 → 备节点抢占，完成**主备切换**。
- 典型应用：**HDFS NameNode HA 的 ZKFC、YARN RM HA、HBase Master HA**。

> 另一种变体：临时**顺序**节点，序号最小者为主（分布式锁同一原理，避免惊群）。

---

---

## 2. Hadoop 面试题答案（8 题）

### 2.1 HDFS 的读取流程 ★★★

1. 客户端向 **NameNode** 发起读请求（文件路径）。
2. NN 检查权限和文件存在性，返回目标文件的 **block 列表及所在 DataNode 地址**（按与客户端距离排序，**就近原则**）。
3. 客户端与最近的 DN 建立**并行流**读取数据块。
4. 读取时进行 **checksum 校验**，校验失败则向 NN 换下一个副本读取，且 NN 标记坏块。
5. 读完关闭流。整个过程 **读不经过 NameNode 传数据**（NN 只给地址）。

### 2.2 HDFS 的写入流程 ★★★

1. 客户端向 NN 发起写请求，NN 检查文件不存在、权限通过，**创建文件元数据**。
2. 客户端对第一个 block 切分（128MB），向 NN 请求上传，NN 返回可写入的 DN 列表（**机架感知策略：2 本同机架 + 1 本跨机架**）。
3. 建立**流水线（pipeline）**：客户端只传第一个 DN，DN1 复制给 DN2、DN2 给 DN3。
4. 数据以**数据包（packet）队列**形式写入，各 DN 逐级返回 **ack 应答队列**。
5. block 完成后 DN 向 NN 汇报，客户端继续下一个 block
6. 全部完成后Client 调用`close()`关闭流，通知 NameNode**提交文件**，NameNode 更新元数据。

> 注意：**写数据不经过 NameNode**；副本之间流水线传输减少客户端带宽压力。

### 2.3 阐述 MapReduce 的计算流程 ★★★

```
输入 split 切片 → Map(map(k,v)) → 分区(Partitioner) → 环形缓冲区(80%溢写)
  → 溢写时 + 排序(快排) → merge 归并成 map 输出文件
  → Reduce 端 fetch 拉取对应分区 → 归并排序(归并) → reduce(k, values列表) → 输出到 HDFS
```

| 阶段 | 关键点 |
|------|--------|
| split | 每片对应一个 MapTask，片大小 = block 大小 |
| Map | 逐行读，输出 kv |
| 溢写 spill | 环形缓冲区 100MB，写 80% 时**分区 + 快速排序**后落盘 |
| merge | 多个溢写文件归并为一个 map 输出（可选 Combiner） |
| shuffle | reduce 端 http 拉取各 map 输出中自己分区 |
| reduce | 归并排序后按 key 分组，调 reduce 方法 |
| output | 结果写 HDFS（不保证全局有序） |

### 2.4 阐述 YARN 集群的工作流程 ★★★
[YARN 知识总结](/bigdata/yarn)
1. Client 向 **RM** 提交应用，RM 返回唯一 **ApplicationID**；任务 jar / 切片信息上传 HDFS（staging 目录）。
2. RM 把任务交给某个 NM，在其上分配第一个 **Container** 并启动 **ApplicationMaster**。
3. AM 向 RM **注册**，然后为 map/reduce task 向 RM 申请 **多个 Container 资源**。
4. RM 按调度策略返回 Container 列表（哪些 NM 有空闲资源）。
5. AM 与对应 **NM 通信**，让其启动 Task（YarnChild）并运行。
6. Task 运行中向 AM 汇报进度；全部完成后 AM 向 RM 注销并释放资源。

### 2.5 为什么会产生 YARN，它解决了什么问题 ★★

MR1（Hadoop 1.x）的问题：

- **JobTracker 一身三职**：资源管理 + 任务调度 + 任务监控，压力大，单点故障。
- **资源管理耦合 MapReduce**：集群上只能跑 MR，无法运行 Spark / Flink 等其他计算框架。
- 老 MR 无法跑，JobTracker 还要管理，slot 粗粒度资源划分浪费。

YARN 的解决方式：**资源管理与计算框架解耦**——RM 只管资源分配，AM 由各框架自己实现，任何计算框架只要实现 AM 协议就能上 YARN 运行 → 一个集群多框架共享资源。

### 2.6 数据倾斜在 Mapper 端还是 Reducer 端发生，为什么 ★★

**在 Reducer 端发生**。

原因：分区规则 `hash(key) % reduceNum` 决定数据归属。如果**某些 key 的数据量特别大**（热点 key、null 值等），经过 Shuffle 后这些 key 全部落入**同一个 reduce task**，导致某个 reduce 处理时间远超其他——这就是倾斜。

> Mapper 端不倾斜：每个 maptask 只处理固定的 split，数据量均匀；倾斜发生在**按 key 聚合之后**。

### 2.7 Hadoop 常用的压缩算法有哪些，区别是什么 ★

| 算法         | 压缩比 | 速度  | 是否支持切分     | 特点         |
| ---------- | --- | --- | ---------- | ---------- |
| gzip       | 中   | 快   | ❌          | 通用，文件不大时省心 |
| **bzip2**  | 高   | 慢   | ✔          | 支持切分，超大文件用 |
| lzo        | 中   | 很快  | ❌（建索引后可切分） | 需要额外安装和建索引 |
| **snappy** | 低   | 极快  | ❌          | 追求速度而非空间   |

使用位置：**map 输出端压缩**（减少 shuffle 网络量，选快的：snappy/lzo）；**最终输出压缩**（省磁盘，按是否需要后续切分选）。

### 2.8 Hadoop MR 模型中哪些地方可以进行优化 ★

| 优化点 | 手段 |
|--------|------|
| 合并小文件 | 输入端用 CombineTextInputFormat 小文件合并 |
| 数据倾斜 | key 加盐 / 两阶段聚合 / combiner 预聚合 |
| Combiner | map 端本地聚合，减少 shuffle 数据量（sum/max 场景） |
| 压缩 | shuffle 与输出压缩 |
| 增加 reduce 数 | 缓解单 reduce 压力 |
| JVM 重用 | 一个 JVM 跑多个 task，减少启动开销 |
| 合理切片大小 | 调整 maxSplitSize |
| 硬件/参数 | 内存、CPU 核数、并行度 |
**小文件优化、数据倾斜、推测执行、执行流程优化**

---

## 3. Hive 面试题答案（13 题）

### 3.1 Hive SQL 的执行流程 ★★★

| 步骤  | 组件                          | 做什么                                            |
| --- | --------------------------- | ---------------------------------------------- |
| 1   | **Parser**                  | 将 HQL 语句解析成**抽象语法树（AST：Abstract Syntax Tree）** |
| 2   | **Semantic Analyzer**       | 将抽象语法树**编译成查询块**（Query Block）                  |
| 3   | **Logic Plan Generator**    | 将查询块转换成**逻辑查询计划**                              |
| 4   | **Logic Optimizer**         | 重写逻辑查询计划，优化逻辑执行计划（**RBO**：谓词下推、列裁剪、常量折叠）       |
| 5   | **Physical Plan Generator** | 将优化后的逻辑计划转化成**物理计划（MapReduce Jobs）**           |
| 6   | **Physical Optimizer**      | 选择**最佳的 Join 策略**，优化物理执行计划（**CBO**）            |
| 7   | **Execution**               | 根据优化后的物理执行计划**生成底层代码并执行**                      |

```
HQL → AST → 逻辑计划 → 优化 → 物理计划(MR) → YARN 执行
```

### 3.2 Hive 自定义函数的流程，有什么作用

三类：**UDF**（一进一出）、**UDAF**（多进一出，聚合）、**UDTF**（一进多出，炸裂）。

流程：

```java
// 1. UDF: 继承 UDF 类，重写 evaluate 方法
public class MyUpper extends UDF {
    public Text evaluate(Text str) { ... }
}
```

2. Maven 打包成 jar。
3. Hive 中注册：`ADD JAR /path/xx.jar;`
4. 建临时函数：`CREATE TEMPORARY FUNCTION my_upper AS 'com.xx.MyUpper';`
5. 使用：`SELECT my_upper(name) FROM t;`

作用：内置函数不满足需求时扩展，如字段脱敏、复杂格式解析、JSON 转多行。

### 3.3 说一说 Hive 的分区分桶 ★★

| 维度 | 分区 partition | 分桶 bucket |
|------|---------------|------------|
| 切分级别 | **目录**（`/table/dt=2026-09-10/`） | **文件**（哈希打散） |
| 语法 | `PARTITIONED BY (dt string)` | `CLUSTERED BY (id) INTO 4 BUCKETS` |
| 原理 | 按字段值直接分目录 | `hash(字段) % 桶数` |
| 作用 | 裁剪扫描范围（where dt=） | 数据均匀、join 提效、抽样 |
| 查询 | where 分区字段 | 分桶字段 join 时 mapjoin/SMB 优化 |

### 3.4 Hive 和传统数据库的区别 ★★
| 维度   | Hive                                             | 传统数据库（MySQL 等）                      |
| ---- | ------------------------------------------------ | ----------------------------------- |
| 查询语言 | HQL（专为 Hive 特性设计的类 SQL）                          | SQL                                 |
| 数据存储 | **HDFS**                                         | 块设备或本地文件系统                          |
| 数据更新 | **不支持修改和删除**（读多写少，加载时确定）                         | 支持修改和删除                             |
| 执行方式 | **MapReduce**                                    | 数据库自有的执行引擎                          |
| 执行延迟 | **高**（无索引需扫全表 + MR 本身延迟高）                        | 低（数据量小的前提下）                         |
| 可扩展性 | **高**（与 Hadoop 一致，Yahoo! 2009 年已有约 4000 节点）      | 有限（受 ACID 严格限制，Oracle 理论扩到 100 台左右） |
| 数据规模 | **大**（集群 + 并行计算）PB级分布式数据                         | 小                                   |
| 索引   | 0.8 版本加位图索引，**3.0.0 又移除**；靠分区 / 分桶 / 列存替代        | 支持多种索引                              |
| 事务   | 0.14 版本后支持（**必须 ORC + 分桶 + transactional=true**） | 原生支持                                |

### 3.5 Hive 的物化视图和视图有什么区别

| 维度 | 视图 VIEW | 物化视图 MATERIALIZED VIEW |
|------|-----------|--------------------------|
| 本质 | **虚拟表**，只存定义（SQL），查询时才执行 | **实体表**，真实存储计算结果 |
| 数据 | 不占存储 | 占存储空间 |
| 查询速度 | 与原 SQL 相同 | 快（直接查结果） |
| 更新 | 原表变即"变" | 需重建/刷新（REBUILD） |
| 场景 | 简化复杂查询、权限隔离 | 高频重复的聚合查询提速 |

### 3.6 Hive 内部表和外部表的区别 ★★

| 维度 | 内部表（管理表） | 外部表 EXTERNAL |
|------|----------------|-----------------|
| 数据生命周期 | Hive **全权管理** | 只管理元数据 |
| drop 效果 | **元数据 + HDFS 数据一起删** | **只删元数据，数据保留** |
| 建表 | `CREATE TABLE` | `CREATE EXTERNAL TABLE ... LOCATION` |
| 场景 | 中间结果、临时分析 | **共享数据**（多组件共用原始数据，防止误删） |

> 面试常问：生产上多建外部表，避免 drop 误删 HDFS 原始数据。

### 3.7 Hive 导出数据有几种方式

```sql
-- 1. insert 导出
INSERT OVERWRITE [LOCAL] DIRECTORY '/path' SELECT ...;
-- 2. hive -e 重定向
hive -e "select ..." > result.txt;
-- 3. export 语法（元数据+数据同时导出，用于迁移）
EXPORT TABLE t TO '/backup/t';
-- 4. HDFS 直接 get / -dfs -get
```

（其他：sqoop 导出到关系库；BI 工具 JDBC 直连。）

### 3.8 Hive 动态分区和静态分区的区别 ★★

| 维度 | 静态分区 | 动态分区 |
|------|---------|---------|
| 分区值来源 | 手动写死字面值 | 由**查询结果字段**自动确定 |
| 语句 | `INSERT ... PARTITION (dt='2026-09-10')` | `INSERT ... PARTITION (dt)`（select 末列） |
| 灵活性 | 低 | 高，分区多时唯一可行 |
| 配置 | 无 | 需开 `hive.exec.dynamic.partition.mode=nonstrict` |

> 动态分区字段必须放在 select 列表的**最后**。

### 3.9 sort by / order by / distribute by / cluster by 的区别 ★★

| 算子 | 含义 | reduce 数 |
|------|------|----------|
| `ORDER BY` | **全局排序**，所有数据进一个 reduce | 1（数据大易 OOM） |
| `SORT BY` | **分区内排序**，每个 reduce 内有序，不保证全局 | 多个 |
| `DISTRIBUTE BY` | 指定**分区字段**（类似 partitioner），不排序 | 多个 |
| `CLUSTER BY` | = `DISTRIBUTE BY col + SORT BY col`（同字段，只能**升序**） | 多个 |

```sql
SELECT * FROM t DISTRIBUTE BY dept SORT BY salary DESC;   -- 分区字段与排序字段不同
SELECT * FROM t CLUSTER BY dept;                          -- 等价于 distribute by dept sort by dept
```

### 3.10 行式文件和列式文件的区别 ★★

| 维度 | 行式（TextFile、SequenceFile） | 列式（ORC、Parquet） |
|------|------------------------------|---------------------|
| 存储方式 | 按行连续存储 | 按列连续存储 |
| 读整行 | 快 | 慢（要拼接列） |
| 读部分列 | 慢（整行读出再丢） | **快（只读所需列）** |
| 压缩比 | 低 | **高（同列类型一致，压缩率高）** |
| 场景 | 写多、事务 | **分析查询（Hive 数仓主力 ORC/Parquet）** |

### 3.11 说一说常见的 SQL 优化 ★★

1. **分区分桶**：分区裁剪减少扫描量，分桶 + 排序进行 Join 优化
2. **RBO 优化**：谓词下推、列裁剪、常量折叠
3. **CBO 优化**
4. **GROUP BY 优化**：先在 Map 端进行部分聚合
5. **ORDER BY 优化**：优先 SORT BY
6. **COUNT(DISTINCT) 优化**：先 GROUP BY 再 COUNT

### 3.12 产生数据倾斜的原因 ★★

按场景分组：

| 场景 | 原因 |
|------|------|
| group by 倾斜 | 某 key 重复行数特别多（热点用户、默认值 null） |
| join 倾斜 | **大 key 关联**：一个 key 对应几十万行；null 值关联 |
| count(distinct) | 全部相同值要汇到同一个 reduce |
| 业务数据本身 | 数据分布不均（20/80 法则）、刷单/爬虫数据 |
| 操作不当 | 小表 join 大表没走 mapjoin；随机数缺失 |

> 本质：**hash(key) 后 key 分布不均 → 某个 reduce task 数据量远超均值**。

### 3.13 说一说 Hive 你知道的优化（加分题）

- 存储：**ORC + snappy**；小文件输入/输出合并。
- 参数：mapjoin 自动转换、CBO（`hive.cbo.enabled`）、**向量化执行**（mr/tez）、并行执行、严格模式（禁止笛卡尔积与无分区全表扫）。
- 倾斜专项：skewindata 两阶段聚合、join 倾斜 key 单独拎出来单独处理再 union 回去。
- 架构：Tez/Spark 引擎替换 MR（DAG 复用中间结果）、物化视图预聚合、分区分桶设计。

---

---

## 4. Scala 面试题答案（2 题）

### 4.1 Scala 中，函数是一等公民具体体现在哪里 ★★

| 体现 | 示例 |
|------|------|
| 函数**是一个对象/值**，可赋给变量 | `val f = (x: Int) => x + 1` |
| 可作为**参数**传递（高阶函数） | `list.map(x => x * 2)` |
| 可作为**返回值** | `def add(x: Int) = (y: Int) => x + y`（柯里化基础） |
| 可存在**集合**里 | `val ops = List(f1, f2)` |
| **匿名函数**（lambda）直接内联 | `(a, b) => a + b` |

> 与 Java 对比：Java 里函数必须依附于类/对象；Scala 函数可独立存在、到处传。

### 4.2 说说 Scala 函数的至简原则

函数能省则省（以 `def f(s: String) = { return s + "!" }` 为例）：

1. `return` 可省 —— 最后一行就是返回值。
2. 返回值类型可省 —— 自动推断（递归函数除外）。
3. 代码只有一行时 `{}` 可省。
4. `=` 也可省 —— 但只适用于返回 Unit（不推荐，易混淆）。
5. **如果调用者只调用一次，无需定义函数名，直接内联匿名函数**。

```scala
def f(s: String) = s + "!"          // 完整简化版
val f: String => String = _ + "!"   // 极简 lambda，占位符
```

---

---

## 5. Spark 面试题答案（18 题）

### 5.1 说 10 个常用的 Spark 转换算子 ★★★

| 算子 | 作用 | 算子 | 作用 |
|------|------|------|------|
| `map` | 一进一出 | `reduceByKey` | 按 key 聚合（有预聚合） |
| `flatMap` | 一进多出（压平） | `groupByKey` | 按 key 分组 |
| `filter` | 过滤 | `sortByKey` | 按 key 排序 |
| `mapPartitions` | 以分区为单位 map | `join` | 关联 |
| `mapToPair` | 转 kv 对 | `distinct` | 去重 |
| `union` | 合并 | `intersection` | 交集 |
| `coalesce` | 缩减分区 | `repartition` | 任意调分区数（有 shuffle） |

> 转换算子**惰性**：不触发计算；action（collect/count/reduce/save）才触发 job。

### 5.2 说几个高效算子，并说明为什么高效 ★★

| 算子 | 为什么高效 |
|------|-----------|
| `reduceByKey` | **map 端预聚合**（等价 combiner），shuffle 前数据量大幅减少 |
| `mapPartitions` | 一个分区**只执行一次**函数，可复用数据库连接/重量级对象；map 是每条一次 |
| `foreachPartition` | 同上，写库场景一个分区建一次连接而非一条一连接 |
| `coalesce` | **不触发 shuffle** 地缩减分区（合并小分区） |
| `aggregateByKey` / `combineByKey` | 同 reduceByKey，可在 map 端聚合，结构更灵活 |

### 5.3 如何编码实现 distinct 算子的功能

思路：去重 = 把每条数据变 `(x, null)`，按 key 分组后每组取 1 条：

```scala
rdd.map((_, 1)).reduceByKey(_ + _).map(_._1)
// 或
rdd.map(x => (x, null)).groupByKey().map(t => t._1)
// 本质：分区 → 同 key 聚到一个组 → 取 key
```

### 5.4 spark-submit 提交应用的参数及作用 ★

```bash
spark-submit \
  --master yarn                    # master 地址（yarn/local/spark://host:7077）
  --deploy-mode cluster            # Driver 位置：cluster(AM)/client
  --class com.xx.WordCount         # 主类
  --num-executors 4                # executor 个数
  --executor-memory 4g             # 单个 executor 内存
  --executor-cores 2               # 单个 executor 核数
  --total-executor-cores 8         # standalone 下总核数
  --jars a.jar,b.jar               # 依赖包
  --conf spark.sql.shuffle.partitions=200   # 任意 KV 参数
  --queue default                  # YARN 队列
  app.jar 参数
```

### 5.5 Hadoop MR 的 Shuffle 和 Spark Shuffle 的区别 ★★

| 对比维度             | Hadoop MapReduce                                       | Spark                                                              |
| ---------------- | ------------------------------------------------------ | ------------------------------------------------------------------ |
| **数据结构**         | 基于**文件**的数据结构                                          | 基于 **RDD** 的数据结构                                                   |
| **Shuffle 核心思想** | Map 输出 → 排序 → 磁盘文件 → Reduce 拉取                         | Map 输出 → Shuffle → Reduce 端读取/聚合                                   |
| **Shuffle Sort** | **必须排序**                                               | **ReduceTask** 端一定不排序，在 **MapTask** 端，可以根据设置或算子决定排序或不排             |
| **Fetch 后数据存放**  | 数据主要以**磁盘文件**形式保存，并进行归并排序/合并                           | **内存 + 磁盘**的方式，拉取后首先进入 **Reduce 端内存结构**，内存不足时 Spill 到磁盘            |
| **Fetch 开始**     | **部分 MapTask 完成即可开始**                                  | MapTask **全部工作完成**才能进行拉取                                           |
| **Fetch 粒度**     | **粗粒度**，数据溢出再聚合                                        | **细粒度**， Reducer 对 Mapper 端的数据是边拉取边聚合                              |
| **Shuffle 优化**   | **方式单一**： Split 切片，Merge 合并，Map-Side 预聚合(Combiner)，压缩等 | 针对不同类型的操作，不同类型的参数，会使用不同类型的 Shuffle Write， 提供了**丰富的 Shuffle 可配置选择** |

### 5.6 Spark SQL 的执行流程 ★★
1. **SQL Parser 解析**
2. **Catalyst 优化器优化处理**
    （1）**解析**： SQL Parser 将 **SQL 通过词法、语法解析**（检查 SQL 语义是否有误）**生成未绑定的逻辑执行计划**（2）**编译**：Analyzer（分析器）使用 Analysis Rules，配合元数据（Catalog 信息或 Hive Metastore 信息，检查表是否存在、字段是否存在）将 Unresolved Logical Plan **编译成 Analyzed Logical Plan（编译后的逻辑计划）**
    （3）**优化**：Logical Optimizer（逻辑计划调优器）使用一些 Optimization Rules（调优规则：合并、列裁剪、谓词下推等）将 Analyzed Logical Plan **优化成 Optimized Logical Plan（优化后的逻辑计划）**
    （4）**物理执行计划**：Physical Planner（物理计划生成器）使用 Planning Strategies 将前面的 Optimized Logical Plan（还不能被 Spark 执行）**生成可执行的物理计划 Physical Plan**。这个过程是把 Logical Plan 转换成多个 Physical Plans，根据过去的性能统计数据，利用代价模型（Cost Model），选择最佳的物理执行计划。（5）**代码执行**：最后通过 Code Generation（代码生成器）把 SQL 查询**生成 Java 字节码**（代码生成阶段）。最终执行。
3. **Spark 执行**

> Catalyst 优化器是核心：谓词下推、列裁剪都在 Optimized 阶段完成。

### 5.7 讲讲 Spark 的通用运行流程 ★★★
1. 启动集群后，Worker 节点会向 Master 节点**心跳汇报资源**（CPU Core 和 Memory）情况
2. Client 提交 Application，根据不同的运行模式在不同的位置**创建 Driver 进程**
3. SparkContext 连接到 Master，**向 Master 注册应用并申请资源**（Executor 的 CPU Core 和 Memory）
4. **Master** 根据 SparkContext 的资源申请并根据 Worker 心跳周期内报告的信息决定在哪个 Worker 上**分配资源**，也就是Executor
5. **Worker 节点创建 Executor 进程，Executor 向 Driver 进行反向注册**
6. 资源满足后
    - 执行 main 函数（ 解析 Applicaiton 代码，创建 RDD，构建 DAG），执行到 action 算子，触发 job，DAGScheduler 划分 Stage
    - Stage 创建 TaskSet 提交给 TaskScheduler，分配 Task 给相应 Worker，提交给Executor 执行
7. 每个 Executor 持有一个线程池，Executor 启动多个线程（Task）来对 RDD 的 Partition 进行并行计算，并向SparkContext 报告
8. 所有 Task 完成后，SparkContext 向 Master 注销，释放资源

### 5.8 讲讲 Spark YARN Cluster 模式的运行流程 ★★
1. Client 向 YARN **RM** 提交应用，jar 上传 HDFS。
2. RM 在某个 NM 上启动 **ApplicationMaster，本模式中 AM 就是 Driver**。
3. Driver(AM) 初始化 SparkContext/DAG/TaskScheduler，向 RM 申请 Container 运行 **Executor**。
4. Executor 启动后反向注册到 Driver。
5. 后续与通用流程相同（触发 job → 划分 stage → 分发 task）。
6. 运行完成后向 RM 注销。
> 特点：Driver 在集群内，**Client 提交后即可退出**（断网不影响）→ **生产环境用 cluster**。

### 5.9 RDD、DataFrame、DataSet 的区别 ★★

| 对比项      | RDD       | DataFrame              | DataSet                 |
| -------- | --------- | ---------------------- | ----------------------- |
| 不可变性     | ✅         | ✅                      | ✅                       |
| 分区       | ✅         | ✅                      | ✅                       |
| Schema   | ❌ 无结构信息   | ✅ 有 Schema（列名、类型）      | ✅ 有 Schema              |
| 查询优化器    | ❌ 无，手动优化  | ✅ Catalyst 优化器         | ✅ Catalyst 优化器          |
| API 级别   | 底层 API，低级 | 高层 API，底层封装 RDD        | 高层 API，DataFrame 的强类型扩展 |
| 是否存储类型   | ✅ 强类型     | ❌ 弱类型（Row 类型，编译期不校验字段） | ✅ 强类型                   |
| 何时检测语法错误 | 编译时       | 编译时                    | 编译时                     |
| 何时检测分析错误 | 编译时       | **运行时**                | 编译时                     |

> Spark 2.x 中 DataFrame = `Dataset[Row]`。

### 5.10 Spark 的控制算子有哪些，有什么区别 ★★

`cache / persist` 和 `checkpoint`。

| 维度 | cache/persist | checkpoint |
|------|--------------|-----------|
| 存储 | **内存**（可指定级别 MEMORY_ONLY/MEMORY_AND_DISK...） | **磁盘**（HDFS，可靠） |
| 血缘 | **保留血缘**，数据丢了可重算 | **切断血缘**，以后用检查点恢复 |
| 触发 | 惰性，action 时才缓存 | 需要 **另起一个 job** 单独执行 |
| 场景 | 重算代价高的临时复用（中间结果） | 血缘过长/宽依赖太多，防止长重算链 |

### 5.11 YARN 的 Client 提交和 Cluster 提交的区别 ★★

| 维度 | Client | Cluster |
|------|--------|---------|
| Driver 位置 | **提交的客户端进程内** | 集群 **AM（NM 的 Container）** |
| 输出 | 结果/日志直接打到客户端控制台 | 要去 yarn logs 查看 |
| 网络依赖 | Driver 通信依赖客户端网络，**断网作业死** | 独立于客户端 |
| 场景 | **交互调试**（spark-shell 必须用） | **生产环境** |

### 5.12 Spark 为什么比 MapReduce 快 ★★★

1. **内存计算**：中间结果尽量放内存不落盘（MR 每阶段必须写 HDFS）。
2. **DAG 执行引擎**：只在高宽依赖处 shuffle，窄依赖算子 pipeline 串联；MR 固定 map→reduce 两阶段串行。
3. **容错机制高效**：血缘（lineage）重算 + checkpoint，恢复代价低于 MR 任务重跑。
4. **线程级 task**：Executor 内线程池运行 task，MR 是进程级（每 task 一个 JVM，启动开销大）。
5. **按需排序**：MR shuffle 强制排序，Spark 仅需要的算子才排序。
6. 延迟求值 + Catalyst 优化（Spark SQL）。

### 5.13 reduceByKey 与 groupByKey 的区别 ★★★

| 维度 | reduceByKey | groupByKey |
|------|-------------|------------|
| map 端预聚合 | **有**（类似 combiner，先本地聚合） | **无**，原始 kv 全部 shuffle |
| 网络传输量 | 小（每 key 每分区一个结果） | 大（所有 value 走网络） |
| OOM 风险 | 低 | 高（热点 key 全 value 堆到一个 reduce 端） |
| 结果 | 直接拿到聚合值 | 拿到 (key, Iterable[value])，需再 map 聚合 |
| 结论 | **能用 reduceByKey 就不用 groupByKey** | 需要完整 value 集合时才用 |

### 5.14 Spark 数据本地化级别与区别 ★

等待消耗资源换取数据不动，级别从好到差：

| 级别 | 含义 |
|------|------|
| **PROCESS_LOCAL** | 数据与 task 在**同一个 JVM**（最优） |
| **NODE_LOCAL** | 数据在同一**节点**（磁盘或同节点 executor） |
| **NO_PREF** | 数据无位置偏好（如外部存储） |
| **RACK_LOCAL** | 数据在**同机架**其他节点 |
| **ANY** | 跨机架（最差） |

> TaskScheduler 先等最高别级别（`spark.locality.wait` 默认 3s），超时降级，尽力"**移动计算而非移动数据**"。

### 5.15 Spark 单表 SQL 分组聚合查询数据倾斜如何解决 ★★

核心思路：**两阶段聚合（加盐打散）**：

1. 给每个 key 加随机前缀（0~n）：`(concat(rand_prefix, key), 1)` → 第一次 group by（打散到多个 reduce）。
2. 去掉前缀，按原始 key 再 group by 汇总。
3. 参数法：开启 `spark.sql.groupBy-skew` / Hive 的 skewindata（自动两阶段）。
4. 大幅提高**并行度**（reduce/shuffle 分区数），让大 key 也被切开。

### 5.16 Spark JOIN SQL 查询数据倾斜如何解决 ★★

| 情况 | 方案 |
|------|------|
| 大表 join **小表** | **广播 join（broadcast）**：小表广播到各 executor，map 端完成，无 shuffle |
| 大表 join **大表**，个别热点 key | 热点 key **加盐打散** + 大表随机前缀、另一张表对应**扩容 n 倍**（每行复制成 0~n 前缀各一份） |
| 倾斜 key 占比小 | 倾斜 key 过滤出来单独 join，其余正常 join 后 union |
| null/异常值 | 先过滤或给默认随机值打散 |
| 兜底 | AQE 自动倾斜处理（`spark.sql.adaptive.skewJoin`，Spark 3） |

### 5.17 查看 SQL 执行计划的关键字是什么，有什么用 ★

`EXPLAIN`（Spark SQL 中 `EXPLAIN [EXTENDED | FORMATTED]`）。

作用：

- 查看 SQL 是否走了**倾斜优化**（看到倾斜 key 的分发）。
- 确认 **join 策略**（BroadcastHashJoin 还是 SortMergeJoin）。
- 检查**分区裁剪、谓词下推、列裁剪**是否生效。
- 定位数据倾斜：某个 task 处理行数异常大的节点在哪一步产生。

### 5.18 说一说 Spark 你知道的优化（加分题）

- **资源**：executor 个数/核数/内存合理配比；`spark.default.parallelism` 与 `spark.sql.shuffle.partitions`（一般 2~3 倍总核数）。
- **算子**：reduceByKey 替代 groupByKey、mapPartitions/foreachPartition、coalesce 收缩分区、广播变量。
- **倾斜**：加盐 + 扩容、广播 join、AQE。
- **缓存**：reuse 复用（cache），避免重复计算。
- **序列化**：Kryo 替代 Java 序列化。
- **本地化等待**：调 `spark.locality.wait`。
- **内存**：`memoryFraction` 调整、堆外内存；小文件合并、大文件重分区。

---

---

## 6. 易错 / 薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| ZK 投票比较 | 先比 **zxid 再比 myid** | 只比 myid 大小 | zxid 新的节点数据更全，应优先；myid 是 zxid 相同时的 tie-breaker |
| ZK 存活规则 | **过半**存活可用（3 台挂 1 台 OK，4 台挂 2 台不可用） | 以为 4 台能挂 2 台 | 4/2=2 恰为半数，无 Leader 的票数不到过半（3>2） |
| HDFS 读写数据路径 | 读写均**不经过 NameNode**，NN 只管元数据 | 以为数据从 NN 中转 | NN 若转数据会成性能瓶颈 |
| 副本放置策略 | 2 副本同机架 + 1 副本跨机架 | 3 副本随机放 | 平衡网络传输与机架容灾 |
| 数据倾斜发生位置 | **Reducer 端**（分区后 key 不均） | Mapper 端 | Mapper 处理固定 split 天然均匀 |
| MR 中间结果 | shuffle 结果**必须落盘** | MR 也可以内存复用 | MR 无 DAG 引擎；Spark 宽依赖落盘但窄依赖管道内连续执行 |
| reduceByKey vs groupByKey | reduceByKey 有 **map 端 combine** | 两者只差 API 形式 | reduceByKey = groupByKey + 预聚合，shuffle 量差一个数量级 |
| cache vs checkpoint | checkpoint **切断血缘**且需单独 job | checkpoint 只是"高级缓存" | cache 数据可丢（靠血缘重算），checkpoint 持久可靠（写 HDFS） |
| Client vs Cluster | 生产用 **cluster**（断网不死） | 生产用 client 输出方便 | client 的 Driver 在客户端进程，网络断即作业挂 |
| Hive 内外部表 drop | 外部表 drop **不删数据** | drop 一定删数据 | 外部表 Hive 只管元数据 |
| cluster by 方向 | 只能**升序**，要降序须 distribute by + sort by desc | cluster by col desc | 语法不支持降序 |

---

## 7. 知识点辨析

### 7.1 YARN Client vs Cluster 提交模式

| 维度 | Client 模式 | Cluster 模式 |
|------|------------|-------------|
| Driver 位置 | 客户端进程 | 集群 AM（Container 中） |
| 客户端断网 | 作业中断 | 不影响 |
| 日志查看 | 控制台直接看 | yarn logs 聚合查看 |
| spark-shell | 只能用 client（交互需要本地输出） | 不可用 |
| 生产环境 | ❌ | ✔ |

### 7.2 DataFrame vs DataSet

| 维度 | DataFrame | DataSet |
|------|-----------|---------|
| 类型 | `Dataset[Row]`，弱类型 | 强类型 `Dataset[T]`（case class） |
| 字段错误发现 | 运行时 | 编译期 |
| API | col("name") 字符串引用 | obj.name 属性引用 |
| 建议场景 | Python / 快速分析 | Java/Scala 生产代码 |

### 7.3 分区 partition vs 分桶 bucket（Hive）

| 维度 | 分区 | 分桶 |
|------|------|------|
| 物理形态 | 目录 | 文件 |
| 切分依据 | 字段值本身 | hash(字段) % 桶数 |
| 主要作用 | 缩小扫描范围 | 均匀数据、分桶 join、抽样 |
| 典型字段 | 日期 dt | 用户 id、编号 |

### 7.4 内部表 vs 外部表（Hive）

| 维度 | 内部表 | 外部表 |
|------|--------|--------|
| drop 后 HDFS 数据 | 删除 | 保留 |
| LOCATION | 默认 warehouse 目录 | 通常自指定 |
| 适用 | 独享的中间/结果表 | 多组件共享的原始数据 |

### 7.5 reduceByKey vs groupByKey（Spark）

| 维度 | reduceByKey | groupByKey |
|------|-------------|------------|
| 预聚合 | 有（combiner） | 无 |
| shuffle 量 | 小 | 大 |
| OOM 风险 | 低 | 高 |
| 输出 | (key, 聚合值) | (key, Iterable) |
| 原则 | 优先使用 | 必须要完整序列时才用 |

### 7.6 cache/persist vs checkpoint

| 维度 | cache/persist | checkpoint |
|------|--------------|-----------|
| 存储 | 内存（可选级别） | 磁盘/HDFS |
| 血缘 | 保留 | 切断 |
| 惰性 | 是（action 触发） | 单独 job 执行 |
| 用途 | 短期复用 | 长链容错 |
