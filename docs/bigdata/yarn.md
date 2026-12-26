# YARN 知识总结 - 2026-09-09

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段一面试真题](/bigdata/interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [HDFS 知识总结](/bigdata/hdfs) | 前置：HDFS（任务 jar/切片信息上传 HDFS staging；"HDFS 存数据 → YARN 分资源"链路） |
| [MapReduce 知识总结](/bigdata/mapreduce) | 同级：MapReduce 计算框架（跑在 YARN 上；数据倾斜涉及 Shuffle/Combiner/Partitioner） |
| [ZooKeeper 知识总结](/bigdata/zookeeper) | 前置：ZooKeeper（RM 主备切换依赖 ZK 选主） |
| [Shell 脚本编程知识总结](/ops/shell) | 前置：Shell 脚本（集群启停脚本的本质） |
| [Hive 知识总结](/bigdata/hive) | 后续：Hive 把 HQL 编译成作业提交到 YARN 执行（Hive 的 §8.5 资源优化就是调 Container 的内存/CPU 与队列） |

> 来源：Hadoop-YARN.md（讲义提纲）；主题：YARN 架构、工作流程、环境搭建、常用命令、数据倾斜、调度队列

---

## 1. YARN 概述与架构 ★★★

> 来源：Hadoop-YARN.md §1

YARN（**Yet Another Resource Negotiator**）是 Hadoop 的 **通用资源调度与管理框架**，负责集群资源（CPU / 内存）的统一分配。它把"资源管理"和"计算框架"解耦——不只是 MapReduce，**Spark、Flink、Tez 等计算框架都可以跑在 YARN 上**。

一句话理解：**HDFS 管存，YARN 管分，计算框架管算**——YARN 是集群的"操作系统"。

### 1.1 ResourceManager（RM）

**集群级**资源管理器，一台主节点（HA 部署：主 RM + 备 RM，借助 **ZooKeeper 完成主备切换**，机制类似 NameNode HA，但故障转移控制器内嵌在 RM 进程中，无需独立 ZKFC 进程）。

#### 1.1.1 作用

| # | 作用 | 说明 |
|---|------|------|
| 1 | 接收 Client 任务 | 处理应用提交，生成 ApplicationID |
| 2 | 分配管理集群资源 | 汇总各 NM 上报的节点资源，全局统筹 |
| 3 | 调度 Container | 按调度策略把 Container 分配给各个应用 |

#### 1.1.2 内部组件

| 组件                            | 职责             | 关键点                                                                  |
| ----------------------------- | -------------- | -------------------------------------------------------------------- |
| **Scheduler（调度器）**            | 向应用程序 **分配资源** | 只管分配 Container，**不管应用生命周期**                                          |
| **ApplicationManager（应用管理器）** | 应用生命周期管理       | 接收提交、启动 AM、重启失败 AM、注销应用。             包括NodeManager、ApplicationMaster |

> 记忆：Scheduler = "分粮的"，ApplicationManager = "管生死的"。

### 1.2 NodeManager（NM）

NodeManager 是资源协调框架的执行者，**节点资源管理器**。
负责自身节点程序的运行，以及该节点资源的管理和监控。

| 职责           | 说明                                            |
| ------------ | --------------------------------------------- |
| 上报资源         | 定期向 RM 汇报本节点资源（CPU / 内存）与各 Container 运行状态（心跳） |
| 管理 Container | 接受指令启动 / 杀死 Container，监控其资源使用                 |
| 自动连接备用节点     | ResourceManager 宕机，自动连接备用节点                   |
| 单节点管理        | NM 只管自己这台机器，**不知道全局**                         |

### 1.3 JobHistoryServer

负责查询 Job 运行进度及元数据管理。
- 记录 **已完成的 MapReduce 作业** 的**运行信息**（作业历史、日志）
- 数据默认持久化在 HDFS，避免重启丢失
- 不影响作业运行本身——挂了作业照跑，只是 **查不到历史日志**
- Web UI：`node01:19888`

### 1.4 Container ★

**YARN 资源分配的基本单位**，是对一组资源（**vCore 数 + 内存量**）的抽象封装：

| 属性   | 说明                              |
| ---- | ------------------------------- |
| 本质   | 逻辑资源单位，**不是** Docker 那种操作系统级容器  |
| 内容   | CPU 核数 + 内存大小（如 1 vCore + 2 GB） |
| 生命周期 | **动态**申请、**动态**释放，任务结束即回收       |
| 运行内容 | 一个 Container 里运行一个进程：AM 或 Task  |

> 注意：Container 只是"资源额度"，Task 进程才真正消耗它。

### 1.5 ApplicationMaster（AM）

**应用级**管理者（**每个应用一个 AM**，如一个 MR 作业一个 MRAppMaster），本身也运行在一个 Container 中：

| 职责   | 说明                                                  |
| ---- | --------------------------------------------------- |
| 申请资源 | 向 RM Scheduler **申请**运行 Task 所需的多个 **Container**    |
| 启动任务 | 拿到 Container 后，**通知对应 NM** 启动 Container **运行 Task** |
| 监控任务 | 跟踪 Task 运行状态、处理失败重试                                 |
| 重启   | 任务运行失败时重新为任务申请资源，重启任务。                              |
| 注销   | 应用完成后向 RM 注销，释放资源                                   |

### 1.6 Task

- 具体的计算任务：**Map Task / Reduce Task**
- 运行在 NM 的 Container 中，向 AM 汇报状态

### 1.7 角色总览图

```mermaid
graph TB
    Client -->|①提交应用| RM["ResourceManager(主)<br/>Scheduler + AppManager"]
    ZK["ZooKeeper"] -.->|主备切换| RM
    RM -->|⑥分配Container| NM1["NodeManager"]
    RM -->|⑥分配Container| NM2["NodeManager"]
    NM1 --> C1["Container<br/>(AM)"]
    NM2 --> C2["Container<br/>(Map Task)"]
    NM2 --> C3["Container<br/>(Reduce Task)"]
    AM["ApplicationMaster"] -->|⑦申请资源/⑧启动Task| RM
    style RM fill:#e3f2fd,stroke:#1e88e5
    style ZK fill:#fff3e0,stroke:#ff9800
    style AM fill:#fce4ec,stroke:#e91e63
    style NM1 fill:#e8f5e9,stroke:#43a047
    style NM2 fill:#e8f5e9,stroke:#43a047
```

| 角色                               | 一句话理解                         | 主要作用                                                         |
| -------------------------------- | ----------------------------- | ------------------------------------------------------------ |
| **Client**                       | 提交任务的人                        | 提交Application、上传Jar/配置文件/InputSplit到HDFS、查询任务状态              |
| **ResourceManager（RM）**          | 整个集群的资源老板                     | 管理集群资源、接收任务、分配Container、调度Application                        |
| **ApplicationManager（AManager）** | ResourceManager里面负责应用生命周期的管理员 | 接收Client提交的Application、管理Application启动、负责启动ApplicationMaster |
| **ResourceScheduler（调度器）**       | 资源分配调度员                       | 根据资源情况、队列策略、数据本地性，为Application分配Container                    |
| **ApplicationMaster（AM）**        | 一个任务的项目经理                     | 管理一个Application生命周期，申请资源、协调Task、监控Task运行、失败重启                |
| **NodeManager（NM）**              | 一台机器的管理员                      | 管理本节点资源，启动/停止Container，监控任务运行状态                              |
| **Container**                    | 分配出来的资源房间                     | YARN分配的资源单位（CPU、内存），Task和AM运行的载体                             |
| **JobHistoryServer（JHS）**        | 任务档案管理员                       | 保存已完成MapReduce任务的历史信息，提供历史日志和运行详情查询                          |
| **MapTask**                      | 数据切分计算员                       | 读取HDFS数据，执行map()，产生中间KV数据，进入Shuffle流程                        |
| **ReduceTask**                   | 数据汇总计算员                       | 拉取Map结果，Shuffle、排序、聚合，执行reduce()，输出结果                        |
> 层级记忆：**RM 管集群，NM 管节点，AM 管应用，Container 装资源，Task 做计算**。

---

## 2. YARN 工作流程 ★★

> 来源：Hadoop-YARN.md §2

### 2.1 八阶段总览

| 阶段 | 角色 | 核心动作 |
| ---- | ---- | -------- |
| 提交 | Client | 提交 Application |
| 登记 | RM | 生成 ApplicationID |
| 资源上传 | Client | 上传 HDFS staging |
| 调度 | RM Scheduler | 分配 Container |
| 管理 | AM | 申请资源、监控任务 |
| 执行 | NM | 启动 Container |
| 计算 | Map/Reduce Task | 处理数据 |
| 结束 | AM | 注销释放资源 |

> 一句话总览：**Client 提交 → RM 发"准生证"并派第一个 Container 生出 AM → AM 反过来向 RM 要资源 → NM 起容器跑 Task → 干完注销**。

### 2.2 分步拆解
1. Client 对 ResouceManager 发起**提交作业申请**
2. ResouceManager 返回 **JobID**（Application ID）、**保存数据资源的临时目录**
	数据资源包括：程序 Jar 文件，xml 配置文件，切片（设置切片策略计算），资源信息（cpu、内存资源）等
3. Client 计算分片，将数据资源拷贝到 HDFS，通过 submitApplication 函数**提交 Job** 给 ResouceManager
4. ApplicationManager 接收提交的 Job，并将其交给 **ResourceScheduler（调度器）** 处理，选择一台 NodeManager **分配Container，启动 ApplicationMaster 进程**
5. ApplicationMaster 向 ResourceManager **注册**-->可以直接通过 ResourceManager 查看应用程序的运行状态
6. ApplicationMaster 从 HDFS **获取切片信息**，向 ResouceManager 申请对应的资源以运行 Task
7. ResouceManager 通过 ResourceScheduler **分配 Container** ，用来执行 MapTask 、ReduceTask
8. ApplicationMaster **分配 MapTask 、ReduceTask** 给对应的Container，执行 Task
	MapTask 、ReduceTask 通过 **RPC 协议**向 ApplicationMaster **汇报状态和进度**
	ReduceTask 同时反复询问 ApplicationMaster 哪些 MapTask 已经完成，并获取结果作为输入
9. 应用程序运行完成后，ApplicationMaster 向 ResourceManager **注销并关闭**自己

> 易错提醒：申请 Task 资源的是 **AM（向 RM 要）**，启动 Task 的是 **AM（让 NM 干）**——RM 只发"额度"，不直接跑任务。

---

## 3. 环境搭建（操作速记）

> 来源：Hadoop-YARN.md §3

**启动顺序**：ZooKeeper → Hadoop（HDFS + YARN）→ JobHistoryServer（可选）

| 操作                     | 命令                                                  |
| ---------------------- | --------------------------------------------------- |
| 启动 ZooKeeper           | `zkServer.sh start`（各节点；或课程自定义脚本 `zookeeper start`） |
| 启动 Hadoop（HDFS + YARN） | `start-all.sh`                                      |
| 启动 JobHistory          | `mapred --daemon start historyserver`（学习阶段可不启动）     |
| 关闭 JobHistory          | `mapred --daemon stop historyserver`                |
| 关闭 Hadoop              | `stop-all.sh`                                       |
| 关闭 ZooKeeper           | `zkServer.sh stop`（或 `zookeeper stop`）              |

**Web UI 端口：**

| 地址 | 服务 | 备注 |
|------|------|------|
| `node01:9870` | HDFS NameNode | HA 下有多个，**需分清 active / standby** |
| `node01:8088` | YARN ResourceManager | 查看应用、队列、节点 |
| `node01:19888` | JobHistoryServer | 历史作业日志 |

> 关联：[HDFS 知识总结](/bigdata/hdfs) —— start-all.sh 等价于 start-dfs.sh + start-yarn.sh 的封装，本质仍是 SSH 批量调起进程的 Shell 脚本。

---

## 4. YARN 常用命令

> 来源：Hadoop-YARN.md §4（大纲为空，按标准命令补全）

统一格式：`yarn <子命令>`，在任意节点执行（学习阶段用 node01）：

| 目的 | 命令 | 示例 |
|------|------|------|
| 查看运行中应用 | `yarn application -list` | |
| 查看全部应用（含已完成） | `yarn application -list -appStates ALL` | |
| 查看某个应用状态 | `yarn application -status <AppID>` | `yarn application -status application_1694..._0001` |
| 杀死应用 | `yarn application -kill <AppID>` | |
| 查看节点列表 | `yarn node -list` | |
| 查看应用日志 | `yarn logs -applicationId <AppID>` | |
| 查看队列状态 | `yarn queue -status <队列名>` | `yarn queue -status default` |

---

## 5. 数据倾斜 ★★

> 来源：Hadoop-YARN.md §5

**本质：数据分布不均 → 个别 Task 特别慢/卡住，而其他 Task 早已跑完**（现象是"99% 都完了，就剩几个 task 在磨"）。

### 5.1 原因

1. **数据（Key）分布不均匀**：如用户表中男多女少，按性别分组时某分组量极大
2. **Partition 分区不均匀**：如 Hash 算法使大量不同 Key 落入同一分区，某 Reducer 数据量远超其他

### 5.2 原因 → 现象 → 解决对照表

| 原因              | 现象                | 解决                  |
| --------------- | ----------------- | ------------------- |
| Key（数据）分布不均     | 某 Reducer 特别慢     | 加盐打散 Key            |
| 热点 Key          | 一个 Key 占大部分数据     | 两阶段聚合               |
| NULL 值过多        | NULL 集中一个 Reducer | NULL 单独处理（过滤/转随机数）  |
| 大表 Join         | Join 任务卡住         | Map Join（小表加载入内存）   |
| Shuffle 数据过大    | 网络压力大             | Combiner（Map 端局部聚合） |
| Partition 分区不合理 | 数据分配不均            | 自定义 Partitioner     |
| Reducer 太少      | 所有任务压力大           | 增加 Reducer 数量       |

### 5.3 核心方案详解：加盐（两阶段聚合）★

**第一个 Job 加盐，第二个 Job 去盐**——把一个热点 Key 拆成多个子 Key 分散到不同 Reducer，局部聚合后再合并：

```java
// Job1（加盐）：hotKey -> hotKey + "_" + (0 ~ N-1 随机数)
//   key: "user_001"  ->  "user_001_0" / "user_001_1" / ... / "user_001_9"
//   每个盐值各起一个局部聚合，热点被均分成 N 份

// Job2（去盐）：去掉随机后缀，对局部结果做最终汇总
//   key: "user_001_0" ~ "user_001_9" -> "user_001"（只聚合 N 条小结果，极快）
```

- 类比：全班作业一人批改太慢 → 分给 10 个助教各批一部分（加盐）→ 班长汇总 10 份小结果（去盐）
- **Map Join**：小表整体载入 Map 端内存做连接，绕开 Shuffle，大表 Join 就不会卡在 Reducer

---

## 6. YARN 调度队列

> 来源：Hadoop-YARN.md §6（大纲为空，按核心概念补全）

### 6.1 作用

- **多用户 / 多业务共享同一集群**，按队列做 **资源隔离与配额**
- 每个队列有最低保障资源（capacity）与上限（maximum-capacity），闲时资源可外借提高利用率
- 避免一个业务把集群资源吃光、饿死其他业务

### 6.2 查看队列

| 方式 | 操作 |
|------|------|
| Web UI | `node01:8088` → Scheduler 页面（可视化树形队列） |
| 命令行 | `yarn queue -status <队列名>` |
| 配置文件 | `capacity-scheduler.xml`（Capacity Scheduler 的队列定义） |

### 6.3 调度器选择（3 种）

| 维度 | FIFO Scheduler | Capacity Scheduler | Fair Scheduler |
|------|----------------|--------------------|--------------------|
| 策略 | 单队列先进先出 | 多队列，按容量百分比分配 | 多队列/池，按"公平份额"动态均衡 |
| 优点 | 简单 | 资源隔离 + 闲时外借，利用率高 | 小作业不被大作业饿死，响应快 |
| 缺点 | 小作业被大作业阻塞 | 配置项多 | 队列很多时调度开销大、抢资源 |
| 适用 | 学习/测试环境 | 多租户生产环境 | 多用户交互式共享集群 |
| 常见默认 | — | Apache Hadoop 默认 | CDH 默认 |

### 6.4 Capacity Scheduler

- **多队列**：每个队列指定 `capacity`（最低保障）与 `maximum-capacity`（硬上限），可配置用户上限（user-limit）
- **层级队列**：根队列 root 下可嵌套子队列，子队列在父队列配额内再分配
- **弹性**：队列空闲时资源可临时借给其他队列，忙时收回
- 配置文件：`capacity-scheduler.xml`，改完需刷新队列：`yarn rmadmin -refreshQueues`

---

## 7. 易错/薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| 谁调度具体任务 | **AM** 向 RM 申请资源并让 NM 启动 Task | RM 直接调度并启动 Task | RM 只负责全局资源分配，每个应用的任务调度下放给各自的 AM，这是 MRv2 解耦的核心 |
| Scheduler 的职责 | 只 **分配资源**，不管应用生命周期 | Scheduler 也管理应用的启动/结束 | 生命周期归 ApplicationManager，两者职责分离 |
| Container 本质 | 逻辑资源单位（**vCore + 内存** 的抽象额度） | Docker 那样的物理隔离容器 | YARN 的 Container 只限定了进程可用资源额度，并无系统级隔离 |
| AM 跑在哪 | AM 本身也运行在 **一个 Container** 中 | AM 与 Container 平级独立运行 | AM 是"先于 Task 的第一个 Container"，RM 分配的第一个容器就是给它用的 |
| AM 挂了怎么办 | RM 会 **重新拉起一个新 AM**（attempt 次数内重试） | 应用立即失败 | YARN 的应用级容错：AM 失败重试，Task 失败也可由 AM 重试 |
| RM 主备切换依赖 | ZooKeeper（自动切换） | 手动切换 / 不需要 ZK | 与 NameNode HA 同理，依赖第三方仲裁选主；但 RM 的故障转移控制器内嵌于 RM 进程，无独立 ZKFC |
| JobHistoryServer 挂了 | 作业照常运行，只是查不到历史日志 | 正在运行的作业也会失败 | 它只做历史记录，不在作业执行链路上 |
| 数据倾斜的现象 | **个别** Task 特别慢，其余早完成 | 所有 Task 都慢 | 倾斜是分布问题；全部慢通常是资源总量不足，两者解法完全不同 |
| 加盐的方向 | Key **加**随机前缀分散 → 再去前缀合并（两阶段） | 只把 Key 打散不聚合 | 只打散会导致结果不完整，必须有第二个 Job 去盐汇总 |
| start-all.sh | 等价于 start-dfs.sh + start-yarn.sh，Hadoop 3.x 提示过时但可用 | 只启动 YARN | 学习环境一次全启；生产建议分开启停 HDFS 与 YARN |
| 三个端口的归属 | 9870=HDFS、8088=YARN、19888=JobHistory | 张冠李戴 | 记"9870 存、8088 调、19888 史"，且 9870 在 HA 下要分辨 active/standby |

---

## 8. 知识点辨析

### 8.1 ResourceManager vs NodeManager

| 维度 | ResourceManager | NodeManager |
|------|----------------|-------------|
| 定义 | 集群级资源管理器（主节点） | 节点级资源管理器（每台从节点一个） |
| 视角 | 全局资源视图，汇总所有 NM 心跳 | 只知道自己本机的资源与 Container |
| 核心动作 | 给应用分配 Container、管理应用生命周期 | 启动/监控 Container，上报心跳 |
| 数量 | 集群一套（HA：主 + 备） | 每台从节点一个 |

### 8.2 Scheduler vs ApplicationManager（RM 内部组件）

| 维度 | Scheduler | ApplicationManager |
|------|-----------|-------------------|
| 定义 | 定时调度器，负责资源分配 | 应用管理器，负责应用生命周期 |
| 关心什么 | 节点资源够不够、分给谁 | 应用的提交、AM 启动、注销 |
| 是否接触应用细节 | 只认"资源请求" | 直接管理应用状态机 |

### 8.3 ApplicationMaster vs Task

| 维度 | ApplicationMaster | Task（Map/Reduce） |
|------|-------------------|--------------------|
| 定义 | 每个应用一个的任务协调者 | 具体执行计算的进程 |
| 数量 | 每应用 1 个 | 每应用 N 个（切片数决定 Map 数） |
| 运行于 | RM 分配的第一个 Container | AM 申请到的各 Container |
| 职责 | 申请资源、监控任务 | 处理数据、汇报状态 |
| 谁管它 | RM（ApplicationManager） | AM |

### 8.4 MRv1 vs MRv2（YARN 的由来）

| 维度 | MRv1（JobTracker/TaskTracker） | MRv2（YARN + MR on YARN） |
|------|-------------------------------|--------------------------|
| 架构 | JobTracker 大一统：资源管理 + 任务调度 + 监控 | 职责拆分：RM 管资源，AM 管每个应用 |
| 单点瓶颈 | JobTracker 内存/压力成为集群上限 | AM 每应用一个，压力分散 |
| 资源粒度 | slot（静态粗粒度） | Container（CPU+内存，动态细粒度） |
| 计算框架 | 仅 MapReduce | MR / Spark / Flink 通用 |

---

> 📌 完整链路已补齐："**HDFS 存数据 → YARN 分资源 → MapReduce 算数据**"，详见 [MapReduce 知识总结](/bigdata/mapreduce)。
