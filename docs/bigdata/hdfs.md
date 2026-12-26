# HDFS 知识总结 - 2026-09-07

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段一面试真题](/bigdata/interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [ZooKeeper 知识总结](/bigdata/zookeeper) | 前置：ZooKeeper 选主与协调（HA 主备切换依赖 ZK） |
| [Shell 脚本编程知识总结](/ops/shell) | 前置：Shell 脚本（集群启停 start-dfs.sh 的本质） |
| [Linux 命令速查表](/ops/linux-ref) | 前置：Linux 常用命令（集群操作基础） |

> 来源：Hadoop-HDFS.md（讲义提纲）+ HadoopHDFS 工作流程图.jpg；主题：Hadoop 概述、HDFS 架构（HA/联邦）、读写流程与元数据管理

---

## 1. 大数据思维

> 来源：Hadoop-HDFS.md §1

一句话理解：面对单机算不动、存不下的海量数据，核心思想是 **分而治之（Divide and Conquer）**——把大问题拆成小问题，分散到多台机器并行处理，再合并结果。

| 思维 | 含义 | 在 Hadoop 中的体现 |
|------|------|------------------|
| 分而治之 | 大任务拆分为子任务并行执行 | HDFS 把文件切成 Block 分散存储；MapReduce 把计算拆成 Map/Reduce 任务 |
| 查重 | 数据分片后要能定位、去重、汇总 | Block 有全局唯一 ID（Block Pool ID），由 NameNode 统一索引 |
| 排序 | 海量数据排序必须外排+分布式协作 | MapReduce Shuffle 阶段的归并排序 |

> 大数据技术的所有设计（切块、副本、流水线）都是"分而治之"这一思维的落地。

---

## 2. Hadoop 概述

> 来源：Hadoop-HDFS.md §2

### 2.1 简介

Hadoop 是 **分布式数据存储 + 数据分析计算** 的开源软件框架，以两大核心组件著称：

- **HDFS**（Hadoop Distributed File System）：分布式文件系统，负责 **存储**
- **MapReduce**：分布式计算框架，负责 **计算**

核心特性：**高容错性**（节点宕机数据不丢）、**高伸缩性**（加机器即可扩容）。

### 2.2 解决了什么问题

Hadoop 出现之前，处理海量数据靠 **纵向扩展**（买更贵更强的小型机/大型机），存在三大痛点：

| 痛点 | 纵向扩展（老路） | Hadoop 的解法（横向扩展） |
|------|----------------|------------------------|
| 成本高昂 | 高性能专用服务器极其昂贵 | 廉价 PC 服务器组集群，成本骤降 |
| 扩展性差 | 单机性能有物理上限 | 加节点即可线性扩容 |
| 容错能力弱 | 高端机宕机 = 业务中断、恢复难 | 自动处理节点故障，数据多副本不丢失 |

此外 Hadoop 还能处理日志、图片、视频等 **非结构化数据**，这是传统关系型数据库难以应对的。

### 2.3 四大模块

| 模块 | 职责 | 一句话理解 |
|------|------|-----------|
| Hadoop Common | 基础设施 | 最底层公共工具库，其他模块的地基 |
| HDFS | 存储 | 分布式文件系统，Hadoop 的基石 |
| Hadoop YARN | 资源调度 | 作业调度 + 集群资源（CPU/内存）管理 |
| Hadoop MapReduce | 计算 | 基于 YARN 的大数据并行处理程序 |

---

## 3. HDFS 架构

> 来源：Hadoop-HDFS.md §3 + 工作流程图

HDFS 采用 **Master/Slave（主从）架构** 存储数据：

- **Master = NameNode**：管理元数据（文件目录树、Block 位置映射），是集群的"大脑"
- **Slave = DataNode**：真正存储 Block 数据，定期向 NameNode 发送心跳和块汇报

单个 NameNode 存在两大隐患，对应两种架构方案：

| | HA（高可用） | Federation（联邦） |
|------|------|------|
| 解决问题 | 宕机（单点故障） | 元数据/访问压力过大 |
| NameNode 数量 | 两个（Active + Standby） | 多个 |
| 是否同时工作 | 否（一主一备） | 是（各自分管） |
| 目的 | 高可用 | 扩展能力 |

### 3.1 HA 架构 ★★

解决 **单点故障** 问题（NameNode 宕机导致整个集群不可用）。

#### 3.1.1 主要角色

| 角色 | 职责 |
|------|------|
| Client | 客户端，发起文件上传/下载请求 |
| Active NameNode | 主节点，对外提供元数据服务，写 edits 并同步到 QJM |
| Standby NameNode | 备节点，从 QJM 同步 edits，负责合并 fsimage，随时准备接管 |
| QJM | Quorum Journal Manager，共享 edits 的小型分布式文件系统 |
| DataNode | 存储 Block，**同时向两个 NameNode** 汇报块信息 |
| ZKFC | 每个 NameNode 各配一个，连接 ZooKeeper 完成选主与主备切换 |

#### 3.1.2 文件上传（写数据）流程

> 一句话总览：**写文件 = "先找 NN 要 Block 地址，再走 DN 流水线传数据"**。元数据与数据分离：NN 只发"许可 + 地址"，真正搬数据的是 DN 流水线。

**四步骨架（记忆）：① 申请 → ② 选址 → ③ 流水线传输 → ④ 提交**

| 阶段 | 谁在做 | 做什么 |
|------|--------|--------|
| ① 申请 | Client → NN | `create`：校验路径/权限，登记文件名 |
| ② 选址 | NN | 副本放置策略 → 返回 3 个 DN 地址 |
| ③ 传输 | Client → DN1 → DN2 → DN3 | 按 Packet 逐级落盘 + 逐级 ACK |
| ④ 提交 | Client → NN | `complete`：确认副本数达标，更新元数据（edits） |

**详细步骤：**

1. **Client 申请创建文件（create）**
   - Client 端 DFSClient 通过 RPC 向 **Active NameNode** 发起 `create(path)` 请求
   - NN 校验：父目录是否存在、权限是否允许、同名文件是否冲突（overwrite 语义）
   - 通过后 NN 在命名空间登记该文件（此刻**还没有任何 Block**），返回可写数据流 FSDataOutputStream

2. **Client 切块并缓冲数据**
   - 文件在逻辑上切成 **Block（默认 128M）**，逐块上传
   - Block 内部再切成网络发送单元 **Packet（默认 64K）**，按序进入发送队列排队下发

3. **申请 Block，NN 按副本放置策略选址（addBlock）**
   - 队列积攒到可发程度 / 到达 Block 边界 → Client 向 NN 发起 `addBlock`
   - NN 按 **副本放置策略（默认 3 副本、机架感知 Rack-Aware）** 返回 DN 列表：

   | 副本 | 放置位置 | 目的 |
   |------|---------|------|
   | 第 1 副本 | Client 所在节点 | 就近写入，最快 |
   | 第 2 副本 | **跨机架** 的另一节点 | 防整机架故障 |
   | 第 3 副本 | 与第 2 副本 **同机架、不同节点** | 可靠性 + 少跨机架带宽 |

   > DN 心跳中携带机架信息，NN 维护"节点 → 机架"映射，才能做出上述选择。

4. **建立写入流水线（Pipeline）**
   - 按 NN 返回的顺序建链：Client 连 DN1，DN1 连 DN2，DN2 连 DN3
   - **Client 只向 DN1 直传数据**，DN2/DN3 的副本由 DN 间接力复制完成

5. **Packet 逐级传输 + 逐级 ACK（核心机制）**

   ```mermaid
   sequenceDiagram
       participant C as Client
       participant NN as Active NameNode
       participant D1 as DataNode1
       participant D2 as DataNode2
       participant D3 as DataNode3
       C->>NN: 1 create(path) 申请上传
       NN-->>C: 校验通过，返回输出流
       C->>NN: 3 addBlock 申请 Block 地址
       NN-->>C: 返回 DN 列表 D1-D2-D3
       C->>D1: 4 建立流水线 D1-D2-D3
       loop 逐包传输(每包64K)
           C->>D1: 写 Packet
           D1->>D2: 落盘后转发 Packet
           D2->>D3: 落盘后转发 Packet
           D3-->>D2: 5 ACK 确认
           D2-->>D1: ACK 确认
           D1-->>C: ACK 确认
       end
       C->>NN: 6 complete() 全部写完
       NN-->>C: 提交成功，写入 edits
   ```

   - 每个 Packet 要等**整条流水线逐级 ACK 回到 Client** 才算成功，期间由发送队列 / 确认队列管理，防止丢包
   - 落盘数据按 **Chunk（512B 数据 + 校验码）** 分块组织，供后续读校验使用

6. **Block 写满 → 换下一 Block；全部写完 → 提交（complete）**
   - 当前 Block 达到 128M → 重复第 3~5 步：重新申请新 Block、重建新流水线
   - 全部 Block 写完 → Client 调 `complete()`；NN 确认最后一个 Block 达到最小副本数后，把文件标记为 **CLOSED**，并将状态追加写入 edits（HA 下同步 QJM，关联 §3.1.4）
   - **提交前文件对其它客户端不可见**，close() 成功后才可见

> 易错提醒：NN 全程**只做寻址与登记，从不接触数据本体**；Client 也只写第一个 DN，副本复制全部由 DN 间流水线完成 → 客户端带宽不随副本数翻倍。

**写中途 DN 故障怎么办？**

| 步骤 | 处理 |
|------|------|
| 1 | 检测到 DN 写失败 / ACK 超时 → 关闭旧流水线，**剔除坏 DN** |
| 2 | 尚未确认的 Packet **重新入队重发**，一条数据不丢 |
| 3 | 剩余 DN 重排成新流水线继续写 |
| 4 | Client 上报 NN；NN 后台对该 Block **补副本（re-replication）**，直至恢复 3 副本 |

#### 3.1.3 文件下载（读数据）流程

> 一句话总览：**读文件 = "先找 NN 要 Block 地图，再就近直连 DN 取数"**。每个 Block 的数据都绕过 NN、直连 DN，因此读吞吐可随 DN 数量横向扩展。

**详细步骤：**

1. **Client 申请打开文件（open）**
   - DFSClient 通过 RPC 向 **Active NameNode** 发起 `open(path)` 请求
   - NN 校验权限与文件存在性，返回文件元数据：**Block 列表 + 每个 Block 的全部副本所在 DN 地址**（只给"地图"，不给数据）
2. **Client 按网络距离就近排序**
   - 对每个 Block 的多个副本 DN 排序：**本机 > 同机架 > 跨机架**（距离由机架信息推算）
3. **就近直连 DN 拉取数据**
   - 获得 FSDataInputStream，直连"最近"的 DN 读第 1 个 Block，边读边把文件内容吐给上层应用
4. **边读边校验（CRC）**
   - 磁盘按 Chunk(512B) + 校验码存储：DN 读盘自检一次，Client 接收端再校验一次，双重把关
5. **失败自动换副本，坏块上报**
   - 某副本读失败 / 校验不过 → 从**上次校验成功的位置之后**换该 Block 的另一个副本 DN 续读，并把坏块上报 NN 记录
6. **按序拼装还原**
   - 一个 Block 读完，自动定位下一 Block 的就近副本继续读，直到全部读完
   - 流式输出对上层**透明**：调用方看到的是连续文件流，**感知不到 Block 边界**

> 易错提醒：NN 只在第 1 步出现一次（给"地图"），之后读取每个 Block 都不再经过 NN；副本越多，就近命中的概率越高，读性能越好、容错越强。

**读中途 DN 故障怎么办？**

- **读不重来**：已校验通过的部分不重复读，只从断点换副本续读，缩短恢复时间
- **数据不丢**：只要还有 1 个健康副本（默认 3 副本），读就能继续成功
- **副本不足**：NN 通过块报告发现副本数下降/损坏块，触发后台补副本恢复

#### 3.1.4 元数据服务器（edits / fsimage 与主备切换）

NameNode 元数据 = **内存元数据**（服务时实时读写）+ **硬盘元数据**（持久化），硬盘上有两类文件：

| 文件 | 内容 | 特点 |
|------|------|------|
| fsimage | 元数据镜像（某时刻全量快照） | 只读，不记录实时操作 |
| edits | 操作日志（增删改的流水记录） | 追加写，随操作不断变大 |

**HA 下的分工与流转：**

1. Active NameNode 将实时操作写入本地 edits，**同时上传给 QJM**
2. Standby NameNode 从 QJM **拉取 edits 回放**到内存，保持与 Active 元数据一致
3. Standby 定期将 edits **合并为新的 fsimage**，再推回给 Active NameNode
4. Active 宕机 → Standby 升级为 Active（**主备切换**），因其内存元数据已同步，可秒级接管
5. 集群重启时：加载最近 fsimage + 回放剩余 edits → 恢复完整内存元数据

> 为什么需要合并？edits 无限增长会拖慢重启恢复速度，fsimage 合并即"日志归档"。

#### 3.1.5 QJM：小型分布式文件系统

- **Quorum Journal Manager**，由若干 **JournalNode（JN）** 组成，通常部署 **奇数个（3 个）**
- 只存储 **edits 文件**，**没有 fsimage 文件**
- 写入采用 **过半机制**：多数 JN 写成功即视为成功，容忍少数 JN 宕机

#### 3.1.6 ZKFC

- ZKFC（ZooKeeper Failover Controller）是每个 NameNode 旁的 **故障转移控制器**
- 持续监控本机 NameNode 健康状态，并持有 ZooKeeper 会话
- Active 宕机 → 其 ZKFC 会话失效 → 另一台 ZKFC 抢到 ZK 锁 → 触发 **主备切换**，并做 **隔离（fencing）** 防止脑裂

> 关联前置：[ZooKeeper 知识总结](/bigdata/zookeeper) —— 选主与临时节点机制在此落地。

### 3.2 NameNode Federation（联邦机制）

解决单个 NameNode **元数据压力过大、扩展性不足** 的问题。

单 NameNode 的三大瓶颈：

1. 元数据全部放内存 → **内存压力**
2. 所有客户端访问同一个 NN → **访问压力**
3. 命名空间只有一份 → **扩展困难**

**联邦机制解法：**

- 多个 NameNode **各自管理不同的数据目录（命名空间）**，彼此独立、互不通信
- **DataNode 被所有 NameNode 共享**
- 每个命名空间对应独立的 **NameService + Block Pool ID**，数据块按池隔离
- 可按业务划分：单联邦（一组 NN）→ 多联邦（多组 NN 分管多个业务）

### 3.3 HDFS 读/写结构小结 ★★★

读写流程是 HDFS 的纲领性知识，串联起所有角色：

| 环节 | 写（上传） | 读（下载） |
|------|-----------|-----------|
| 找谁要地址 | Client → Active NN 申请上传（create/addBlock） | Client → Active NN 申请下载（open） |
| NN 返回什么 | 副本放置后的 DN 列表（只给地址） | Block 列表 + 就近排序的 DN 地址（只给地图） |
| 数据怎么走 | Client → DN1 → DN2 → DN3 流水线，Packet(64K) 逐级 ACK | Client 就近直连 DN 拉取，DN/Client 双重 CRC 校验 |
| 数据是否经过 NN | 否，NN 只做寻址与登记 | 否，Client 直连 DN |
| 失败怎么办 | ACK 超时 → 剔除坏 DN、重建流水线，未确认包重发 | 坏副本 → 从断点换该 Block 的另一副本续读并上报 |
| 元数据何时更新 | 全部 Block 写完、close()/complete() 提交后 | 只读，不更新 |
| 副本数如何恢复 | NN 后台 re-replication 补副本 | 同左（NN 巡检补齐） |

> 记忆口诀：
> - **写**：申请(NN) → 选址(NN) → 流水线(DN 间接力) → 提交(NN)；Client 只喂第一个 DN
> - **读**：要地图(NN) → 就近直连(DN) → 校验失败换副本；数据不进 NN
> - **共同点**：**NN 管"在哪"，DN 管"数据"** —— 元数据与数据分离是 HDFS 一切设计的根基

---

## 4. 搭建 HA 集群（操作速记）

| 操作 | 命令 |
|------|------|
| 启动 HDFS | `start-dfs.sh` |
| 关闭 HDFS | `stop-dfs.sh` |

> 启停脚本本质是 SSH 批量调起各节点进程的 Shell 封装（关联 [Shell 脚本编程知识总结](/ops/shell)）。

---

## 5. Hadoop 集群命令（了解）

统一格式：`hdfs dfs -<子命令>`，用法与 Linux 命令高度相似：

| 目的 | 命令 | 示例 |
|------|------|------|
| 上传文件 | `-put` | `hdfs dfs -put a.txt /data` |
| 查看文件 | `-ls` / `-cat` | `hdfs dfs -ls /data` |
| 下载文件 | `-get` | `hdfs dfs -get /data/a.txt ./` |
| 复制文件 | `-cp` | `hdfs dfs -cp /data/a.txt /bak/` |
| 删除文件/目录 | `-rm` / `-rm -r` | `hdfs dfs -rm -r /bak` |

---

## 6. Hadoop 3.x 新特性

| 特性 | 说明 |
|------|------|
| 最低 JDK 8 | 运行环境从 JDK 7 升级到 JDK 8+ |
| Erasure Coding（纠删码） | 用计算换存储：数据可靠性不变，存储开销从 3 副本的 200% 降到约 50% |
| HA 支持 2 个以上 NameNode | 可配置 1 Active + 多 Standby，可用性更高 |
| 默认端口变更 | NN/DN 多个服务的默认端口重新规划，避开临时端口段 |
| YARN Timeline Service v2 | 任务历史/指标采集架构重写，可扩展性更好 |

---

## 7. 易错/薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| Standby 的角色 | Standby 实时同步 edits 并负责合并 fsimage，可随时接管 | Standby 只是"冷备份"，平时什么都不干 | HA 要求秒级接管，Standby 必须热同步，fsimage 合并也下放给它以减轻 Active 负担 |
| fsimage 合并者 | 由 **Standby NameNode** 合并并推回 Active | 由 Active NameNode 自己合并 | Active 要对外服务，合并是重 IO 操作，交给 Standby 避免影响线上 |
| QJM 存什么 | 只存 **edits**，没有 fsimage | QJM 也存 fsimage 元数据镜像 | QJM 只是主备之间共享日志的通道，快照由 NameNode 自己维护 |
| DataNode 汇报对象 | 同时向 **Active 和 Standby** 两个 NN 汇报块信息 | 只向 Active 汇报 | 切换时 Standby 必须已有完整块位置信息，否则无法立即接管 |
| 主备切换触发者 | 由 **ZKFC + ZooKeeper** 自动完成 | 运维手动切换或 NN 之间自行协商 | 自动故障转移必须依赖第三方仲裁（ZK），否则网络分区时会脑裂 |
| Block 大小 | 默认 **128M**（2.x/3.x），指切块上限而非实际占用 | Block 128M 意味着小文件也占 128M 磁盘 | Block 是逻辑切分，1K 文件只占 1K 磁盘，但会占一个元数据条目 |
| 副本写入 | Client 只写第一个 DN，副本由 **DN 间流水线** 复制 | Client 同时向 3 个 DN 各写一份 | 流水线让客户端带宽与副本数解耦，提升吞吐 |
| 读文件副本选择 | 按 **网络距离就近** 选副本，失败自动换副本 | 固定读第 1 个副本 | 就近原则降低跨机架流量；副本机制天然支持故障切换 |
| Block / Packet / Chunk 的粒度 | Block(128M) 管**逻辑切块与寻址**、Packet(64K) 管**网络传输**、Chunk(512B+校验码) 管**落盘校验** | 三者混为一谈 | 分层粒度不同：HDFS 用"大块+小块+校验块"分别解决寻址、传输、校验问题 |
| ACK 返回方向 | 从流水线**最下游 DN3 逐级回传** DN2 → DN1 → Client | DN1 写完就算成功、不等下游 | 只有整条链路全部落盘成功数据才真正安全，逐级 ACK 防止"假成功" |
| 文件何时对其它客户端可见 | **close()/complete() 提交之后**才可见 | 边写边可见 | NN 需确认最后一个 Block 副本数达标才提交，保证一致性 |
| Block 写坏后谁负责补副本 | **NN 后台补副本**（re-replication） | 客户端重新上传整个 Block | 客户端只管当前这次写，副本"欠账"由 NN 巡检修复，客户端无需关心 |
一台服务器可以同时承担 NameNode、DataNode、JournalNode 的角色

JournalNode的多数派用来避免脑裂、数据不一致。
ZooKeeper 多数派用来选举 Active NameNode。


## 8. 知识点辨析

### 8.1 HA vs Federation

| 维度 | HA | Federation |
|------|----|-----------|
| 定义 | 一主一备两个 NN，解决单点故障 | 多个 NN 分管不同命名空间，解决扩展性 |
| NN 是否同时工作 | 否，Standby 平时不对外服务 | 是，各管各的目录 |
| DataNode | 共享，向两个 NN 汇报 | 共享，向所有 NN 汇报 |
| 元数据 | 主备之间通过 QJM 保持**同一份** | 每个 NN 一份**独立**命名空间 + Block Pool |
| 适用场景 | 怕宕机、要高可用 | 数据量/访问量超单机承载 |

> 二者不互斥：生产环境常"联邦 + 每组联邦内部再做 HA"。

### 8.2 Active NameNode vs Standby NameNode

| 维度 | Active NameNode | Standby NameNode |
|------|----------------|------------------|
| 定义 | 对外提供元数据读写服务的主节点 | 热备节点，与 Active 元数据保持同步 |
| edits | 写入本地 + 上传 QJM | 从 QJM 拉取并回放 |
| fsimage | 接收 Standby 推回的合并结果 | 负责合并 edits 生成 fsimage 并推回 |
| 对外服务 | 是 | 否（只读/不响应客户端写） |
| 宕机后 | ZKFC 触发切换 | 升级为 Active |

### 8.3 edits vs fsimage

| 维度 | edits | fsimage |
|------|-------|---------|
| 定义 | 元数据操作日志（增量流水） | 元数据镜像（全量快照） |
| 写入方式 | 实时追加，持续增长 | 定期由 Standby 合并生成 |
| 重启恢复 | 需回放，多则慢 | 直接加载，快 |
| 存放位置 | Active 本地 + QJM | NameNode 本地（QJM 不存） |
| 类比 | 数据库的 redo log | 数据库的快照/备份 |

### 8.4 QJM vs ZooKeeper

| 维度 | QJM | ZooKeeper |
|------|-----|-----------|
| 在 HA 中的角色 | 共享 **edits 日志**（数据通道） | 负责 **选主与状态仲裁**（控制通道） |
| 组成 | 奇数个 JournalNode | 奇数个 ZK 节点 |
| 共识方式 | 过半写成功 | ZAB 原子广播，过半提交 |
| 存什么 | edits 文件 | 锁节点、状态信息等小数据 |
| 谁来对接 | NameNode 直接读写 | ZKFC 持有会话、抢锁 |

---

> 📌 下一步：MapReduce（计算）与 YARN（资源调度），将串联起"HDFS 存数据 → YARN 分资源 → MapReduce 算数据"的完整链路。
