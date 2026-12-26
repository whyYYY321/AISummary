# MapReduce 知识总结 - 2026-09-09

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段一面试真题](/bigdata/interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [HDFS 知识总结](/bigdata/hdfs) | 前置：HDFS 提供输入数据存储与最终结果落地 |
| [YARN 知识总结](/bigdata/yarn) | 同级：YARN 负责资源调度，MR 作业运行在 YARN 的 Container 中（"存→分→算"链路） |
| [ZooKeeper 知识总结](/bigdata/zookeeper) | 前置：分布式协调思想（集群任务调度的基础） |
| [Shell 脚本编程知识总结](/ops/shell) | 前置：集群批处理与任务提交脚本的封装思想 |
| [Hive 知识总结](/bigdata/hive) | 后续：Hive 本质是把 HQL 翻译成 MR 程序（Common Join / Map Join / 倾斜加盐全部建立在 Shuffle 之上） |

> 来源：Hadoop-MapReduce.md（讲义提纲）；主题：MapReduce 概述、排序算法、MR 工作流程（MapTask/ReduceTask/Shuffle/Combiner）、压缩与优化

---

## 1. MapReduce 概述

> 来源：Hadoop-MapReduce.md §1

MapReduce 是 Hadoop 生态中的 **分布式计算框架**，负责"算"（对应 HDFS 负责"存"）。

### 1.1 解决了什么问题

单机无法完成海量数据的计算：数据量太大，一台机器的 CPU、内存、磁盘 IO 都扛不住。MapReduce 把计算任务拆散到集群多台机器上 **并行执行**，再汇总结果，让廉价 PC 集群也能完成 PB 级数据的计算。

### 1.2 设计思想 ★★

**① 分而治之**：大任务拆成可独立执行的子任务，分散到多台机器并行处理，再合并结果（Split 切片 → 多个 MapTask 并行 → Reduce 汇总）。

**② 抽象模型：Input → Split → Map → Shuffle → Reduce → Output**

```mermaid
graph LR
    A["Input<br/>输入数据"] --> B["Split<br/>逻辑切片"]
    B --> C["Map<br/>逐条映射(K-V)"]
    C --> D["Shuffle<br/>全局聚合"]
    D --> E["Reduce<br/>分组归约"]
    E --> F["Output<br/>结果输出"]
    style A fill:#e3f2fd,stroke:#1e88e5
    style B fill:#fce4ec,stroke:#e91e63
    style C fill:#fff3e0,stroke:#ff9800
    style D fill:#e8f5e9,stroke:#43a047
    style E fill:#f3e5f5,stroke:#8e24aa
    style F fill:#e0f7fa,stroke:#00acc1
```

任何海量数据处理任务都可以套进这个六段模型：用户只需实现 **Map** 和 **Reduce** 两个业务函数，其余环节由框架统一接管。

**③ 统一架构**：所有计算任务走同一套编程模型与执行框架，屏蔽分布式细节（数据分发、任务调度、故障处理），用户面对的是一致的接口。

**④ 离线框架**：面向 **批处理** 场景，吞吐优先而非延迟优先——一个作业要经历切片、调度、多轮磁盘/网络 IO，适合"算得全、算得起"的海量数据离线分析，**不适合毫秒级响应的在线查询**。

**⑤ 计算向数据靠拢**：数据太大搬不动，**把计算程序发到数据所在节点执行**（数据本地化），避免海量数据在网络中搬运。

**⑥ 顺序处理数据、避免随机访问**：MR 全程以 **流式顺序读写** 为主（顺序读 Split → 顺序写 Spill → 顺序拉取归并），迎合磁盘顺序 IO 远快于随机 IO 的特性，避免昂贵的磁盘寻道。

**⑦ 失效被认为是常态**：集群由廉价机器组成，**节点宕机是家常便饭而非异常**。框架把容错内置（任务失败自动重试、慢任务推测执行、数据多副本），用户无需为故障写任何代码。

> 核心思想一句话：**用户只管"怎么算一条数据"（map/reduce 方法），框架管"数据怎么分、怎么聚、怎么传、坏了怎么办"（Split/Partition/Shuffle/容错）**。

---

## 2. 常用排序算法

> 来源：Hadoop-MapReduce.md §2

MR 工作流程中有两处排序，分别对应两种经典算法，理解它们是理解 Shuffle 的前提：

| 算法 | 思路 | 在 MR 中的位置 |
|------|------|---------------|
| 快速排序（QuickSort） | 选基准值分区递归，**内存内排序**效率高 | Map 端 Spill 溢写前，对 KvBuffer 中数据按 Partition+Key 排序 |
| 归并排序（MergeSort） | 把多个**已排序**的子序列两两合并为一个大有序序列 | Map 端 Merge 合并多个 spill 文件；Reduce 端 Merge 合并多个 Map 拉来的数据 |

> 记忆：**内存用快排，外部（磁盘/多文件）用归并**。归并排序的前提是"每个子序列内部已有序"——这正是 Spill 前先做快排的原因。

---

## 3. MR 工作流程 ★★★

> 来源：Hadoop-MapReduce.md §3

这是 MapReduce 的纲领性知识，串联全部组件。整体链路：

```mermaid
graph LR
    A["输入数据<br/>(HDFS)"] --> B["Split 切片<br/>1切片=1 MapTask"]
    B --> C["MapTask<br/>重写 map 方法"]
    C --> D["KvBuffer 环形缓冲区<br/>默认100M"]
    D --> E["达到80%阈值<br/>快排+Spill溢写"]
    E --> F["Merge 归并<br/>file.out+索引"]
    F --> G["ReduceTask Fetch 拉取<br/>按分区取数据"]
    G --> H["Reduce 端 Merge<br/>全局归并排序"]
    H --> I["分组+重写 reduce 方法"]
    I --> J["Output 写出<br/>HDFS/数据库"]
    style A fill:#e3f2fd,stroke:#1e88e5
    style C fill:#fce4ec,stroke:#e91e63
    style D fill:#fff3e0,stroke:#ff9800
    style F fill:#e8f5e9,stroke:#43a047
    style G fill:#f3e5f5,stroke:#8e24aa
    style J fill:#e0f7fa,stroke:#00acc1
```

### 3.1 MapTask 拆分计算

1. 根据 **Split 数量** 决定 MapTask 数量，将数据以 K-V 键值对形式读入 map 方法（**用户根据业务逻辑重写 map 方法**）。
   - K：偏移量；V：一行数据
2. map 输出的每条 K-V 根据 Key 计算所属 **Partition 分区**，写入 KvBuffer。
3. KvBuffer 达到阈值 **80%** 时进行 **Spill 溢写**：内存中的 Map 输出写到本地磁盘。

#### 3.1.1 Split 切片

作用：动态调整参与计算的节点数。

| 属性 | 说明 | 取值 |
|------|------|------|
| 对应关系 | 1 个 Split 对应 1 个 MapTask | 一对一 |
| 默认大小 | 等于 HDFS Block 数据块大小 | 默认 128M |
| 本质 | **逻辑**切分（记录起止位置），不真正切文件 | 区别于 Block 的物理存储切分 |

> 作用详解：切片大小决定 MapTask 数量 → 切片小则 MapTask 多、并行度高但调度开销大；切片大则反之。

#### 3.1.2 Partition 分区

作用：保证 Map 阶段产生的 **相同 Key** 的数据准确地分配到 **同一个 Reduce 端** 进行汇总。

- **相同 Key → 同一个 Partition**；**一个 Partition → 可以包含很多不同的 Key**
- 原理：Hadoop 默认采用 **HashPartitioner**，`hash(key) % numPartitions = num`，由该值决定 Key 数据所属分区编号
- **分区的数量和 ReduceTask 的数量是相等的**

#### 3.1.3 KvBuffer 环形数据缓冲区 ★★

一个 MapTask 只有一个 KvBuffer。

作用：将 Key-Value 数据先缓存在内存中，积累到一定数量后再溢写磁盘，**减少磁盘 IO，提高 MapTask 性能**。

原理：

1. KvBuffer 底层是字节数组，默认 **100M**（内存大小）
2. 数据从"赤道"两侧写入：一侧写 **元数据**，一侧写 **数据 K-V**
3. 元数据包含：Value 起始位置、Key 起始位置、Partition 值、Value 长度
4. 数据写入达到阈值（80%）→ Spill 溢写，并在剩余空间选出新的赤道，重复写入
5. Spill 前，对缓冲区内数据进行 **Sort 排序**，按 Partition、Key 排序

> 环形设计的好处：写入与溢写可同时进行，缓冲区不用停下来等磁盘。

#### 3.1.4 Sort 排序

对要溢写的数据进行 **快速排序（QuickSort）**，按照 **先 Partition 后 Key** 的顺序排序。

- 目的：便于 ReduceTask 归并，减小内存开销
- 排序发生在**内存中**，所以用快排

#### 3.1.5 Spill 溢写

每次 Spill 生成 **两个临时文件**：`spillN.out` 溢写文件、`spillN.out.index` 索引文件（N 表示第几次溢写）。

| 文件 | 内容 |
|------|------|
| spillN.out.index | 保存各 Partition 的起始位置、数据长度 |
| spillN.out | 有多个 Partition；每个 Partition 内有多个 Key，但 **相同 Key 会相邻排列**（因为已排序） |

#### 3.1.6 Merge 合并（Map 端）

默认每次合并最多 **10 个** spill 文件，生成 `file.out` 合并文件 + `file.out.index` 索引文件。

流程：根据 `spillN.out.index` 索引，将各 spill 文件中的 Partition 使用 **归并排序** 分别写入相应的 Segment 中，再把所有 Segment 写入一个 `file.out` 文件，并用 `file.out.index` 记录 Partition 索引。

> 结果：每个 MapTask 最终只产出 **1 个合并文件 + 1 个索引文件**，供 Reduce 端按分区拉取。

### 3.2 ReduceTask

#### 3.2.1 Fetch 拉取

- 默认情况下，当 **已完成的 MapTask 达到总 MapTask 数的 5%** 时就会创建 ReduceTask 并开始拉取
- 根据 `file.out.index` 将 **对应分区** 的 Map 临时结果拉取到 Reduce 节点
- 两个原则：**① 相同的 Key 必须拉取到同一个 Reduce 节点；② 一个 Reduce 节点可以有多个 Key**

#### 3.2.2 Merge 合并（Reduce 端）

拉取回来的数据，在 **单个 MapTask 内部是有序的**，但从 **不同** MapTask 拉回来的相同分区数据合到一起就又 **无序** 了，所以需要对拉取回来的数据进行合并——**全局归并排序**。

#### 3.2.3 Reduce 分组归并

拉取和排序合并后，对 Key 进行分组（相同 Key 的 Value 聚成一个集合），**用户重写 reduce 方法逻辑**处理每组数据。

#### 3.2.4 Output 写出

每个 ReduceTask 将自己计算的最终结果存放到不同的存储设备上，例如 HDFS、数据库等（每个 ReduceTask 输出一个独立的结果文件，如 part-r-00000）。

### 3.3 Shuffle 洗牌 ★★

作用：对 Key 进行 **全局聚合**。

> **Shuffle = 从 Map 端产生输出（重写 map）之后，到 Reduce 端消化输入（重写 reduce）之前的整个过程。**

| 阶段 | 起点 | 包含环节 |
|------|------|---------|
| Map 端 Shuffle | map 方法之后 | 环形缓冲区分区、排序、溢写、Combiner 预聚合、Merge、压缩 |
| Reduce 端 Shuffle | Reducer 复制数据开始 | Fetch、Merge、Reduce |

> 易错提醒：Shuffle **不等于排序**。排序只是 Shuffle 中的一个环节，Shuffle 还包括分区、溢写、合并、拉取、分组等一整套数据搬运与组织过程。

### 3.4 Combiner 组合器

作用：**预聚合**——前置 Reduce 归并，在不影响最终结果的前提下，对 Map 输出（Spill 前、两次 Merge 前）进行 **局部汇总**，以减小网络传输量。

| 属性 | 说明 | 取值 |
|------|------|------|
| 本质 | 在 Map 端本地执行的"迷你 Reducer" | 通常直接复用 Reducer 类 |
| 执行时机 | Spill 前、Map 端 Merge 前（可执行多次） | 框架自动决定 |
| 使用前提 | **不能影响最终业务结果** | 求和/求最大值可用；**求平均数不可用** |

> 经典反例：求平均值时，先在 Map 端各自求平均再汇总，结果与全局平均不等——Combiner 只适合满足"结合律+交换律"的聚合。

---

## 4. MapReduce 压缩

> 来源：Hadoop-MapReduce.md §4（大纲预留，按通用原理补全）

### 4.1 概述

- **原因**：MR 过程中数据要在 磁盘（Spill/Merge）和 网络（Fetch 拉取）之间反复搬运，IO 是最大瓶颈
- **作用**：压缩可以 **减少磁盘 IO 和网络传输量**，加快 Shuffle；代价是消耗 CPU 做压缩/解压

本质是一场权衡：**用空闲的 CPU 换紧缺的 IO**。

### 4.2 条件与优缺点

| | 说明 |
|------|------|
| 适用条件 | CPU 资源相对充裕、IO 是瓶颈时启用压缩收益最大 |
| 优点 | 减少磁盘占用、减少网络传输、加快 Shuffle |
| 缺点 | 压缩/解压消耗 CPU；部分算法压缩后 **不可切分**（影响输入并行度） |

### 4.3 基本原则
**计算密集型（CPU-Intensive）作业，少用压缩。**
特点：要进行大量的计算，消耗 CPU 资源。比如计算圆周率、对视频进行高清解码等等，全靠 CPU 的运算能力。
1.计算密集型任务虽然也可以用多任务完成，但是任务越多，花在任务切换的时间就越多，CPU 执行任务的效率就越低，所以，要最高效地利用 CPU，计算密集型任务同时进行的数量应当等于 CPU 的核心数。
2.计算密集型任务由于主要消耗 CPU 资源，因此，代码运行效率至关重要。Python 这样的脚本语言运行效率很低，完全不适合计算密集型任务。对于计算密集型任务，最好用 C 语言编写。
**IO 密集型（IO-Intensive）作业，多用压缩。**
特点：CPU 消耗很少，任务的大部分时间都在等待 IO 操作完成（因为 IO 的速度远远低于 CPU 和内存的速度）。 
1.涉及到网络、磁盘 IO 的任务都是 IO 密集型任务。对于 IO 密集型任务，任务越多，CPU 效率越高，但也有一个限度。 常见的大部分任务都是 IO 密集型任务，比如 Web 应用。 
2.IO 密集型任务执行期间，99% 的时间都花在 IO 上，花在 CPU 上的时间很少，因此，用运行速度极快的 C 语言替换 Python 这样运行速度极低的脚本语言，完全无法提升运行效率。对于 IO 密集型任务，最合适的语言就是开发效率最 高（代码量最少）的语言，脚本语言是首选，C 语言最差。

### 4.4 压缩算法与选择

#### 4.4.1 常见压缩算法

| 算法            | 特点                            | 是否支持切分 |
| ------------- | ----------------------------- | ------ |
| Snappy / Zstd | **主流选择**，快速、高效、性能优先，压缩比一般     | 不支持    |
| Bzip2         | **高压缩比**（解压慢），**支持切分（Split）** | 支持     |


#### 4.4.2 压缩选择（按环节）

| 环节 | 关注点 | 推荐策略 |
|------|--------|---------|
| Input（数据来源） | 要能切片并行 | 支持切分的算法（如 Bzip2），或提前切好 |
| Transformation（中间计算/Shuffle） | 速度快，减少网络传输 | Snappy / Zstd 等快速算法 |
| Output（最后的输出） | 看下游用途 | 归档选高压缩比；供下游再计算选可切分 |

---

## 5. MapReduce 优化

> 来源：MapReduce 优化课件大纲

### 5.1 概述
MR 作业的瓶颈通常在 **IO**（磁盘 Spill/Merge、网络 Shuffle）和 **长尾任务**（数据倾斜、慢节点）。优化主线：

1. **源头减负**：小文件合并，减少 MapTask 数量
2. **均衡负载**：消除数据倾斜，让各 Task 工作量相当
3. **兜底提速**：推测执行，拖住慢任务的后腿
4. **逐环节调参**：沿 Map → Shuffle → Reduce 执行流程减少 IO 与等待

### 5.2 小文件优化 ★★

**危害（两头受压）：**

| 受压方 | 原因 |
|--------|------|
| NameNode | 每个文件/Block 都占一条元数据（约 150B），海量小文件撑爆 NN 内存 |
| MapReduce | 1 个 Split ≈ 1 个 MapTask，小文件过多 → MapTask 爆炸，启动/销毁 JVM 的开销远超真正计算 |

**优化手段：**

| 时机 | 手段 | 说明 |
|------|------|------|
| 入库前 | 源头合并 | 上游先把小文件合并成大文件再入 HDFS，**治本** |
| 已入 HDFS | HAR 归档 | Hadoop Archive 将小文件打包，缓解 NN 元数据压力 |
| 计算时 | `CombineTextInputFormat` | 把多个小文件**逻辑合并**到一个 Split，一个 MapTask 处理多个小文件 |
| 计算时 | JVM 重用 `mapreduce.job.jvm.numtasks` | 一个 JVM 顺序跑多个 Task（默认 1），摊薄 JVM 启动开销 |

### 5.3 数据倾斜 ★★

**现象**：绝大多数 ReduceTask 早早跑完，个别 ReduceTask 长时间卡在 99%——作业总时长被"长尾"拖住。
**原因**：热点 Key（如大 V 用户、空值 Key）经 `hash(key) % 分区数` 后集中涌入同一个 Partition → 某一个 Reduce 处理的数据量是其他 Reduce 的数十倍。
**解决思路：**

| 方案                  | 原理                                                | 适用                 |
| ------------------- | ------------------------------------------------- | ------------------ |
| **自定义 Partitioner** | 按业务规则把热点 Key 拆分到不同分区                              | 热点 Key 已知且有限       |
| **加盐两阶段聚合**         | 给热点 Key 加随机前缀打散到多个 Reduce 做局部聚合，第二个 Job 去掉前缀再全局聚合 | 通用，效果最好            |
| Combiner 预聚合        | Map 端先局部汇总，削减发往 Reduce 的数据量                       | 可预聚合场景（求和/计数）      |
| 预处理过滤/单独处理          | 无效 Key（如 null）直接过滤；超大 Key 单独抽出来算                  | 倾斜源是脏数据或极少数巨无霸 Key |

> 关联 [YARN 知识总结](/bigdata/yarn) —— YARN 篇数据倾斜章节有加盐两阶段聚合完整流程。

### 5.4 推测执行

**原理**：推测执行（Speculative Execution）是 Hadoop 集群运行 MapReduce 任务时的一种优化机制。
框架发现某个 Task 进度明显慢于同阶段其他 Task（慢节点/慢磁盘导致，并非出错），就在另一台节点上启动一个**备份任务** 处理同样的数据，**谁先完成就用谁的结果**，另一个直接杀掉。

| 属性       | 说明                                                                       |
| -------- | ------------------------------------------------------------------------ |
| **本质**   | **用更多资源换取执行时间的优化策略**                                                     |
| **何时关闭** | **集群资源紧张时**；或 Task 有副作用（直接写库等不可重复操作）时 **必须关闭**                           |
| 开关       | `mapreduce.map.speculative` / `mapreduce.reduce.speculative`，默认 **true** |
| 解决什么     | 个别慢节点造成的 **长尾**（硬件老化、负载不均），不是数据倾斜                                        |
| 代价       | 重复占用集群资源做冗余计算                                                            |

> 易混点：推测执行 ≠ 失败重试。失败重试针对 **已失败** 的任务（`mapreduce.map.maxattempts` 默认 4 次）；推测执行针对 **还在跑但特别慢** 的任务。

### 5.5 执行流程优化

#### 5.5.1 Map 阶段
**① 读取**

| 手段 | 说明 |
|------|------|
| 数据本地化 | MapTask 优先调度到 Split 所在节点，读本地磁盘不走网络（关联 §1.2 计算向数据靠拢） |
| 小文件合并读取 | `CombineTextInputFormat` 减少 MapTask 数量（见 §5.2） |

**② 分片**

| 参数 | 默认 | 调优方向 |
|------|------|---------|
| `mapreduce.input.fileinputformat.split.maxsize` | Long 最大值 | 调小 → MapTask 增多、并行度高 |
| `mapreduce.input.fileinputformat.split.minsize` | 1 | 调大 → MapTask 减少、调度开销低 |

> 分片大小决定 MapTask 数量：数据量一定时，并行度与调度开销此消彼长，按集群规模权衡。

**③ 资源**

| 参数 | 默认 | 说明 |
|------|------|------|
| `mapreduce.map.memory.mb` | 1024M | 单个 MapTask 可申请内存上限 |
| `mapreduce.map.cpu.vcores` | 1 | 单个 MapTask 虚拟核数 |
| `mapreduce.map.java.opts` | 约为 0.8×memory.mb | JVM 堆大小，应略小于 memory.mb |
分片、资源部分的优化，就是对 Map 数量进行动态调整，达到最优性能

**④ 环形缓冲区 & 溢写**
减少磁盘 IO

| 参数                                 | 默认   | 调优方向                           |
| ---------------------------------- | ---- | ------------------------------ |
| `mapreduce.task.io.sort.mb`        | 100M | 内存充裕可调大到 200M+，**减少 Spill 次数** |
| `mapreduce.map.sort.spill.percent` | 0.80 | 溢写**阈值**，调大则单次溢写更多、次数更少        |

**⑤ 合并**

| 参数/手段 | 默认 | 说明 |
|------|------|------|
| `mapreduce.task.io.sort.factor` | 10 | 一次归并的文件数，调大可减少归并轮数 |
| 启用 Combiner | — | Map 端预聚合，直接削减 Shuffle 数据量（前提见 §3.4） |
| `min.num.spill.for.combine` | 3 | Spill 文件达到该数时，Merge 前再跑一次 Combiner |

**⑥ 输出（Map 端）**

| 参数 | 说明 |
|------|------|
| `mapreduce.map.output.compress=true` | Map 输出开启压缩，**减少溢写磁盘量 + Fetch 网络传输量** |
| `mapreduce.map.output.compress.codec=Snappy` | 中间数据生命周期短，选 **速度快** 的算法（见 §4.3） |

**⑦ 容错（Map 端）**

| 参数 | 默认 | 说明 |
|------|------|------|
| `mapreduce.map.maxattempts` | 4 | MapTask 失败重试次数；环境不稳定可调大，调试期可设 1 快速暴露错误 |

#### 5.5.2 Reduce 阶段
**① 资源**

| 参数 | 默认 | 说明 |
|------|------|------|
| `mapreduce.reduce.memory.mb` | 1024M | 单个 ReduceTask 内存上限 |
| `mapreduce.reduce.cpu.vcores` | 1 | 虚拟核数 |
| `mapreduce.reduce.java.opts` | 约为 0.8×memory.mb | JVM 堆大小 |
| `mapreduce.job.reduces` | 1 | **ReduceTask 数量**：过少 → 单 Reduce 压力大；过多 → 大量小结果文件 + 调度浪费 |

**② 拉取**

| 参数 | 默认 | 调优方向 |
|------|------|---------|
| `mapreduce.reduce.shuffle.parallelcopies` | 5 | Fetch 并行线程数，网络好可调大加快拉取 |
| `mapreduce.reduce.shuffle.maxfetchfailures` | 10 | 拉取失败重试上限 |

**③ 缓冲区 & 溢写**

| 参数 | 默认 | 说明 |
|------|------|------|
| `mapreduce.reduce.shuffle.input.buffer.percent` | 0.70 | 堆内存中用于存放拉取数据的比例 |
| `mapreduce.reduce.shuffle.merge.percent` | 0.66 | 缓冲达到该比例即启动内存归并/溢写 |
| `mapreduce.reduce.merge.inmem.threshold` | 1000 | 内存中文件数达到该值触发归并（0 表示不限制） |

> 调大上述比例可减少 Reduce 端溢写磁盘次数，前提是 Reduce 堆内存给足。

**④ 合并**

- 与 Map 端共用 `mapreduce.task.io.sort.factor`（默认 10）：一轮归并的文件数，调大减少归并轮数。

**⑤ 读缓存**

| 参数 | 默认 | 说明 |
|------|------|------|
| `mapreduce.reduce.input.buffer.percent` | 0.0 | reduce 函数运行时保留数据在内存的比例；默认 0 = reduce 阶段直接从磁盘读。调大可减少磁盘 IO，但 **挤占 reduce 业务逻辑的堆空间**，数据量大时慎用 |

**⑥ 输出（Reduce 端）**

- 结果需长期保存：开启输出压缩 `mapreduce.output.fileoutputformat.compress=true`，归档选高压缩比算法（如 Bzip2）；若结果是下一个 Job 的输入，选支持切分的算法（见 §4.4）。

**⑦ 容错（Reduce 端）**

| 参数 | 默认 | 说明 |
|------|------|------|
| `mapreduce.reduce.maxattempts` | 4 | ReduceTask 失败重试次数 |

---

## 6. 易错/薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| Split 与 Block 的关系 | Split 是**逻辑**切片，默认大小等于 Block，1 Split = 1 MapTask | Split 就是把文件物理切成小文件 | Split 只记录起止偏移量，不真正切文件；Block 才是 HDFS 的物理存储单位 |
| 分区与 Reduce 数量的关系 | **Partition 数量 = ReduceTask 数量** | 分区数可以随意设置与 Reduce 无关 | 每个 ReduceTask 恰好处理一个分区的数据，二者必须一一对应 |
| Key 与 Partition 的对应 | 相同 Key → 同一 Partition；一个 Partition → 可含多个不同 Key | 一个 Partition 只装一个 Key | HashPartitioner 按 hash(key)%分区数 分配，不同 Key 可能落到同一分区 |
| KvBuffer 阈值 | 默认 100M，达到 **80%** 触发 Spill | 写满 100% 才溢写 | 预留 20% 空间让写入与溢写并行，避免阻塞 map 线程 |
| Map 端排序算法 | Spill 前在**内存**中对缓冲区数据做**快速排序**（先 Partition 后 Key） | Map 端用归并排序 | 归并用于合并多个已有序的 spill 文件；内存内排序用快排 |
| Shuffle 的含义 | Shuffle 是 map 输出之后到 reduce 输入之前的**全过程** | Shuffle = 洗牌 = 就是排序 | 排序只是 Shuffle 一环，还包括分区、溢写、合并、拉取、分组 |
| Combiner 的使用前提 | 不影响最终结果（结合律/交换律），如求和、求最值 | 任何聚合都能用 Combiner，包括求平均 | 局部平均再平均 ≠ 全局平均，预聚合会改变结果 |
| ReduceTask 启动时机 | 完成的 MapTask 达总数 **5%** 时即创建并开始 Fetch | 等所有 MapTask 结束后 Reduce 才启动 | 边 map 边拉取可重叠 IO 与计算，缩短整体作业时间 |
| Reduce 端数据有序性 | 单个 Map 输出有序，多 Map 拉回后需**全局归并排序** | 拉回来的数据天然全局有序 | 各 MapTask 只保证自己内部有序，跨 Map 汇合后顺序被打乱 |
| 压缩与切分 | 输入要并行切分需选 **支持切分** 的算法（Bzip2）；Snappy/Gzip 不可切分 | 所有压缩文件都能像普通文件一样切片 | 不可切分算法整个文件只能 1 个 MapTask 处理，丧失并行度 |
| 推测执行 vs 失败重试 | 推测执行针对**慢但未失败**的任务，重试针对**已失败**的任务 | 两者是一回事，都是"任务出问题再跑一次" | 慢节点拖长尾用备份任务赛跑；已死任务靠 maxattempts（默认4）重启，触发条件完全不同 |
| ReduceTask 数量 | 按数据量与集群规模设置合理值（`mapreduce.job.reduces`） | Reduce 越多越好，拉满并行度 | 过多 Reduce 产生大量小结果文件且调度浪费；过少则单 Reduce 成为瓶颈 |
| 小文件的危害对象 | 既撑爆 **NameNode 内存**（元数据），又导致 **MapTask 爆炸**（JVM 启停开销） | 小文件只是浪费 HDFS 存储空间 | 小文件磁盘占用并不大，真正的问题是元数据条目数与任务调度开销 |

> 注意事项：相同 Key 在 Spill 文件中**相邻排列**，这是"分组"操作能高效完成的前提。
> 注意事项：每个 MapTask 最终只产出 **1 个 file.out + 1 个索引文件**，不是每个 spill 文件单独发给 Reduce。

---

## 7. 知识点辨析

### 7.1 快速排序 vs 归并排序（在 MR 中的分工）

| 维度 | 快速排序 | 归并排序 |
|------|---------|---------|
| 定义 | 选基准分区递归的内存排序 | 合并多个已排序子序列的外部排序 |
| 在 MR 中的位置 | Spill 前对 KvBuffer 数据排序 | Map 端 Merge 合并 spill 文件；Reduce 端 Merge 合并拉取数据 |
| 数据前提 | 数据无序，整体在内存 | 每个子序列**内部已有序** |
| 为什么用它 | 内存中平均性能最好 | 有序子序列合并代价小，天然适合磁盘多文件 |

### 7.2 Split vs Block

| 维度 | Split（切片） | Block（数据块） |
|------|--------------|----------------|
| 定义 | MapReduce 的输入**逻辑**切分单位 | HDFS 的**物理**存储单位 |
| 大小 | 默认等于 Block 大小（128M），可调 | 默认 128M（2.x/3.x） |
| 决定什么 | MapTask 的数量 | 文件的存储分布与副本 |
| 本质 | 记录文件起止偏移量的元信息 | 实实在在落在磁盘的数据块 |
| 关联 | 默认 1 Split = 1 Block = 1 MapTask，便于数据本地化计算 | 见 [HDFS 知识总结](/bigdata/hdfs) |

### 7.3 Combiner vs Reducer

| 维度 | Combiner | Reducer |
|------|----------|---------|
| 定义 | Map 端的局部预聚合 | 全局的最终聚合 |
| 执行位置 | MapTask 所在节点本地 | ReduceTask 节点 |
| 执行次数 | 可能 0 次或多次（Spill 前、Merge 前），不保证执行 | 有且仅有 1 次 |
| 数据范围 | 单个 MapTask 的局部输出 | 全局相同 Key 的所有 Value |
| 使用前提 | 不影响最终结果 | 无限制，承载业务逻辑 |

### 7.4 Partition（分区） vs Group（分组）

| 维度 | Partition 分区 | Group 分组 |
|------|---------------|-----------|
| 发生的端 | Map 端（写 KvBuffer 时） | Reduce 端（归并排序后） |
| 依据 | hash(key) % 分区数 | 相同 Key 相邻聚合 |
| 目的 | 决定数据发给**哪个 ReduceTask** | 决定 reduce 方法**每次处理哪些 Value** |
| 数量关系 | 分区数 = ReduceTask 数 | 组数 = reduce 方法调用次数 |

---

> 📌 下一步：YARN 资源调度，理解"MapReduce 任务由谁分配资源、在哪里执行"，串起 HDFS 存数据 → YARN 分资源 → MapReduce 算数据 的完整链路。
