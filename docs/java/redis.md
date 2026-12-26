
# Redis 知识总结 - 2026-08-15

> 关联枢纽：[JavaEE 学习路径](/java/)
> 来源：31-32-Redis.pdf（桌面课件，未纳入 vault；本节已省略 2.6「安装」相关内容）

---

## 1. Redis 是什么 ★★★

> 来源：31-32-Redis.pdf（2.1 ~ 2.5，已省略 2.6 安装）

Redis 是一个开源（BSD 许可）的、**内存中的数据结构存储系统**，可用作数据库、缓存和消息中间件。

| 属性 | 说明 |
|------|------|
| 存储位置 | 内存（快），支持持久化到磁盘 |
| 数据类型 | string、hash、list、set、sorted set、bitmaps、hyperloglogs、geospatial |
| 内置能力 | 复制(replication)、LUA 脚本、LRU 淘汰、事务(transactions)、持久化(persistence) |
| 高可用 | 哨兵 Sentinel + 自动分区 Cluster |
| 官方性能 | 50 并发 / 10 万请求 / 256 字节：读 110000 次/s，写 81000 次/s |
| 历史 | 2009 年 Salvatore Sanfilippo 开发；2010 VMware 主持；2013 Pivotal 赞助 |
| 客户端 | 多语言支持（Java 用 Jedis / Lettuce） |

> 注意事项：Redis 默认有 **16 个数据库**（`databases 16`），可用 `select <db>` 切换；改 `databases 32` 即变为 32 个。

---

## 2. 关系型数据库 vs 非关系型数据库

> 来源：31-32-Redis.pdf（3.1 ~ 3.3）

| 维度 | 关系型数据库 | 非关系型数据库 |
|------|------------|--------------|
| 模型 | 二维表格（行=记录，列=字段） | 键值对(K-V)，结构不固定 |
| 成本 | 部分收费（Oracle） | 基本开源 |
| 速度 | 存硬盘，慢 | 存缓存，快 |
| 扩展 | 多表关联，扩展困难 | 数据无耦合，易扩展 |
| 一致性 | 强调**强一致性**（ACID） | 强调**最终一致性** |
| 适用 | 持久存储、海量存储 | SNS、缓存、简单数据 |
| 代表 | Oracle、SQL Server、MySQL、DB2 | K-V: Redis/Memcache；文档: MongoDB；搜索: ES/Solr；分布式: HBase |

关系型缺点：磁盘 I/O 是并发瓶颈、海量数据查询慢、横向扩展难、复杂联表 SQL 性能差（须按三范式保证 ACID）。

---

## 3. Redis-cli 操作 Redis

> 来源：31-32-Redis.pdf（4.1 ~ 4.2.8，已省略安装/启动）

### 3.1 连接

```bash
redis-cli -h <ip> -p <port> -a <password>   # -h 指定ip  -p 指定端口  -a 指定认证密码
PING                                          # 返回 PONG 表示连通
redis-cli -n 1                                # 指定 database（默认 0）
```

### 3.2 五种数据类型命令

| 类型 | 增 | 查 | 条数 | 删 |
|------|----|----|------|----|
| String | `set` / `mset` | `get` / `mget` | — | `del`（通用） |
| Hash | `hset` / `hmset` | `hget` / `hmget` / `hgetAll` | — | `hdel` |
| List | `lpush`(头) / `rpush`(尾) | `lrange start end`(含) | `llen` | `lrem n value` |
| Set | `sadd` | `smembers` | `scard` | `srem` |
| Sorted Set | `zadd` | `zrange` | `zcard` | `zrem` |

> 层级/目录形式存储：`set user:01 zhangsan`（用冒号模拟命名空间）。

### 3.3 设置 key 失效时间

```bash
EXPIRE key ttl        # 秒级生存时间
PEXPIRE key ttl       # 毫秒级生存时间
EXPIREAT key ts       # 秒级时间戳过期
PEXPIREAT key ts      # 毫秒级时间戳过期
TTL key              # -1=未设过期  -2=已过期
SET key val EX 180    # 方法二：设值同时给秒
SET key val PX 180000 # 方法二：毫秒
SET key val NX EX 30  # 方法三：NX=不存在才设  XX=存在才设；EX秒/PX毫秒
```

### 3.4 删除

```bash
del key        # 通用，所有类型
hdel key field # 仅 hash
```

> tips：命令即 Java 方法名，参数去掉括号、引号、逗号变空格即可（如 `hset user name zhangsan` → `jedis.hset("user","name","zhangsan")`）。

---

## 4. Java 操作 Redis（Jedis）

> 来源：31-32-Redis.pdf（5.x）

### 4.1 依赖与连接

- Spring Boot 1.x 默认连接池 **Jedis**；2.0+ 默认 **Lettuce**（用 Jedis 需排除 lettuce-core）。
- 三种连接方式：`new Jedis(host,port)` → `auth` → `select(db)` → `ping()`；`JedisPool` 连接池；封装 `JedisUtil` 通过 `@Bean JedisPool` 对外提供。

```java
Jedis jedis = new Jedis("192.168.10.100", 6379);
jedis.auth("root");
jedis.select(1);
System.out.println(jedis.ping());   // PONG
jedis.set("username", "zhangsan");
jedis.close();
```

### 4.2 五类型 / 失效 / 事务 / 字节

```java
// 失效时间
jedis.set("code","test"); jedis.expire("code",180); jedis.ttl("code");
jedis.setex("code",180,"test");                     // 秒
SetParams sp = new SetParams(); sp.xx(); sp.px(30000);
jedis.set("code","test",sp);                         // NX不存在才设 / XX存在才设

// 事务
Transaction tx = jedis.multi();
tx.set("tel","10010");
// tx.exec();      // 提交
tx.discard();     // 回滚

// 字节序列化（对象需实现 Serializable）
byte[] v = SerializeUtil.serialize(user);
jedis.set(SerializeUtil.serialize("user:2"), v);
User u = (User) SerializeUtil.unserialize(jedis.get(key));
```

> 注意事项：`zadd` 的分数值(Float/Double)参数**必须放在 member 之前**（如 `jedis.zadd("score", 7D, "zhangsan")`）；批量用 `Map<String,Double>`。

---

## 5. Redis 持久化方法（RDB / AOF）

> 来源：31-32-Redis.pdf（6.1.3 数据文件 / 追加文件配置；Redis 持久化基础，已省略安装）

Redis 是内存数据库，宕机即丢数据，因此提供两种把内存数据写回磁盘的持久化方式：

### 5.1 RDB（快照 Snapshot）

- 默认方式：把某一时刻的数据集快照保存为二进制文件 **dump.rdb**。
- 触发方式：
  - 自动：在 `redis.conf` 配置「N 秒内数据集至少有 M 次改动」即自动 save（如 `save 900 1`）。
  - 手动（redis-cli 命令）：
    ```bash
    SAVE     # 同步快照，阻塞主进程直到 RDB 写盘完成（生产慎用）
    BGSAVE   # 异步快照，fork 子进程后台写盘，主进程不阻塞（生产推荐）
    ```
- 配置：`dbfilename dump.rdb` 与 `dir /path` 组合（dbfilename 到 dir 路径下生成文件）。
- 优点：文件紧凑、恢复快、适合备份与灾难恢复。
- 缺点：两次快照之间宕机会丢失该区间数据（非实时）。

```bash
save 900 1          # 900 秒内至少 1 次改动则自动快照
save 300 10         # 300 秒内至少 10 次改动则自动快照
dbfilename dump.rdb
dir /opt/redis/data
```

### 5.2 AOF（追加日志 Append Only File）

- 开启：`appendonly yes`（默认 no）。
- 机制：每执行一条改变数据集的命令（如 SET），就**追加**到 AOF 文件末尾；Redis 重启时重放 AOF 命令重建数据集。
- 配置：`appendfilename "appendonly.aof"` 与 `dir` 组合。
- 优点：数据更完整（接近实时），丢失更少。
- 缺点：文件体积大、恢复（重放命令）相对慢。

```bash
appendonly yes
appendfilename "appendonly.aof"
dir /opt/redis/data
```

### 5.3 RDB 与 AOF 的取舍与搭配

| 维度 | RDB | AOF |
|------|-----|-----|
| 方式 | 定时快照 | 追加命令日志 |
| 实时性 | 低（间隔丢数据） | 高 |
| 体积 | 小 | 大 |
| 恢复 | 快（直接载入） | 重放较慢 |
| 生产建议 | 可并存 | 并存时重启优先用 AOF（数据更全） |

> 注意事项：RDB 与 AOF **可同时开启**，Redis 重启时优先加载 AOF 恢复（数据更完整）；从服务器默认只读，不接受写操作。仅用 RDB 做冷备、AOF 保完整性是常见搭配。

---

## 6. Redis 主从复制与哨兵（高可用）

> 来源：31-32-Redis.pdf（6.1 ~ 6.2，已压缩部署步骤，保留核心概念与关键配置）

### 6.1 主从复制（读写分离）

- 数据从主(Master)向任意数量从(Slave)同步，使用**发布/订阅**机制；Slave 向 Master 发 `SYNC`。
- 可 1 Master 多 Slave，可分层（Slave 下再挂 Slave），扩展成树状。
- 从节点**默认只读**，不允许写操作。
- 关键配置：`slaveof <masterip> <masterport>`（在从节点私有配置中引用公共配置 `include redis-common.conf`）。

### 6.2 哨兵 Sentinel（主备切换）

- 监控 Master，达到**法定同意数量** Sentinel 判定失效才触发自动故障迁移(failover)。
- 关键配置（sentinel-common.conf）：`sentinel monitor <master-name> <ip> <port> <quorum>`（quorum 一般设 2）；`down-after-milliseconds`（判定断线毫秒数）；`failover-timeout`（failover 超时）。
- 验证：kill 掉 Master（`kill -9`），哨兵自动选举新主；原 Master 重启后变为从节点。

```bash
redis-server /opt/redis/conf/redis-6379.conf          # 主
redis-server /opt/redis/conf/redis-6380.conf          # 从(slaveof 6379)
redis-sentinel /opt/redis/conf/sentinel-26379.conf     # 哨兵
```

---

## 7. SpringDataRedis（Lettuce）

> 来源：31-32-Redis.pdf（7.x）

### 7.1 Lettuce vs Jedis（见知识点辨析）

- 默认模板 `RedisTemplate<Object,Object>` 使用 `JdkSerializationRedisSerializer`，存二进制字节码。

### 7.2 序列化问题与自定义模板

| 序列化器 | 优点 | 缺点 |
|---------|------|------|
| JdkSerializationRedisSerializer | 反序列化不需类型信息 | 体积约为 JSON 的 **5 倍**，占内存 |
| Jackson2JsonRedisSerializer | 快、短小 | 构造需提供 `.class` 类型信息 |
| GenericJackson2JsonRedisSerializer | 不需手动指定 Class | — |
| StringRedisTemplate | 存 String 友好 | 仅 String |

```java
@Bean
public RedisTemplate<String,Object> redisTemplate(LettuceConnectionFactory f){
    RedisTemplate<String,Object> t = new RedisTemplate<>();
    t.setKeySerializer(new StringRedisSerializer());
    t.setValueSerializer(new GenericJackson2JsonRedisSerializer());
    t.setHashKeySerializer(new StringRedisSerializer());
    t.setHashValueSerializer(new GenericJackson2JsonRedisSerializer());
    t.setConnectionFactory(f);
    return t;
}
```

### 7.3 操作 API（opsForXxx）——五种数据类型

SpringDataRedis 通过 `RedisTemplate` 的 `opsForXxx()` 系列方法获取各类型操作对象，**一个 Ops 对象对应一种 Redis 数据类型**，方法名与 redis-cli 命令基本一致（驼峰命名）。

```java
ValueOperations<String,Object>        v = redisTemplate.opsForValue();   // String
HashOperations<String,String,Object>  h = redisTemplate.opsForHash();   // Hash
ListOperations<String,Object>         l = redisTemplate.opsForList();   // List
SetOperations<String,Object>          s = redisTemplate.opsForSet();    // Set
ZSetOperations<String,Object>         z = redisTemplate.opsForZSet();   // Sorted Set
```

#### 7.3.1 按增 / 查 / 删 分类汇总

> 与 §3.2 redis-cli 命令表结构一致，便于对照记忆：**方法名 = 命令名驼峰化**（`hset` → `h.put`，`lpush` → `l.leftPush`）。

**增（写入）**

| 类型         | 方法                                     | 说明                             |
| ---------- | -------------------------------------- | ------------------------------ |
| String     | `v.set(k,v)` / `v.set(k,v,ttl,unit)`   | 设值；带参版同时设失效                    |
| Hash       | `h.put(k,field,v)` / `h.putAll(k,map)` | 单字段 / 批量写                      |
| List       | `l.leftPush(k,v)` / `l.rightPush(k,v)` | 头插（栈）/ 尾插（队列）                  |
| Set        | `s.add(k,v...)`                        | 添加元素（自动去重）                     |
| Sorted Set | `z.add(k,v,score)`                     | 添加元素（**score 在前**，同 `zadd` 语法） |

**查（读取）**

| 类型 | 方法 | 说明 |
|------|------|------|
| String | `v.get(k)` / `v.size(k)` | 取值 / 值长度 |
| Hash | `h.get(k,field)` / `h.entries(k)` | 取单字段 / 取全部（返回 Map） |
| Hash | `h.keys(k)` / `h.values(k)` | 取所有 field / 取所有 value |
| List | `l.range(k,start,end)` | 范围取（`0,-1` 取全部） |
| List | `l.index(k,idx)` / `l.size(k)` | 按下标取 / 长度 |
| Set | `s.members(k)` / `s.size(k)` | 取全部元素 / 元素数 |
| Set | `s.isMember(k,v)` | 判断元素是否存在 |
| Set | `s.intersect(k1,k2)` / `s.union(k1,k2)` / `s.difference(k1,k2)` | 交集 / 并集 / 差集 |
| Sorted Set | `z.range(k,start,end)` / `z.reverseRange(k,start,end)` | 升序取 / 降序取（排行榜常用） |
| Sorted Set | `z.rangeByScore(k,min,max)` | 按分数范围取 |
| Sorted Set | `z.score(k,v)` / `z.rank(k,v)` | 取元素分数 / 取排名 |

**删（删除）**

| 类型 | 方法 | 说明 |
|------|------|------|
| String | `redisTemplate.delete(k)` | 通用删 key（所有类型共用） |
| Hash | `h.delete(k,field...)` | 删指定字段（非删整个 key） |
| List | `l.leftPop(k)` / `l.rightPop(k)` | 头部弹出 / 尾部弹出（同时删+取） |
| List | `l.remove(k,count,v)` | 按值删除 count 个元素 |
| Set | `s.remove(k,v...)` | 删指定元素 |
| Sorted Set | `z.remove(k,v)` | 删指定元素 |

> 注意事项：**List 的 `pop` 是「删+取」二合一**；Hash 的 `delete` 只删字段不删 key；通用 `redisTemplate.delete(k)` 才是删整个 key。

#### 7.3.2 代码示例（按增查删）

```java
// ==================== 增 ====================
// String
v.set("code","1234");
v.set("token","abc", 30, TimeUnit.MINUTES);     // 设值 + 失效
v.increment("counter", 1);                       // 原子自增

// Hash
h.put("user:01","name","zhangsan");              // 单字段
h.putAll("user:01", Map.of("age","20","city","北京")); // 批量

// List
l.leftPush("msglist","hello");                   // 头插（栈）
l.rightPush("msglist","world");                  // 尾插（队列）

// Set
s.add("tags:01","java","redis","spring");

// Sorted Set（score 在前！）
z.add("rank", "zhangsan", 100.0);
z.add("rank", "lisi", 85.0);
z.incrementScore("rank","lisi",5.0);             // 加分

// ==================== 查 ====================
// String
String val = v.get("token");

// Hash
String name = h.get("user:01","name");           // 单字段
Map<String,Object> all = h.entries("user:01");   // 全部

// List
List<Object> msgs = l.range("msglist",0,-1);     // 全部
Object first = l.index("msglist",0);             // 按下标
Long len = l.size("msglist");

// Set
Set<Object> tags = s.members("tags:01");
Boolean has = s.isMember("tags:01","redis");
Set<Object> common = s.intersect("tags:01","tags:02"); // 交集

// Sorted Set
Set<Object> top3 = z.reverseRange("rank",0,2);   // 降序前 3（排行榜）
Double sc = z.score("rank","zhangsan");          // 取分数

// ==================== 删 ====================
// 通用删 key（所有类型）
redisTemplate.delete("code");
redisTemplate.delete(Arrays.asList("k1","k2"));  // 批量删

// Hash 删字段
h.delete("user:01","city");

// List 弹出（删+取）
l.leftPop("msglist");
l.rightPop("msglist");
l.remove("msglist",1,"hello");                   // 按值删 1 个

// Set 删元素
s.remove("tags:01","java");

// Sorted Set 删元素
z.remove("rank","lisi");
```

#### 7.3.3 五类型区别要点

| 区别维度 | String | Hash | List | Set | Sorted Set |
|---------|--------|------|------|-----|------------|
| 结构 | 单 K-V | K-Field-Value | 有序链表 | 无序集合 | 有序集合（带 score） |
| 可重复 | — | field 不可重复 | 元素可重复 | 元素不可重复 | 元素不可重复 |
| 排序 | 无 | 无 | 按插入顺序 | 无 | 按 score 排序 |
| 修改粒度 | 整体覆盖 | 字段级读写（省带宽） | 两端增删 | 增删元素 | 增删 + 改分数 |
| 内存效率 | 最高 | 对象分散存储省序列化 | 中 | 中 | 中偏低（多存 score） |
| 典型用途 | 缓存/计数器/锁 | 对象/购物车 | 消息队列/最新列表 | 去重/标签/交集 | 排行榜/延时队列 |

> **选择原则**：单值用 String；对象多字段用 Hash（避免整体反序列化）；有序且可重复用 List；去重/集合运算用 Set；需排序/权重用 Sorted Set。

#### 7.3.4 通用操作与失效

```java
// 失效时间（所有类型通用，通过 redisTemplate 直接设置）
redisTemplate.expire("code", 180, TimeUnit.SECONDS);
v.set("code","abcd", 180, TimeUnit.SECONDS);       // String 可设值同时设失效

// 删除（通用，所有类型）
redisTemplate.delete("key");                        // 删单个
redisTemplate.delete(Arrays.asList("k1","k2"));     // 批量删

// 查 TTL
Long ttl = redisTemplate.getExpire("code");         // -1=永久  -2=已过期/不存在
```

> 注意事项：`opsForXxx` 只负责对应类型的特有操作；**失效时间(TTL)、删除(delete)、查询过期(TTL) 等通用操作走 `redisTemplate` 本体方法**，不在 Ops 对象里。

### 7.4 整合哨兵

```yaml
spring:
  redis:
    sentinel:
      master: mymaster
      nodes: 192.168.10.100:26379,192.168.10.100:26380,192.168.10.100:26381
```

```java
@Bean
public RedisSentinelConfiguration redisSentinelConfiguration(){
    return new RedisSentinelConfiguration()
        .master("mymaster")
        .sentinel("192.168.10.100",26379)
        .sentinel("192.168.10.100",26380)
        .sentinel("192.168.10.100",26381)
        .setPassword("root");
}
```

---

## 8. Key 的过期淘汰机制 ★★

> 来源：31-32-Redis.pdf（8.1）

Redis 给 key 设了过期时间，**并非到点就一定立即删除**，靠三种机制配合：

| 机制 | 说明 |
|------|------|
| 定期删除 | 默认每 **100ms** 随机抽取部分带过期时间的 key 检查，过期则删（不全量扫，避免 CPU 压力） |
| 惰性删除 | 访问 key 时才检查是否过期，过期则删 |
| 内存淘汰 | 当内存不足容纳新写入时，按策略淘汰（解决过期 key 长期无人访问堆积问题） |

**6 种内存淘汰策略：**

| 策略 | 行为 |
|------|------|
| volatile-lru | 从「设了过期时间」的数据中淘汰最近最少使用（**推荐**） |
| volatile-ttl | 从「设了过期时间」的数据中淘汰即将过期的 |
| volatile-random | 从「设了过期时间」的数据中随机淘汰 |
| allkeys-lru | 内存不足时移除最近最少使用的 key（全体） |
| allkeys-random | 全体数据中随机淘汰 |
| no-eviction（默认） | 内存不足时新写入**报错**（不删数据） |

> 注意事项：重要配置数据（如配置信息）**不应设过期时间**，Redis 永不淘汰；一般数据加缓存时间，失效再从 DB 取回。

---

## 9. 缓存穿透、击穿、雪崩 ★★

> 来源：31-32-Redis.pdf（8.2 ~ 8.4）

### 9.1 缓存击穿

- 定义：高并发下，某个**热门 key 突然过期**，大量请求在 Redis 未命中，全部打到 DB，DB 压力瞬间增大（一般不致宕机）。
- 解决：① 热点数据**永不过期**，写操作加互斥锁保证单线程写；② 数据不设过期，对象内维护过期属性，临近过期时异步线程主动更新（可能拿到旧值）。

### 9.2 缓存穿透

- 定义：查询**缓存和 DB 都不存在**的数据（如攻击者传 id=-1），每次都不命中，每个请求都打 DB。
- 解决：① 互斥锁（取到锁才查 DB）；② 异步更新 + 缓存预热；③ **布隆过滤器**快速拦截非法 key；④ 查 DB 为空也缓存（设短过期如 60s）。

### 9.3 缓存雪崩

- 定义：大量缓存**在一段时间内集中过期**，引发大量缓存击穿，所有请求落 DB，导致 DB 压力过大甚至宕机。
- 解决：① 过期时间加**随机值**避免集体失效；② 集群部署把热点均匀分布不同库；③ 互斥锁（吞吐下降）；④ 热点永不过期；⑤ **双缓存**（A 20min 过期 + B 不过期，A 未命中读 B 并异步更新 A、B）。

---

## 10. 易错 / 薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| zadd 参数顺序 | `zadd key 7D zhangsan`（score 在前） | score 写在 member 后 | zadd 语法要求分数值在前 |
| TTL 返回值含义 | -1=未设过期；-2=已过期 | 混淆 -1 / -2 | -1 表示永久有效，-2 表示已删除 |
| Sorted Set 排序 | 分数越大越靠后 | 以为分数大排前面 | zrange 按 score 升序，大分在末尾 |
| 默认数据库数 | 默认 16 个（`databases 16`） | 以为只有 1 个 | 可用 `select` 切换多个库 |
| 对象序列化 | 用 GenericJackson2JsonRedisSerializer / StringRedisTemplate | 默认 JdkSerializationRedisSerializer 存对象 | JDK 序列化体积约为 JSON 5 倍，耗费内存 |
| 内存淘汰默认策略 | no-eviction（内存不足报错） | 以为会自动删数据 | 默认不淘汰，写入直接报错 |
| 持久化恢复优先级 | 同时开启时**重启优先加载 AOF** | 以为 RDB 优先 | AOF 数据更完整，Redis 优先用 AOF 恢复 |
| 击穿 vs 穿透 | 击穿=热点 key 过期；穿透=查不存在数据 | 两者混淆 | 击穿打 DB 但不易宕机；穿透是恶意/无效 key 全穿透 |
| EX/PX 单位 | EX 秒、PX 毫秒 | 混用单位 | 命令后缀决定时间单位 |
| 一致性模型 | 关系型强一致(ACID)；非关系型最终一致 | 以为都强一致 | NoSQL 牺牲强一致换性能与扩展 |

---

## 11. 知识点辨析

### 11.1 关系型数据库 vs 非关系型数据库

| 维度 | 关系型数据库 | 非关系型数据库 |
|------|------------|--------------|
| 数据模型 | 二维表 | K-V / 文档 / 列族 |
| 一致性 | 强一致性（ACID） | 最终一致性 |
| 扩展性 | 难（多表耦合） | 易（无耦合） |
| 速度 | 慢（硬盘） | 快（缓存） |
| 代表 | MySQL / Oracle | Redis / MongoDB |

### 11.2 RDB vs AOF（持久化）

> 详见第 5 节「Redis 持久化方法」

| 维度 | RDB | AOF |
|------|-----|-----|
| 方式 | 定时快照（dump.rdb） | 追加命令日志（appendonly.aof） |
| 触发 | save / bgsave，或 N 秒内 M 次改动 | 每条写命令追加 |
| 恢复 | 快（直接载入） | 重放命令重建 |
| 体积 | 小 | 大 |
| 配置 | `dbfilename` + `dir` | `appendonly yes` + `appendfilename` + `dir` |

### 11.3 Jedis vs Lettuce

| 维度   | Jedis        | Lettuce                               |
| ---- | ------------ | ------------------------------------- |
| 连接模型 | 直连，线程不安全     | 基于 Netty，StatefulRedisConnection，线程安全 |
| 多线程  | 需连接池，每线程独立实例 | 可共享一个连接实例                             |
| 资源   | 连接多时耗物理资源    | 可伸缩，省资源                               |
| 特性   | 基础           | 支持同步/异步/响应式、Sentinel、集群、流水线、自动重连      |

### 11.4 缓存穿透 vs 击穿 vs 雪崩

| 维度   | 穿透           | 击穿          | 雪崩           |
| ---- | ------------ | ----------- | ------------ |
| 触发   | 查 DB 也不存在的数据 | 单个热点 key 过期 | 大量 key 集中过期  |
| 后果   | 每次都打 DB      | DB 瞬时压力增大   | DB 压力剧增甚至宕机  |
| 典型解法 | 布隆过滤器 / 空值缓存 | 互斥锁 / 热点不过期 | 过期加随机值 / 双缓存 |

### 11.5 定期删除 vs 惰性删除

| 维度 | 定期删除 | 惰性删除 |
|------|---------|---------|
| 时机 | 每 100ms 随机抽取检查 | 访问 key 时检查 |
| 优点 | 主动清理，省内存 | 不占 CPU |
| 缺点 | 随机抽样可能漏删 | 长期不访问的过期 key 堆积 |

---

## 12. 学习建议

- 重点掌握 **5 种数据类型命令** 与「key 失效时间」三套写法（`EXPIRE` / `SET EX` / `SET NX|XX`）。
- 面试高频：**缓存三问题 + Key 过期淘汰机制 + 主从/哨兵高可用**，建议结合 SpringDataRedis 代码实操。
- 与 [SpringBoot](/java/springboot) 联动：Redis 常作为 SpringBoot 缓存层；与 [Linux 常用指令](/java/linux) 联动：服务部署与进程/端口管理。
