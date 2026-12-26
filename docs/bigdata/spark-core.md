# Spark Core 知识总结 - 2026-09-26

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段一面试真题](/bigdata/interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [Scala 基础语法](/bigdata/scala-basic) | 前置：Scala 函数、闭包、集合是 Spark 算子的语言基础 |
| [Scala 高阶函数](/bigdata/scala-higher-order) | 前置：Spark 算子大量使用高阶函数、匿名函数和闭包 |
| [Scala 集合与泛型](/bigdata/scala-collection) | 前置：不可变集合与迭代器思想对应 RDD 的转换模型 |
| [HDFS 知识总结](/bigdata/hdfs) | 前置：HDFS 提供 Spark 的分布式输入与结果存储 |
| [YARN 知识总结](/bigdata/yarn) | 前置：Spark on YARN 依赖 YARN 分配 Driver、Executor 与 Container |
| [MapReduce 知识总结](/bigdata/mapreduce) | 对比：MR 的 Map、Reduce、Shuffle 是理解 Spark Shuffle 的参照 |
| [Spark SQL](/bigdata/spark-sql) | 后续：Spark SQL 在 RDD 之上提供 DataFrame、Dataset 与 Catalyst 优化 |
| [Spark 优化](/bigdata/spark-optimize) | 后续：掌握 Core 后再看 Join、Shuffle、内存与代码调优 |

> 来源：`SparkCore.md`（用户提供的大纲）§1-§5。
> 阶段定位：Spark Core 提供 Spark 最底层的分布式计算抽象。RDD 负责描述计算，DAG 负责组织依赖，Stage/Task 负责并行执行，Shuffle 负责跨分区重新组织数据。

---

## 1. Spark 概述与速度优势

> 来源：`SparkCore.md` §1。

Spark 是基于内存的并行分布式计算框架。它把计算过程抽象为对 RDD 的创建、转换和行动操作，并通过 DAG 调度把多个转换合并为更少的执行阶段。

### 1.1 Spark 为什么比 MapReduce 快

| 原因 | Spark | MapReduce | 影响 |
|------|-------|-----------|------|
| 计算模型 | 基于内存的 DAG 计算 | 以多轮磁盘落盘为典型特征 | 迭代计算、交互分析显著更快 |
| 资源申请 | 粗粒度申请，Application 启动前申请资源，任务结束后统一释放 | 每个 Task 执行完毕后释放资源 | Spark Task 启动快，但资源占用时间更长 |
| 执行计划 | DAG 可合并窄依赖，减少不必要阶段 | Map、Reduce 阶段边界相对固定 | 减少中间落盘和调度开销 |
| 惰性执行 | Transformation 只是记录计算逻辑，Action 才触发 Job | 作业阶段通常更早、更明确 | 可以整体优化执行计划 |
| Shuffle 排序 | 只有需要排序的算子才排序，ByPass 可跳过排序 | Shuffle 全过程围绕排序组织 | Spark 在非排序场景更轻量 |

### 1.2 粗粒度与细粒度资源申请

| 维度 | 粗粒度申请（Spark） | 细粒度申请（MapReduce） |
|------|---------------------|--------------------------|
| 申请时机 | Application 执行前申请 | Task 执行前按需申请 |
| 释放时机 | 所有 Task 完成后统一释放 | 单个 Task 完成即可释放 |
| 资源利用率 | 可能闲置，利用率相对低 | 资源可被更充分利用 |
| Task 启动速度 | 快 | 相对慢 |
| 适合场景 | 迭代计算、低延迟分析 | 大规模批处理、资源紧张场景 |

> 粗粒度并非绝对优劣。它用更高的资源占用换取更低的启动与调度延迟，生产环境需要结合队列资源、作业时长和并发量权衡。

### 1.3 运行架构中的角色

| 层次 | 角色 | 核心职责 |
|------|------|----------|
| 集群资源层 | Cluster Master | 管理 Worker，负责资源调度与分配 |
| 集群资源层 | Cluster Worker | 提供 CPU、内存等资源，启动 Executor |
| 应用作业层 | Driver | 管理 Application，创建 SparkContext，调度 Job、Stage、Task |
| 应用作业层 | Executor | 运行 Task，缓存数据，向 Driver 汇报结果与状态 |
| 资源管理 | YARN / Standalone / K8s 等 | 提供 Driver 与 Executor 所需的运行资源 |

---

## 2. 运行模式与提交流程 ★

> 来源：`SparkCore.md` §2。

### 2.1 运行模式

| 模式 | Driver 运行位置 | 资源来源 | 典型用途 |
|------|-----------------|----------|----------|
| Local | 本地 JVM | 本地线程模拟 Worker | 开发、调试、单元测试 |
| Standalone Client | 提交任务的节点 | Spark 自带 Master/Worker | 小规模独立集群、测试 |
| Standalone Cluster | 某个 Worker 节点 | Spark 自带 Master/Worker | 独立 Spark 集群的生产任务 |
| YARN Client | 提交任务的客户端 | YARN | 交互调试，Client 不能退出 |
| YARN Cluster | YARN ApplicationMaster | YARN | 生产环境批处理 |
| Kubernetes | Pod | K8s | 容器化、云原生部署 |

`--master` 决定提交到哪种资源管理框架，`--deploy-mode` 决定 Driver 运行在 Client 还是 Cluster。

### 2.2 Client 与 Cluster 的关键差异

| 维度 | YARN Client | YARN Cluster |
|------|-------------|--------------|
| Driver 位置 | 提交任务的客户端机器 | YARN 集群中的 ApplicationMaster |
| Client 作用 | 提交任务并运行 Driver | 主要只负责提交任务 |
| ApplicationMaster | 不承载 Driver 调度 | AM 中运行 Driver |
| Client 退出 | Driver 可能退出，任务受影响 | 通常不影响任务运行 |
| 日志查看 | 本地控制台较方便 | 需通过 YARN 或 Spark History Server |
| 适合场景 | 开发、调试、交互式 | 生产环境 |

### 2.3 通用运行流程

```mermaid
sequenceDiagram
    participant C as Client
    participant M as Cluster Master
    participant W as Worker
    participant D as Driver
    participant E as Executor

    C->>M: 提交 Application 并请求资源
    M->>W: 分配资源
    W->>E: 启动 Executor
    E->>D: 反向注册
    D->>D: 构建 DAG，Action 触发 Job
    D->>D: DAGScheduler 划分 Stage
    D->>E: TaskScheduler 分发 Task
    E->>D: 汇报 Task 状态与结果
    D->>M: 注销并释放资源
```

1. Worker 向 Master 心跳汇报 CPU 与内存。
2. Client 提交 Application，并按运行模式创建 Driver。
3. SparkContext 向 Master 注册应用并申请 Executor 资源。
4. Master 根据 Worker 的资源与申请情况分配资源。
5. Worker 启动 Executor，Executor 向 Driver 反向注册。
6. Driver 执行 `main`，完成 RDD 创建和 DAG 构建。
7. Action 触发 Job，DAGScheduler 划分 Stage，TaskScheduler 下发 Task。
8. Executor 用线程池并行执行 Task，并向 Driver 汇报。
9. 所有 Task 完成后注销应用，释放资源。

### 2.4 常用提交参数

| 参数 | 含义 | 默认值或经验 |
|------|------|--------------|
| `--master` | 资源管理模式 | 默认 `local`，生产常用 `yarn` |
| `--deploy-mode` | Driver 部署方式 | 默认 `client`，生产常用 `cluster` |
| `--class` | 主类全限定名 | 必填，Jar 中唯一入口 |
| `--name` | Application 名称 | 用于 Web UI 与日志检索 |
| `--jars` | 额外依赖 Jar | Driver 与 Executor 都需要时使用 |
| `--files` | 分发文件列表 | 文件会放入 Executor 工作目录 |
| `--conf` | 任意 Spark 配置 | 优先级通常高于配置文件 |
| `--driver-memory` | Driver 内存 | 默认 1024M，按收集结果规模评估 |
| `--executor-memory` | 单个 Executor 内存 | 默认 1G，需考虑 JVM Overhead |
| `--executor-cores` | 单个 Executor 核数 | YARN 默认 1，常取 3 至 5 |
| `--num-executors` | Executor 数量 | 受队列资源与节点规格约束 |
| `--queue` | YARN 资源队列 | 默认 `default` |

```bash
bin/spark-submit \
  --master yarn \
  --deploy-mode cluster \
  --name WordCountApp \
  --num-executors 4 \
  --executor-memory 4G \
  --executor-cores 2 \
  --driver-memory 2G \
  --class com.example.WordCountApp \
  /path/to/spark-quick-demo.jar
```

> 提交参数是“申请上限”，不是实际一定占满的资源。YARN Cluster 模式需通过 YARN 日志或 Spark History Server 查看 Driver 日志。

---

## 3. RDD 核心模型 ★★

> 来源：`SparkCore.md` §3.1-§3.2。

### 3.1 RDD 是什么

RDD（Resilient Distributed Dataset，弹性分布式数据集）是 Spark 的核心数据抽象。它是不可变的、可分区的、可并行计算的逻辑数据集。

更准确地说，RDD 内部保存的是“数据来源 + 分区信息 + 计算函数 + 依赖关系”等元信息和计算规则，而不是一个始终承载所有真实数据的物理容器。

| 特征 | 含义 |
|------|------|
| 弹性 | 存储、容错、计算、分片具备恢复与调整能力 |
| 分布式 | 数据按分区分布到多个节点 |
| 不可变 | 不能原地修改，只能通过转换生成新 RDD |
| 可分区 | 一个分区对应一个 Task |
| 依赖关系 | 通过血缘关系支持失败分区的重算 |
| 惰性执行 | Transformation 不立即执行，Action 才触发计算 |

### 3.2 创建 RDD 的三种方式

```scala
val conf = new SparkConf()
  .setMaster("local[*]")
  .setAppName("CreateRDD")
val sc = new SparkContext(conf)

// 1. 集合创建
val rdd1: RDD[Int] = sc.makeRDD(List(1, 2, 3, 4, 5), 2)

// 2. 文件创建，textFile 按行读取
val rdd2: RDD[String] = sc.textFile("hdfs:///data/input.txt", 2)
val rdd3: RDD[(String, String)] = sc.wholeTextFiles("hdfs:///data/input")

// 3. 由已有 RDD 转换创建
val rdd4: RDD[Int] = rdd1.map(_ * 2)

rdd4.collect().foreach(println)
sc.stop()
```

`makeRDD` 与 `parallelize` 本质上都用于把本地集合并行化；`textFile` 按行读取；`wholeTextFiles` 以“文件路径 -> 整个文件内容”的 KV 形式读取。

### 3.3 RDD 的五大属性

| 属性 | 作用 | 关键理解 |
|------|------|----------|
| 分区列表 | 支持并行计算 | 一个 Partition 对应一个 Task |
| 分区计算函数 | 把数据与计算逻辑关联 | 算子被序列化后分发到分区执行 |
| 依赖列表 | 支持容错与血缘恢复 | 记录父 RDD 及依赖类型 |
| 分区器 | 决定 KV 数据如何分区 | Hash、Range、自定义 Partitioner |
| 优先位置 | 支持数据本地化 | 移动计算而不是移动数据 |

### 3.4 Partition 与分区器

Partition 是 Spark 计算任务的基本处理单位，决定了并行计算粒度。Partition 中的每条 Record 才是基本处理对象。

| 分区器 | 分区规则 | 适用场景 |
|--------|----------|----------|
| HashPartitioner | 按 Key 哈希值分区 | KV RDD 默认策略，通用聚合与 Join |
| RangePartitioner | 按 Key 范围分区 | 需要全局有序或范围均衡的场景 |
| 自定义 Partitioner | 按业务规则分区 | 特殊 Key 分布、倾斜治理试验 |

```scala
val rdd = sc.makeRDD(1 to 100, 4)

val kvRdd = rdd.map(x => (x % 3, x))
val hashPartitioned = kvRdd.partitionBy(new HashPartitioner(3))

class MyPartitioner extends Partitioner {
  override def numPartitions: Int = 3
  override def getPartition(key: Any): Int = key match {
    case 0 => 0
    case 1 => 1
    case _ => 2
  }
}
```

> `partitionBy` 若检测到分区器与上游相同，可能直接复用已有分区信息，不产生新的 RDD。

---

## 4. 算子体系 ★★★

> 来源：`SparkCore.md` §3.3。

### 4.1 算子分类

| 分类 | 是否立即执行 | 是否产生 Job | 典型作用 |
|------|--------------|--------------|----------|
| Transformation | 否，惰性 | 否 | 生成新的 RDD，描述计算 |
| Action | 是 | 是 | 返回结果、写外部存储或触发计算 |
| Control | 否，通常由 Action 触发 | 取决于实现 | 缓存、持久化、检查点 |

带 Shuffle 的算子会产生跨节点数据重排，开销显著；不带 Shuffle 的算子通常只在分区内计算。

### 4.2 单 Value 转换算子

| 算子 | 关键语义 | Shuffle | 注意事项 |
|------|----------|---------|----------|
| `map` | 一条记录映射为一条记录 | 否 | 一对一，最基础 |
| `mapPartitions` | 以分区迭代器为单位处理 | 否 | 性能高，但整分区数据易 OOM |
| `mapPartitionsWithIndex` | 在 `mapPartitions` 基础上拿到分区号 | 否 | 常用于分区级统计 |
| `flatMap` | 先映射再扁平化，一对多 | 否 | 文本拆分常用 |
| `glom` | 将分区数据转为数组 | 否 | 分区数据过大时易 OOM |
| `groupBy` | 按条件分组 | 是 | 可能造成数据倾斜 |
| `filter` | 按布尔条件筛选 | 否 | 分区数不变，可能形成空分区 |
| `sample` | 按比例或次数抽样 | 否 | 可用于定位倾斜 Key |
| `distinct` | 元素去重 | 是 | 底层通常借助 `reduceByKey` 实现 |
| `coalesce` | 合并或缩减分区 | 默认否 | 减分区可能不均衡；扩分区必须开 Shuffle |
| `repartition` | 重设分区数 | 是 | 底层为 `coalesce(num, shuffle = true)` |
| `sortBy` | 按指定规则全局排序 | 是 | 仍是惰性转换算子，不立即产生 Job |

```scala
val rdd = sc.makeRDD(List(1, 2, 3, 4, 5), 2)

val mapped = rdd.map(_ * 2)
val flat = sc.makeRDD(List("hello spark", "hello sql"))
  .flatMap(_.split("\\s+"))
val filtered = rdd.filter(_ % 2 == 0)
val repartitioned = rdd.repartition(4)
val sorted = rdd.sortBy(x => x, ascending = false)

sorted.collect().foreach(println)
```

> `sortBy` 会产生 Shuffle 和 Stage 边界，但它本身是 Transformation。真正的执行由 `collect`、`count`、`saveAsTextFile` 等 Action 触发。

### 4.3 双 Value 转换算子

| 算子 | 结果 | 是否去重 | 前提 |
|------|------|----------|------|
| `union` | 并集 | 否 | 元素类型相同 |
| `intersection` | 交集 | 是，语义上按集合处理 | 元素类型相同 |
| `subtract` | 差集 `rdd1 - rdd2` | 语义上去重 | 元素类型相同 |
| `cartesian` | 笛卡尔积 | 不去重 | 结果规模可能爆炸，谨慎使用 |
| `zip` | 按位置拉链 | 不适用 | 分区数和元素数都相同 |

### 4.4 Key-Value 转换算子

| 算子 | 作用 | 是否 Shuffle | 性能与适用提示 |
|------|------|--------------|----------------|
| `partitionBy` | 按分区器重分区 | 是，除非分区器相同 | 相同 Key 进入同一分区 |
| `sortByKey` | 按 Key 排序 | 是 | 惰性转换算子；Key 必须可排序 |
| `reduceByKey` | 相同 Key 的 Value 聚合 | 是 | 分区内预聚合，WordCount 首选 |
| `groupByKey` | 按 Key 分组 | 是 | 只分组不聚合，数据量大时风险高 |
| `foldByKey` | 带初始值的 Key 聚合 | 是 | 每个分区内每个 Key 都从初始值开始 |
| `aggregateByKey` | 分区内、分区间逻辑可不同 | 是 | 比 `reduceByKey` 更灵活 |
| `mapValues` | 只处理 Value，Key 不变 | 否 | 常用于聚合后计算平均值 |
| `combineByKey` | 最通用的聚合抽象 | 是 | 其他多种聚合算子底层最终会汇聚到它 |
| `join` | 按 Key 连接两个 RDD | 通常有 | 同 Key 多值会产生笛卡尔组合 |
| `cogroup` | 按 Key 先分组再合并 | 是 | 返回两组 Iterable，适合多流合并 |

```scala
val words = sc.makeRDD(
  List(("Hello", 1), ("Hadoop", 1), ("Hello", 1), ("Hive", 1)),
  2
)

val wordCount = words.reduceByKey(_ + _)
wordCount.collect().foreach(println)

val grouped = words.groupByKey()
val folded = words.foldByKey(0)(_ + _)
val aggregated = words.aggregateByKey(0)(_ + _, _ + _)
```

> `reduceByKey` 与 `groupByKey` 都会 Shuffle，但 `reduceByKey` 会在 Map 端预聚合，网络与磁盘数据量更小。只有确实需要拿到同 Key 的全部 Value 时才使用 `groupByKey`。

### 4.5 Action 行动算子

| 算子 | 返回或行为 | 风险 |
|------|------------|------|
| `reduce` | 聚合全部元素为一个结果 | 聚合函数需满足结合律与交换律 |
| `count` | 返回元素数量 | 触发全量扫描 |
| `take(n)` | 返回前 n 个元素 | 小结果，适合调试 |
| `takeOrdered(n)` | 返回排序后的前 n 个元素 | 默认升序，可传排序规则 |
| `first` | 返回第一个元素 | 底层近似 `take(1)` |
| `foreach` | 对每个元素执行函数 | 在 Executor 中并行执行，输出顺序不稳定 |
| `foreachPartition` | 对每个分区执行一次函数 | 适合连接池等分区级资源管理 |
| `collect` | 收集全部结果到 Driver | 数据量大时容易 Driver OOM |
| `aggregate` | 分区内和分区间分别聚合 | 初始值会参与两次聚合，需理解语义 |
| `fold` | `aggregate` 的简化形式 | 分区内与分区间逻辑相同 |
| `countByKey` | 统计 KV 中每个 Key 的数量 | 结果会收集到 Driver |
| `countByValue` | 统计每个值的数量 | 元素本身不能太大、太多 |
| `saveAsTextFile` | 以文本形式保存 | 结果目录不能已存在 |
| `saveAsObjectFile` | 序列化对象保存 | 适合 Spark 内部再读取 |
| `saveAsSequenceFile` | 保存为 SequenceFile | 数据必须是 KV 类型 |

### 4.6 控制算子

| 算子 | 存储位置 | 是否切断血缘 | 生命周期 | 适用场景 |
|------|----------|--------------|----------|----------|
| `cache` | 默认内存 | 否 | Application 内，可手动释放 | RDD 被多次使用 |
| `persist` | 由 `StorageLevel` 决定 | 否 | Application 内，可手动释放 | 内存不足时选择内存加磁盘 |
| `checkpoint` | 可靠外部存储，如 HDFS | 是 | 通常长期保留 | 血缘过长、需要容错截断 |
| `unpersist` | 释放已持久化占用 | 不适用 | 手动释放 | RDD 不再需要时 |

```scala
import org.apache.spark.storage.StorageLevel

sc.setCheckpointDir("hdfs:///spark/checkpoint")

val reused = sc.textFile("hdfs:///data/words.txt")
  .flatMap(_.split("\\s+"))
  .map(word => (word, 1))
  .persist(StorageLevel.MEMORY_AND_DISK)

reused.reduceByKey(_ + _).count()
reused.groupByKey().count()

val reliable = reused
  .cache()
  .checkpoint()

reliable.count()
reused.unpersist()
```

`cache` 与 `persist` 都是惰性的，需由 Action 触发；`checkpoint` 需要先设置目录，常配合 `cache` 或 `persist` 避免重新计算。

---

## 5. 序列化与共享变量 ★

> 来源：`SparkCore.md` §3.4、§3.11-§3.12。

### 5.1 闭包与序列化

算子里面的代码在 Executor 执行，但可能引用 Driver 端对象。这个引用关系称为闭包。Driver 端对象若要跨进程分发，必须可序列化，否则会抛出 `NotSerializableException`。

解决方案：

- 继承 `scala.Serializable`。
- 优先使用 `case class`，其默认支持序列化。
- 使用 Kryo 提升序列化性能。

```scala
val conf = new SparkConf()
  .setMaster("local[*]")
  .setAppName("SerializationDemo")
  .set("spark.serializer", "org.apache.spark.serializer.KryoSerializer")
  .registerKryoClasses(Array(classOf[User]))
```

### 5.2 广播变量

广播变量是分布式共享只读变量，适合把 Driver 端的小表、字典、正则、配置等分发到每个 Executor。

| 特性 | 说明 |
|------|------|
| 定义位置 | 只能在 Driver 端定义 |
| 修改位置 | Driver 端可修改，Executor 端只读 |
| 存储粒度 | 每个 Executor 一份，而不是每个 Task 一份 |
| RDD 能否直接广播 | 不能直接广播 RDD，因为 RDD 不承载完整数据；可广播 RDD 的计算结果 |
| 典型风险 | 广播对象过大，仍可能造成 Executor OOM |

```scala
val blacklist = Set("spam", "fraud")
val broadcastBlacklist = sc.broadcast(blacklist)

val filtered = sc.makeRDD(List("normal", "spam", "fraud"))
  .filter(word => !broadcastBlacklist.value.contains(word))
```

### 5.3 累加器

累加器是分布式共享只写变量。它在 Driver 端定义并初始化，Task 在 Executor 端累加，最终只能在 Driver 端读取全局结果。

```scala
val invalidCount = sc.longAccumulator("invalidCount")
val parsed = sc.makeRDD(List("1", "2", "error", "4"))
  .map { value =>
    try {
      value.toInt
    } catch {
      case _: NumberFormatException =>
        invalidCount.add(1)
        -1
    }
  }

parsed.count()
println(invalidCount.value)
```

> 累加器适合统计旁路指标，不应把它当作普通可读写变量。Task 重试或延迟执行都可能影响累加次数，结果汇总场景要特别谨慎。

---

## 6. 依赖、Stage、Job、Task 与并行度 ★★★

> 来源：`SparkCore.md` §3.5-§3.10。

### 6.1 血缘与依赖

血缘记录 RDD 之间的转换关系。某个 Partition 丢失时，Spark 可以按依赖关系重算，而不是重算整个数据集。

| 依赖类型 | 分区关系 | 是否产生 Shuffle | 示例 |
|----------|----------|------------------|------|
| 窄依赖 | 父分区到子分区通常一对一或多对一 | 否 | `map`、`filter`、`flatMap` |
| 宽依赖 | 父分区到子分区一对多 | 是 | `groupByKey`、`reduceByKey`、`join` |

### 6.2 Stage 与 Task

Stage 根据 Shuffle 边界划分。DAGScheduler 从后向前推理，遇到宽依赖就断开，遇到窄依赖就合并进当前 Stage。

| 概念 | 说明 |
|------|------|
| Application | 一个 SparkContext 对应的应用 |
| Job | 由 Action 触发，一个 Application 可有多个 Job |
| Stage | 由 Shuffle 依赖划分，分为 ShuffleMapStage 与 ResultStage |
| Task | Stage 中的一个并行执行单元，一个 Partition 对应一个 Task |
| TaskScheduler | 负责 Task 的调度与管理 |
| ResultTask | ResultStage 中的任务，负责产出最终结果 |
| ShuffleMapTask | 前置 Stage 中的任务，负责产生 Shuffle 数据 |

### 6.3 并行度公式

```text
总 Task 数 = 当前 Stage 最后一个 RDD 的分区数

最大并行度 = 分区数 = 总 Task 数

真正并行度 = min(分区数, 集群当前可用 Executor Core 总数)

可用 Core 总数 = 节点数 × 每节点 Executor 数 × 每个 Executor 的 Core 数
```

> 分区数决定“最多能拆多少任务”，Core 数决定“同一时刻能跑多少任务”。只有把分区数和资源配比协调好，才能避免小任务过多或资源闲置。

### 6.4 数据本地化级别

| 级别 | 数据和 Task 的相对位置 | 性能 |
|------|------------------------|------|
| `PROCESS_LOCAL` | 同一个 Executor 进程中 | 最好 |
| `NODE_LOCAL` | 同一个节点，可能跨进程 | 较好 |
| `RACK_LOCAL` | 同一个机架，跨节点传输 | 一般 |
| `NO_PREF` | 没有位置偏好 | 视数据源而定 |
| `ANY` | 任意位置，可能跨机架 | 最差 |

```scala
// 全局等待时间，默认 3s
spark.locality.wait=3s
// 建议值需要结合集群网络和任务规模调整
spark.locality.wait.process=60s
spark.locality.wait.node=30s
spark.locality.wait.rack=20s
```

调度器会先尝试更优的本地化级别，等待超时后逐级降级，以避免因等待本地资源而长期空转。

---

## 7. Shuffle 机制与优化入口 ★★

> 来源：`SparkCore.md` §4。

### 7.1 Shuffle 为什么昂贵

Shuffle 涉及磁盘 IO、网络 IO、序列化、反序列化、压缩、解压缩、排序和聚合。它既是跨分区聚合的必要步骤，也是 Spark 作业中最常见的性能瓶颈。

### 7.2 Hadoop MR Shuffle 与 Spark Shuffle

| 对比维度 | Hadoop MapReduce | Spark |
|----------|------------------|-------|
| 数据结构 | 以文件为中间载体 | 以 RDD 与 Partition 为抽象 |
| 核心流程 | Map 输出、排序、磁盘文件、Reduce 拉取 | Map 输出、Shuffle、Reduce 读取或聚合 |
| 排序要求 | Shuffle 通常必须排序 | 仅在需要排序的算子中排序，可通过 Bypass 跳过 |
| Fetch 开始 | 部分 MapTask 完成即可开始 | 通常等 MapTask 全部完成后拉取 |
| Fetch 粒度 | 较粗，溢出后再聚合 | 较细，可边拉取边聚合 |
| 优化方式 | Split、Merge、Combiner、压缩等 | 多种 Writer、参数与算子级优化 |

### 7.3 Spark Shuffle 的实现类型

```text
Hash Shuffle
├── Hash Shuffle（普通机制）
└── Consolidated Shuffle（合并机制）

Sort Shuffle
├── SortShuffleWriter
├── BypassMergeSortShuffleWriter
└── UnsafeShuffleWriter
```

| 机制 | 核心思路 | 特点 |
|------|----------|------|
| Hash Shuffle | 按 Hash 直接把数据写入目标分区文件 | 不要求排序，小文件数量可能很多 |
| Consolidated Shuffle | 多个 ShuffleMapTask 复用输出文件 | 减少文件数量 |
| SortShuffleWriter | 内存缓冲、排序分区、溢写、合并 | 通用机制，支持聚合类 Shuffle |
| BypassMergeSortShuffleWriter | 跳过排序，直接按目标分区写文件 | 非聚合、分区数较少时更高效 |
| UnsafeShuffleWriter | 使用堆外或二进制方式提高效率 | 条件受限，需谨慎使用 |

### 7.4 SortShuffleWriter 的执行过程

1. MapTask 结果写入 Shuffle Write 内存缓冲区。
2. 定时估算缓冲区大小。
3. 超过阈值时向内存管理器申请扩容。
4. 申请失败则溢写磁盘。
5. 溢写前按分区和 Key 排序。
6. 以 Batch 形式写入磁盘。
7. MapTask 结束后将多个磁盘小文件合并为一个数据文件和一个索引文件。
8. ReduceTask 先读索引，再拉取属于自己的数据。

### 7.5 Bypass 机制的触发思路

Bypass 重点在于“不需要 Map 端聚合，也不需要强制排序”时跳过排序：

- ShuffleMapTask 数量不超过 `spark.shuffle.sort.bypassMergeThreshold`，默认 200。
- 不属于必须进行 Map 端聚合的 Shuffle 操作。
- 这样会生成 `2 × MapTask 数` 个左右的临时文件，但避免排序开销。

> 源大纲把“产生 `2 × M` 个小文件”列为判断条件，严格来说它是结果特征，不是触发条件。触发判断的核心是分区数阈值与是否启用 Map 端聚合。

### 7.6 Shuffle 参数配置位置

| 配置位置 | 示例 | 评价 |
|----------|------|------|
| 代码中 `SparkConf` | `new SparkConf().set(...)` | 硬编码，灵活度差 |
| `spark-submit --conf` | `--conf spark.shuffle.file.buffer=64` | 推荐方式，按作业覆盖 |
| `spark-defaults.conf` | 全局默认参数 | 影响所有应用，变更需谨慎 |

---

## 8. Executor 内存管理 ★★

> 来源：`SparkCore.md` §5。

### 8.1 统一内存管理布局

以默认统一内存管理为例：

```text
Executor 总内存
├── Reserved Memory：默认 300 MB
└── Usable Memory：剩余内存的 60%
    ├── User Memory：Usable Memory 的 40%
    └── Spark Memory：Usable Memory 的 60%
        ├── Storage Memory：默认占 Spark Memory 的 50%
        └── Execution Memory：默认占 Spark Memory 的 50%
```

| 内存区域 | 主要用途 |
|----------|----------|
| Reserved Memory | 系统保留，防止元数据等基础结构无空间可用 |
| User Memory | 用户数据结构、Spark 内部对象与元数据 |
| Storage Memory | RDD Cache、广播变量、Shuffle 存储元数据等 |
| Execution Memory | Join、Sort、Aggregation、Shuffle 等计算中的临时数据 |

### 8.2 动态借用机制

- Storage 与 Execution 的初始比例由 `spark.memory.storageFraction` 控制，默认 0.5。
- 双方空间不足时，可以借用对方空闲空间。
- Execution 空间被 Storage 占用后，Storage 可让出部分空间供 Execution 使用。
- Storage 空间被 Execution 占用后，Spark 不会强制 Execution 立即归还，因为 Shuffle、排序等正在执行的计算结构难以安全回收。

### 8.3 内存估算思路

```text
单分区数据量 = 数据集大小 ÷ 分区数
Executor 基础计算内存 ≈ 单分区数据量 × 每个 Executor 的并行 Task 数

Other Memory ≈ 单 Task 自定义数据结构大小 × Executor Core 数
Storage Memory ≈ 广播变量大小 + Cache 总量 ÷ Executor 数
Execution Memory ≈ 与 Storage Memory 默认同比例，再按实际算子调整
```

> 估算只是起点，最终应结合 Spark Web UI 的 Storage、Executors、SQL 页面观察真实内存与 Spill 情况。

---

## 9. 易错点与概念辨析 ★★

| 易错点 | 正确理解 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| 把 RDD 当成真实数据容器 | RDD 是对数据与计算规则的抽象 | 认为 Driver 端一直保存全量数据 | RDD 保存的是元信息和计算逻辑 |
| 认为 Transformation 会立即执行 | 只有 Action 触发 Job | 调用 `sortBy` 后等不到输出 | 转换算子惰性执行 |
| 把 `sortBy`、`sortByKey` 当 Action | 二者都是 Transformation，会产生 Shuffle | 以为它们一定立即启动 Job | Shuffle 不等于 Action |
| 滥用 `collect` | 结果先汇聚到 Driver | 大结果集导致 Driver OOM | Driver 内存与网络带宽有限 |
| 滥用 `groupByKey` | 只有需要完整分组时才使用 | WordCount 场景导致大量 Shuffle | 缺少 Map 端预聚合 |
| 盲目 `mapPartitions` | 需要分区级操作时使用 | 单分区过大导致 Executor OOM | 迭代器会把一个分区整体载入处理逻辑 |
| 把 `persist` 理解成固定落盘 | 存储位置由 `StorageLevel` 决定 | 以为一定会写到磁盘 | `MEMORY_ONLY` 只放内存 |
| 误解 `coalesce` 不均衡 | 默认只是合并分区，可能产生倾斜 | 以为减分区后一定均衡 | 没有 Shuffle 就不会重新分布数据 |
| 把 `checkpoint` 当作普通缓存 | 它会切断血缘并写入可靠存储 | 不设置目录、不配合缓存 | Checkpoint 是持久化与容错机制 |
| 只看分区数不看 Core 数 | 真正并行度受 Core 总数限制 | 任务数很多但并行度上不去 | 分区数与资源必须匹配 |

### 9.1 RDD vs DataFrame vs Dataset（Core 侧速记）

| 维度 | RDD | DataFrame | Dataset |
|------|-----|-----------|---------|
| 类型安全 | 强类型 | 运行期解析 Schema | 强类型 |
| 结构信息 | 无 Schema | 有 Schema | 有 Schema |
| 优化器 | 无 Catalyst 优化 | 走 Catalyst | 走 Catalyst |
| 适用场景 | 精细控制、底层计算 | SQL、结构化数据分析 | 类型安全的领域对象处理 |

### 9.2 Transformation vs Action

| 维度 | Transformation | Action |
|------|----------------|--------|
| 执行时机 | 惰性 | 立即触发 Job |
| 返回值 | 通常是新 RDD | 结果或写外部存储 |
| 示例 | `map`、`filter`、`groupByKey` | `collect`、`count`、`saveAsTextFile` |
| 作用 | 描述计算流程 | 获取结果并启动执行 |

---

## 10. 一页速记

1. Spark 快，主要因为内存计算、粗粒度资源和 DAG 执行。
2. Driver 负责调度，Executor 负责运行 Task，Cluster Manager 负责资源。
3. RDD 五大属性：分区列表、计算函数、依赖列表、分区器、优先位置。
4. 一个 Partition 对应一个 Task，分区数决定最大并行度，Core 数决定真实并行度。
5. Transformation 惰性，Action 触发 Job；Shuffle 不一定等于 Action。
6. 宽依赖产生 Shuffle，Stage 在宽依赖处断开。
7. `reduceByKey` 优于 `groupByKey`，`mapPartitions` 性能高但易 OOM。
8. `cache/persist` 用于复用，`checkpoint` 用于切断血缘并可靠持久化。
9. 广播变量减少变量副本，累加器用于分布式只写统计。
10. 优化顺序通常是：先减少数据量和 Shuffle，再调分区与并行度，最后调内存和代码。

> 承接关系：Spark Core 是后续 [Spark SQL](/bigdata/spark-sql) 与 [Spark 优化](/bigdata/spark-optimize) 的共同基础。DataFrame、Dataset、Catalyst、AQE、Join 优化最终都要落到 RDD、Shuffle、Stage 与 Executor 这些底层机制上。
