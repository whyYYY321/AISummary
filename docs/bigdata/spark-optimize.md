# Spark 优化知识总结 - 2026-09-28

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段一面试真题](/bigdata/interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [Spark Core](/bigdata/spark-core) | 前置：RDD、Stage、Task、Shuffle 与内存模型 |
| [Spark SQL](/bigdata/spark-sql) | 前置：Catalyst、DataFrame、Dataset 与 Hive 集成 |
| [YARN 知识总结](/bigdata/yarn) | 资源层：Executor、Container、队列与调度策略 |
| [MapReduce 知识总结](/bigdata/mapreduce) | 对比：MR Shuffle、Combiner、Map/Reduce 端优化 |
| [Hive 知识总结](/bigdata/hive) | 对比：分区分桶、CBO、数据倾斜与 SQL 调优 |
| [HDFS 知识总结](/bigdata/hdfs) | 存储层：小文件、分区目录与数据本地化 |
| [大数据阶段一面试真题](/bigdata/interview) | 面试：Spark 优化、Shuffle、倾斜与执行流程问答 |

> 来源：`Spark-优化.md`（用户提供的大纲）§1-§9。
> 阶段定位：优化不是一组孤立参数，而是一个从“资源、执行计划、数据分布、Shuffle、代码”逐层排查的闭环。

---

## 1. 优化全景图 ★

```mermaid
flowchart TB
    A["明确指标<br/>时长 / 资源 / 稳定性 / 成本"] --> B["先看执行计划<br/>EXPLAIN / Web UI"]
    B --> C["减少扫描数据<br/>分区裁减 / 列裁剪 / 谓词下推"]
    C --> D["减少与优化 Shuffle<br/>Join 策略 / 预聚合 / 分区数"]
    D --> E["治理数据分布<br/>数据倾斜 / 热点 Key"]
    E --> F["调整资源与并行度<br/>Executor / Core / Memory"]
    F --> G["代码与序列化优化<br/>缓存 / 广播 / Kryo / 数据结构"]
    G --> H["回归压测与验证"]
    H --> B
```

Spark 优化的基本顺序：

1. 先确认瓶颈：是读数据慢、Shuffle 大、倾斜严重，还是 GC、内存或资源不足。
2. 先减少输入与中间数据量，再考虑增加资源。
3. 先优化数据模型和 SQL，再调整提交参数。
4. 每次只改少量参数并保留基线，避免把多个变量混在一次压测里。

---

## 2. 资源规划 ★

> 来源：`Spark-优化.md` §1。

### 2.1 常用提交参数

| 参数 | 含义 | 默认值或经验 |
|------|------|--------------|
| `--driver-cores` | Driver 使用的 Core 数 | 默认 1，收集结果多或调度压力大时可增加 |
| `--driver-memory` | Driver 内存 | 默认 1024M，按广播表、结果收集和元数据规模评估 |
| `--executor-cores` | 每个 Executor 的 Core 数 | YARN 默认 1，常取 3 至 5 |
| `--executor-memory` | 每个 Executor 的 JVM 堆内存 | 默认 1G，需同时考虑 Memory Overhead |
| `--num-executors` | Executor 总数 | 受队列容量、节点规格和并发任务数约束 |
| `--queue` | YARN 队列 | 按业务优先级和资源池选择 |
| `--conf` | 任意 Spark 配置 | 推荐按作业提交时覆盖 |

```bash
spark-submit \
  --master yarn \
  --deploy-mode cluster \
  --queue root.bigdata \
  --num-executors 10 \
  --executor-cores 4 \
  --executor-memory 8G \
  --conf spark.executor.memoryOverhead=2G \
  --conf spark.sql.shuffle.partitions=400 \
  --conf spark.sql.adaptive.enabled=true \
  --class com.example.Job \
  app.jar
```

### 2.2 Executor 规格怎么选

| 维度 | 过小的问题 | 过大的问题 | 建议 |
|------|------------|------------|------|
| Executor 数量 | 并行度不足 | 调度、心跳、文件句柄压力增大 | 先满足 Core 总数，再看队列容量 |
| Executor Core 数 | 单 Executor 并行能力弱 | HDFS 句柄、GC、磁盘 IO 竞争 | 常用 3 至 5 |
| Executor 内存 | Spill、OOM、频繁 GC | 单次 GC 停顿变长，资源碎片化 | 通过 Web UI 看 Spill 和 GC |
| Driver 内存 | 广播、收集结果、DAG 元数据压力 | 空闲浪费 | 有广播大表或大量 Task 时重点观察 |
| Memory Overhead | 被 YARN 杀容器 | 占用资源较多 | 堆外、JVM 元数据、序列化缓冲要预留 |

> `--executor-memory` 是 JVM 堆内存，不是 Container 总内存。Container 总内存还要加上 `spark.executor.memoryOverhead` 等部分。

### 2.3 资源规划的核心公式

```text
集群可并发 Task 数 ≈ Executor 数 × 每个 Executor 的 Core 数

单 Task 平均处理量 ≈ 单分区数据量

单分区数据量 = 输入数据量 ÷ 输入分区数

Executor 计算内存需求 ≈ 单分区数据量 × 单 Executor 并发 Task 数 × 安全系数
```

> 资源不足时，不要只看 `--executor-memory`。Spill、GC、序列化和 Shuffle 机制都可能放大内存需求。

---

## 3. EXPLAIN 与执行计划诊断 ★★

> 来源：`Spark-优化.md` §2。

### 3.1 EXPLAIN 模式

| 模式 | 输出内容 | 用途 |
|------|----------|------|
| `simple` | 物理执行计划 | 快速看最终如何执行 |
| `extended` | 逻辑计划与物理计划 | 对比优化前后计划 |
| `codegen` | 代码生成结果 | 排查表达式与 WholeStageCodegen |
| `cost` | 优化后的逻辑计划和统计 | 查看 CBO 使用的统计与代价 |
| `formatted` | 分层的物理计划 | 日常诊断首选，信息最易读 |

```scala
spark.sql("""
  SELECT d.deptno, AVG(e.sal) AS avg_sal
  FROM emp e
  JOIN dept d ON e.deptno = d.deptno
  WHERE d.region = 'north'
  GROUP BY d.deptno
""").explain("formatted")
```

### 3.2 重点看什么

| 观察项 | 可能问题 | 处理方向 |
|--------|----------|----------|
| `FileScan` / `Scan` | 扫描分区或列过多 | 分区裁剪、列裁剪、谓词下推 |
| `Exchange` | 产生 Shuffle | 检查 Join、聚合与分区数 |
| `BroadcastExchange` | 小表广播 | 确认广播表是否真的足够小 |
| `SortMergeJoin` | 两张大表 Shuffle 后排序合并 | 评估能否改广播、分桶或 AQE |
| `CartesianProduct` | 笛卡尔积 | 检查 Join 条件是否遗漏 |
| `Sort` | 排序代价大 | 确认业务是否必须全局排序 |
| `AQEShuffleRead` | AQE 动态合并分区 | 观察实际分区是否合理 |
| `skewed` / 长尾 Task | 数据倾斜 | 加盐、拆分热点 Key、开启 AQE 倾斜优化 |

### 3.3 Catalyst 回顾

```text
SQL / DSL
  -> SQL Parser
  -> Unresolved Logical Plan
  -> Analyzer（Catalog / Hive Metastore）
  -> Analyzed Logical Plan
  -> Logical Optimizer（RBO / CBO）
  -> Optimized Logical Plan
  -> Physical Planner（策略 / 代价模型）
  -> Physical Plan
  -> Code Generation
  -> RDD DAG -> Job -> Stage -> Task
```

> EXPLAIN 看的是“计划”，Spark Web UI 看的是“运行事实”。两者必须结合：计划合理但运行慢，往往是数据分布或资源问题；计划不合理，则优先调 SQL 与配置。

---

## 4. JOIN 优化 ★★★

> 来源：`Spark-优化.md` §3。

### 4.1 Join 策略选择总览

```text
小表可广播                         -> Broadcast Hash Join
无明显小表，但可接受内存构建哈希     -> Shuffle Hash Join
两张大表，内存不宽裕                -> Sort Merge Join
两张大表已按 Join Key 分桶          -> Sort Merge Bucket Join
非等值连接                           -> Broadcast Nested Loop Join / Cartesian 风险
```

| 策略 | 核心原理 | 适用条件 | 优点 | 主要风险 |
|------|----------|----------|------|----------|
| Broadcast Hash Join | 小表广播到各 Executor，本地哈希匹配 | 等值连接，小表不超过广播阈值 | 避免大表 Shuffle，通常最快 | 广播表过大导致 Driver 与 Executor OOM |
| Shuffle Hash Join | 按 Key 重分区，小表在分区内建哈希表 | 等值连接，内存可容纳构建侧 | 避免排序，适合中小表 Join | 哈希表内存开销大 |
| Sort Merge Join | 两表按 Key 重分区并排序，双指针合并 | 等值连接，Key 可排序 | 内存友好，稳定 | 排序与 Shuffle 代价高 |
| Sort Merge Bucket Join | 已分桶数据按同桶匹配 | 分桶列与 Join Key 一致，桶数匹配 | 减少 Shuffle 与扫描 | 依赖表的物理设计 |
| Broadcast Nested Loop Join | 广播一侧，嵌套循环匹配 | 非等值连接或缺少等值条件 | 通用性强 | 复杂度高，数据量稍大就危险 |

### 4.2 Broadcast Hash Join

BHJ，也叫 Map 端 Join。核心是把小表广播到所有 Executor，避免大表参与 Shuffle。

执行步骤：

1. 小表汇总到 Driver。
2. Driver 把广播数据分发到 Executor 并缓存。
3. 大表按分区读取。
4. 每个 Executor 在本地用小表哈希表与大表分区数据匹配。

关键参数：

```text
spark.sql.autoBroadcastJoinThreshold
默认 10MB，-1 表示关闭自动广播
```

| 注意事项 | 说明 |
|----------|------|
| 仅适合等值连接 | 一般要求 Join Key 相等 |
| 广播表必须足够小 | 阈值不是绝对安全线，还要看 Executor 内存 |
| 广播是网络密集操作 | 小表会被复制到每个 Executor |
| Driver 也需要容纳小表 | Driver 内存不足时先失败在广播阶段 |
| 左外或右外连接 | 通常只能广播非保留侧，不能随意广播任意一侧 |
| 全外连接 | 常规 BHJ 不支持，需结合版本与其他策略判断 |

```sql
-- 显式提示广播小表
SELECT /*+ BROADCAST(d) */
  f.id, d.name
FROM fact f
JOIN dim d ON f.dim_id = d.id;
```

### 4.3 Shuffle Hash Join

执行步骤：

1. 两表按 Join Key 重分区。
2. 相同 Key 进入同一分区。
3. 每个分区内对较小表构建哈希表。
4. 用大表数据在哈希表中匹配。

| 优点 | 风险 |
|------|------|
| 不需要排序，匹配效率高 | 哈希表常驻内存，构建侧过大会 OOM |
| 适合分区内可容纳的中小表 | 对分区键分布敏感 |
| 支持多数 Join 类型 | 全外连接等类型存在限制 |

> Shuffle Hash Join 的启用与 Spark 版本、Join 类型、构建侧大小和 `spark.sql.join.preferSortMergeJoin` 等配置有关。不要只看“有 Shuffle”就认为策略一定合适。

### 4.4 Sort Merge Join

执行步骤：

1. 两张大表按 Join Key 重分区。
2. 每个分区内按 Join Key 排序。
3. 双指针遍历两个有序分区。
4. Key 相同则输出匹配结果，否则移动较小 Key 的指针。

| 优点 | 风险 |
|------|------|
| 内存友好，数据量大也不易 OOM | Shuffle 与排序成本高 |
| 稳定性高，适合超大表 Join | Join Key 过多或数据分布不均时仍然会慢 |
| 支持多数等值连接类型 | 需要 Key 可排序，且可能产生额外刷盘 |

### 4.5 Sort Merge Bucket Join

SMBJ 是 Sort Merge Join 的分桶优化版本，核心是“分桶 + 排序 + 合并”。

前提思路：

- 两张表按 Join Key 分桶。
- 桶数相等，或在允许合并桶的配置下可合并。
- 分桶列与 Join Key 一致。
- 相同桶的数据可以局部匹配，减少全量 Shuffle 与无关扫描。

分桶的目的：

- 将大表拆解成逻辑上的小表。
- 相同 Key 进入同一桶。
- 联合时只处理同桶数据，减少网络与扫描。

> 分桶设计是建表阶段的一次性投入。若数据更新、桶数变化或两边分桶规则不一致，收益可能消失。

### 4.6 Join 优化决策表

| 数据条件 | 优先策略 | 关键动作 |
|----------|----------|----------|
| 一侧很小 | Broadcast Hash Join | 检查广播阈值，显式 Hint 或调整阈值 |
| 一侧中等，单分区可容纳 | Shuffle Hash Join | 控制构建侧大小，避免 OOM |
| 两侧都大 | Sort Merge Join | 控制 Shuffle 分区数，治理倾斜 |
| 两侧大且已分桶 | Sort Merge Bucket Join | 统一分桶列与桶数 |
| 存在热点 Key | 倾斜 Join 方案 | 拆分热点、加盐、AQE Skew Join |
| 非等值连接 | 评估 Broadcast Nested Loop Join | 尽量补等值条件或提前过滤 |

### 4.7 Join 侧的其他优化

- 先过滤再 Join，减少参与 Shuffle 的数据量。
- 只选择必要列，减少网络与内存开销。
- 避免重复扫描同一张表，必要时缓存中间结果。
- 对倾斜 Key 采样，判断是否适合广播或拆分。
- 检查 Join 键类型是否一致，避免隐式类型转换破坏分区裁剪。
- 小表广播时同时评估 Driver 与 Executor 的内存压力。

---

## 5. SQL 优化 ★★

> 来源：`Spark-优化.md` §4。

### 5.1 分区与分桶

分区和分桶把大规模数据集拆成更小的逻辑单元，减少扫描、降低 Shuffle、提高并行效率。

| 设计 | 作用 | 注意点 |
|------|------|--------|
| 分区 | 按日期、地区等字段目录裁剪 | 分区过细会产生大量小文件 |
| 分桶 | 按 Hash 规则固定划分文件 | 桶数、分桶列和 Join 场景需提前设计 |
| 分区 + 分桶 | 兼具裁剪与 Join 优化 | 写入成本与维护复杂度上升 |

建表或作业设计时要注意：

- 大表按高频过滤字段分区。
- 分区粒度与数据量、文件大小匹配。
- Join Key 与分桶列一致时，才可能触发桶裁剪或桶 Join。
- 不要为了“优化”创建过多小分区。

### 5.2 RBO 规则优化

RBO 是基于固定规则的优化，不依赖表统计信息，常见规则包括：

| 规则 | 作用 |
|------|------|
| 谓词下推 | 尽早过滤数据，减少后续处理量 |
| 列裁剪 | 只读取和传递必要列 |
| 常量折叠 | 编译期计算常量表达式 |
| 分区裁剪 | 只扫描命中分区的文件 |
| 空值传播 | 消除不可能产生结果的表达式 |
| 子查询重写 | 将部分子查询改写为 Join 或更优结构 |
| 算子合并 | 合并相邻投影、过滤等操作 |

### 5.3 CBO 代价优化

CBO 依赖统计信息估算代价，常用于：

- Join 顺序选择。
- Join 策略选择。
- 广播表选择。
- 聚合与过滤基数估算。
- 数据倾斜风险评估。

收集统计信息示例：

```sql
ANALYZE TABLE fact_sales COMPUTE STATISTICS;
ANALYZE TABLE fact_sales COMPUTE STATISTICS FOR COLUMNS product_id, dt;
```

| 条件 | 影响 |
|------|------|
| 统计信息缺失 | CBO 只能使用默认估算，可能选错 Join 策略 |
| 统计信息过时 | 数据增长后代价估算失真 |
| 列统计不可用 | 基数、空值率与直方图不足 |
| 开启 CBO | Spark 3.x 中默认已开启，但仍需保证统计有效 |

### 5.4 SQL 写法优化

| 写法 | 优化建议 |
|------|----------|
| `SELECT *` | 改为只选必要列，配合列裁剪 |
| 大表全扫描 | 增加分区过滤、时间范围过滤 |
| 过滤后 Join | 尽量先过滤再关联 |
| 多次重复子查询 | 提取公共结果并缓存或物化 |
| `OR` 条件跨分区 | 可能破坏分区裁剪，改为 `UNION ALL` 或多段查询 |
| 隐式类型转换 | 保持 Join 键类型一致，避免索引与分区裁剪失效 |
| 大量小文件 | 写入前合并或使用 AQE 合并 Shuffle 分区 |
| 不必要的 `ORDER BY` | 只有业务要求全局有序时才排序 |

---

## 6. Spark 3.x 新特性 ★★

> 来源：`Spark-优化.md` §5。

### 6.1 AQE 自适应查询执行

AQE（Adaptive Query Execution）根据运行时已经完成的 Stage 统计信息，动态调整剩余执行计划。

| 能力 | 作用 | 典型收益 |
|------|------|----------|
| 动态合并 Shuffle 分区 | 小分区自动合并 | 减少小 Task 与调度开销 |
| 动态切换 Join 策略 | 运行时发现一侧变小后改广播或改 Hash Join | 避免预估错误的 Sort Merge Join |
| 动态优化 Join 倾斜 | 自动拆分倾斜分区 | 缓解长尾 Task |

```scala
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
```

使用建议：

- `spark.sql.shuffle.partitions` 可以先设得偏大，再让 AQE 合并小分区。
- AQE 不是“自动解决一切”，输入数据倾斜和错误 SQL 仍要先处理。
- 统计信息质量、算子类型和版本差异都会影响 AQE 效果。

### 6.2 DPP 动态分区裁剪

DPP（Dynamic Partition Pruning）根据运行时推断出的过滤信息，进一步裁剪事实表分区，减少扫描和 I/O。

触发条件：

- 需要裁剪的表必须是分区表，分区字段出现在 Join 的 `ON` 条件中。
- Join 类型通常需要是 `INNER`、`LEFT OUTER`（分区表在右表）、`RIGHT OUTER`（分区表在左表）或 `LEFT SEMI`。
- 另一张表必须存在有效过滤条件。

示例：

```sql
SELECT f.*
FROM fact_sales f
JOIN dim_date d
  ON f.dt = d.dt
WHERE d.year = 2026;
```

如果 `fact_sales` 按 `dt` 分区，`dim_date` 的 `year = 2026` 可在运行时裁剪事实表分区。

```scala
spark.conf.set("spark.sql.optimizer.dynamicPartitionPruning.enabled", "true")
```

### 6.3 Hint 增强

Hint 是用户对优化器的人为干预机制，可以建议 Join 策略、分区数与数据分布方式。

| Hint | 作用 | 使用场景 |
|------|------|----------|
| `BROADCAST` | 建议广播指定表 | 明确的小表 Join |
| `MERGE` | 建议 Sort Merge Join | 两张大表 |
| `SHUFFLE_HASH` | 建议 Shuffle Hash Join | 分区内哈希表可容纳 |
| `SHUFFLE_REPLICATE_NL` | 建议 Shuffle 后复制嵌套循环 Join | 特殊非等值连接 |
| `COALESCE` | 建议合并分区 | 控制输出或读取分区数 |
| `REPARTITION` | 建议重分区 | 调整并行度或均衡数据 |

```sql
SELECT /*+ BROADCAST(dim) */
  f.id, dim.name
FROM fact f
JOIN dim ON f.dim_id = dim.id;
```

> Hint 只是建议，不保证一定被采纳。优化器会检查是否满足策略前提，错误 Hint 可能无效，甚至带来额外开销。

---

## 7. 数据倾斜治理 ★★★

> 来源：`Spark-优化.md` §6。

### 7.1 什么是数据倾斜

数据倾斜是少数 Key 或少数分区承载了远高于平均水平的数据量，导致个别 Task 运行时间极长，成为整个作业的瓶颈。

常见表现：

- 大部分 Task 很快，少数 Task 长时间卡住。
- 某个 Executor 内存压力明显高于其他 Executor。
- Shuffle Read 数据量分布极不均匀。
- 作业总时长被个别 Task 决定。
- 开启 AQE 前出现明显长尾，开启后仍需热点拆分。

### 7.2 单表聚合倾斜：两阶段聚合

核心思路是“加盐局部聚合 + 去盐全局聚合”。

```text
原始 Key -> 随机前缀 Key
         -> 分区内局部聚合
         -> 去掉随机前缀
         -> 全局聚合
```

伪 SQL：

```sql
-- 第一阶段：加随机盐，局部聚合
SELECT
  concat(key, '_', cast(floor(rand() * 10) AS int)) AS salted_key,
  sum(value) AS partial_sum
FROM source_table
GROUP BY concat(key, '_', cast(floor(rand() * 10) AS int));

-- 第二阶段：去盐，全局聚合
SELECT
  regexp_replace(salted_key, '_[0-9]+$', '') AS key,
  sum(partial_sum) AS total
FROM partial_result
GROUP BY regexp_replace(salted_key, '_[0-9]+$', '');
```

适用前提：

- 聚合结果可以拆分再合并。
- 加盐后能够安全去盐。
- 热点 Key 数量可控，加盐倍数不过大。

### 7.3 Join 倾斜

| 方案 | 原理 | 适用场景 | 风险 |
|------|------|----------|------|
| 广播小表 | 把小表放到每个 Executor | 一侧确实很小 | 广播对象过大 OOM |
| 过滤热点 Key | 先单独处理异常 Key | 热点 Key 数量少且业务允许 | 需要额外逻辑拼回结果 |
| 大表加盐、小表扩容 | 热点 Key 拆成多份再关联 | 热点 Key 明确、两侧可复制 | 小表膨胀，需控制倍数 |
| 拆分热点 Key 后单独 Join | 热点与非热点走不同路径 | 极少数超热点 Key | SQL 复杂度增加 |
| AQE Skew Join | Spark 3.x 自动拆分倾斜分区 | 倾斜发现较晚或不想手工改造 | 受版本与配置影响 |
| 提高 Shuffle 并行度 | 增加分区，分散数据 | 轻微倾斜、分区数偏少 | 无法解决单一超热点 Key |

### 7.4 Join 加盐思路

```text
1. 对包含热点 Key 的大表，为热点 Key 拼接随机前缀。
2. 对小表按同样规则扩展，使热点 Key 能被拆出的每个大表分片匹配。
3. 完成 Join 后去掉前缀，得到最终结果。
```

> 加盐不是无条件优化。若随机数参与 Join 条件，必须保证两侧的键扩展规则严格一致，否则会漏匹配或产生重复结果。

### 7.5 其他倾斜方案

- 过滤异常 Key，或把异常 Key 单独落地处理。
- 提高 Shuffle 并行度，避免分区数过少。
- 使用 `reduceByKey` 或 `aggregateByKey` 替代 `groupByKey`。
- 用采样先定位热点 Key，再决定广播、拆分还是过滤。
- 对倾斜结果做容错与幂等设计，避免重跑产生重复数据。

---

## 8. Job 与 Shuffle 优化 ★★

> 来源：`Spark-优化.md` §7-§8。

### 8.1 Map 端优化

| 优化点 | 做法 | 收益 |
|--------|------|------|
| 预聚合 | 使用 `reduceByKey`、`aggregateByKey` 或 SQL HashAggregate | 减少 Shuffle 数据量 |
| 大文件读取 | 合理设置分区与切片大小 | 避免单分区过大 |
| 小文件读取 | 合并小文件，使用 CombineFileInputFormat 类机制 | 降低 Task 数与元数据开销 |
| Map 缓冲区 | 合理增大 Shuffle Write Buffer | 减少磁盘寻址与系统调用 |
| 过滤前移 | 在 Map 端尽早过滤、裁剪列 | 减少后续网络与磁盘数据 |

### 8.2 Reduce 端优化

| 优化点 | 做法 | 注意点 |
|--------|------|--------|
| Reduce 数量 | RDD 调 `spark.default.parallelism`，SQL 调 `spark.sql.shuffle.partitions` | 统一由分区数影响 Task 数 |
| Shuffle Read Buffer | 调整 `spark.reducer.maxSizeInFlight` | 内存充足时可适当增大 |
| 小文件输出 | 控制最终分区数，必要时合并 | 不要把分区数压得过小导致单 Task 过大 |
| 拉取重试 | 调整最大重试次数与等待时间 | 网络抖动时不轻易失败 |
| Bypass | 无需排序和聚合时开启 Bypass | 受分区数阈值限制 |
| 压缩溢写 | 保持 Shuffle Spill 压缩 | 节省磁盘与网络，增加少量 CPU |

### 8.3 Shuffle 参数速查

| 参数 | 默认值或含义 | 优化思路 |
|------|--------------|----------|
| `spark.sql.shuffle.partitions` | 默认 200 | 只影响 SQL/DataFrame/Dataset；AQE 可动态合并 |
| `spark.default.parallelism` | 未设置时按运行环境 Core 数推导 | 控制 RDD Shuffle 与默认并行度 |
| `spark.shuffle.file.buffer` | 默认 32KB | 适当增大可提高 Shuffle Write 效率 |
| `spark.reducer.maxSizeInFlight` | 默认 48MB | 内存充足时增大可减少拉取次数 |
| `spark.shuffle.io.maxRetries` | 默认 3 | 网络不稳定时可调大，但会增加故障等待 |
| `spark.shuffle.io.retryWait` | 默认 5s | 适当调整拉取失败等待 |
| `spark.shuffle.sort.bypassMergeThreshold` | 默认 200 | 非聚合且分区数较少时可走 Bypass |
| `spark.shuffle.spill.compress` | 默认 true | 通常保持开启 |

### 8.4 数据本地化

| 级别 | 含义 | 性能 |
|------|------|------|
| `PROCESS_LOCAL` | 数据和 Task 在同一进程 | 最好 |
| `NODE_LOCAL` | 数据和 Task 在同一节点 | 较好 |
| `RACK_LOCAL` | 数据和 Task 在同一机架 | 一般 |
| `ANY` | 任意节点 | 最差 |

```scala
spark.conf.set("spark.locality.wait", "3s")
spark.conf.set("spark.locality.wait.process", "60s")
spark.conf.set("spark.locality.wait.node", "30s")
spark.conf.set("spark.locality.wait.rack", "20s")
```

### 8.5 网络等待与容错

```bash
--conf spark.network.timeout=300s
```

当 Shuffle Fetch、心跳或文件拉取频繁超时，可结合集群网络、GC 和磁盘状况调整网络超时。单纯放大超时只是兜底，不能替代根因定位。

---

## 9. 代码优化 ★

> 来源：`Spark-优化.md` §9。

| 优化项 | 推荐做法 | 说明 |
|--------|----------|------|
| 避免重复 RDD | 相同数据链只构建一次 | 防止重复计算与重复 Shuffle |
| 持久化复用 | 多次使用的 RDD / DataFrame 调 `cache` 或 `persist` | 由 Action 触发，失效后手动 `unpersist` |
| 广播变量 | 小字典、小表、正则、配置使用广播 | 减少每个 Task 的变量副本 |
| 减少 Shuffle | 能过滤先过滤，能 Map 端聚合先聚合 | Shuffle 是主要瓶颈 |
| Map 端预聚合 | 用 `reduceByKey`、`aggregateByKey` | 替代 `groupByKey + sum` |
| 高性能算子 | `mapPartitions`、`foreachPartition`、`coalesce`、`repartitionAndSortWithinPartitions` | 注意 OOM 与分区均衡 |
| 序列化 | 使用 Kryo Serializer | 对象复杂时收益明显 |
| 数据结构 | 避免大量小对象与嵌套包装 | 降低 GC 压力 |
| 高性能库 | 可使用 `fastutil` | 减少基础集合的内存与 GC 开销 |
| 资源释放 | 不再使用的缓存及时 `unpersist` | 避免 Storage Memory 长期占用 |

### 9.1 常用算子优化对照

| 原始写法 | 优化写法 | 原因 |
|----------|----------|------|
| `groupByKey + sum` | `reduceByKey` | Map 端预聚合，减少 Shuffle |
| `map` + 频繁资源创建 | `mapPartitions` | 每个分区初始化一次资源 |
| `foreach` + 连接外部系统 | `foreachPartition` | 每个分区共享连接 |
| `filter` 后分区过少 | `coalesce` 或 `repartition` | 减少小 Task，注意均衡 |
| `repartition + sort` | `repartitionAndSortWithinPartitions` | 一次 Shuffle 完成分区和排序 |
| `collect` 大结果 | `take` / `saveAsTextFile` | 避免 Driver OOM |
| 默认 Java 序列化 | Kryo | 更紧凑、更快的对象序列化 |

### 9.2 Kryo 配置

```scala
val conf = new SparkConf()
  .set("spark.serializer", "org.apache.spark.serializer.KryoSerializer")
  .registerKryoClasses(Array(classOf[User], classOf[Order]))
```

> Kryo 需要注册自定义类型，否则运行时可能按完整类名写入并带来额外开销。升级依赖或变更类结构后，也要回归序列化兼容性。

---

## 10. 优化排查顺序与清单 ★★

### 10.1 推荐排查顺序

1. **看业务语义**：是否真的需要全量扫描、全局排序、全量收集和重复计算。
2. **看数据模型**：分区、分桶、文件大小、列类型和统计信息是否合理。
3. **看执行计划**：扫描、Exchange、Join、Sort、AQE 是否按预期出现。
4. **看运行指标**：Task 时长分布、Shuffle Read/Write、Spill、GC、CPU、内存。
5. **减少扫描与 Shuffle**：过滤前移、列裁剪、谓词下推、预聚合。
6. **治理倾斜**：采样式定位热点 Key，选择广播、加盐、拆分或 AQE。
7. **调整分区与并行度**：分区数与 Core 总数匹配，避免小任务和单 Task 过大。
8. **调整资源**：Executor 数、Core 数、内存、Overhead 与队列容量。
9. **优化代码与序列化**：缓存、广播、Kryo、高性能算子与数据结构。
10. **回归验证**：对比基线，确认时长、资源、正确性与稳定性同时改善。

### 10.2 上线前检查表

| 检查项 | 通过标准 |
|--------|----------|
| 分区裁剪 | 只扫描业务需要的数据分区 |
| 列裁剪 | 没有无意义的 `SELECT *` |
| Join 策略 | 小表广播、大表 Join 策略合理 |
| Shuffle 分区 | 分区数与数据量和 Core 数匹配 |
| 数据倾斜 | 长尾 Task 在可接受范围内 |
| 内存与 Spill | 无频繁 Spill，GC 时间可控 |
| 小文件 | 输出文件大小和数量可接受 |
| 资源 | Executor、Core、内存与队列容量匹配 |
| 容错 | 重试、超时、幂等与失败恢复已考虑 |
| 回归 | 有基线和压测结果，无正确性回归 |

---

## 11. 易错点与概念辨析 ★★

| 易错点 | 正确理解 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| 只看 Spark 参数不看 SQL | SQL 与数据模型决定大部分数据量 | 先加 Executor、内存 | 资源无法弥补扫描与 Shuffle |
| 认为广播阈值越大越好 | 广播是每个 Executor 一份 | 盲目把阈值调到很大 | 网络复制与 Executor 内存会爆炸 |
| 认为 AQE 可以自动救一切 | AQE 根据运行时统计改写计划 | 不做数据治理和 SQL 优化 | 极端热点与错误逻辑仍会慢 |
| 混淆 DPP 与 AQE | DPP 是动态分区裁剪，AQE 是自适应执行 | 把两者当作同一参数 | 二者目标与触发条件不同 |
| 认为分区越多越快 | 分区过多会产生大量小 Task | 盲目把 Shuffle 分区设得极大 | 调度、元数据和 IO 成本上升 |
| 认为 Bypass 一定更快 | Bypass 只适合特定非聚合场景 | 所有 Shuffle 都追求 Bypass | 聚合类 Shuffle 需要排序或合并 |
| 认为缓存一定提升性能 | 缓存也要内存、序列化和淘汰成本 | 所有 RDD 都 `cache` | 只对重复使用数据有意义 |
| 混淆 SQL 与 RDD 并行度参数 | `spark.sql.shuffle.partitions` 管 SQL | 用它调 RDD 分区 | 两个参数作用域不同 |
| 只看平均 Task 时长 | 倾斜要看最长尾 Task | 看到平均正常就认为无问题 | 总时长常由最慢 Task 决定 |
| 一次性修改多个参数 | 无法知道收益来自哪里 | 同时改资源、SQL、序列化 | 缺少对照实验与基线 |

### 11.1 Broadcast Hash Join vs Sort Merge Join

| 维度 | Broadcast Hash Join | Sort Merge Join |
|------|---------------------|-----------------|
| 适用数据 | 一侧小表 | 两张大表 |
| 是否 Shuffle 大表 | 否 | 是 |
| 主要开销 | 广播和内存 | Shuffle 与排序 |
| 主要风险 | 广播表过大 OOM | Shuffle 与长尾 |
| 典型配置 | 广播阈值、Hint | 分区数、AQE、分桶 |

### 11.2 RBO vs CBO

| 维度 | RBO | CBO |
|------|-----|-----|
| 依据 | 固定规则 | 统计信息与代价 |
| 是否依赖表统计 | 不依赖 | 强依赖 |
| 典型优化 | 谓词下推、列裁剪、常量折叠 | Join 顺序、Join 策略、广播选择 |
| 风险 | 规则固定，可能缺少数据视角 | 统计过时会导致错误估算 |

### 11.3 单表倾斜 vs Join 倾斜

| 维度 | 单表聚合倾斜 | Join 倾斜 |
|------|--------------|-----------|
| 根因 | 少数 Key 的 Value 过多 | 少数 Join Key 的匹配量过多或分布不均 |
| 典型方案 | 两阶段聚合、加盐 | 广播、拆分热点、扩容小表、AQE |
| 主要风险 | 加盐与去盐逻辑错误 | 漏匹配、重复匹配或小表膨胀 |

---

## 12. 一页速记

1. 优化顺序：减少扫描、减少 Shuffle、治理倾斜、调分区、调资源、调代码。
2. 执行计划首选 `explain("formatted")`，同时结合 Web UI 观察运行事实。
3. 小表广播，大表排序合并，已分桶大表用桶 Join。
4. `spark.sql.autoBroadcastJoinThreshold` 默认 10MB，广播过大反而 OOM。
5. AQE 三件事：合并 Shuffle 分区、切 Join 策略、优化 Join 倾斜。
6. DPP 依赖分区表、Join 条件与过滤条件，用于运行时分区裁剪。
7. 单表倾斜用两阶段聚合，Join 倾斜用广播、拆分热点或加盐扩容。
8. `spark.sql.shuffle.partitions` 管 SQL，`spark.default.parallelism` 管 RDD。
9. 能用 `reduceByKey` 或预聚合，就不要把全量数据 `groupByKey`。
10. 广播变量、缓存、Kryo、高性能算子与数据结构是代码层的常规收益点。

> 收束关系：本篇把 [Spark Core](/bigdata/spark-core) 的执行机制和 [Spark SQL](/bigdata/spark-sql) 的 Catalyst 计划连接成一条优化链路。真正有效的调优，不是背参数，而是能定位数据量、Shuffle、倾斜、资源和代码各自贡献了多少成本。
