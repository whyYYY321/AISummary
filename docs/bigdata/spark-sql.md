# Spark SQL 知识总结 - 2026-09-27

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段一面试真题](/bigdata/interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [Spark Core](/bigdata/spark-core) | 前置：Spark SQL 最终仍会落到 RDD、Stage、Task 与 Shuffle |
| [Hive 知识总结](/bigdata/hive) | 前置与对比：Hive 元数据、HQL、分区分桶、UDF 与数据仓库思维 |
| [MapReduce 知识总结](/bigdata/mapreduce) | 对比：Hive on Spark、Spark on Hive 与执行引擎演进 |
| [YARN 知识总结](/bigdata/yarn) | 前置：Spark SQL 作业通过 YARN 调度资源 |
| [HDFS 知识总结](/bigdata/hdfs) | 前置：数据读取、写入和 Hive 表 LOCATION 的存储基础 |
| [Scala 基础语法](/bigdata/scala-basic) | 前置：Spark SQL 的 Dataset、UDF、隐式转换依赖 Scala 类型系统 |
| [Spark 优化](/bigdata/spark-optimize) | 后续：Catalyst、Join、AQE、DPP 与 SQL 调优 |

> 来源：`Spark-SQL.md`（用户提供的大纲）§1-§8。
> 阶段定位：Spark SQL 把结构化数据统一到 DataFrame 与 Dataset 之上，通过 Catalyst 优化器生成可执行的 Spark 作业。它是“SQL 表达计算”与“Spark 分布执行”之间的桥。

---

## 1. Spark SQL 与 Shark ★

> 来源：`Spark-SQL.md` §1。

### 1.1 两代 SQL on Spark 方案

| 维度 | Shark（Hive on Spark） | Spark SQL（Spark on Hive） |
|------|------------------------|----------------------------|
| 主体 | Hive 为主体 | Spark 为主体 |
| SQL 解析 | Hive 负责解析 HQL | Spark 负责解析与执行 SQL |
| 元数据 | Hive Metastore | 可选使用 Hive Metastore |
| 执行引擎 | 把 Hive 的执行引擎替换为 Spark | Spark 原生 Catalyst 与 Tungsten 等机制 |
| 语法 | 以 HQL 语义为中心 | Spark SQL 语法，兼容大部分 Hive 语义 |
| 部署复杂度 | 较高 | 相对简单 |
| 扩展性 | 与 Hive 体系耦合较深 | 编程接口更灵活，服务多种数据处理需求 |

### 1.2 一句话区分

```text
Hive on Spark：Hive 负责解析、管理和调度，Spark 只是更快的执行引擎。
Spark on Hive：Spark 负责解析、优化和执行，Hive 主要提供元数据。
```

> “Spark on Hive”并不意味着 Spark 必须依赖 Hive 才能运行。Hive 集成只是让 Spark SQL 可以读取和写入 Hive Metastore 中的表。

---

## 2. 数据模型：RDD、DataFrame、Dataset ★★★

> 来源：`Spark-SQL.md` §2。

### 2.1 DataFrame

DataFrame 是不可变的分布式数据集合，并带有 Schema。Schema 描述字段名、字段类型以及是否允许为空，因此 DataFrame 可以类比为数据库中的一张表，也可以看作带有结构化元数据的 RDD。

DataFrame 的核心价值：

- 支持结构化查询和 DSL 操作。
- 可以交给 Catalyst 优化。
- 可以与 SQL、Hive 表、JDBC、文件数据源统一交互。
- 底层仍由 RDD 与分区、Stage、Task 执行模型承载。

### 2.2 Dataset

Dataset 是 Spark 1.6 引入的接口，在 Spark 2.0 后与 DataFrame 逐步统一。Dataset 兼具：

- RDD 的强类型优势，可以在编译期检查部分类型错误。
- Spark SQL 的 Schema 与 Catalyst 优化能力。
- `map`、`flatMap`、`filter` 等类型安全的转换能力。

在 Spark 2.x 及之后：

```text
DataFrame = Dataset[Row]
```

DataFrame 是“行对象弱类型字段访问”的结构化视图；Dataset 则是“带具体类型”的结构化数据集。

### 2.3 RDD、DataFrame、Dataset 对比

| 对比项 | RDD | DataFrame | Dataset |
|--------|-----|-----------|---------|
| 不可变性 | 是 | 是 | 是 |
| 分区 | 是 | 是 | 是 |
| Schema | 无 | 有 | 有 |
| 类型 | 编译期强类型 | 字段按 Row 访问，字段错误多在运行期暴露 | 编译期强类型 |
| 查询优化器 | 无 Catalyst | 有 Catalyst | 有 Catalyst |
| API 级别 | 底层 API | 高层结构化 API | DataFrame 的强类型扩展 |
| 语法错误 | 编译期 | 编译期 | 编译期 |
| 字段或分析错误 | 编译期或运行期 | 可能在运行期暴露 | 多数可在编译期发现 |
| 适用场景 | 精细控制底层计算 | SQL、动态 Schema、结构化分析 | 领域对象、类型安全处理 |

### 2.4 选择建议

| 场景 | 推荐 |
|------|------|
| 需要精细控制分区、血缘、底层算子 | RDD |
| 使用 SQL 或结构化 DSL 做分析 | DataFrame |
| 需要类型安全的领域对象处理 | Dataset |
| 数据源 Schema 固定且需要编译期约束 | Dataset |
| Schema 动态变化、字段由运行时决定 | DataFrame |
| 与 Hive、JDBC、Parquet、ORC 交互 | DataFrame / Dataset |

> “Dataset 性能一定比 DataFrame 更好”并不严谨。二者共享 Catalyst 与 Tungsten 执行体系，性能通常接近。真正的选择标准是类型安全、开发体验和 Schema 动态程度。

---

## 3. Catalyst 执行流程 ★★★

> 来源：`Spark-SQL.md` §3。

DataFrame 与 Spark SQL 都是惰性执行。SQL 或 DSL 先被解析为逻辑计划，再由 Catalyst 优化并生成物理计划，最终转成 RDD 的 DAG 执行。

```mermaid
flowchart LR
    A["SQL / DataFrame DSL"] --> B["SQL Parser<br/>词法与语法解析"]
    B --> C["Unresolved Logical Plan<br/>未绑定逻辑计划"]
    C --> D["Analyzer<br/>结合 Catalog / Metastore"]
    D --> E["Analyzed Logical Plan<br/>已分析逻辑计划"]
    E --> F["Logical Optimizer<br/>规则优化"]
    F --> G["Optimized Logical Plan<br/>优化后逻辑计划"]
    G --> H["Physical Planner<br/>策略与代价模型"]
    H --> I["Physical Plan<br/>物理执行计划"]
    I --> J["Code Generation<br/>生成 Java 字节码"]
    J --> K["RDD DAG<br/>Job / Stage / Task"]
```

### 3.1 解析阶段

SQL Parser 对 SQL 进行词法和语法解析，生成未绑定的逻辑执行计划。此时主要检查语法结构，尚未完全确认表、字段等元数据是否存在。

### 3.2 分析阶段

Analyzer 使用 Analysis Rules，并结合 Catalog 或 Hive Metastore 信息：

- 检查表是否存在。
- 检查字段是否存在。
- 解析别名、类型与函数。
- 把未绑定逻辑计划编译为已分析的逻辑计划。

### 3.3 逻辑优化阶段

Logical Optimizer 使用优化规则把已分析逻辑计划变成优化后逻辑计划，常见规则包括：

- 谓词下推。
- 列裁剪。
- 常量折叠。
- 分区裁剪。
- 子查询重写。
- Join 顺序与策略选择。
- 空值传播优化。

### 3.4 物理计划阶段

Physical Planner 使用 Planning Strategies 把逻辑计划转换成多个物理计划，再依据统计信息、代价模型和配置选择较优方案。

### 3.5 代码生成与执行阶段

Code Generation 会把部分查询生成 Java 字节码，减少虚函数调用和中间对象创建。最终物理计划转换为 RDD 的 DAG，由 DAGScheduler 划分 Stage，再由 TaskScheduler 分发 Task。

### 3.6 常见误解

| 误解 | 正确理解 |
|------|----------|
| Catalyst 能修复所有低效 SQL | Catalyst 只能按规则优化，无法弥补错误的数据模型和极端倾斜 |
| 有优化器就不需要看执行计划 | 仍需用 `EXPLAIN` 确认扫描量、Join 策略、Shuffle 与分区 |
| 逻辑计划就是实际执行计划 | 逻辑计划描述“要算什么”，物理计划才描述“怎么执行” |
| DataFrame 没有 RDD | DataFrame 底层仍会转换为 RDD 作业 |

---

## 4. SparkSession 与模型互转 ★★

> 来源：`Spark-SQL.md` §4。

### 4.1 创建 SparkSession

```scala
import org.apache.spark.sql.SparkSession

val spark = SparkSession.builder()
  .master("local[*]")
  .appName("SparkSQLDemo")
  .config("spark.sql.shuffle.partitions", "4")
  .getOrCreate()
```

需要 Hive 支持时：

```scala
val spark = SparkSession.builder()
  .appName("OuterHiveDemo")
  .enableHiveSupport()
  .getOrCreate()
```

### 4.2 RDD、DataFrame、Dataset 互转

```scala
import spark.implicits._

case class User(name: String, age: Int)

val pairRdd = spark.sparkContext.parallelize(
  List(("zhangsan", 20), ("lisi", 22))
)

// RDD[Tuple] -> DataFrame
val df = pairRdd.toDF("name", "age")

// DataFrame -> RDD[Row]
val rowRdd = df.rdd

// RDD[User] -> Dataset[User]
val userRdd = spark.sparkContext.parallelize(
  List(User("zhangsan", 20), User("lisi", 22))
)
val ds = userRdd.toDS()

// Dataset[User] -> RDD[User]
val fromDs = ds.rdd

// DataFrame -> Dataset[User]
val userDs = df.as[User]

// Dataset[User] -> DataFrame
val fromUserDs = userDs.toDF()
```

> 在 IDEA 中开发 Spark SQL 时，模型互转通常需要 `import spark.implicits._`，它提供 Encoder 与 `toDF`、`toDS` 等隐式转换。

---

## 5. DSL 领域特定语言 ★★

> 来源：`Spark-SQL.md` §5。

### 5.1 Action 与结果查看

| 方法 | 作用 | 注意点 |
|------|------|--------|
| `show(numRows, truncate, vertical)` | 显示部分数据 | 默认行数与列宽有截断，不能替代 `collect` |
| `collect` | 收集全部结果到 Driver | 数据量大时易 OOM |
| `describe` | 查看统计摘要 | 常用于快速数据画像 |
| `first` / `head` | 返回首行 | 小结果，适合调试 |
| `take(n)` | 返回前 n 行 | 返回数组，触发计算 |

```scala
df.show(numRows = 20, truncate = 50, vertical = true)
df.describe("age").show()
df.select("name").take(5).foreach(println)
```

### 5.2 常见查询操作

```scala
// 基本查询
df.select("name", "age").show()

// 条件查询
df.filter($"age" >= 20).show()
df.where("age >= 20").show()

// 排序
df.orderBy($"age".desc).show()

// 分组聚合
df.groupBy("age").count().show()

// 去重
df.distinct().show()

// 分页
df.limit(10).show()

// 合并
val unionDf = df.union(otherDf)

// Join
val joined = df.join(otherDf, Seq("id"), "left")
```

### 5.3 列操作

```scala
import org.apache.spark.sql.functions._

// 添加列，或当列存在时替换列
val withLevel = df.withColumn("level", lit(1))

// 修改列类型
val casted = df.withColumn("age", col("age").cast("Int"))

// 重命名列
val renamed = df.withColumnRenamed("name", "user_name")

// 删除一列或多列
val dropped = df.drop("age")
val droppedMulti = df.drop("age", "level")
```

列操作返回新的 DataFrame，原 DataFrame 不会被修改。

### 5.4 DataFrame 与 SQL 混用

```scala
df.createOrReplaceTempView("user_view")

spark.sql("""
  SELECT age, COUNT(*) AS cnt
  FROM user_view
  GROUP BY age
  ORDER BY cnt DESC
""").show()
```

临时视图只在当前 SparkSession 内有效；需要跨会话共享时应使用 Hive 表或持久化表。

---

## 6. 自定义函数 ★

> 来源：`Spark-SQL.md` §6。

### 6.1 UDF、UDAF、UDTF 的区别

| 类型 | 输入输出关系 | 含义 | 典型用途 |
|------|--------------|------|----------|
| UDF | 一对一 | 普通标量函数，一行输入返回一个结果 | 字符串清洗、字段派生 |
| UDAF | 多对一 | 聚合函数，多行输入返回一个聚合结果 | 自定义平均值、加权求和 |
| UDTF | 一对多 | 表生成函数，一行输入可展开为多行 | 拆分数组、解析复杂字符串 |

> 源大纲把 UDTF 写成“聚合函数，多进一出”，这是不准确的。UDTF 的关键是“一行进、多行出”，属于表生成函数。

### 6.2 注册和使用 UDF

```scala
import org.apache.spark.sql.functions._

val helloUdf = udf((name: String) => "Bravo! " + name)
df.withColumn("greeting", helloUdf(col("name"))).show()

spark.udf.register("HELLO", (name: String) => "Bravo! " + name)
spark.sql("SELECT name, HELLO(name) AS greeting FROM user_view").show()
```

SQL 注册的 UDF 可以通过 SQL 调用；DataFrame DSL 中也可以使用 `udf` 包装函数后配合 `withColumn`。

### 6.3 UDAF 与 UDTF 的使用注意

- UDAF 适合无法用内置聚合表达的复杂聚合逻辑，但通常比内置函数慢。
- UDTF 适合一行展开为多行的场景，例如把 JSON 数组或数组字段展开。
- 自定义函数应尽量使用强类型输入输出，避免在函数中抛出难以定位的空指针或类型转换异常。
- 能用内置函数时优先使用内置函数，因为 Catalyst 和代码生成对内置函数的优化更充分。

---

## 7. 数据读取与保存 ★

> 来源：`Spark-SQL.md` §7。

### 7.1 读取数据

```scala
val parquetDf = spark.read.format("parquet").load("hdfs:///data/parquet")
val jsonDf = spark.read.format("json").load("hdfs:///data/json")
val orcDf = spark.read.format("orc").load("hdfs:///data/orc")
val textDf = spark.read.format("text").load("hdfs:///data/text")

val csvDf = spark.read
  .option("header", "true")
  .option("inferSchema", "true")
  .csv("hdfs:///data/csv")
```

| 格式 | 特点 | 适用场景 |
|------|------|----------|
| Parquet | 列式、压缩好、支持 Schema | 数仓分析首选之一 |
| ORC | 列式、压缩与统计信息优秀 | Hive 生态常用 |
| JSON | 半结构化、读取灵活 | 日志、接口数据 |
| CSV | 文本、可读性好 | 交换数据、简单导入 |
| Text | 纯文本按行读取 | 文本处理、WordCount |
| JDBC | 通过数据库驱动读写 | 与 MySQL、PostgreSQL 等交互 |

### 7.2 写出数据

```scala
import org.apache.spark.sql.SaveMode

// 默认是 parquet
df.write
  .mode(SaveMode.Overwrite)
  .save("hdfs:///data/write/parquet")

// CSV，并写表头
df.write
  .format("csv")
  .mode(SaveMode.Append)
  .option("header", "true")
  .save("hdfs:///data/write/csv")

// JSON
df.write
  .format("json")
  .mode(SaveMode.ErrorIfExists)
  .save("hdfs:///data/write/json")

// ORC
df.write
  .format("orc")
  .mode(SaveMode.Ignore)
  .save("hdfs:///data/write/orc")
```

### 7.3 SaveMode 对比

| 模式 | 目标已存在时的行为 | 风险 |
|------|--------------------|------|
| `Overwrite` | 覆盖已有数据 | 可能误删目标数据 |
| `Append` | 追加写入 | 需保证 Schema 与分区布局兼容 |
| `ErrorIfExists` | 直接报错，Spark 默认模式 | 最安全，但需要显式处理 |
| `Ignore` | 目标存在时忽略本次写入 | 容易误以为数据已经写入 |

### 7.4 读写 JDBC

```xml
<dependency>
  <groupId>mysql</groupId>
  <artifactId>mysql-connector-java</artifactId>
  <version>8.0.28</version>
</dependency>
```

```scala
val jdbcOptions = Map(
  "driver" -> "com.mysql.cj.jdbc.Driver",
  "url" -> "jdbc:mysql://127.0.0.1:3306/spark",
  "dbtable" -> "t_user",
  "user" -> "root",
  "password" -> "123456"
)

// 写出到 JDBC，目标表可自动创建
df.write
  .format("jdbc")
  .options(jdbcOptions)
  .mode(SaveMode.Overwrite)
  .save()

// 从 JDBC 读取
val mysqlDf = spark.read
  .format("jdbc")
  .options(jdbcOptions)
  .load()

mysqlDf.show()
```

> JDBC 写出时，目标表列类型、主键、索引和事务能力不一定能由 Spark 自动满足。生产环境应显式设计表结构并控制写入并发。

---

## 8. 与 Hive 集成 ★★

> 来源：`Spark-SQL.md` §8。

### 8.1 配置文件

Maven 项目的 `resources` 目录通常需要放入：

- Hadoop：`core-site.xml`、`hdfs-site.xml`、`mapred-site.xml`、`yarn-site.xml`。
- 日志：`log4j.properties`。
- Hive：`hive-site.xml`。

### 8.2 Maven 依赖

```xml
<dependency>
  <groupId>org.apache.spark</groupId>
  <artifactId>spark-core_2.12</artifactId>
  <version>3.3.2</version>
</dependency>
<dependency>
  <groupId>org.apache.spark</groupId>
  <artifactId>spark-sql_2.12</artifactId>
  <version>3.3.2</version>
</dependency>
<dependency>
  <groupId>org.apache.spark</groupId>
  <artifactId>spark-hive_2.12</artifactId>
  <version>3.3.2</version>
</dependency>
<dependency>
  <groupId>org.apache.hive</groupId>
  <artifactId>hive-exec</artifactId>
  <version>3.1.3</version>
</dependency>
```

### 8.3 开启 Hive 支持并查询

```scala
val spark = SparkSession.builder()
  .appName("OuterHiveDemo")
  .config("spark.sql.shuffle.partitions", "4")
  .enableHiveSupport()
  .getOrCreate()

spark.sparkContext.setLogLevel("ERROR")

spark.sql("USE scott")
spark.sql("""
  SELECT deptno, AVG(sal) AS avg_sal
  FROM emp
  GROUP BY deptno
""").show()

spark.stop()
```

### 8.4 提交到 YARN

```bash
/opt/spark/bin/spark-submit \
  --master yarn \
  --deploy-mode cluster \
  --queue default \
  --driver-memory 1G \
  --driver-cores 1 \
  --executor-memory 1G \
  --executor-cores 1 \
  --num-executors 2 \
  --conf spark.sql.shuffle.partitions=4 \
  --name SparkSQLTest \
  --class com.example.hive.OuterHiveDemo \
  hdfs:///spark/jobs/spark-sql-demo.jar
```

> `spark.sql.shuffle.partitions` 只控制 Spark SQL 中 DataFrame、Dataset 的 Shuffle 分区数，不控制 RDD 的 `spark.default.parallelism`。

---

## 9. Spark ThriftServer ★

> 来源：`Spark-SQL.md` §8.1。

### 9.1 HiveServer2 与 Spark ThriftServer

| 维度 | HiveServer2 | Spark ThriftServer |
|------|-------------|--------------------|
| 本质 | Hive 的 JDBC/ODBC 服务进程 | 一个长期运行的 Spark Application |
| 接收请求 | JDBC/ODBC 客户端 | JDBC/ODBC 客户端 |
| 执行位置 | 提交到 YARN 等资源框架执行 | 通常在当前 Spark Application 内执行 |
| 资源要求 | 由每次提交的作业决定 | Application 需要足够的常驻与弹性资源 |
| 典型用途 | Hive 查询服务 | Spark SQL 交互式查询服务 |

### 9.2 启动与停止

```bash
sbin/start-thriftserver.sh \
  --hiveconf hive.server2.thrift.port=10015 \
  --master yarn \
  --deploy-mode client \
  --queue default \
  --driver-cores 1 \
  --driver-memory 512M \
  --num-executors 1 \
  --executor-cores 1 \
  --executor-memory 1G

sbin/stop-thriftserver.sh
```

### 9.3 使用 Beeline 连接

```bash
# 使用 Spark 自带 beeline
bin/beeline -u jdbc:hive2://node01:10015 -n root

# 使用 Hive 自带 beeline 连接同一端口也可以
hive/bin/beeline -u jdbc:hive2://node01:10015 -n root
```

> ThriftServer 的资源需要提前规划。如果长期服务资源不足，会出现查询排队、Executor 抢占失败或应用级 OOM。

---

## 10. 写入 Hive 的三种路径 ★★

> 来源：`Spark-SQL.md` §8.3。

### 10.1 SQL 导出或建表

```sql
-- 导出到本地文件系统
INSERT OVERWRITE LOCAL DIRECTORY '/root/user'
SELECT * FROM t_user;

-- 导出到 HDFS
INSERT OVERWRITE DIRECTORY '/bd/export/user'
SELECT * FROM t_user;

-- 通过查询创建表
CREATE TABLE IF NOT EXISTS table_name AS
SELECT * FROM t_user;
```

### 10.2 insertInto

```scala
df.write.mode(SaveMode.Append).insertInto("target_table")
```

特点：

- 目标表必须已存在，否则报错。
- 按列位置写入，不按列名匹配。
- DataFrame 或 Dataset 的 Schema 必须与目标表兼容。
- 适合明确知道目标表结构，且希望复用已有表定义的场景。

### 10.3 saveAsTable

```scala
df.write.mode(SaveMode.Overwrite).saveAsTable("target_table")
```

特点：

- 表不存在时会创建表并写入数据。
- 表存在且模式为 `Overwrite` 时，可能用新 Schema 覆盖表。
- 表存在且模式为 `Append` 时，Schema 需要与目标表兼容。
- 适合需要由 Spark 管理表结构或元数据的场景。

### 10.4 三种路径对比

| 方式 | 表不存在时 | 表已存在时 | 匹配方式 |
|------|------------|------------|----------|
| SQL CTAS | 创建表 | 需自行处理冲突 | SQL 语义 |
| `insertInto` | 报错 | 追加或按模式处理 | 按列位置 |
| `saveAsTable` | 创建表 | 覆盖或追加 | 按列名与 Schema |

---

## 11. 执行 SQL 文件

> 来源：`Spark-SQL.md` §8.4。

```bash
$SPARK_HOME/bin/spark-sql \
  --master yarn \
  --deploy-mode client \
  --queue default \
  --driver-cores 1 \
  --driver-memory 512M \
  --num-executors 1 \
  --executor-cores 1 \
  --executor-memory 1G \
  -f /path/to/job.sql
```

`spark-sql -f` 适合执行一组固定 SQL 脚本。生产环境通常还会配合调度系统、参数模板与失败重试策略。

---

## 12. 易错点与概念辨析 ★★

| 易错点 | 正确理解 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| 把 Shark 当成 Spark SQL | Shark 是 Hive on Spark，Spark SQL 是 Spark 原生 SQL 引擎 | 混淆解析器、元数据和执行主体 | 两者的主体与执行链路不同 |
| 认为 DataFrame 没有 Schema | DataFrame 有列名、类型和空值信息 | 直接按下标访问字段却不校验 | DataFrame 是结构化视图 |
| 认为 Dataset 一定比 DataFrame 快 | 二者共享 Catalyst 与执行引擎 | 为了“性能”强行使用 Dataset | 类型安全与性能不是同一维度 |
| 把字段错误都当成编译期错误 | DataFrame 字段分析可能延迟到运行期 | SQL 写错列名才在运行时发现 | Schema 解析由 Analyzer 完成 |
| 把 UDTF 当成聚合函数 | UDTF 是一行进、多行出 | 用它做多行聚合成一行 | UDTF 是表生成函数 |
| 认为 `collect` 没有风险 | 结果会汇总到 Driver | 大结果集导致 Driver OOM | Driver 资源和网络都有限 |
| 认为 `Overwrite` 会自动保护数据 | 它是覆盖语义 | 误删目标目录或表 | 生产写入必须确认目标和版本 |
| 认为 `enableHiveSupport` 必然连接 Hive | 它只是开启 Hive 兼容与会话支持 | 配置错误时误判为 Hive 问题 | 还需要 `hive-site.xml` 和 Metastore |
| 混淆 ThriftServer 与 HiveServer2 | 二者都提供 JDBC 服务，但执行主体不同 | 按 Hive 的部署经验直接排障 | Spark ThriftServer 是 Spark Application |
| 认为 Catalyst 能自动解决数据倾斜 | 优化器能改写计划，但不能凭空均衡热点 Key | 不加干预直接跑倾斜 SQL | 数据分布问题需要结合策略与 AQE |

### 12.1 insertInto vs saveAsTable

| 维度 | `insertInto` | `saveAsTable` |
|------|--------------|---------------|
| 目标表不存在 | 报错 | 自动创建 |
| 列匹配 | 按位置 | 按名称或 Schema |
| 覆盖语义 | 依赖目标表与写入方式 | 可用 `Overwrite` 覆盖表 |
| 适合场景 | 目标表结构固定 | 由 Spark 管理表结构 |

### 12.2 DataFrame vs Dataset

| 维度 | DataFrame | Dataset |
|------|-----------|---------|
| 类型 | `Dataset[Row]` | 具体类型 `Dataset[T]` |
| 类型安全 | 字段访问多为运行期检查 | 编译期类型安全更强 |
| 操作粒度 | 行、列、SQL、DSL | 领域对象、强类型转换 |
| 灵活性 | 动态 Schema 更灵活 | 固定 Schema 更有约束 |
| 性能 | 共享 Catalyst | 共享 Catalyst |

---

## 13. 一页速记

1. Shark 是 Hive on Spark，Spark SQL 是 Spark on Hive。
2. DataFrame 有 Schema，Dataset 是带具体类型的 DataFrame 扩展。
3. Spark 2.x 后，`DataFrame = Dataset[Row]`。
4. Catalyst 路线：解析、分析、逻辑优化、物理计划、代码生成、RDD 执行。
5. `enableHiveSupport` 让 Spark SQL 可以使用 Hive Metastore 与兼容语法。
6. UDF 一对一，UDAF 多对一，UDTF 一对多。
7. `insertInto` 目标表必须存在，`saveAsTable` 可以自动建表。
8. Spark ThriftServer 本身是一个长期运行的 Spark Application。
9. `spark.sql.shuffle.partitions` 只影响 SQL/DataFrame/Dataset，不影响 RDD 分区。
10. SQL 性能和资源优化要结合 [Spark 优化](/bigdata/spark-optimize) 中的 Join、AQE、DPP 与数据倾斜策略。

> 承接关系：本篇解决“如何用 Spark 表达结构化计算”，下一篇 [Spark 优化](/bigdata/spark-optimize) 解决“如何让这段计算更快、更稳、更省资源”。
