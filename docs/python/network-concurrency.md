# Python网络和并发编程知识总结 - 2026-11-10

> 关联：[Python 高级编程知识总结](/python/advanced)｜[Python 基础编程知识总结](/python/basic)｜[Docker & K8s 知识总结](/ops/docker-k8s)

一句话主线：**先让两台机器能说话（socket），再让一台机器同时干很多事（进程 / 线程 / 协程），最后把两者拼成一个聊天室。**

---

## 1. 网络编程基础 ★

### 1.1 协议与分层模型

网络协议就是数据传输时**各方都要遵守的执行规则**，它规定每一层该干什么。

| 模型 | 层数 | 分层 |
|------|------|------|
| OSI（ISO 制定，理论模型） | 7 | 应用 / 表示 / 会话 / 传输 / 网络 / 数据链路 / 物理 |
| TCP/IP（工程实践标准） | 4 | 应用 / 传输 / 互连网络 / 网络接口（物理 + 数据链路） |

OSI 分得细、标准统一，但结构太理想、落地成本高；实际开发一律以 TCP/IP 四层为准。**记住结论：OSI 是教科书，TCP/IP 是干活用的。**

### 1.2 IP 地址：标识"哪台机器"

| 项 | IPv4 | IPv6 |
|----|------|------|
| 位数 | 32 位 | 128 位 |
| 写法 | 4 段十进制，每段 0~255，如 `192.168.1.5` | 8 段十六进制，连续 0 可用 `::` 省略 |
| 地址量 | 约 43 亿（已耗尽） | 几乎无限 |

必背三条：

- `127.0.0.1` = **本机回环地址**，只有本机自己访问得到
- `192.168.0.0 ~ 192.168.255.255` = **内网地址**（私有、不可注册，机构内部使用）
- 公网 IP 由运营商/公司申请，是外部能访问到的入口地址

查看命令：Linux `ifconfig`，Windows `ipconfig`。

### 1.3 端口号：标识"哪个程序"

IP 定位机器，端口定位机器上的应用，合起来才能找到"某台机器上的某个软件"。端口是 0~65535 的整数，共 65536 个。

| 区间 | 名称 | 说明 |
|------|------|------|
| 0 ~ 1023 | 知名端口 | 固定分配给系统服务：21 FTP、25 SMTP、80 HTTP、443 HTTPS |
| 1024 ~ 65535 | 动态端口 | 开发者自用；不指定时由操作系统随机分配，程序退出即释放 |

**同一条连接上四元组唯一**：`源IP + 源端口 + 目的IP + 目的端口`。所以同一台机器上两个程序不能抢同一个端口，但客户端程序完全不用关心自己用哪个端口。

### 1.4 客户端 / 服务端

| 角色 | 职责 | 特点 |
|------|------|------|
| 服务端 Server | 提供资源、保存数据、处理请求 | 被动等待，**必须绑定固定端口**，让客户端找得到 |
| 客户端 Client | 发起请求、展示结果 | 主动连接，**一般不绑定端口**，端口由系统分配 |

---

## 2. UDP 网络编程 ★★

### 2.1 UDP 协议特点

UDP（User Datagram Protocol，用户数据报协议）是**无连接、面向数据报**的传输层协议：

- 发之前不建连接，发完也不管有没有到（**不提供可靠性**）
- 没有超时重发、没有应答确认，所以**快、开销小**
- 每个数据报自带完整源/目的地址，走哪条路不管，到达顺序也不保证

**典型场景**：语音/视频通话、直播、DNS 解析、QQ 消息、TFTP、大型网游。

### 2.2 Socket（套接字）

Socket 是网络编程的**编程接口（API）**，是对 TCP/IP 协议的封装。两端程序通过一条双向通信连接交换数据，这个连接的**一个端点就是一个 socket**。

```python
socket.socket(family, type)          # 创建套接字
```

| 参数 | 常用取值 | 含义 |
|------|----------|------|
| family | `AF_INET` | IPv4 地址族（IPv6 用 `AF_INET6`） |
| type | `SOCK_DGRAM` | UDP，数据报 |
| type | `SOCK_STREAM` | TCP，字节流 |

### 2.3 UDP 开发步骤与代码

**服务端**：创建 socket → bind 地址端口 → recvfrom 收 → sendto 回 → close
**客户端**：创建 socket → sendto 发 → recvfrom 收 → close（**不需要 bind**）

服务端核心（`UDP编程/01UDP服务端.py`）：

```python
import socket

server_socket = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
server_socket.bind(('', 6666))          # '' = 绑定所有网卡

while True:
    # recvfrom 是阻塞的：没收到数据包，程序就停在这里
    msg, addr = server_socket.recvfrom(1024)
    if msg.decode('utf8') == 'quit':
        break
    print(f'来自客户端IP:{addr[0]},端口号:{addr[1]}的消息：{msg.decode("utf8")}')

    send_msg = input('服务端>>')
    server_socket.sendto(send_msg.encode('utf8'), addr)   # 必须带目标地址

server_socket.close()
```

客户端核心（`UDP编程/02UDP客户端.py`）：

```python
client_socket = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
# 不 bind，端口由操作系统随机分配

client_socket.sendto(send_msg.encode('utf8'), ('192.168.2.100', 6666))
msg, addr = client_socket.recvfrom(1024)     # 无连接，靠 addr 记住对方
```

**`bind` 的三种写法必须分清**（代码注释里写得很清楚）：

| 写法 | 效果 |
|------|------|
| `bind(('192.168.0.66', 6666))` | 只在这块网卡上监听，别的网卡连不进来 |
| `bind(('127.0.0.1', 6666))` | 只有本机能连，其他机器一律连不上 |
| `bind(('', 6666))` | 绑定本机**所有**网卡，局域网内任何机器都能连 |

**UDP 的两个编码动作**：网络上跑的是字节（`bytes`），不是字符串。发送前 `str.encode('utf8')`，收到后 `bytes.decode('utf8')`。这两个方法一漏就报 `TypeError`。

---

## 3. TCP 网络编程 ★★★

### 3.1 TCP 是什么

TCP（Transmission Control Protocol）是**面向连接、可靠、面向字节流**的协议，类比"打电话"：先接通、再说话、说完挂断。

可靠性靠四件套：**发送应答 + 超时重传 + 错误校验 + 流量控制（滑动窗口）**，再加上顺序性保证。

### 3.2 三次握手：为什么是三次

目的是**双方都确认"我能发、我能收，你也能发、你能收"**。

| 次序 | 发送方 | 关键标志 | 证明了什么 | 状态迁移 |
|------|--------|----------|------------|----------|
| 第一次 | 客户端 | `SYN=1, seq=x` | 客户端**发送能力**正常 | → SYN-SENT |
| 第二次 | 服务端 | `SYN=1, ACK=1, ack=x+1, seq=y` | 服务端**收发能力**都正常 | → SYN-RCVD |
| 第三次 | 客户端 | `ACK=1, ack=y+1, seq=x+1` | 客户端**接收能力**正常 | → ESTABLISHED |

**核心作用：防止已失效的连接请求报文突然又送到服务端**，导致服务端白白开一个连接。两次不够（服务端无法确认客户端能收），四次多余（第二、三次可以合并）。

### 3.3 四次挥手：为什么是四次

因为 TCP 是**全双工**，两个方向要分别关；服务端收到 FIN 时可能还有数据没发完，所以"确认"和"我也要关"不能合并。

| 次序 | 动作 | 状态 | 一句话理解 |
|------|------|------|-----------|
| 第一次 | 客户端发 `FIN=1, seq=u`，停止发数据 | FIN-WAIT-1 | 我说完了，我要走 |
| 第二次 | 服务端回 `ACK=1, ack=u+1` | CLOSE-WAIT（服务端） | 知道了，但我还有话要说 |
| 第三次 | 服务端数据发完，发 `FIN=1` | LAST-ACK → 客户端进 FIN-WAIT-2 | 我的话说完了，我也走 |
| 第四次 | 客户端回 `ACK=1` | TIME-WAIT → 2MSL 后 CLOSED | 好，你走吧（等服务端先关） |

**TIME-WAIT 等 2MSL 的原因**：万一最后那个 ACK 丢了，服务端会重发 FIN，客户端还能再回一次 ACK；等够时间可以保证旧连接的报文在网络中彻底消失，不会串到新连接上。

### 3.4 TCP 开发流程与"两个 socket"

**服务端**：创建 socket → bind 端口 → listen → accept 等连接 → recv/send → close
**客户端**：创建 socket → connect 连服务端 → send/recv → close（**不用 bind**）

课程版服务端（`TCP编程/TCP服务端.py`）：

```python
import socket

server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
server_socket.bind(('', 8000))
server_socket.listen(128)                       # 等待队列长度

socket2, client_addr = server_socket.accept()   # 阻塞，返回"会话 socket"

while True:
    msg = socket2.recv(1024).decode('utf8')
    if msg == 'quit':
        break
    print(f'来自客户端IP:{client_addr[0]},端口号:{client_addr[1]}：{msg}')

    send_msg = input('服务器>>')
    socket2.send(send_msg.encode('utf8'))

socket2.close()
server_socket.close()
```

**这里是全章最容易绕晕的地方：一个服务端有两类 socket。**

| socket | 来源 | 职责 | 关闭后果 |
|--------|------|------|----------|
| 监听 socket | `socket()` + `listen()` | **只负责 accept 新连接**，不能收发消息 | 新客户端连不进来，已连上的还能聊 |
| 会话 socket | `accept()` 的返回值 | 与**某一个**客户端收发数据 | 表示和这个客户端通信结束 |

`listen(128)` 里的 128 是**半连接队列长度**（允许等待 accept 的客户端数量上限），不是最大连接数。

课程版把 `accept()` 写在了 `while` **外面**，所以只能服务一个客户端——这正是聊天室项目要改的第一处。

### 3.5 判断对方下线

客户端 `close()` 后，服务端 `recv()` 会**解除阻塞并返回 `b''`（长度为 0）**。所以：

```python
data = sock.recv(1024)
if not data:        # b'' 是假值，等价于 len(data) == 0
    break           # 对端已关闭
```

反过来服务端关闭，客户端 `recv()` 同样返回 `b''`。**这是 TCP 里检测断线的标准手法，比 try/except 更常用。**

### 3.6 TCP 编程八条铁律（总结）

1. 通信前必须先建立连接
2. 客户端一般**不 bind**，因为它是主动发起方
3. 服务端**必须 bind 端口**，否则客户端找不到
4. listen 后的 socket 是**被动 socket**，只收连接不收发消息
5. 连接成功后服务端会产生**新的会客 socket**，收发都用它
6. 关会话 socket = 和这个客户端聊完了
7. 关监听 socket = 不再接新客，老客照常
8. 对端 close 后本端 `recv` 返回空，靠长度判断下线

### 3.7 TCP 的隐藏问题：粘包与拆包

`recv(1024)` 里的 1024 是**缓冲区大小，不是消息长度**。TCP 是字节流协议，没有消息边界：

- 客户端连发两条短消息 → 服务端一次 `recv` 可能全收到（**粘包**）
- 一条长消息超过缓冲区 → 被切成多次 `recv`（**拆包**）

UDP 反而没这问题（面向数据报，一次 sendto 对应一次 recvfrom，边界天然存在）。TCP 的解法是**自己定义消息边界**：末尾加分隔符（如 `\n`，用 `makefile('rb')` 逐行读），或"长度前缀 + 载荷"，或"一行一条 JSON"。聊天室重构版走的就是 JSON 行协议。

---

## 4. TCP 与 UDP 对比 ★★

| 维度 | TCP | UDP |
|------|-----|-----|
| 连接 | 面向连接（三次握手） | 无连接 |
| 可靠性 | 可靠（应答 + 重传 + 校验） | 不可靠，可能丢、可能乱序 |
| 顺序性 | 保证按序到达 | 不保证 |
| 传输单位 | 字节流（**无边界，会粘包**） | 数据报（**有边界**） |
| 速度 | 相对慢 | 快 |
| 开销 | 大（维护连接状态） | 小 |
| 一对一 | 只能一对一 | 支持一对一/一对多/广播多播 |
| 典型应用 | HTTP、FTP、SMTP、SSH、数据库、聊天 | 音视频、直播、DNS、游戏、TFTP |

**选型口诀**：数据错一点就完蛋 → TCP；晚一点就完蛋 → UDP。

---

## 5. 多任务：并发与并行 ★

| 概念 | 条件 | 表现 |
|------|------|------|
| **并发** | 单核即可 | 一段时间内**交替**执行，快速切换造成"同时"的错觉 |
| **并行** | 必须多核 | 同一时刻**真正同时**执行 |

**进程 vs 线程**（本节是所有并发知识的地基）：

| 维度 | 进程 Process | 线程 Thread |
|------|-------------|-------------|
| 定位 | **操作系统资源分配的基本单位** | **CPU 调度的基本单位** |
| 资源 | 独立内存、独立数据，启动要拷贝父进程 | 共享所属进程的内存空间 |
| 全局变量 | **不共享** | **共享**（所以有线程安全问题） |
| 通信 | 需要 Queue / Pipe 等中间代理 | 直接读写同一份数据 |
| 开销 | 大（创建/销毁/切换都贵） | 小（线程切换在内核态，但比进程轻） |
| 多核利用 | 能 | **CPython 下不能**（GIL 限制） |
| 稳定性 | 一个进程崩了不影响别人 | 一个线程崩了整进程挂 |
| 隶属关系 | 进程只能操作子进程 | 线程可操作同进程内其他线程 |

一句话：**进程是"资源"的边界，线程是"执行"的边界。**

---

## 6. Python 多进程 ★★

### 6.1 Process 类

```python
Process(group=None, target=None, name=None, args=(), kwargs={})
```

| 成员 | 说明 |
|------|------|
| `start()` | 启动子进程（内部会自动调用 `run()`） |
| `join()` | **阻塞当前进程**，等这个子进程执行完 |
| `terminate()` | 立即终止子进程，不管有没有干完 |
| `name` / `pid` / `daemon` / `exitcode` | 名称 / 进程 ID / 是否守护 / 退出码 |
| `is_alive()` | 是否还活着 |

### 6.2 两种创建方式

**方式一：传 target**（`多进程/01创建进程执行多任务.py`）

```python
import time
from multiprocessing import Process

def eat():
    for i in range(6):
        print('正在吃饭...')
        time.sleep(0.3)

def work():
    for i in range(6):
        print('正在做作业...')
        time.sleep(0.3)

if __name__ == '__main__':
    p1 = Process(target=eat, name='进程1')
    p2 = Process(target=work, name='进程2')
    p1.start()
    p2.start()
    # 主进程自动等待所有子进程结束后才退出
```

**方式二：继承 Process 并重写 `run()`**（`多进程/02创建进程执行多任务.py`）

```python
class EatProcess(Process):
    def __init__(self, name):
        super().__init__()      # 必须调用，否则内部状态没初始化
        self.name = name

    def run(self) -> None:
        for i in range(6):
            print(f'进程{self.name}: 正在吃饭...')
            time.sleep(0.3)
```

**`if __name__ == '__main__':` 不是可选的习惯，是 Windows 上的硬要求。** Windows 没有 fork，用 **spawn** 方式启动子进程：子进程会重新 import 主模块，如果创建进程的代码写在模块顶层，就会无限递归地造进程（直到崩溃）。这就是为什么所有示范代码都把它包在 `__main__` 里。

### 6.3 join：主进程的"等"

```python
p1.start()
p1.join()      # 主进程阻塞在这里，直到 p1 结束
p2.start()     # 所以 p2 是在 p1 跑完之后才启动的 —— 变成了串行
```

`join()` 放在 `start()` 之间会退化成串行；想并发就全部 `start()` 之后再逐个 `join()`。

### 6.4 进程池 Pool

进程数量不能无限开，Pool 用来**限制并发进程数并复用进程**：池满时新请求排队，有进程空出来才分配。

```python
from multiprocessing import Pool

if __name__ == '__main__':
    process_pool = Pool(2)                                   # 2 个进程

    process_pool.apply_async(eat, args=('张三',))             # 非阻塞
    process_pool.apply_async(work)
    process_pool.apply_async(game)

    process_pool.close()    # 不再接收新任务
    process_pool.join()     # 等池里任务跑完（异步调用必须手动 join）
```

| 方法                                  | 阻塞      | 说明                    |
| ----------------------------------- | ------- | --------------------- |
| `apply(func, args)`                 | **阻塞**  | 主进程等它跑完，等于串行，**不建议用** |
| `apply_async(func, args, callback)` | **非阻塞** | 提交后立即返回，支持结果回调        |

三个必踩的坑：

1. `apply_async` 后必须 `close()` + `join()`，否则主进程直接跑完退出，子进程被强杀
2. `close()` 之后不能再提交任务，要"边提交边等"用 `imap`/`map`
3. **Windows 下通过 Pool 传的函数和参数必须能被 pickle**，lambda、闭包、局部函数一律报错

### 6.5 进程之间不共享全局变量

```python
my_list = []

def add_data():
    for i in range(6):
        my_list.append(i)
    print(my_list, 'add_data')     # [0,1,2,3,4,5]

def read_data():
    print(my_list, 'read_data')    # []  ← 空的
```

原因：创建子进程时**拷贝**主进程资源，子进程是主进程的副本（双胞胎）。两个进程里各有一份叫 `my_list` 的变量，名字相同、内存不同，改谁都不影响谁。

### 6.6 进程通信：Queue 与 Pipe

**Queue：多对多，适合两个以上进程**

```python
from multiprocessing import Process, Queue

def add_data(q: Queue):
    for i in range(6):
        q.put(f'数据{i}')
        time.sleep(0.3)

def read_data(q: Queue):
    while True:
        value = q.get()      # 阻塞：队列空了就等着
        print(value)
        time.sleep(0.4)

if __name__ == '__main__':
    q = Queue(100)           # 最大 100 项，省略则不限制
    p1 = Process(target=add_data, args=(q,))
    p2 = Process(target=read_data, args=(q,))
    p1.start()
    p2.start()
```

`get()` 取走即删除；队列空时阻塞。所以**消费者一般写成 `while True`，需要靠 `terminate()` 或哨兵值结束**，否则主进程退出后它还挂着。

**Pipe：一对一，两个端点，双向**

```python
from multiprocessing import Process, Pipe

def add_data(pi):
    for i in range(6):
        pi.send(f'数据{i}')
        print(pi.recv())        # 等对方回话
        time.sleep(0.3)

def read_data(pi):
    while True:
        value = pi.recv()       # 阻塞
        pi.send('收到')
        print(value)

if __name__ == '__main__':
    send_pi, recv_pi = Pipe()   # 返回两个端点
    p1 = Process(target=add_data, args=(send_pi,))
    p2 = Process(target=read_data, args=(recv_pi,))
    p1.start()
    p2.start()
```

| 通道 | 通信方数量 | 方向 | 典型用途 |
|------|-----------|------|----------|
| Queue | 多对多 | 单向存取（put/get） | 生产者-消费者 |
| Pipe | 仅两端 | 双向（send/recv） | 两个进程一对一对话 |

Pipe 的两个端点都能 send 和 recv，所以代码里形成了"一问一答"的乒乓。**只要一方的 send/recv 顺序和对方对不上，就会互相等死**——这是 Pipe 比 Queue 更脆的地方。

---

## 7. Python 多线程 ★★★

### 7.1 线程与 GIL

线程是进程内执行代码的分支，是 **CPU 调度的最小单位**；一个进程至少一条线程（主线程），子线程由主线程创建。

**GIL（Global Interpreter Lock，全局解释器锁）**是 **CPython 解释器**的实现细节，不是 Python 语言本身的特性：每个线程执行前必须先拿到 GIL，同一时刻只有一个线程能用 CPU。执行一段后会释放，让其他线程抢。

结论：**Python 多线程是"并发"，不是"并行"**，多核也压不上去。

所以：

| 任务类型 | 特征 | 最佳方案 |
|----------|------|----------|
| CPU 密集型 | 大量计算，CPU 一直忙 | **多进程**（绕开 GIL，用满多核） |
| IO 密集型 | 大部分时间在等网络/磁盘 | **多线程或协程**（等的时候把 CPU 让出来） |

课程代码 `多线程/01创建线程.py` 里直接用 5 亿次累加做了对比实验，注释写得很直白：`add(n)` 是 CPU 密集型，**多线程比单线程更慢**（多付了切换开销）；换成 IO 等待的场景，多线程才会反超。

### 7.2 两种创建方式

**方式一：直接传 target**

```python
from threading import Thread

t1 = Thread(target=add, args=(n / 2,), daemon=True)
t2 = Thread(target=add, args=(n / 2,), daemon=True)
t1.start()
t2.start()
t1.join()
t2.join()
```

**方式二：继承 Thread 重写 `run()`**

```python
class EatThread(Thread):
    def __init__(self, name):
        super().__init__()      # 必须
        self.name = name

    def run(self) -> None:
        for i in range(6):
            print(f'进程{self.name}: 正在吃饭...')
            time.sleep(0.5)
```

### 7.3 守护线程

| 类型 | 主线程结束时 | 说明 |
|------|-------------|------|
| 非守护线程（默认） | **等它跑完**才退出 | 保证任务不被半路斩断 |
| 守护线程 daemon | **直接杀掉**，不等 | 适合后台轮询、心跳、监听等"陪跑"任务 |

两种设置方式，都**必须在 `start()` 之前**：

```python
t = Thread(target=add, daemon=True)     # 方式一：构造时指定
t.daemon = True                         # 方式二：start 之前赋值
```

`多线程/01创建线程.py` 里同时写了 `daemon=True` 和 `t1.join()`，值得注意：**既然要 `join()` 等它，守护属性就完全没起作用**。守护线程的意义只在于"主线程退出时不拖后腿"，一旦你主动 join，就等于放弃了这层保护。

### 7.4 线程安全与脏数据

线程共享全局变量，于是有了竞态：

```python
g_num = 0

def sum_num1():
    for i in range(1000000):
        global g_num
        g_num += 1
    print(f'线程1累加之后的结果{g_num}')
```

两个线程各加 100 万次，理想结果是 2000000，实际经常少几十万——**这就是脏数据**。

原因：`g_num += 1` 在字节码层面是三步（读 → 加 → 写），线程 A 读到一半被切走，线程 B 也读到同一个旧值，两次加完只生效一次。**GIL 只保证"单条字节码"不被打断，不保证"复合操作"原子性**，这是最容易误解的一点。

### 7.5 两种解法

**解法一：join（同步执行）**

```python
t1.start()
t1.join()      # 等 t1 彻底跑完
t2.start()     # 再启动 t2
```

结果绝对正确，但**本质是把多线程变成了单线程**，没意义。

**解法二：互斥锁 Lock**

```python
from threading import Thread, Lock

lock = Lock()      # 1. 创建锁

def sum_num1():
    lock.acquire()                  # 2. 上锁
    for i in range(1000000):
        global g_num
        g_num += 1
    lock.release()                  # 3. 释放锁
```

更安全的写法是 `with`，**异常时也能自动释放**：

```python
def sum_num1():
    with lock:
        for i in range(1000000):
            global g_num
            g_num += 1
```

**锁粒度问题**：上面把整个 100 万次循环包进锁里，结果虽然正确，但两个线程实际是**排队串行**，性能等于单线程。真正合理的写法是只锁临界区那一行：

```python
for i in range(1000000):
    with lock:
        g_num += 1
```

代价是 100 万次加解锁，反而更慢。所以"锁粒度"没有标准答案——**粗了没并发，细了开销大**，工程上通常用更大的临界区换取更少的锁操作。

### 7.6 死锁：锁没释放

```python
def get_value(index):
    lock.acquire()
    my_list = [3, 6, 8, 1]
    if index >= len(my_list):
        print("下标越界:", index)
        return                  # ← 直接 return，锁永远不释放！
    value = my_list[index]
    time.sleep(0.2)
    lock.release()
```

30 个线程里第一个越界的那个 `return` 之后，锁被永久占住，后面所有线程卡在 `acquire()` 上，界面直接无响应。

**三种修法**：

```python
# ① return 前手动释放
if index >= len(my_list):
    lock.release()
    return

# ② 先判断再上锁（判断不涉及共享数据时最好）
if index >= len(my_list):
    return
with lock:
    ...

# ③ with + try/finally（异常安全）
with lock:
    ...
```

死锁的另一类形态是**交叉加锁**：A 持锁 1 等锁 2，B 持锁 2 等锁 1，双方都不放。原则：**多个锁一律按同一顺序获取**。

---

## 8. Python 协程（asyncio）★★★

### 8.1 为什么需要协程

线程切换发生在**内核态**，有系统调用开销；高并发下 CPU 大量时间浪费在上下文切换上。协程（coroutine，也叫微线程/纤程）是**用户态的轻量级线程**：

- 切换在**用户态**完成，不经过内核
- 切换时机由**程序员**控制（`await`），不是抢占式
- 一个线程上可以跑成千上万个协程

核心思想是**主动让出（yield control）和恢复**：协作式调度，不是抢占式。

**协程只适合 IO 密集型。** 计算密集型没有"等待点"，永远不会让出，协程优势为零。

### 8.2 定义与启动

```python
import asyncio

async def test1():
    print('hello')
    await asyncio.sleep(1)      # 挂起本协程，让事件循环去跑别的
    print('world')

coroutine = test1()             # 只是创建协程对象，函数体一行都没执行
print(coroutine)                # <coroutine object test1 at 0x...>
asyncio.run(coroutine)          # 真正启动（程序入口）
```

三个必须记住的点：

1. `async def` 定义的函数调用后返回**协程对象**，状态是 pending，**不执行**
2. 协程对象不 `await`/不 `run` 就丢弃 → `RuntimeWarning: coroutine was never awaited`
3. `await` 只能写在 `async def` 里；`asyncio.run()` 只能调用一次，作为最高层入口

**`await asyncio.sleep()` vs `time.sleep()` 是分水岭**：

| 写法 | 效果 |
|------|------|
| `await asyncio.sleep(1)` | 挂起当前协程，**事件循环可以去跑别的协程** |
| `time.sleep(1)` | 挂起**整个线程**，事件循环也停了，所有协程一起卡住 |

代码注释里专门标了这一行——协程里出现 `time.sleep` 是最常见的"假异步"。

### 8.3 三种"多协程"写法，只有后两种是并发

**① 串行 await（假并发）**

```python
async def main():
    await eat()      # 等 eat 完整跑完（6 × 0.5 = 3 秒）
    await work()     # 才开始 work（再 3 秒）

asyncio.run(main())  # 总耗时约 6 秒
```

写了 `async`/`await`，但两个任务**没有"协作"**，就是普通串行调用。这是最典型的误区：**不是用了 await 就自动并发。**

**② gather（最简单可靠的并发）**

```python
async def main():
    await asyncio.gather(eat(), work())

asyncio.run(main())  # 两个任务交替推进，总耗时约 3 秒
```

`gather` 把多个协程**同时注册进事件循环**，返回按传入顺序排列的结果列表。

**③ create_task（先入循环，再决定怎么等）**

```python
async def main():
    task1 = asyncio.create_task(eat())      # 立刻排进事件循环，开始跑
    task2 = asyncio.create_task(work())

    await task1
    await task2
    # 等价于 await asyncio.gather(task1, task2)
```

`create_task` 的价值在于**"先启动、后编排"**：可以给 task 加回调、可以中途 `cancel()`、可以只等其中一个。直接 `await coro` 是没法中途干预的。

### 8.4 拿返回值：gather vs wait

```python
async def eat():
    ...
    return '吃饭完成'

async def main():
    task1 = asyncio.create_task(eat())
    task2 = asyncio.create_task(work())
    result = await asyncio.gather(task1, task2)
    print(result)      # ['吃饭完成', '做作业完成']  ← 只有结果
```

| 方法 | 返回 | 特点 |
|------|------|------|
| `gather(*tasks)` | **结果列表**，顺序与传入一致 | 直接拿值，最常用 |
| `wait([tasks])` | **`(done, pending)` 两个集合** | 能看到哪些没跑完，信息更全但要自己 `.result()` |
| `asyncio.as_completed()` | 迭代器，**谁先完成先给谁** | 适合"边完成边处理" |

`wait` 的 `return_when` 三档：

| 取值 | 何时返回 |
|------|----------|
| `ALL_COMPLETED`（默认） | 全部完成 |
| `FIRST_COMPLETED` | 第一个完成就返回 |
| `FIRST_EXCEPTION` | 出现第一个异常就返回 |

### 8.5 取消任务与异常吞噬

```python
task1.cancel()

# 错误示范：cancel 会让 gather 直接抛 CancelledError，task2 的结果也拿不到
result = await asyncio.gather(task1, task2)

# 正确示范：return_exceptions=True，把异常当成"结果"返回
result = await asyncio.gather(task1, task2, return_exceptions=True)
print(result)   # [CancelledError(), '做作业完成']
```

`return_exceptions=True` 的作用：**一个任务炸了不影响其他任务，异常变成列表里的一个元素**。不加的话，一个协程被取消/抛错，`gather` 整体失败，兄弟任务的成果全部丢失——这违背了协程"互相提携"的设计初衷。

**另一个隐蔽的坑**：`create_task` 里抛的异常不会当场报出来，只有 `await` 那个 task 时才重新抛出。如果只 `create_task` 不 `await`，异常会被静默吞掉。

### 8.6 回调

任务完成后要立刻做事（比如把结果推给别的服务），用 `add_done_callback`：

```python
from functools import partial

def my_callback(coro, current_time):
    """coro 是完成的 task 对象（自动传入），current_time 是手动传的"""
    print(f'当前协程的返回值是:{coro.result()}，结束时间{current_time}')

async def main():
    task1 = asyncio.create_task(eat())
    task2 = asyncio.create_task(work())

    task1.add_done_callback(partial(my_callback, current_time=time.strftime('%H:%M:%S')))
    result = await asyncio.wait([task1, task2])
```

两个关键点：

1. **回调的第一个参数永远是被完成的 task 对象**，框架自动传，不需要你写
2. 想传额外参数就用 `functools.partial` **做柯里化**，不能直接写在 `add_done_callback(my_callback(x))` 里

回调在**事件循环线程**中执行，不要在回调里做阻塞操作，否则卡住整个循环。

### 8.7 选择建议

| 场景 | 建议 |
|------|------|
| 纯 IO、高并发（爬虫、网关、长连接推送） | 协程，单线程扛大量连接 |
| 逻辑简单、有阻塞库（如同步 DB 驱动） | 多线程，不用改造代码 |
| CPU 密集 | 多进程 |
| 极高并发 + 要榨干多核 | **多进程 + 协程**（每进程一个事件循环） |

课程总结里的那句提醒很实在：**协程的调度比线程复杂，稍不留神就把并发写成了同步**，这也是实际项目里多线程出场率远高于协程的原因。

---

## 9. 综合项目：多线程聊天室 ★★★

### 9.1 需求拆解

| 需求 | 实现手段 |
|------|----------|
| 服务器只有一个，点"启动"开启 socket 服务 | GUI 按钮 → 后台线程跑 accept |
| 每个客户端进来前必须定义名字 | 连上后第一条消息发用户名 |
| 有人进入，所有人都看到通知 | 服务端广播系统消息 |
| 一条消息所有人都看到 | 服务端遍历连接列表转发 |
| 点"离开"退出，服务端也要通知 | 约定离开指令 + 广播 |
| 服务端"保存聊天记录" | 把只读文本框内容写入 `log-时间戳.txt` |
| 服务端"停止"，所有人退出（作业） | 先广播通知 → 再发关闭确认 → 延时关闭 |

### 9.2 线程模型（这是整个项目的骨架）

```
┌──────────── 服务器进程 ────────────┐      ┌──────── 客户端进程 × N ────────┐
│ 主线程：wx 事件循环                 │      │ 主线程：wx 事件循环             │
│   └─ 按钮回调（启动/保存/停止）      │      │   └─ 按钮回调（进入/发送/离开）  │
│             ▲                       │      │             ▲                  │
│             │ 直接调用（跨线程）      │      │             │ 直接调用（跨线程）│
│ accept 线程（server_work）          │      │ 收信线程（recv_data）           │
│   └─ accept() 阻塞 → 造会话线程      │      │   └─ recv() 阻塞                │
│ 会话线程 × N（每客户端一个）          │      │                                │
│   └─ recv() 阻塞 → 广播给所有人 ──────┼──────┼──→ socket 收发                  │
└────────────────────────────────────┘      └────────────────────────────────┘
```

**为什么必须多线程？** 因为 `accept()` 和 `recv()` 都是阻塞的。如果把 `accept` 放主线程，界面立刻假死；如果一个服务端只用一个 `recv` 服务所有客户端，某个人不说话就卡住所有人。所以：**主线程只管界面，阻塞 IO 全部赶到子线程，每个客户端配一个会话线程。**

### 9.3 服务端关键代码

**启动：GUI 里开线程跑 accept**

```python
def start_server(self, event):
    self.server_socket = socket(AF_INET, SOCK_STREAM)
    self.server_socket.bind(('', 8080))
    self.server_socket.listen(5)

    self.server_thread = Thread(target=self.server_work)
    self.server_thread.daemon = True        # 主窗口关闭时它跟着退出
    self.server_thread.start()

def server_work(self):
    while True:
        session_socket, client_addr = self.server_socket.accept()
        username = session_socket.recv(1024).decode('utf8')    # 第一包是用户名

        t1 = SessionThread(username, session_socket, self)
        t1.daemon = True
        self.client_dict[username] = t1                        # 用户名 → 线程
        t1.start()

        self.show_message_and__send_message(f'服务器通知: 欢迎{username} 进入聊天室！')
```

**广播：一个方法同时管"界面显示"和"发给所有人"**

```python
def show_message_and__send_message(self, message):
    current_datetime = time.strftime('%Y-%m-%d %H:%M:%S')
    full_message = f'{message} \n 时间：{current_datetime} \n'
    self.read_text.AppendText(full_message)          # ① 服务端自己显示
    self.read_text.AppendText('-' * 50 + '\n')

    for client_thread in self.client_dict.values():  # ② 转发给所有在线客户端
        if client_thread.isOn:
            client_thread.session_socket.send(full_message.encode('utf8'))
```

**会话线程：每客户端一个，负责 recv + 判断离开**

```python
class SessionThread(Thread):
    def __init__(self, username, session_socket, server_frame):
        super().__init__()
        self.session_socket = session_socket
        self.username = username
        self.server_frame = server_frame        # 反向持有，为了广播
        self.isOn = True                        # 用属性控制循环结束

    def run(self) -> None:
        while self.isOn:
            recv_message = self.session_socket.recv(1024).decode('utf8')
            if recv_message == 'laoxiao^leave^laoxiao':
                self.isOn = False
                self.session_socket.send('laoxiao^leave^laoxiao'.encode('utf8'))  # 离开确认
                self.server_frame.show_message_and__send_message(f'服务器通知：{self.username} 离开聊天室！')
                self.server_frame.remove_client(self.username)
            else:
                self.server_frame.show_message_and__send_message(f'{self.username}: {recv_message}')
        self.session_socket.close()
```

**停止服务（作业那一条，顺序很关键）**

```python
def stop_server(self, event):
    self.show_message_and__send_message('服务器通知：聊天室即将在2秒之后关闭！谢谢!')
    for client_thread in self.client_dict.values():
        if client_thread.isOn:
            client_thread.session_socket.send('laoxiao^leave^laoxiao'.encode('utf8'))
    time.sleep(2)
    sys.exit(0)
```

### 9.4 客户端关键代码

**连接：连上先报名字，再开收信线程**

```python
def connect_server(self, event):
    self.client_socket = socket(AF_INET, SOCK_STREAM)
    self.client_socket.connect(('127.0.0.1', 8080))
    self.client_socket.send(self.username.encode('utf8'))   # 第一包：用户名
    self.is_on = True

    t = Thread(target=self.recv_data)
    t.daemon = True
    t.start()

def recv_data(self):
    while self.is_on:
        message = self.client_socket.recv(1024).decode('utf8')
        if message == 'laoxiao^leave^laoxiao':
            self.is_on = False                     # 收到关闭确认，退出循环
        else:
            self.log_text.AppendText(message)
            self.log_text.AppendText('-' * 50 + '\n')
    self.client_socket.close()
```

**为什么客户端也必须开线程收消息？** 如果 `recv` 写在按钮回调里，点一次只能收一条，界面还是卡住的。收发必须分离：**发由按钮事件驱动，收由独立线程驱动**。这也是 `ct.py` 里的做法——一个 `__sender` 线程 + 一个 `__receiver` 线程。

### 9.5 这个版本的六处真实缺陷

| 缺陷 | 后果 | 改法 |
|------|------|------|
| 协议是魔法字符串 `laoxiao^leave^laoxiao` | 用户发同样内容就能被踢；无法转义、无类型字段 | 换成"一行一条 JSON"，用 `type` 区分 join/message/leave/system |
| `recv(1024)` 没有消息边界 | 长消息被截断，两条短消息粘在一起 | 用 `makefile('rb')` 按行读，或加长度前缀 |
| 用户名的 `recv` 写在 accept 循环里 | 某个客户端连上却不发名字，整个 accept 就停摆，谁都进不来 | 名字放进会话线程里收，accept 只负责接连接 |
| 广播时遍历 `client_dict` | 会话线程同时 `remove_client` 会抛 `RuntimeError: dictionary changed size during iteration` | 遍历副本 `list(self.client_dict.values())`，或加锁 |
| `client_dict` 以用户名为 key | **重名用户会覆盖前一个人的线程**，旧 socket 还连着，变成"幽灵连接" | 用 socket 或自增 id 做 key，用户名只作显示 |
| 子线程直接操作 `wx.TextCtrl.AppendText` | wx 不是线程安全的，跨线程改控件偶发崩溃 | 用 `wx.CallAfter(控件.AppendText, text)` 投递到主线程 |

另外三个小问题：`stop_server` 里用 `sys.exit(0)` 退出，子线程不受影响地继续跑；`server_socket.listen(5)` 队列太短，多人同时连容易连不上；客户端界面上的「重置」按钮只创建了、**没绑事件**，点了没反应。


### 9.6 wxPython 极简入门（本项目用到的部分）

每个 wx 程序都逃不出四步：

```python
import wx
app = wx.App()                    # ① 唯一应用实例，必须有
frame = wx.Frame(None, title='Hello')   # ② 顶层窗口（容器）
frame.Show(True)                  # ③ 显示
app.MainLoop()                    # ④ 事件主循环，无限循环分发事件
```

`wx.Frame` 本身不装控件，要往里放 `wx.Panel`，再由 `Sizer` 排版。本项目用了两种：

| Sizer | 特点 |
|-------|------|
| `wx.BoxSizer(wx.VERTICAL)` | 按垂直/水平方向依次排列，可设比例和对齐 |
| `wx.FlexGridSizer(...)` | 网格布局，同一行等高、同一列等宽，比 `GridSizer` 灵活 |

**一个已实测确认的小坑**：`wx.FlexGridSizer(wx.HORIZONTAL)` 里的 `wx.HORIZONTAL` **并不是方向参数**。`wx.HORIZONTAL` 的值是 4，而单参数构造函数的含义是"列数"，所以实际得到的是 `rows=0, cols=4`——4 列、行数自适应。三个按钮刚好排成一行，看着像"水平布局"，其实是巧合。要写清楚就该直接写 `wx.FlexGridSizer(cols=4)`。

其余三个常用动作：

```python
button = wx.Button(pl, size=(170, 45), label='启动服务')
self.read_text = wx.TextCtrl(pl, style=wx.TE_MULTILINE | wx.TE_READONLY)  # 只读多行
self.Bind(wx.EVT_BUTTON, source=button, handler=self.start_server)        # 绑事件
```

---

## 10. 易错与薄弱点 ★★

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| UDP 客户端 bind | 不 bind，让系统分配端口 | 照着服务端也写 bind | 客户端是主动方，bind 反而会端口冲突 |
| `bind(('', 端口))` 的含义 | 空串 = 绑定所有网卡 | 以为空串是错误/本机 | 想只让本机访问必须显式写 `127.0.0.1` |
| 收发数据没编解码 | 发 `encode`、收 `decode` | 直接 `send('字符串')` | socket 只认 bytes，传 str 报 TypeError |
| 一个服务端两个 socket | listen 的只接连接，accept 返回的才收发 | 用 `server_socket.recv` | 监听 socket 是"被动 socket"，不能收消息 |
| `accept` 写在循环外 | 放进 `while True` 里 | 只能服务一个客户端 | 一次 accept 只对应一条连接 |
| `recv(1024)` 当消息长度 | 自己定义边界（换行/长度前缀/JSON） | 认为 1024 是一条消息 | 1024 是缓冲区大小，TCP 无消息边界 |
| 判断对端下线 | `if not data: break` | 用 `try/except` 兜 | 对端 close 后 recv 返回 `b''` 而不是抛异常 |
| Windows 漏 `__main__` | 创建进程的代码必须包起来 | 写在模块顶层 | spawn 会重新 import 主模块，导致无限递归 |
| 重写 `run` 忘 `super().__init__()` | 第一行就调 | 只写 `self.name = x` | 父类内部状态没初始化，启动直接报错 |
| 进程里改全局变量 | 用 Queue / Pipe 通信 | 以为和线程一样共享 | 子进程是副本，各有各的内存 |
| `join` 位置 | 全部 `start()` 后再 `join()` | `start, join, start` | 中间 join 会把并发退化成串行 |
| Pool 异步忘 close/join | `apply_async` 后必须 `close()`+`join()` | 提交完就结束 | 主进程退出，子进程被强杀，任务丢失 |
| Pool 传 lambda | 用模块级函数 | `apply_async(lambda: ...)` | Windows 下参数要 pickle，lambda 不可序列化 |
| 多线程跑 CPU 密集 | 换多进程 | 以为线程越多越快 | GIL 限制，加上切换开销反而更慢 |
| `g_num += 1` 以为原子 | 加锁或换原子操作 | 认为 GIL 能保证 | GIL 只保护单条字节码，`+=` 是读改写三步 |
| 锁包住整个循环 | 按临界区大小权衡 | 以为锁越大越安全 | 结果正确但退化成串行，失去并发意义 |
| 锁没在 return 前释放 | `with lock` 或先判断后上锁 | 提前 `return` | 锁被永久占用 → 死锁，界面无响应 |
| 协程里用 `time.sleep` | `await asyncio.sleep()` | 照抄同步代码 | 阻塞整个线程，事件循环停摆 |
| 串行 `await` 当并发 | 用 `gather` 或 `create_task` | `await a(); await b()` | 没有让出点就没有协作，只是普通串行 |
| 协程对象没被 await | 必须 `run` 或 `await` | 创建后丢弃 | 函数体从不执行，只报 RuntimeWarning |
| `gather` 被一个异常拖垮 | `return_exceptions=True` | 默认用 gather | 一个任务炸了，兄弟任务结果全丢 |
| `create_task` 的异常被吞 | 记得 `await` 那个 task | 只创建不 await | 异常只在 await 时重新抛出 |
| 回调参数写错 | 第一个参数是 task，自动传入 | 手动传 task | 框架固定注入，多传会参数错位 |
| 跨线程改 GUI | `wx.CallAfter(...)` | 子线程直接 `AppendText` | wx 非线程安全，偶发崩溃且难复现 |
| `FlexGridSizer(wx.HORIZONTAL)` | 直接写 `cols=4` | 以为第一个参数是方向 | 单参数构造是列数，`wx.HORIZONTAL` 恰好等于 4 |

---

## 11. 知识点辨析

### 11.1 进程 vs 线程 vs 协程

| 维度 | 进程 | 线程 | 协程 |
|------|------|------|------|
| 调度者 | 操作系统 | 操作系统（内核态） | **程序员自己**（用户态） |
| 调度方式 | 抢占式 | 抢占式 | **协作式**（`await` 让出） |
| 资源分配单位 | ✅ 是 | 否 | 否 |
| CPU 调度单位 | 否 | ✅ 是 | 否（依附线程） |
| 内存 | 独立 | 共享进程内存 | 共享线程内存 |
| 全局变量共享 | ❌ | ✅（需加锁） | ✅（单线程内，一般无需锁） |
| 切换开销 | 最大 | 中 | **最小** |
| 能否用多核 | ✅ | ❌（GIL） | ❌ |
| 数量级 | 几十~几百 | 几百~几千 | **几万~几十万** |
| 适用 | CPU 密集 | IO 密集、需兼容阻塞库 | 超高并发 IO |

一句话：**进程靠"多开副本"吃多核，线程靠"多开分支"等 IO，协程靠"多开暂停点"省资源。**

### 11.2 并发 vs 并行

| 维度 | 并发 Concurrency | 并行 Parallelism |
|------|------------------|------------------|
| 硬件要求 | 单核即可 | 必须多核 |
| 本质 | 交替执行，宏观像同时 | 真正同时执行 |
| 目标 | 提高**响应性**和吞吐 | 缩短**总耗时** |
| 例子 | Python 多线程（GIL） | Python 多进程 |

### 11.3 UDP vs TCP 编程步骤对照

| 步骤 | UDP | TCP |
|------|-----|-----|
| 建 socket | `SOCK_DGRAM` | `SOCK_STREAM` |
| 服务端准备 | `bind` | `bind` + `listen` |
| 建立连接 | 无 | `connect` / `accept`（三次握手） |
| 发送 | `sendto(data, addr)` | `send(data)` |
| 接收 | `recvfrom(n)` → `(data, addr)` | `recv(n)` → `data` |
| 消息边界 | 天然有 | **无，需自己划** |
| 断开 | 直接 close | close（四次挥手） |

### 11.4 Queue vs Pipe

| 维度 | Queue | Pipe |
|------|-------|------|
| 通信方 | 多个进程 | **只两个端点** |
| 方向 | 单向存取，可多生产者多消费者 | 双向，两端都能 send/recv |
| 实现 | 基于管道 + 锁 + 信号量 | 裸管道 |
| 安全性 | 自带同步，更安全 | 需自己保证收发顺序 |
| 适用 | 生产者-消费者 | 两个进程点对点问答 |

### 11.5 `apply` vs `apply_async`

| 维度  | `apply`   | `apply_async`                      |
| --- | --------- | ---------------------------------- |
| 阻塞  | **阻塞**主进程 | **非阻塞**，立即返回                       |
| 并发  | 等于串行，没意义  | 真正并发                               |
| 返回值 | 直接拿到结果    | 返回 `AsyncResult`，用 `.get()` 取（会阻塞） |
| 回调  | 无         | 支持 `callback` / `error_callback`   |
| 建议  | 不用        | 首选                                 |
|     |           |                                    |

### 11.6 `gather` vs `wait` vs `create_task`

| 维度 | `gather` | `wait` | `create_task` |
|------|----------|--------|---------------|
| 作用 | **并发执行 + 收结果** | 并发执行 + 看状态 | **把协程排进事件循环** |
| 返回 | 结果列表（按传入顺序） | `(done, pending)` 集合 | Task 对象 |
| 能否提前返回 | 靠 `return_when` 的兄弟参数（gather 无） | ✅ `FIRST_COMPLETED` | — |
| 能否单独取消 | 不能 | 不能（但能拿到 task 取消） | ✅ |
| 典型用法 | `await gather(t1, t2)` | `await wait([t1, t2])` | 先建 task，再加回调/取消 |

### 11.7 守护线程 vs join

| 维度 | `daemon=True` | `join()` |
|------|---------------|----------|
| 作用 | 主线程结束时**不等**它 | 主进程/线程**主动等**它 |
| 时机 | `start()` 之前设置 | 任意时刻调用 |
| 适用 | 陪跑型后台任务 | 需要结果/需要顺序 |
| 冲突注意 | **设了 daemon 又 join，daemon 就没意义了** | — |

---

## 12. 练习代码索引

对应工程：`D:\Projects\PythonProjects\PythonProject\tch02`

| 章节 | 练习文件 |
|------|----------|
| 2 UDP 编程 | `UDP编程/01UDP服务端.py`、`UDP编程/02UDP客户端.py` |
| 3 TCP 编程 | `TCP编程/TCP服务端.py`、`TCP编程/TCP客户端.py` |
| 6 多进程 | `多进程/01创建进程执行多任务.py`、`02创建进程执行多任务.py`、`03join函数.py`、`04Pool进程池执行多任务.py`、`05多进程的变量共享.py`、`06多进程的通信1.py`、`07多进程的通信2.py` |
| 7 多线程 | `多线程/01创建线程.py`、`02创建线程执行多任务.py`、`03线程安全.py`、`04线程互斥锁.py`、`04线程互斥锁第二种写法.py`、`05死锁问题.py` |
| 8 协程 | `多协程/01定义异步函数.py`、`02多协程任务1.py`、`02多协程任务2.py`、`02多协程任务3.py`、`03协程的返回值.py`、`04协程的回调.py` |
| 9 聊天室 | `多人聊天室/01服务器端开发.py`、`02客户端开发.py`；重构版见 03-chatroom |
| 课外扩展 | `ct.py`（双线程收发客户端）、`tt.py`（asyncio 版服务器 + 广播） |

**五个值得反复跑的文件**：

- `多进程/05多进程的变量共享.py`：亲眼看到子进程读到空列表，比看十遍文字管用。
- `多线程/01创建线程.py`：把 `daemon=True` 和 `join()` 都留着，想清楚哪个真的生效了。
- `多协程/02多协程任务1.py` vs `02多协程任务2.py`：一个串行一个并发，靠 `time.time()` 打印的耗时差自己验证。
- `多协程/03协程的返回值.py`：把 `return_exceptions=True` 删掉再跑一次，看看兄弟任务的结果是怎么丢的。
- `多人聊天室/01服务器端开发.py`：先两个客户端正常聊，再让两个客户端起同一个用户名，观察"幽灵连接"。

**两个扩展脚本的自省**：`ct.py` 用两个线程分离收发，是对的思路；`tt.py` 用 `asyncio.start_server` 写广播服务器，思路漂亮，但 `writer.write()` 之后没有 `await writer.drain()`，高负载下写缓冲区会堆积，而且 `coonlist` 在多个协程间增删没有加保护——协程虽然单线程，但"读后写"之间只要出现 `await`，一样会被切走。

---

## 13. 学习疑问补充 ★

> 课件和上面章节没正面回答、学习时实际卡住过的问题。

### 13.1 既然异步性能更强，为什么还要保留同步调用？

**结论**：异步不是"更强的版本"，是**用复杂度换并发**。同步之所以还在，是因为它不收那份复杂度税。

四个具体理由：

1. **异步有传染性**。链路上只要有一层是 `async`，上面每一层都得跟着改成 `async`，一直传染到程序入口。中间插一个只提供同步接口的库（`requests`、`pymysql`），要么换库，要么用 `asyncio.to_thread()` 包一层——而 `to_thread` 本质就是又开了一个线程，绕一圈回到原点，还多了个协程壳子。
2. **一处阻塞就毁掉全部收益**。事件循环是单线程的，`async def` 里写 `time.sleep()` 或 `requests.get()`，程序**不报错，只是卡**，而且极难定位；同步代码里压根不存在这种"假装并发"的失败模式。
3. **收益只在"同时有多个等待"时兑现**。脚本里调一次接口、notebook 里探索、单用户 CLI、CPU 密集计算——异步没有收益甚至更差。只有批量扇出、Web 服务、Agent 后端这类场景才显著。
4. **同步版并不是慢版**。耗时差别全部来自"等待期间有没有同时干别的活"，不来自调用机制本身；同步唯一的真实短板是并发上限受线程池大小约束。

```python
import asyncio
import time

async def fetch(n):
    time.sleep(1)          # 阻塞调用：整个事件循环跟着停摆
    return n

async def main():
    start = time.time()
    await asyncio.gather(fetch(1), fetch(2), fetch(3))
    print(round(time.time() - start, 2))   # ≈ 3.0，不是 1.0

asyncio.run(main())
```

把 `time.sleep(1)` 换成 `await asyncio.sleep(1)`，输出才会变成 ≈ 1.0。

**实用策略**：默认同步，卡了再改；一旦决定用异步就全链路异步，别在 `async def` 里调同步版接口；必须桥接时用 `asyncio.to_thread()`，不要在事件循环里直接调阻塞函数。

**踩坑**：`asyncio.to_thread()` 不是零成本，它就是开线程。高频调用拿它当"异步化开关"，线程池会被占满，比纯同步还慢。

### 13.2 UDP 每包都要带地址、TCP 的 `send` 不用，为什么？

**结论**：TCP 的"对方是谁"在 `connect` / `accept` 那一刻就定死了，管子是专用的；UDP 没有连接这个概念，每个数据报都是独立寄出的明信片，所以**每一包都得自己写收件地址**。

| 环节 | TCP | UDP |
|------|-----|-----|
| 地址绑定时机 | 连接建立时一次性确定 | 每个数据报各带各的 |
| 发送 | `conn.send(data)` | `sock.sendto(data, addr)` |
| 接收 | `conn.recv(n)` → 纯数据 | `sock.recvfrom(n)` → `(data, addr)` 元组 |
| 消息边界 | 无，字节流靠自己划（粘包/拆包） | 天然保留，一包一消息 |

```python
# TCP：地址已经在连接阶段绑定
conn, addr = server_socket.accept()
conn.send(b'hi')                    # 不带地址

# UDP：地址跟着每一个数据报走
data, addr = udp_socket.recvfrom(1024)
udp_socket.sendto(b'hi', addr)      # 必须带地址
```

**踩坑**：两种写法不能互抄。把 UDP 的写法搬到 TCP，`data, addr = conn.recv(1024)` 会因为返回值不够解包而抛 `ValueError`；反过来，UDP 里写 `msg = sock.recvfrom(1024)` 再 `.decode()` 会得到 `AttributeError: 'tuple' object has no attribute 'decode'`。

