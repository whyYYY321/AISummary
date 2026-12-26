# 面试真题整理 —— all questions & answers

> **文档说明**
> - 来源：桌面手写清单《新建 文本文档.txt》，为多场面试的真题手记。
> - 原文约 120 道题次、重复严重（如"单例模式"出现 4 次、"中间件执行顺序"4 次、"流式七种模式"4 次），本整理**按主题去重归并为 75 题**。
> - 原文带答案线索的已采纳并补全；原文只有题目的，基于 LangChain/LangGraph 课程笔记（第 1–9 章）与通用计算机知识给出完整答案。
> - 原文明显笔误已修正：Tempature→Temperature、Summerize→Summarize、Manger→Manager、asnyc→async、Volumn→Volume、Agetn→Agent、进城→进程。
> - 分级：⭐ 基础概念 · ⭐⭐ 原理理解 · ⭐⭐⭐ 工程实战。
> - 建议：先自测再看答案。
> - 拆分阅读：部署容器部分已同步到[《Docker & K8s 面试真题》](/ops/interview)（Q1–Q9），Python、并发与网络部分已同步到[《Python 面试真题》](/python/interview)（Q10–Q34），可按模块单独复习。

---

## 目录

| 模块 | 主题 | 题数 |
| --- | --- | --- |
| 一 | 部署、容器与云原生 | 9 |
| 二 | Python 语言基础 | 8 |
| 三 | 并发、并行与异步 | 10 |
| 四 | 计算机网络 | 7 |
| 五 | LangChain 核心与模型调用 | 16 |
| 六 | Agent 中间件、状态与错误处理 | 11 |
| 七 | 记忆系统 | 6 |
| 八 | HITL 人机协同 | 4 |
| 九 | 结构化输出与流式输出 | 3 |
| 十 | 安全护栏与 PII | 1 |

---

## 一、部署、容器与云原生

### Q1 ⭐⭐ 传统项目部署有哪些问题？

【考察重点】先把传统部署流程讲清楚，再落到最核心的痛点"环境差异"。

【参考答案】
**传统部署流程**：开发完代码 → 本地打包（jar/war/zip 或直接拷贝源码）→ 上传服务器 → 在服务器上配置运行环境（JDK/Python 版本、依赖库、配置文件）→ 用脚本/nohup/systemd 启动进程。

**主要问题**：
1. **环境差异**（最核心）——"本地能跑、线上报错"：依赖版本、系统库、环境变量、配置不一致；
2. **部署繁琐易错**：全靠手工操作，步骤难标准化，新人容易漏步骤；
3. **资源利用率低**：一台服务器通常只跑一个应用，难弹性伸缩；
4. **回滚/扩容困难**：没有版本管理和编排，出问题难快速回滚，流量高峰难快速扩容；
5. **停机发布**：发布往往要停服，影响可用性。

**引出价值**：Docker 用镜像把"应用 + 环境"一起打包，解决环境一致性；K8S 在此之上解决编排、伸缩、自愈。

---

### Q2 ⭐⭐ K8S 和 Docker 的区别是什么？

【考察重点】分层定位：单机容器引擎 vs 集群编排平台。

【参考答案】
- **Docker**：容器**引擎**，负责在本机构建镜像、创建和运行容器——解决"单个应用怎么装进容器、怎么跑起来"，是**单机层面**的工具。
- **K8S（Kubernetes）**：容器**编排平台**，负责管理跨多台机器的大量容器——自动调度、弹性伸缩、故障自愈、负载均衡、滚动更新、服务发现，是**集群层面**的系统。

**一句话类比**：Docker 是"集装箱"，K8S 是"港口调度系统"。

**补充**：K8S 不绑定 Docker，通过 CRI 对接 containerd/CRI-O 等运行时（新版本已移除 dockershim）。两者不是替代关系，而是上下游配合。

---

### Q3 ⭐⭐⭐ K8S 的集群架构是什么？

【考察重点】控制平面 + 工作节点的组件构成，这是源码/架构面试的常考图。

【参考答案】
K8S 集群 = **控制平面（Control Plane / Master）** + **工作节点（Worker Node）**。

**控制平面组件**：
- **API Server**：集群唯一入口，提供 RESTful API，所有组件都通过它交互；
- **etcd**：分布式键值存储，保存集群全部状态数据；
- **Scheduler**：调度器，把新建的 Pod 分配到合适的 Node；
- **Controller Manager**：控制器管理器，持续对比"期望状态"与"实际状态"并纠正；
- **Cloud Controller Manager**：对接云厂商 API（负载均衡、存储、节点）。

**工作节点组件**：
- **kubelet**：节点代理，管理本节点容器的生命周期，向 API Server 汇报；
- **kube-proxy**：网络代理，维护转发规则，实现 Service 的负载均衡；
- **Container Runtime**：容器运行时（containerd 等），真正拉取镜像、启停容器。

**记忆主线**：API Server 是"前台"、etcd 是"账本"、Scheduler 是"调度员"、Controller 是"纠偏员"、kubelet 是"现场工长"。

---

### Q4 ⭐⭐ K8S 有哪些核心资源对象？

【考察重点】按用途分类记忆，不必背全部。

【参考答案】
| 类别 | 资源对象 | 用途 |
| --- | --- | --- |
| 工作负载 | Pod、Deployment、StatefulSet、DaemonSet、Job、CronJob | 运行容器，分别对应无状态/有状态/每节点一个/批处理 |
| 服务发现 | Service、Ingress、Endpoint | 暴露访问入口、服务发现、负载均衡 |
| 配置存储 | ConfigMap、Secret、Volume、PV/PVC | 配置、密钥、数据持久化 |
| 调度治理 | Namespace、HPA、LimitRange、ResourceQuota | 隔离、自动伸缩、资源限制 |
| 元数据 | Label、Annotation、Selector | 打标与筛选关联 |

**最基础要记**：Pod（最小调度单位）、Deployment（无状态应用）、Service（稳定访问入口）、ConfigMap/Secret（配置）、Namespace（隔离）。

---

### Q5 ⭐ Docker 的三个组成部分 / 核心对象是什么？

【考察重点】镜像、容器、仓库三者关系。

【参考答案】
- **镜像（Image）**：静态的只读模板，包含运行应用所需的代码、运行时、依赖、配置——可以理解为"面向对象里的类"；
- **容器（Container）**：镜像的运行实例，有独立的可写层——相当于"对象"；
- **仓库（Registry）**：存放和分发镜像的地方，如 Docker Hub、私有 Registry。

**关系**：从仓库 pull 镜像 → 用镜像 run 出容器 → 容器 commit 可生成新镜像 → push 回仓库。

---

### Q6 ⭐ `docker run` 的 `-e` / `-d` / `-v` / `-p` 参数是什么意思？

【考察重点】常用运行参数的含义。

【参考答案】
| 参数 | 全称 | 作用 | 示例 |
| --- | --- | --- | --- |
| `-e` | env | 设置环境变量 | `-e KEY=VALUE` |
| `-d` | detach | 后台运行容器并返回容器 ID | `docker run -d nginx` |
| `-v` | volume | 挂载数据卷，实现数据持久化/宿主机与容器共享目录 | `-v /host:/container` |
| `-p` | publish | 端口映射，把容器端口暴露到宿主机 | `-p 8080:80` |

补充：`--name` 命名、`--rm` 退出即删除、`-it` 交互终端。

---

### Q7 ⭐⭐ Docker Volume 的访问流程是什么？

【考察重点】数据卷如何绕过联合文件系统实现持久化。

【参考答案】
**Volume（数据卷）** 是 Docker 持久化数据的首选机制——它独立于容器的可写层，存放在宿主机（默认 `/var/lib/docker/volumes`）。

**访问流程**：
1. `docker volume create myvol` 创建卷（或 `docker run -v myvol:/data` 时自动创建）；
2. `docker run -v myvol:/data ...` 把卷挂载到容器内的 `/data` 路径；
3. 容器内对 `/data` 的读写实际写入宿主机的卷目录，绕过容器可写层；
4. 容器删除后卷数据**依然保留**，可被新容器重新挂载复用；
5. `docker volume ls / inspect / rm` 管理卷。

**对比**：bind mount 直接挂宿主机任意目录（耦合路径），Volume 由 Docker 管理（更可移植）；tmpfs 挂在内存（不持久化）。

---

### Q8 ⭐ 虚拟机的三个部分是什么？

【考察重点】应用程序、依赖包、操作系统三层。

【参考答案】
虚拟机由三部分构成：**应用程序 + 依赖包 + 操作系统（Guest OS）**，运行在其上的 Hypervisor 负责虚拟化硬件。

**与 Docker 对比**：虚拟机虚拟化的是**硬件 + 完整操作系统**（重、GB 级、分钟级启动、隔离强）；容器虚拟化的是**操作系统层**（轻、MB 级、秒级启动、共享宿主内核）。这正是 Docker 比虚拟机更高效的原因，但隔离性略弱于虚拟机。

---

### Q9 ⭐ 工程化管理是什么？

【考察重点】从"能跑"到"可维护"的工程化思维。

【参考答案】
工程化管理是指把软件从开发到上线的全过程用**标准化、自动化、可追溯**的流程和工具管理起来，覆盖：
- **代码管理**：Git 分支策略、Code Review；
- **依赖与环境管理**：Conda/Docker 锁定环境，保证可复现；
- **构建与测试**：CI 自动构建、跑测试；
- **部署与发布**：CD 自动化部署、蓝绿/灰度发布、版本回滚；
- **配置管理**：配置与代码分离（环境变量、配置中心）；
- **监控与运维**：日志、指标、告警。

**目的**：可重复、可追溯、可自动化，减少"人肉操作"带来的环境差异与失误——这正是 Q1 传统部署痛点的系统性解法。

---

## 二、Python 语言基础

### Q10 ⭐ 闭包是什么？有哪些特点？

【考察重点】外定内、内用外、外返内、nonlocal 四条特征。

【参考答案】
**闭包**：内层函数引用了外层函数作用域的变量（非全局变量），外层函数返回内层函数；即使外层函数执行结束，被引用的变量仍"跟着"内层函数存活。

**四个特点**（原文线索）：
1. **外定内**：外层函数里定义内层函数；
2. **内用外**：内层函数引用外层函数的变量；
3. **外返内**：外层函数 return 内层函数；
4. **nonlocal**：内层若要修改外层变量，用 `nonlocal` 声明（否则会被当作内层局部变量）。

**典型用途**：装饰器、工厂函数、保存状态（计数器）、延迟绑定场景。

---

### Q11 ⭐⭐ 单例模式的两种实现方法？

【考察重点】`__new__` 法与装饰器法（另有模块级、元类法）。

【参考答案】
**方法一：重写 `__new__`**（最常用）
```python
class Singleton:
    _instance = None
    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
```
控制实例创建过程，已存在则直接返回，保证全局唯一。

**方法二：装饰器**
```python
def singleton(cls):
    instances = {}
    def wrapper(*args, **kwargs):
        if cls not in instances:
            instances[cls] = cls(*args, **kwargs)
        return instances[cls]
    return wrapper
```
用闭包字典缓存实例。

**补充**：Python 中**模块天然是单例**（import 只执行一次），这是最简洁的实现；还有 metaclass 法。面试陷阱：多线程下需加锁保证线程安全。

---

### Q12 ⭐⭐ GIL 是什么？什么时候释放 GIL？

【考察重点】GIL 的本质、影响、释放时机。

【参考答案】
**GIL（Global Interpreter Lock，全局解释器锁）**：CPython 中的一把全局互斥锁，保证**同一时刻只有一个线程执行 Python 字节码**。

**为什么存在**：保护对象引用计数等内存管理数据结构的线程安全（历史设计）。

**影响**：
- CPU 密集型：多线程**无法真正并行**（受 GIL 限制），甚至因切换更慢；
- IO 密集型：等待 IO 时会释放 GIL，多线程**有效**。

**释放时机**：
1. 线程执行 **IO 操作**（文件、网络读写）时；
2. 每执行约 5ms（`sys.getswitchinterval()`）后发生线程切换；
3. 调用 `time.sleep()`；
4. 执行 C 扩展时可能主动释放（如 numpy）。

**破局**：CPU 密集型用**多进程**（每个进程有独立 GIL）或释放 GIL 的 C 扩展。

---

### Q13 ⭐⭐ 元类的三大方法？元类的 call 方法调用什么？类/元类/实例对象的关系？

【考察重点】type、object、类、实例四者关系； metaclass 的 `__new__/__init__/__call__`。

【参考答案】
**关系链**：
- **object** 是所有类的基类；
- **type** 是所有类（包括 object）的元类，即"创建类的类"；
- 类由元类创建，实例由类创建；
- 类本身也是对象。

**元类三大方法**：
| 方法 | 触发时机 | 作用 |
| --- | --- | --- |
| `__new__` | 创建**类对象**时 | 决定类怎么被创建（可拦截修改类的定义） |
| `__init__` | 类对象创建后 | 初始化类对象 |
| `__call__` | **调用类创建实例**时（如 `A()`） | 控制实例化流程 |

**元类的 `__call__` 会调用类的 `__new__` 和 `__init__`**（原文线索）——即当你写 `A()` 时，实际先触发 `type(A).__call__`，它依次调用 `A.__new__`（创建实例）和 `A.__init__`（初始化实例）。这就是"控制实例化对象创建流程"的入口，也是单例模式可用元类实现的原因。

---

### Q14 ⭐ 迭代器与可迭代对象的区别？

【考察重点】`__iter__` 与 `__next__` 两个协议方法。

【参考答案】
- **可迭代对象（Iterable）**：实现了 `__iter__()` 方法，能被 `for` 遍历（如 list、dict、str、set）；
- **迭代器（Iterator）**：同时实现了 `__iter__()` 和 `__next__()`，可用 `next()` 逐个取值，且**有状态**（ Record 当前位置）。

**关系**：
- 可迭代对象调用 `iter(obj)` 返回迭代器；
- **迭代器一定是可迭代对象，反之不成立**；
- list 是可迭代对象但不是迭代器（可重复遍历）；`iter(list)` 得到的才是迭代器（一次性、走到头就 StopIteration）。

**补充**：生成器是一种特殊的迭代器。

---

### Q15 ⭐ for 循环的本质？

【考察重点】iter → next → 捕获 StopIteration 三步。

【参考答案】
`for x in iterable` 的本质（原文线索）：
1. 对可迭代对象调用 `iter(iterable)`，拿到**迭代器**；
2. 循环调用 `next(迭代器)`，把返回值依次赋给变量 x；
3. 当 `next()` 抛出 **StopIteration** 异常时，循环捕获并退出。

等价伪代码：
```python
it = iter(iterable)
while True:
    try:
        x = next(it)
    except StopIteration:
        break
    # 循环体
```
理解这层，就能明白"为什么生成器能被 for 遍历""为什么迭代器只能消费一次"。

---

### Q16 ⭐⭐ 生成器是什么？yield 和 send 的区别？

【考察重点】惰性求值、yield 暂停、send 双向通信。

【参考答案】
**生成器**：含 `yield` 的函数，调用后返回生成器对象；**惰性求值**——每次 `next()` 才执行到下一个 yield，按需产生值，节省内存，且自动实现迭代器协议。

**yield 与 send**：
- `yield value`：返回一个值给调用方并**暂停**函数（保留现场）；
- `next(gen)` 相当于 `gen.send(None)`：恢复执行，yield 表达式的值为 None；
- `gen.send(x)`：恢复执行，并把 x 作为**上一次 yield 表达式的返回值**——实现调用方与生成器的**双向通信**。

例：
```python
def gen():
    a = yield 1        # send(x) 时 a = x
    b = yield a + 1
g = gen()
next(g)       # 1（停在第一个 yield）
g.send(10)    # 11（a=10，返回 a+1）
```

---

### Q17 ⭐⭐ 装饰器、类装饰器、参数装饰器（带参装饰器）的区别？

【考察重点】本质都是" callable 包装 callable "，差别在层级与写法。

【参考答案】
**装饰器本质**：一个高阶函数，接收函数/类，返回一个增强后的新函数/类，用 `@` 语法糖。常用于日志、权限校验、计时、缓存，做到"不改原函数代码而增强功能"。

**函数装饰器**：`def deco(func): ... return wrapper`，一层包装。

**类装饰器**：用**类**当装饰器——`class Deco:` 实现 `__call__`，把被装饰对象传给 `__init__`，调用时走 `__call__`。适合需要维护状态的场景。

**带参装饰器（参数装饰器）**：三层嵌套——
```python
def deco(param):            # 第一层：接收装饰器参数
    def real_deco(func):    # 第二层：接收被装饰函数
        def wrapper(*a, **k):  # 第三层：真正替代原函数
            ...
        return wrapper
    return real_deco
```
调用 `@deco(param)` 时先执行第一层，再用返回的 real_deco 装饰函数。

**区别小结**：函数装饰器一层、类装饰器靠 `__call__` 且能存状态、带参装饰器三层（多了一层接收参数）。

---

## 三、并发、并行与异步

### Q18 ⭐⭐ Async、AsyncIO、Await 的联系？什么时候用？

【考察重点】三个概念的分工与适用场景。

【参考答案】
- **async**：关键字，用 `async def` 定义**协程函数**；调用它不会立即执行，而是返回一个协程对象。
- **await**：关键字，用于**等待一个可等待对象**（协程、Task、Future）；挂起当前协程、让出事件循环控制权，等对方完成后再回来继续。
- **asyncio**：Python 标准库的**异步编程框架**，提供事件循环（event loop）、`create_task`、`gather`、锁、队列等，负责调度协程运行。

**三者关系**：`async` 声明协程 → `await` 在协程内等待 → `asyncio` 提供运行时调度它们。

**什么时候用**：**IO 密集型 + 高并发**场景——网络请求、爬虫、异步 Web 服务、数据库访问。单线程内靠事件循环切换实现高并发，避免多线程的上下文切换开销和 GIL 问题。CPU 密集型不适合（协程不会让计算变快）。

---

### Q19 ⭐⭐ 线程池怎么实现？

【考察重点】ThreadPoolExecutor 用法与底层复用思想。

【参考答案】
用 `concurrent.futures.ThreadPoolExecutor`（推荐）：
```python
from concurrent.futures import ThreadPoolExecutor, as_completed
with ThreadPoolExecutor(max_workers=4) as pool:
    futures = [pool.submit(func, arg) for arg in args]
    for f in as_completed(futures):
        result = f.result()
```

**底层原理**：池内维护一组工作线程和一个任务队列；submit 把任务放入队列，空闲线程取任务执行，执行完回到池里复用——**避免频繁创建/销毁线程的开销**，并限制并发数防止资源耗尽。

**适用**：IO 密集型（受 GIL 限制，CPU 密集型改用 `ProcessPoolExecutor`）。

**注意**：线程池大小不是越大越好；通常 IO 密集可设 `CPU 核数 * (1 + IO等待时间/CPU时间)`。

---

### Q20 ⭐⭐ 判断并发与并行的依据是什么？多进程/多线程/多协程的区别？

【考察重点】并发 vs 并行的本质区别；三种方式的适用场景。

【参考答案】
**判断依据**：
- **并发（concurrency）**：多个任务在**一段时间内交替执行**，可能在同一核上切换——关注"结构上是多个可同时推进的任务"；
- **并行（parallelism）**：多个任务在**同一时刻真正同时执行**，需要多核——关注"物理上同时跑"。
- 一句话：**并发看是否交替推进，并行看是否同时执行；并行是并发的子集**（多核上并发才可能并行）。

**三种方式对比**：
| 方式 | 隔离性 | GIL | 开销 | 适用 |
| --- | --- | --- | --- | --- |
| 多进程 | 内存独立 | 各有独立 GIL，可真并行 | 大 | CPU 密集型 |
| 多线程 | 共享内存 | 受 GIL 限制，IO 时释放 | 中 | IO 密集型 |
| 多协程 | 单线程内 | 不涉及，用户态切换 | 最小 | 高并发 IO |

---

### Q21 ⭐⭐ 怎么实现并发协程？（create_task / gather）

【考察重点】多个 await 串行，必须显式创建 Task 才能并发。

【参考答案】
**关键前提**：直接写多个 `await coro()` 是**串行**的（原文线索）——await 会阻塞当前协程直到完成，下一个才执行。要并发必须把协程包装成 Task 交给事件循环。

**两种方式**（原文线索）：
- `asyncio.create_task(coro)`：把协程封装为 **Task**，立即提交到当前事件循环调度执行，返回 Task 对象，可后续 await；
- `asyncio.gather(coro1, coro2, ...)`：接收多个协程或 Task，在**同一事件循环**中并发执行，等待全部完成并**汇总返回结果列表**。

```python
import asyncio
async def main():
    tasks = [asyncio.create_task(work(i)) for i in range(10)]
    results = await asyncio.gather(*tasks)
```

**本质**：协程并发的基础是**同一个事件循环**——所有 Task 在同一 loop 上，遇到 await（IO 等待）就切换，实现单线程并发。

---

### Q22 ⭐⭐ 异步函数中如何使用同步函数？协程能否直接跑同步函数？

【考察重点】同步阻塞会卡死事件循环，必须用 to_thread。

【参考答案】
**不能直接跑**（原文线索）：协程里直接调用同步阻塞函数（如 `requests.get`、time.sleep 的同步版），会**阻塞整个事件循环**——期间其他协程都无法运行，异步失去意义。

**正确做法**：
```python
import asyncio
result = await asyncio.to_thread(sync_func, arg)   # Python 3.9+
# 或
result = await loop.run_in_executor(None, sync_func, arg)
```
把同步函数丢到**线程池**执行，事件循环不被阻塞，完成后 await 返回结果。

**判断**：代码里出现无法改成异步的同步库（如某些老 SDK、CPU 密集库），就用 `to_thread` 隔离。

---

### Q23 ⭐⭐ CPU 密集型任务的策略？为什么 CPU 密集型不用多线程？

【考察重点】GIL 导致多线程无法利用多核。

【参考答案】
**策略**：CPU 密集型用**多进程**（`multiprocessing` / `ProcessPoolExecutor`），或释放 GIL 的 C 扩展（numpy/pandas）、或换 PyPy 等其他解释器。

**为什么不用多线程**：因为 **GIL**——同一时刻只有一个线程能执行 Python 字节码，多线程在单核上交替运行，**无法真正并行**利用多核；加上线程切换还有开销，CPU 密集型用多线程往往比单线程更慢。

**IO 密集型则相反**：线程在等待 IO 时释放 GIL，其他线程可以运行，所以多线程/协程有效。

**记忆**：CPU 密集→多进程（绕开 GIL）；IO 密集→多线程/协程。

---

### Q24 ⭐ 进程间通信的四种方式？

【考察重点】Queue、Pipe、Manager、共享内存。

【参考答案】（原文线索）
1. **Queue**：多进程安全的队列，一个进程 put、另一个 get，自动加锁；
2. **Pipe**：管道，在两个进程间建立连接，默认双向（`duplex=False` 可单向）；
3. **Manager**：`Manager()` 提供可在进程间共享的 list/dict/Value 等代理对象；
4. **共享内存**：`Value` / `Array` / `shared_memory`，多个进程映射同一块内存，速度最快但需自己处理同步。

**补充**：还有信号（Signal）、套接字（Socket）等方式。选型：简单数据传递用 Queue，共享状态用 Manager/共享内存。

---

### Q25 ⭐ join / Daemon 守护进程 / terminate 的作用？

【考察重点】multiprocessing.Process 的三个常用方法。

【参考答案】（原文线索）
- **join()**：父进程阻塞等待子进程执行结束再继续——"主线程等待进程结束"；
- **Daemon（守护进程）**：`p.daemon = True`，主进程退出时守护子进程**随之被终止**，不会阻塞主进程退出（不能单独存在）；
- **terminate()**：立即终止一个进程（强制结束，不做清理）。

**对比**：join 是"等它跑完"，daemon 是"我走它也走"，terminate 是"立刻杀掉"。

---

### Q26 ⭐ 连接池（检测池）怎么实现？

【考察重点】复用连接、避免频繁创建销毁的池化思想。

【参考答案】
> 原文记为"检测池"，按常见面试题理解为**连接池**。

**核心思想**：预先建立并维护一组可用连接，用的时候从池里借、用完归还，而不是每次都新建/关闭。

**实现要点**：
1. 初始化时创建 N 个连接放入队列（空闲连接队列）；
2. `acquire()`：从队列取连接；没有空闲且未达上限则新建，达上限则等待；
3. `release()`：用完把连接放回队列；
4. **健康检查**：取出时检测连接是否有效（失效则重建），定期清理超时连接；
5. 配置最大连接数、最大空闲数、超时时间。

**价值**：数据库连接、HTTP 连接的建立成本高，池化能显著降低开销、控制资源上限。常见实现：数据库连接池（HikariCP）、`requests.Session`、httpx 的 `Limits`。

---

### Q27 ⭐⭐ 死锁怎么解决？

【考察重点】先讲产生原因（四个必要条件），再给策略。

【参考答案】（原文线索：产生的原因 + 对应策略）

**产生原因**：两个以上进程/线程互相持有对方需要的资源，又都不释放，形成循环等待。四个必要条件：互斥、占有且等待、不可剥夺、循环等待。

**解决策略**：
1. **超时自动释放**：申请锁加超时（`lock.acquire(timeout=...)`），超时放弃并回滚，打破"永久等待"；
2. **上下文管理器**：`with lock:` 确保异常时也能释放锁，避免"忘了释放"；
3. **按顺序加锁**：所有线程按统一顺序申请多把锁，破坏"循环等待"；
4. **一次性申请**：一次性申请所需全部资源，失败则不占用任何资源；
5. **检测与恢复**：定期检测等待图是否有环，发现死锁则强制回滚一个事务。

---

## 四、计算机网络

### Q28 ⭐⭐ TCP 与 UDP 的区别？

【考察重点】连接、可靠性、有序性、开销、应用场景的对比。

【参考答案】
| 维度 | TCP | UDP |
| --- | --- | --- |
| 连接 | 面向连接（三次握手） | 无连接 |
| 可靠性 | 可靠（确认、重传、超时） | 尽力而为，可能丢包 |
| 顺序 | 保证有序 | 不保证顺序 |
| 传输单位 | 面向字节流 | 面向数据报 |
| 流量/拥塞控制 | 有 | 无 |
| 开销 | 大（首部 20 字节+） | 小（首部 8 字节） |
| 通信 | 点对点 | 支持广播、多播 |
| 应用 | HTTP、FTP、SMTP、文件传输 | DNS、视频直播、游戏、语音 |

**记忆**：TCP 求"稳"，UDP 求"快"。

---

### Q29 ⭐ TCP 用什么 Socket？UDP 用什么？

【考察重点】SOCK_STREAM 与 SOCK_DGRAM。

【参考答案】
- **TCP** 用 `SOCK_STREAM`（流式套接字）：提供有序、可靠、双向的字节流；
- **UDP** 用 `SOCK_DGRAM`（数据报套接字）：提供无连接的、固定长度的数据报。

```python
tcp_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
udp_sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
```
`AF_INET` 指 IPv4 地址族（IPv6 用 `AF_INET6`）。

---

### Q30 ⭐ TCP/IP 四层模型？

【考察重点】应用层、传输层、网际层、网络接口层。

【参考答案】（原文线索：应用 传输 网际 网络接口）
| 层 | 主要协议 | 作用 |
| --- | --- | --- |
| 应用层 | HTTP、FTP、DNS、SMTP | 面向用户应用，定义数据格式 |
| 传输层 | TCP、UDP | 端到端通信、可靠传输/端口寻址 |
| 网际层（网络层） | IP、ICMP、ARP、路由协议 | 寻址与路由，把数据包送到目标主机 |
| 网络接口层（链路层） | 以太网、Wi-Fi、PPP | 相邻节点间的帧传输、物理寻址（MAC） |

**记忆口诀**：应（用）→ 传（输）→ 网（际）→ 接（口），数据发送时自上而下封装，接收时自下而上解封装。

---

### Q31 ⭐⭐ TCP 客户端与服务端的三次握手？

【考察重点】SYN、SYN-ACK、ACK 三步及目的。

【参考答案】
**三次握手建立连接**：
1. **客户端 → 服务端**：发 SYN 报文（SYN=1, seq=x），请求建立连接；
2. **服务端 → 客户端**：回 SYN+ACK（SYN=1, ACK=1, seq=y, ack=x+1），同意并确认；
3. **客户端 → 服务端**：发 ACK（ACK=1, ack=y+1），确认收到，连接建立。

**为什么三次**：确认双方的**发送与接收能力**都正常，并同步双方的初始序列号（ISN），防止已失效的连接请求突然到达服务端造成错误。两次不够（无法确认客户端的接收能力），四次多余。

**补充**：断开连接是**四次挥手**（FIN / ACK / FIN / ACK），因为 TCP 是全双工，每个方向都要单独关闭。

---

### Q32 ⭐ TCP 服务端与 UDP 服务端的编程流程？

【考察重点】两种套接字的调用步骤差异。

【参考答案】
**TCP 服务端**：`socket()` → `bind()` → `listen()`（监听）→ `accept()`（阻塞等待连接，返回连接套接字）→ `recv()/send()` 通信 → `close()`。
**TCP 客户端**：`socket()` → `connect()` → `send()/recv()` → `close()`。

**UDP 服务端**：`socket(SOCK_DGRAM)` → `bind()` → `recvfrom()`（收数据并得到发送方地址）→ `sendto()`（按地址回复）→ `close()`。
**UDP 客户端**：`socket()` → `sendto()` → `recvfrom()` → `close()`。

**关键区别**：TCP 有 listen/accept 的"连接"过程，通信用建立好的连接套接字；UDP 无需连接，每次收发都要带对方地址。

---

### Q33 ⭐ socket 是什么？

【考察重点】网络通信的编程抽象。

【参考答案】
**Socket（套接字）** 是网络通信的**编程接口/端点**，位于应用层与传输层之间，把复杂的 TCP/IP 协议族封装成简单的 API，进程通过它收发网络数据。

一个 socket 由 **IP 地址 + 端口 + 协议** 唯一标识，即"通信端点"。

**本质**：对应用程序来说，网络通讯就是"往一个 socket 写数据 / 从一个 socket 读数据"，底层协议细节（连接、重传、路由）由操作系统和协议栈完成。

---

### Q34 ⭐⭐ 粘包问题是什么？怎么解决？

【考察重点】TCP 字节流的消息边界问题及解决方案。

【参考答案】
**是什么**：TCP 是**面向字节流**的，数据没有消息边界。发送方多次 `send` 的数据可能被 TCP 合并成一个包（Nagle 算法），或一个大包被拆分，接收方按缓冲区读取时就可能出现"一次读到多条消息"或"一条消息读一半"——这就是粘包/拆包。**UDP 无此问题**（数据报有边界）。

**原因**：
- 发送端：Nagle 算法合并小包、MSS 分片；
- 接收端：读取缓冲区大小与发送不匹配，读取不及时。

**解决方案**（核心是**应用层定义消息边界**）：
1. **定长消息**：每条消息固定长度，不足补位；
2. **长度前缀**（最常用）：包头写明数据长度，接收方先读长度再读正文；
3. **分隔符**：用特殊字符（如 `\n`）分隔消息，读到分隔符为止；
4. **应用层协议**：如 HTTP 的 Content-Length / chunked。

---

## 五、LangChain 核心与模型调用

### Q35 ⭐⭐ LangChain 名字由来？出现的意义？四大核心特点？

【考察重点】名字含义 + 四大特点（原文线索）。

【参考答案】
**名字由来**：LangChain = **Lang**（Language Model，语言模型）+ **Chain**（链）——核心思想是把 LLM 应用的各步骤串成"链"，把大模型能力编排成可复用流程。

**出现的意义**：LLM 裸调用只是"一问一答"，要构建真实应用还要处理 prompt 管理、多步编排、工具调用、记忆、数据源接入等重复劳动。LangChain 把这些能力**标准化、组件化**，让开发者像搭积木一样快速构建 LLM 应用。

**四大核心特点**（原文线索）：
1. **统一的接口**：不同厂商模型（OpenAI/DeepSeek/Anthropic）用统一的 `invoke/stream/batch` 接口，切换模型不改业务代码；
2. **模块化架构**：模型、Prompt、Retriever、Memory、OutputParser 等组件可自由组合复用；
3. **Agent 构建与工具调用**：让 LLM 自主决策调用工具完成多步任务；
4. **记忆化机制**：短期（会话状态）与长期记忆，让应用有"记忆"。

---

### Q36 ⭐ Conda 环境是什么？

【考察重点】环境隔离与依赖管理。

【参考答案】
**Conda** 是跨语言的**包管理器 + 环境管理器**。**环境**是一个独立目录，包含特定版本的 Python 解释器和一组相互兼容的依赖包。

**作用**：
- **隔离**：不同项目用不同环境，避免依赖版本冲突（A 项目要 Python 3.10、B 项目要 3.12）；
- **可复现**：`environment.yml` 导出环境配置，他人可一键还原；
- **跨平台包管理**：不仅管 Python 包，也能管 C 库等非 Python 依赖。

**常用命令**：`conda create -n name python=3.12`、`conda activate name`、`conda env list`、`conda install -c conda-forge pkg`。

**对比 pip + venv**：venv 只隔离 Python 包，Conda 还能管非 Python 依赖且跨语言。

---

### Q37 ⭐⭐ Temperature 参数的作用？

【考察重点】控制输出随机性，以及"降温度不等于事实正确"。

【参考答案】
**Temperature** 控制 LLM 输出概率分布的"平滑度"，即**随机性/创造性**：
- **趋近 0**：概率分布变得尖锐，模型总选最高概率的词 → 输出**确定、稳定、可复现**；
- **较高（如 0.7–1+）**：分布更平滑，低概率词也有机会被选 → 输出**更多样、有创造性**。

**技术原理**：在 softmax 之前把 logits 除以 temperature 再归一化——T 越小分布越集中，T 越大分布越均匀。

**使用建议**：事实问答、代码生成、抽取任务设 0 或 0.1（求稳）；创意写作、头脑风暴调高。**注意**：降温只能减少随机性，**不能保证事实正确**（幻觉不会因为 T=0 消失）。

---

### Q38 ⭐ 模型初始化有哪些参数？

【考察重点】常见构造参数（原文线索）。

【参考答案】（原文线索：model、api_key、temperature、max_token、max_retry）
| 参数 | 作用 |
| --- | --- |
| `model` | 模型名称（如 gpt-4o、deepseek-chat） |
| `api_key` | API 密钥（建议从环境变量读，不硬编码） |
| `base_url` | 自定义 API 端点（代理/兼容接口） |
| `temperature` | 输出随机性 |
| `max_tokens` | 单次输出的最大 token 数 |
| `max_retries` | 请求失败时的重试次数 |
| `timeout` | 请求超时时间 |

---

### Q39 ⭐⭐ 模型初始化的两种方式？init_chat_model 和 model class 的区别？

【考察重点】工厂函数 vs 具体类。

【参考答案】
**两种方式**：
1. **具体类直接实例化**：`ChatOpenAI(model="gpt-4o", temperature=0)`、`ChatDeepSeek(...)`；
2. **工厂函数**：`init_chat_model("gpt-4o", model_provider="openai")`。

**区别**：
- **init_chat_model**：**统一工厂**，按模型名和 provider 动态选择对应的类——配置驱动、便于切换模型（只改配置字符串）、适合动态模型选择（中间件里根据条件改 request.model）；返回的是 BaseChatModel，具体类特有参数需通过 `**kwargs` 传。
- **model class**：直接实例化某个具体类——更直接、类型明确、可访问该类**特有参数**（如某厂商的特殊选项），但换模型要改代码/import。

**选择**：需要动态切换/统一配置用 `init_chat_model`；锁定单一模型、要用特有功能用具体类。

---

### Q40 ⭐ invoke 调用模型的三种输入？

【考察重点】str / 消息字典列表 / 消息对象列表（原文线索）。

【参考答案】（原文线索）
1. **字符串**：`"你好"` → 自动包装成一条 HumanMessage；
2. **消息字典列表**：`[{"role": "system", "content": "..."}, {"role": "user", "content": "..."}]` → 按 role 转成对应消息类型；
3. **消息对象列表**：`[SystemMessage(...), HumanMessage(...), AIMessage(...)]` ——最灵活，可表达多轮历史和工具消息。

**补充**：只有简单单轮问答用字符串；多轮对话、带系统提示、带工具结果必须用列表形式。

---

### Q41 ⭐ 模型调用方式：invoke / stream / batch 及其异步版本？

【考察重点】三种同步调用 + 对应异步。

【参考答案】
| 方法 | 行为 | 异步版 |
| --- | --- | --- |
| `invoke` | 单次调用，等全部生成完返回完整响应 | `ainvoke` |
| `stream` | 流式返回，逐块 yield token | `astream` |
| `batch` | 批量并行处理多条输入，返回响应列表 | `abatch` |

**场景**：invoke 适合一次性拿结果；stream 适合聊天界面逐字显示（降低首字延迟）；batch 适合批量任务并行提效。

---

### Q42 ⭐⭐ invoke 传入 config 的作用？

【考察重点】运行时参数传递，thread_id、callbacks、recursion_limit 等。

【参考答案】
`config` 是**运行时配置**，用来传那些"不属于输入、但影响本次执行"的参数，无需修改图/模型定义：

| 配置项 | 作用 |
| --- | --- |
| `configurable.thread_id` | 会话标识，配合 checkpointer 实现**会话记忆隔离** |
| `configurable.checkpoint_id` | 指定检查点，用于**时间旅行**（Replay/Fork） |
| `configurable.model` | 覆盖模型，实现**动态模型选择** |
| `callbacks` | 回调（日志、监控、追踪） |
| `tags` / `metadata` | 打标，便于观测平台筛选 |
| `recursion_limit` | 递归/步数上限，防止死循环 |
| `signal` | 取消信号 |

**核心价值**：同一段代码，通过不同 config 实现不同会话、不同模型、不同追踪——解耦"逻辑"与"运行时参数"。

---

### Q43 ⭐ .env 文件的作用？如何获取配置信息？

【考察重点】敏感配置与代码分离（原文线索：os.getenv）。

【参考答案】
**作用**：把 **API Key、数据库地址、密钥**等敏感/环境相关配置放进 `.env` 文件，避免硬编码进代码、避免提交到 Git 仓库，并方便不同环境（开发/生产）切换配置。

**使用**（原文线索 `os.getenv`）：
```python
from dotenv import load_dotenv
import os
load_dotenv()                          # 加载 .env 到环境变量
api_key = os.getenv("DEEPSEEK_API_KEY")
```

**必须配套**：把 `.env` 写进 `.gitignore`。生产环境通常用真正的系统环境变量或密钥管理服务替代 `.env` 文件。

---

### Q44 ⭐ SystemPrompt 是什么？有什么作用？

【考察重点】系统消息的角色设定与优先级。

【参考答案】
**SystemPrompt（系统提示/SystemMessage）** 是对话开始时给模型的**角色与行为设定**——告诉模型"你是谁、该怎么回答、遵守什么规则"。

**作用**：
- 设定**角色与人设**（如"你是一个专业的客服助手"）；
- 规定**输出格式与风格**（如"用 JSON 回答""简洁不超过 3 句"）；
- 注入**背景知识、工具说明、约束边界**（如"不回答无关问题"）；
- 统一多轮对话的行为基调。

**特点**：系统消息的优先级通常高于用户输入，且应放在消息列表最前面。LangChain 中可通过 `system_prompt` 参数或 `@dynamic_prompt` 中间件动态生成。

---

### Q45 ⭐⭐ Messages 有几种？各自的作用？

【考察重点】System/Human/AI/Tool 四类消息及 tool_calls 往返。

【参考答案】
| 消息类型 | 作用 |
| --- | --- |
| `SystemMessage` | 系统设定，定义角色、规则、格式 |
| `HumanMessage` | 用户输入 |
| `AIMessage` | 模型回复；可携带 `tool_calls`（模型决定调用的工具及参数） |
| `ToolMessage` | 工具执行结果，通过 `tool_call_id` 对应到某次 tool_call |
| `FunctionMessage` | 旧版函数结果（基本被 ToolMessage 取代） |
| `ChatMessage` | 自定义 role 的消息 |

**关键机制**：ReAct/Agent 的工具循环就是靠 **AIMessage(tool_calls) → 执行工具 → ToolMessage → 再喂给模型** 的往返实现的。多轮对话的本质就是把这些消息按顺序累计成列表。

---

### Q46 ⭐⭐ create_agent 有哪些参数？

【考察重点】LangChain 预制 Agent 的核心配置（原文线索）。

【参考答案】（原文线索：model、tools、middleware、HITL、checkpoint）
`create_agent` 是 LangChain 提供的**预制 Agent 构建函数**，底层就是一个 LangGraph 图（标准 ReAct 循环）。核心参数：
- `model`：模型（字符串或模型对象，支持动态模型）；
- `tools`：工具列表；
- `system_prompt`：系统提示；
- `middleware`：中间件列表（可含 HITL 中间件、动态提示词、日志等）；
- `checkpointer`：检查点存储器，提供短期记忆；
- `store`：长期记忆存储；
- `name`：Agent 名称。

**要点**：HITL 是通过 middleware 注入的（`HumanInTheLoopMiddleware`），不是独立参数。

---

### Q47 ⭐ RateLimiter 是什么？

【考察重点】限流的概念与实现思想。

【参考答案】
**RateLimiter（限流器）** 用来限制单位时间内的请求数量，防止：
- 超过第三方 API 的调用配额（QPS/RPM 限制）而被拒绝；
- 自己的服务被打爆；
- 成本失控。

**常见算法**：令牌桶（Token Bucket）、漏桶（Leaky Bucket）、固定/滑动窗口计数。

**在 LangChain 中**：可写成中间件（`wrap_model_call` 里先获取令牌再调用）或包装模型调用，实现模型调用的限流；配合 `max_retries` 和指数退避处理 429 响应。

---

### Q48 ⭐⭐ 普通模型调用与 Agent 调用的区别？

【考察重点】一次问答 vs 带工具循环的自主决策。

【参考答案】
| 维度 | 普通模型调用 | Agent 调用 |
| --- | --- | --- |
| 流程 | 一次 invoke → 返回文本 | 推理→调工具→观察→再推理的**循环** |
| 能力 | 只能生成文本 | 能调用工具、访问数据、执行动作 |
| 状态 | 无状态/手动维护 | 通常带记忆、中间件、HITL |
| 决策 | 人写死流程 | **模型自主决定**下一步调什么工具 |
| 适用 | 简单问答、生成、抽取 | 需要多步、外部交互、动态决策的任务 |

**本质**：Agent = 模型作为"大脑" + 工具作为"手脚" + 循环控制，模型自己决定如何完成任务。

---

### Q49 ⭐⭐ Agent 执行流程？ReAct 架构的流程？

【考察重点】Thought → Action → Observation 循环（原文线索）。

【参考答案】
**ReAct = Reasoning（推理）+ Acting（行动）**，核心是一个循环：
1. **Thought（思考）**：模型基于当前上下文思考下一步该做什么；
2. **Action（行动）**：模型决定调用哪个工具、传什么参数（输出 tool_calls）；
3. **Observation（观察）**：执行工具，把结果作为 ToolMessage 喂回模型；
4. 把观察加入上下文，**回到第 1 步**继续，直到模型给出最终答案（不再调工具）为止。

**终止条件**：模型输出最终回答 / 达到最大迭代次数 / 触发中断等待人工。

**工程要点**：每轮都要把完整消息历史传给模型；要设置 recursion_limit 防止死循环；可在循环中加入 HITL 审批高风险工具调用。

---

### Q50 ⭐ 工具的创建方式？

【考察重点】@tool 装饰器为主，另有 StructuredTool / BaseTool。

【参考答案】
1. **`@tool` 装饰器**（最常用）：装饰一个函数，LangChain 从函数签名（类型注解）和 docstring 自动生成工具的 schema 和描述；
   ```python
   @tool
   def get_weather(city: str) -> str:
       """查询指定城市的天气。"""
       ...
   ```
2. **`StructuredTool.from_function`**：更灵活地手动指定名称、描述、参数 schema；
3. **继承 `BaseTool`**：完全自定义，适合复杂工具（异步、流式、状态）；
4. **Runnable 转工具**：把 Chain 包装成工具供 Agent 调用。

**定义要素**：清晰的名称与描述（决定 LLM 何时调用它）、准确的参数类型注解（生成调用参数 schema）、可靠的执行函数。

---

## 六、Agent 中间件、状态与错误处理

### Q51 ⭐⭐ Agent 中间件执行顺序？

【考察重点】洋葱模型：before 正序、after 逆序。

【参考答案】
中间件按**注册顺序**形成一个"洋葱"结构——请求像剥洋葱一样逐层进入、再逐层退出。常见的五类钩子及其顺序：

1. `before_agent`：Agent 开始前；
2. `before_model`：每次调模型前；
3. `wrap_model_call`：包裹模型调用本身，可改写 request（模型、提示词、工具）；
4. `after_model`：每次调模型后；
5. `after_agent`：Agent 结束后。

**执行顺序规律**：
- **进入阶段（before_* / wrap_* 前置逻辑）**：按注册**正序**执行——先注册的先执行；
- **退出阶段（after_* / wrap_* 后置逻辑）**：按注册**逆序**执行——后注册的先收尾。

**记忆**：类似 Web 框架的中间件——"先进后出"，先注册的钩子最外层，最后拿到结果。工具侧的 `wrap_tool_call` 同理包裹每次工具调用。

---

### Q52 ⭐⭐ 中间件如何访问状态？如何访问和修改记忆？

【考察重点】节点钩子返回 dict 改 state；包裹钩子返回 Command；Runtime.store 访问长期记忆（原文线索）。

【参考答案】
**（1）访问/修改短期状态（state）**：
- **节点钩子**（`before_agent` / `before_model` / `after_model` 等）：拿到 state，直接**返回 dict** 即可更新对应字段（原文线索："节点钩子返回字典"）；
- **包裹钩子**（`wrap_model_call` / `wrap_tool_call`）：拿到 state/request，可读 state；若要写，需**返回 `Command(update={...})`**（原文线索："包裹钩子读 state，写 return Command"）。

**（2）访问/修改长期记忆**：通过 `runtime.store`——`store.get(namespace, key)` 读、`store.put(namespace, key, value)` 写、`store.search(namespace, query)` 语义检索。

**小结**：短期记忆走 state（dict / Command.update），长期记忆走 store（namespace + key）。

---

### Q53 ⭐⭐ 使用 Tool 和中间件访问 Agent 状态的区别？

【考察重点】两者都能访问 state，但位置、可见性、写法不同。

【参考答案】
| 维度 | Tool 内访问 | 中间件内访问 |
| --- | --- | --- |
| 位置 | 工具函数内部 | 模型/工具调用前后的钩子中 |
| 拿 state 方式 | 声明 `runtime: ToolRuntime` 参数 | 钩子的 state 参数 |
| 对 LLM 可见性 | runtime/state **对 LLM 不可见**（只读内部信息） | 同样不进入模型上下文 |
| 修改方式 | `return Command(update={...})` | 节点钩子返回 dict / 包裹钩子返回 Command |
| 触发时机 | LLM 决定调用该工具时 | 每次 Agent/模型/工具调用前后自动触发 |

**核心区别**：中间件是**横切**的、每次调用都执行（适合日志、限流、动态配置、全局护栏）；工具是**按需**的、由 LLM 选择触发（适合让 LLM 读取内部状态做决策）。两者修改 state 的机制类似（Command.update）。

---

### Q54 ⭐⭐ Runtime 承载哪些信息？

【考察重点】Runtime 对象提供的五类信息（原文线索"五个"）。

【参考答案】
`Runtime`（如 `ToolRuntime` / 中间件的 runtime 参数）是运行时上下文对象，承载：

1. **state**：当前图状态（messages 及自定义字段）；
2. **store**：长期记忆存储（跨会话）；
3. **context**：注入的静态上下文/依赖（如 user_id、db 连接）；
4. **stream_writer**：向客户端推送自定义流数据；
5. **config / tool_call_id / 元信息**：本次调用的配置、当前工具调用 ID 等。

**要点**：Runtime 让工具/中间件能拿到"模型看不到的内部信息"——这是实现状态注入、权限控制、长期记忆读写的入口。

---

### Q55 ⭐⭐ Context 和 State 的区别？

【考察重点】静态注入 vs 动态持久化。

【参考答案】
| 维度 | State | Context |
| --- | --- | --- |
| 性质 | 动态、随对话变化 | 静态、运行时注入 |
| 内容 | messages、任务进度、业务字段 | user_id、db 连接、配置、依赖 |
| 持久化 | 由 checkpointer 持久化 | 一般不持久化 |
| 是否入模型上下文 | 部分（messages 等）会 | 通常不直接给模型 |
| 作用范围 | 会话内 | 调用时传入，贯穿执行 |

**一句话**：State 是"会变的、要存的业务数据"，Context 是"注入进来、贯穿执行的静态依赖"。

---

### Q56 ⭐⭐ 如何实现动态模型选择？

【考察重点】中间件改 request.model（原文线索）。

【参考答案】
用**中间件**（`wrap_model_call`）：根据 state 或 context 中的条件（问题复杂度、用户等级、成本预算）判断该用哪个模型，然后**修改 request 里的 model**，再调用后续 handler。

```python
@wrap_model_call
def dynamic_model(request, handler):
    if is_complex(request.state):
        request.model = "gpt-4o"
    else:
        request.model = "gpt-4o-mini"
    return handler(request)
```

**配合手段**：`init_chat_model` 提供统一接口让模型可热切换；config 里也可传 `configurable.model`。**价值**：简单问题用小模型省钱省时，复杂问题用大模型保质量。

---

### Q57 ⭐⭐ 如何实现动态提示词？

【考察重点】@dynamic_prompt 中间件按 state 生成 system prompt（原文线索）。

【参考答案】
用 `@dynamic_prompt` 装饰一个函数，它接收 state，根据当前状态**动态生成系统提示词**（返回字符串或 SystemMessage），每次调模型前自动注入。

```python
@dynamic_prompt
def prompt(state):
    user = state.get("user_name", "用户")
    return f"你是助手，正在服务 {user}，请用中文简洁回答。"
```

**应用场景**：注入当前时间、用户画像、会话进度、检索到的背景知识——让提示词随上下文变化，而非写死。

---

### Q58 ⭐⭐ 如何实现动态工具选择？

【考察重点】按条件过滤/绑定工具。

【参考答案】
几种做法：
1. **中间件改写 request.tools**：在 `wrap_model_call` 里根据 state/用户权限，过滤出当前可用的工具子集再交给模型——减少工具数量、降低模型选择难度与 token 消耗；
2. **工厂式绑定**：`model.bind_tools(tools_subset)` 动态绑定不同工具集；
3. **工具内自主判断**：在工具函数里检查条件，不满足时返回提示信息。

**价值**：不同用户/场景暴露不同工具（权限隔离）、工具太多时只给相关的（提升准确率）、按顺序分阶段开放工具。

---

### Q59 ⭐⭐ 调用工具时如何做错误处理？

【考察重点】wrap_tool_call 里 try/except，返回 ToolMessage（原文线索）。

【参考答案】
用 `@wrap_tool_call` 包裹工具调用，在里面 `try...except` 捕获异常，**返回一条说明错误的 ToolMessage**（原文线索）——而不是让异常直接把整个 Agent 打崩。

```python
@wrap_tool_call
def handle_tool_error(request, handler):
    try:
        return handler(request)
    except Exception as e:
        return ToolMessage(
            content=f"工具执行失败：{e}，请检查参数或换一种方式。",
            tool_call_id=request.tool_call_id,
        )
```

**为什么返回 ToolMessage 而非抛异常**：把错误作为"观察"喂回模型，模型能据此**自我修正**（改参数、换工具、向用户澄清），实现自纠错闭环。部分框架提供 `handle_tool_errors` 开关做同类事。

---

### Q60 ⭐⭐ Agent 错误处理的完整实现方案？

【考察重点】多层防御：工具层、模型/节点层、全局层。

【参考答案】
分层防御：
1. **工具层**：`wrap_tool_call` 捕获 → 返回错误 ToolMessage，让模型自纠错（见 Q59）；
2. **节点/模型层**：给节点配 `RetryPolicy`（第 5 章容错）——瞬时错误自动重试；配 `error_handler` 在重试耗尽后兜底路由；配**超时**防卡死；
3. **图级默认**：`set_node_defaults` 统一设置重试/超时策略；
4. **全局层**：调用方 `try...except` 包住 `invoke/stream`，捕获到顶层异常时记录日志、返回友好提示、触发告警；
5. **可观测性**：callbacks 记录每次失败，便于定位。

**设计原则**：局部错误尽量在局部消化并给模型纠错机会，只有不可恢复的错误才上抛；副作用操作要保证幂等（配合中断重跑）。

---

### Q61 ⭐⭐ 安全护栏的作用？如何自定义安全护栏？

【考察重点】输入输出过滤，PII/越狱/越权防护；用中间件实现。

【参考答案】
**作用**：在 Agent 的输入和输出端加检查层，防止敏感信息泄露（PII）、越狱注入、有害内容、以及模型调用危险工具——是 LLM 应用的"安检门"。

**自定义实现**（用中间件）：
- **输入侧**：`before_agent` / `before_model` 检查用户输入，识别恶意注入或敏感信息，改写或拒绝；
- **输出侧**：`after_model` 检查模型回复，过滤不当内容；
- **工具侧**：`wrap_tool_call` 拦截高风险工具调用（如删除、转账），需审批或阻断；
- **动态提示词/工具**：通过限制模型可见的工具和提示词收敛行为边界。

**检测手段**：规则匹配（正则/关键词）、专用分类模型、LLM-as-judge。LangChain/LangGraph 提供 PII 中间件等预制护栏，可直接用或参照自定义。

---

## 七、记忆系统

### Q62 ⭐⭐ 长短期记忆的区别？短期/长期/上下文三者区别？

【考察重点】作用域、生命周期、存储机制三个维度（原文多处）。

【参考答案】
| 维度 | 短期记忆 | 长期记忆 | 上下文（Context） |
| --- | --- | --- | --- |
| 作用域 | 单个会话（thread） | 跨会话、跨 thread | 单次执行注入 |
| 生命周期 | 会话内，随 thread 存 | 永久，直到显式删除 | 随调用传入，不持久化 |
| 存储机制 | Checkpointer（checkpoint 链） | Store（namespace + key） | runtime.context 注入 |
| 典型内容 | 对话历史 messages、任务进度 | 用户偏好、事实、知识 | user_id、db 连接、配置 |

**一句话**：短期记忆记"这个会话聊到哪"，长期记忆记"这个用户是谁"，上下文是"本次执行带进来的静态依赖"。

---

### Q63 ⭐⭐ 短期记忆的访问和修改方式？

【考察重点】工具 Command.update、中间件节点钩子/包裹钩子（原文线索）。

【参考答案】（原文线索）
1. **在工具里**：声明 `runtime: ToolRuntime` 读 state，要修改则 `return Command(update={"字段": 新值})`；
2. **在中间件里**：
   - 节点钩子：读 state，**返回 dict** 更新；
   - 包裹钩子：读 state，**返回 `Command(update=...)`**（和工具相同）；
3. **在图节点里**：普通节点返回 dict 即更新对应字段（配 reducer 如 `add_messages` 决定合并方式）。

**底层约束**：state 更新要通过返回值/Command 交给框架写入，不能在函数里"就地修改"state 对象（checkpoint 不可变）。

---

### Q64 ⭐⭐ 长期记忆的访问和修改方式？

【考察重点】Store API：put / get / search，namespace 隔离（原文多处）。

【参考答案】
通过 `runtime.store`（Store）操作：
- **写/改**：`store.put(namespace, key, value)` —— 在指定 namespace 下写入或更新一条记忆（可带 index 字段做语义检索，向量在 put 时计算）；
- **精确读**：`store.get(namespace, key)` —— 按 key 取；
- **语义检索**：`store.search(namespace, query=...)` —— 传 query 按余弦相似度找相关记忆（不传 query 则退化为列表）。

**namespace**：形如 `("users", user_id)`，用来隔离不同用户/类别——这是长期记忆实现"按用户隔离"的关键。

**要点**：长期记忆跨 thread、跨会话；namespace 隔离用户，thread_id 隔离会话。

---

### Q65 ⭐⭐ 超出模型上下文（token 超限）的解决方案？

【考察重点】Trim / Delete / Summarize / Custom 四种（原文线索）。

【参考答案】（原文线索：Trim、Delete、Summarize、Custom）
1. **Trim（裁剪）**：从历史头部截断最旧的消息，只保留最近 N 条或 token 预算内的内容；
2. **Delete（删除）**：删除特定的旧消息或冗长的工具输出；
3. **Summarize（摘要）**：把较早的对话压缩成一段摘要，用摘要替代原始明细，保留关键信息；
4. **Custom（自定义）**：按业务规则定制——如按重要性打分保留、把历史外置到 Store/RAG 按需检索、滑动窗口。

**趋势**：单纯截断会丢信息，较好的做法是"摘要 + 检索"组合——近期对话原文保留，远期压缩成摘要或存进长期记忆按需召回。

---

### Q66 ⭐⭐ 工具如何修改 Agent 状态？

【考察重点】ToolRuntime 读 state + Command.update 写（原文线索）。

【参考答案】（原文线索）
工具函数声明 `runtime: ToolRuntime` 参数 → 通过 `runtime.state` 读取当前状态（对 LLM 不可见）→ 需要修改时 `return Command(update={"字段": 新值})`。

```python
@tool
def remember_name(runtime: ToolRuntime, name: str) -> Command:
    """记住用户名。"""
    return Command(update={"user_name": name})
```

**要点**：
- ToolRuntime 让工具能读到"模型不该看到"的内部状态（如 user_id）；
- 修改必须走 Command.update，不能就地改 state；
- 配合状态字段的 reducer（如 `add_messages`）决定新值是覆盖还是追加。

---

### Q67 ⭐⭐ 你会把业务中哪些内容作为短期记忆，哪些作为长期记忆？

【考察重点】工程判断力——按"是否跨会话、是否与用户绑定"分类。

【参考答案】
**短期记忆（Checkpointer，按 thread 隔离）**：
- 当前会话的对话历史与任务进度；
- 本轮工具调用的中间结果、临时变量；
- 只在本次交互有效的上下文（如"用户刚才说的订单号"）。

**长期记忆（Store，按用户 namespace 隔离）**：
- 用户画像与偏好（语言、口味、常用地址、称呼）；
- 跨会话的事实与知识（"用户对坚果过敏"）；
- 需要长期保留的业务结论、历史决策。

**判断标准**：**是否需要跨会话保留**、**是否与特定用户绑定**。需要跨会话、绑定用户 → 长期；仅本次会话有效 → 短期。敏感信息要评估合规，必要时脱敏或不存。

---

## 八、HITL 人机协同

### Q68 ⭐⭐⭐ 人机协同（HITL）的底层原理？为什么中断等待后依然能继续执行？

【考察重点】interrupt 抛异常 + Checkpointer 持久化 + 节点重跑（原文多处，本章核心）。

【参考答案】
**底层原理**（三步）：
1. 图执行到某节点，节点内调用 `interrupt(值)` → 它**抛出特殊异常**使执行挂起；
2. 运行时把**完整状态**写入 Checkpointer（按 thread_id 定位），并把中断信息返回给调用方；
3. 调用方用 `graph.invoke(Command(resume=值), config)` 恢复 → 运行时按同一 thread_id 找回 checkpoint → **整个节点从头重跑**（不是从 interrupt 那行继续），这次 `interrupt()` 返回 resume 传入的值 → 继续向下执行。

**为什么等待很久后依然能恢复**：因为状态已持久化在 Checkpointer，thread_id 是找回它的"指针"——恢复能力与等待时长无关，进程重启也能恢复。

**前提条件**（三要素）：①配置 Checkpointer；②调用时传 thread_id；③中断值必须可 JSON 序列化。

**重要推论**：节点会**从头重跑**，所以 interrupt 之前的副作用必须**幂等**（否则重跑产生重复数据），且不要裸 try/except 吞掉中断异常。

---

### Q69 ⭐⭐ HITL 的四种决策类型（恢复策略）？

【考察重点】approve / reject / edit / respond（原文多处，标✅已掌握）。

【参考答案】
人工面对中断通常有四种决策：
1. **approve（批准）**：同意按方案继续执行；
2. **reject（拒绝）**：否决，通常终止流程或走拒绝分支；
3. **edit（修改）**：修改工具参数或方案后再执行（改完再放行）；
4. **respond（回复/提供信息）**：给模型补充信息或回答问题（如 Elicitation 场景）。

**对应到 LangChain**：`HumanInTheLoopMiddleware` 可为不同工具配置不同决策类型（如"读操作自动放行、转账需 approve、退款需 edit"）。

---

### Q70 ⭐⭐ 中断后如何恢复？HITL 的恢复机制？

【考察重点】Command(resume=...) + 同一 thread_id（原文线索）。

【参考答案】
用同一个 config（同一 thread_id）调用 `graph.invoke(Command(resume=值), config)`：
- `resume` 的值就是人工的决策（approve 的确认、edit 后的新参数、respond 的信息）；
- 若用 `stream`，恢复时也传 `Command(resume=...)`，流式继续输出。

**关键细节**：
- 必须用**同一个 thread_id**，否则找不到挂起的 checkpoint；
- 恢复是**整个节点重跑**，interrupt() 这次返回 resume 值；
- 多个并行中断时，resume 要按 **interrupt.id** 组织成 map（列表顺序不稳定）；
- 中断状态会一直挂着，直到被 resume。

---

### Q71 ⭐⭐ 流式处理中的人机协同如何做到？

【考察重点】流式下检测中断、展示、采集、恢复的闭环。

【参考答案】
**流程**：
1. 用 `graph.stream(...)` 或 `graph.stream_events(...)`（v3）启动流式执行，前端逐字/逐事件展示；
2. **检测中断**：流式中检查是否发生中断——v3 事件流用 `stream.interrupted`（布尔）和 `stream.interrupts`（元组，含 `.value` / `.id`）；
3. **展示并采集**：把中断信息（interrupt 的 value，如"请审批退款方案"）推送给用户界面，等待人工输入；
4. **恢复**：拿到人工决策后用 `Command(resume=值)` 继续流式执行，回到第 1 步。

**注意**：v3 事件流是**惰性**的——要访问投影属性（如 `stream.output`）才会真正执行；`interrupts` 的信息可用于渲染审批卡片。

---

## 九、结构化输出与流式输出

### Q72 ⭐⭐ Agent / LLM 结构化输出的四种策略？

【考察重点】with_structured_output / tool calling / JSON mode / OutputParser（原文多处，标✅）。

【参考答案】
1. **`with_structured_output(schema)`**（最常用）：传入 Pydantic / TypedDict / JSON Schema，模型直接返回结构化对象。底层用 **tool calling** 或 **JSON mode** 实现；
2. **工具调用（tool calling）**：把结构化 schema 定义成一个工具的入参，从模型输出的 `tool_calls[].args` 取出结构化数据；
3. **JSON mode / response_format**：要求模型输出合法 JSON 字符串，再 `json.loads` 解析（需模型支持）；
4. **OutputParser + 校验重试**（如 `PydanticOutputParser`）：把格式说明注入 prompt，解析输出，失败则把错误喂回模型重试。

**选型**：模型原生支持就用 `with_structured_output`（最省心）；需要复杂控制或自纠错用 OutputParser + 重试。

---

### Q73 ⭐ LLM 结构化输出三种类型的场景？

【考察重点】不同结构化 schema 对应的典型场景。

【参考答案】
结构化输出常见三类场景：
1. **分类/枚举**：如情感判断（正面/负面/中性）、意图识别、工单分级——输出一个固定的离散标签；
2. **信息抽取**：从文本中抽取实体与字段（如从简历抽姓名/学历/年限、从发票抽金额/日期）——输出一个固定字段的对象；
3. **列表/批量生成**：生成符合条件的多条记录（如生成 10 道选择题、列出 5 个推荐商品）——输出对象数组。

**共同点**：都需要**确定的字段结构**供下游代码直接使用，而非自由文本。

---

### Q74 ⭐⭐ 流式输出的七种模式？

【考察重点】stream_mode 的七种取值（原文多处，标✅）。

【参考答案】
LangGraph `stream_mode` 七种：
| 模式 | 输出内容 |
| --- | --- |
| `values` | 每个 super-step 后的**完整状态快照** |
| `updates` | 每个节点执行后的**状态增量**（写了哪些字段） |
| `messages` | LLM 生成的 **token 逐块** + 元数据 |
| `custom` | 节点内用 `stream_writer` 写的**自定义数据** |
| `tasks` | 任务的开始/结束事件（含中断信息） |
| `debug` | 调试信息 |
| `checkpoints` | checkpoint 创建事件 |

**最常用**：`messages`（聊天逐字显示）、`updates`（展示执行进度）、`custom`（推送业务自定义事件）。

---

## 十、安全护栏与 PII

### Q75 ⭐ PII 检测的四种策略？

【考察重点】redact / mask / hash / block（原文线索，标✅）。

【参考答案】（原文线索）
1. **redact（脱敏/编辑）**：用占位符替换敏感信息（如 `[PHONE]`）；
2. **mask（掩码）**：部分隐藏（如手机号 `138****1234`）；
3. **hash（哈希）**：用不可逆哈希替换，保留可比对性但不泄露原文；
4. **block（阻断）**：检测到 PII 直接拒绝请求或阻止数据外发。

**实现**：用中间件在输入/输出端扫描（正则、NER 模型或专用 PII 检测服务），命中后按选定策略处理；对发给第三方模型的敏感数据尤其要做脱敏。

---

## 附录：原文标记为"已掌握"的考点

以下为原清单中用 ✅ 标记的题目，说明你当时已掌握，可作为复习检查表：

- Docker Volume、K8S、三次握手、进程/线程/协程
- 实例、类、元类、type、object 的关系
- 可迭代对象与迭代器区别、yield 与 send 区别
- HITL 原理、HITL 四种类型、中间件
- 结构化输出 schema、流式输出模式、handle_error

> 建议复习时先遮住答案自测，答不出的重点标记；⭐⭐⭐ 的题（K8S 架构、GIL、死锁、HITL 原理）是高概率深挖题，优先吃透。
