# 多人聊天室 —— 项目代码拆解分析

> 分析对象：`D:\Projects\PythonProjects\PythonProject\tch02\多人聊天室`
> 文件：`01服务器端开发.py`（177 行）、`02客户端开发.py`（117 行）
> 技术栈：Python 3 + `socket`（原生 TCP）+ `threading` + `wxPython`
> 实测环境：Python 3.13.14 / wxPython 4.3.2 / Windows

---

## 0. 一句话结论

这是一份**教学导向的"能跑通"版本**：整体思路（主线程管界面、子线程管阻塞 IO、用户名当字典 key）是对的，
但**容错几乎为零**——客户端只要不是"规规矩矩点离开"，服务器就会进入死循环或卡死。
本文按「协议 → 服务端 → 客户端 → 线程模型 → 缺陷 → 修复」的顺序拆开看。

---

## 1. 项目概况

### 1.1 文件职责

| 文件 | 行数 | 职责 |
| --- | --- | --- |
| `01服务器端开发.py` | 177 | 服务器窗口 + 接受连接 + 广播 + 存日志 |
| `02客户端开发.py` | 117 | 客户端窗口 + 连接 + 收发消息 |
| `__init__.py` | 0 | 空文件，仅让目录成为包 |
| `log-*.txt` | — | 「保存聊天记录」的产物，文件名精确到秒 |

两个脚本**互相没有 import**，完全靠网络协议对话。这是个好习惯：服务端和客户端可以分别启动、分别调试。

### 1.2 运行方式

```bash
python 01服务器端开发.py          # 1. 打开服务器窗口，点「启动服务」
python 02客户端开发.py            # 2. 控制台输入用户名，回车后弹出客户端窗口
```

客户端启动时要先在**控制台**输入用户名（`02客户端开发.py` L112），所以不能用 `pythonw` 无窗口启动。

### 1.3 结构总览

```
┌──────────────── 服务器进程 ────────────────┐      ┌──────── 客户端进程 × N ────────┐
│                                            │      │                                 │
│  主线程：wx 事件循环                        │      │  主线程：wx 事件循环             │
│    ├─ 按钮回调（启动/保存/停止）             │      │    ├─ 按钮回调（进入/发送/离开）  │
│    └─ read_text.AppendText(...)  ←─ 被并发写 │      │    └─ log_text.AppendText(...)   │
│           ▲                                │      │           ▲                     │
│           │ 直接调用（跨线程！）              │      │           │ 直接调用（跨线程！） │
│  accept 线程（server_work）                 │      │  收信线程（recv_data）           │
│    └─ accept() 阻塞 → 造会话线程             │      │    └─ recv() 阻塞                │
│                                            │      │                                 │
│  会话线程 × N（SessionThread.run）           │      │                                 │
│    └─ recv() 阻塞 → 广播给所有人 ────────────┼──────┼──→ socket 收发                  │
└────────────────────────────────────────────┘      └─────────────────────────────────┘
```

关键结构：**一个进程 = 1 个 GUI 主线程 + 1 个 accept 线程 + N 个会话线程**。
所有阻塞操作（`accept`、`recv`）都被赶到了子线程，主线程专心跑界面——这个骨架是对的。

---

## 2. 先看协议（不然代码读不懂）

这套程序**没有协议层**，全靠三条约定：

| 方向 | 内容 | 含义 |
| --- | --- | --- |
| C → S，连接后第一包 | `张三`（裸字符串） | 我的用户名 |
| C → S | `你好`（任意原文） | 一条聊天消息 |
| C → S | `laoxiao^leave^laoxiao` | 我要走了 |
| S → C | `laoxiao^leave^laoxiao` | 你可以走了（离开确认） |
| S → C | `服务器通知: ... \n 时间：... \n----...` | 系统通知 / 聊天内容（已排版好的整段文本） |

`laoxiao^leave^laoxiao` 是个**魔法字符串**（magic string），本质是"用一段极不可能出现的文本充当控制指令"。
教学上很好懂，工程上很危险：

1. **无法转义**——客户端只要发一句 `laoxiao^leave^laoxiao` 就能把自己踢出聊天室；
2. **无长度前缀**——`recv(1024)` 只是缓冲区大小，不是消息边界，长消息会被切开（见 §6.6）；
3. **无类型字段**——服务器必须靠"内容长得像不像"来判断是消息还是指令；
4. **无握手校验**——用户名可以是空串、可以含空格、可以和别人重名。

正确的做法是"一行一条 JSON"或"长度前缀 + 载荷"（我在 `03-chatroom` 里用的是前者，见 §8）。

---

## 3. 服务器端拆解（`01服务器端开发.py`）

### 3.1 类结构：两个类，各管一摊

```
MyServerFrame  (L10)  ── 持有 ──> client_dict: {用户名: SessionThread}
   ├─ 界面三件套：Panel / FlexGridSizer / BoxSizer / 只读 TextCtrl
   ├─ 按钮回调：start_server / save_log_to_file / stop_server
   ├─ 网络入口：server_work（accept 死循环）
   └─ 公共能力：show_message_and__send_message / remove_client

SessionThread  (L140)  ── 反向持有 ──> server_frame（回调界面 + 广播）
   └─ run(): 死循环 recv → 判断是不是离开指令 → 广播
```

**为什么是两个类？** 因为"接受新连接"和"处理某个人的消息"是两种节奏：
前者一次只做一件事（accept），后者每人一份、互不干扰。拆成两个类，`SessionThread` 只需要知道三样东西：socket、用户名、往哪儿汇报（`server_frame`）。这是很标准的「连接监听器 + 会话处理器」拆分。

**但注意这个反向依赖**：会话线程为了广播，直接持有 `server_frame` 并调用它的方法——这既是它简单的原因，也是它线程不安全的原因（§3.7、§6.3）。

### 3.2 界面与布局（L13–L41）

```python
super().__init__(None, 101, '彦辉的服务器', wx.DefaultPosition, (515, 580))
pl = wx.Panel(parent=self)                       # 面板：所有控件的容器
fg = wx.FlexGridSizer(wx.HORIZONTAL)             # 三个按钮横向排成一行
fg.Add(start_server_button, 0, wx.ALL)           # ...
box = wx.BoxSizer(wx.VERTICAL)                   # 整体纵向：按钮行 + 日志框
box.Add(fg, 1, wx.ALIGN_CENTER)
box.Add(self.read_text, 1, wx.ALIGN_CENTER)
pl.SetSizer(box)
```

值得注意的两点：

- **`FlexGridSizer(wx.HORIZONTAL)` 是 wx 3.1 之后才支持的"按方向创建"重载**，老版本（wxPython 4.0）会报错。如果换环境跑不起来，先看这个。
- **所有控件都写死了像素尺寸**（按钮 `170×45`、日志框 `513×535`），而窗口只有 `515×580`。
  算一下：标题栏 + 按钮行 45 + 边框 ≈ 60，日志框却要 535 → **底部约有 40 px 被裁掉**。
  而且尺寸写死就意味着**窗口拉大拉小，控件不会跟着变**（`proportion=1` 对定尺寸控件不起拉伸作用）。

### 3.3 事件绑定（L39–L41）

```python
self.Bind(wx.EVT_BUTTON, source=start_server_button, handler=self.start_server)
```

`source=` 是 wxPython 特有的写法：把事件源限定到某个具体控件，于是三个按钮可以共用一套 `EVT_BUTTON` 绑定，各自路由到不同处理函数。等价写法是 `button.Bind(wx.EVT_BUTTON, handler)`。**注意 `event` 参数必须留着**（哪怕不用），否则 wx 调用时会参数不匹配。

### 3.4 `client_dict` 的语义（L45）

```python
self.client_dict = {}   # {用户名: SessionThread}
```

- **优点**：`O(1)` 按名字查人、按名字删人；`values()` 直接拿到所有会话用于广播。
- **代价**：用户名成了**唯一键**，于是「重名」会变成数据被覆盖的 bug（§6.7）；
  而且字典里存的是**线程对象而不是连接**，所以每次广播都得绕一层 `client_thread.session_socket.send(...)`。

### 3.5 `start_server`（L47–L56）：socket 三步曲 + 甩锅给子线程

```python
self.server_socket = socket(AF_INET, SOCK_STREAM)   	# 1. 买手机
self.server_socket.bind(('', 8080))                  	# 2. 插卡（'' = 监听所有网卡）
self.server_socket.listen(5)                         	# 3. 开机，排队上限 5
self.server_thread = Thread(target=self.server_work) 	# 4. accept 会阻塞 → 必须子线程
self.server_thread.daemon = True                     	# 5. 守护线程
self.server_thread.start()								# 6. 线程启动
```

三个细节值得说：

1. **`bind(('', 8080))` 里的空字符串**等价于 `0.0.0.0`，意思是"本机所有网卡都监听"，所以局域网其他机器也能连；
   如果只想本机玩，写 `('127.0.0.1', 8080)` 更安全。
2. **`listen(5)` 是"未完成握手队列"上限**，不是"最多 5 个人"。想调大就 `listen(50)`。
3. **没有 `SO_REUSEADDR`**：程序刚退出立刻重启，可能报 `Address already in use`（端口还在 TIME_WAIT）。
   标准做法是在 `bind` 前加 `setsockopt(SOL_SOCKET, SO_REUSEADDR, 1)`。

另外：**这个函数没有防重入**。按钮点两次就会第二次 `bind` 同一个端口 → `OSError`，而异常没人接（§6.10）。

### 3.6 `server_work`（L58–L75）：accept 死循环 + 一条隐藏的单点阻塞

```python
while True:
    session_socket, client_addr = self.server_socket.accept()   # 阻塞①
    username = session_socket.recv(1024).decode('utf8')         # 阻塞② ← 危险
    t1 = SessionThread(username, session_socket, self)
    t1.daemon = True
    self.client_dict[username] = t1
    t1.start()
    self.show_message_and__send_message(f'服务器通知: 欢迎{username} 进入聊天室！')
```

流程是清楚的：**accept 拿连接 → 问名字 → 造会话线程 → 登记 → 广播欢迎**。
但**阻塞②在 accept 循环里**，这是一个非常要命的设计：

> 只要有一个客户端"连上了但不发用户名"（网络卡、程序崩、或者有人拿 `telnet 127.0.0.1 8080` 试一下），
> 整个 `while True` 就停在这一行，**后面所有人的连接都进不来**。

这叫**单点阻塞**——服务端可用性被一个客户端的行为绑架。正确做法是把"收用户名"也放进会话线程，或者给 `session_socket.settimeout(5)`。

还有两个小问题：
- `username` 没有 `strip()`、没有长度限制、没有空值检查 → 空用户名会变成 `client_dict['']`；
- `recv(1024)` 返回 `bytes`，如果客户端这时断开，`decode` 得到的是空串，照样建线程。

### 3.7 `show_message_and__send_message`（L77–L95）：整个程序的枢纽

```python
def show_message_and__send_message(self, message):
    current_datetime = time.strftime('%Y-%m-%d %H:%M:%S')
    full_message = f'{message} \n 时间：{current_datetime} \n'
    self.read_text.AppendText(full_message)          # ① 显示到界面
    self.read_text.AppendText('-' * 50 + '\n')       # ② 加分隔线
    for client_thread in self.client_dict.values():  # ③ 广播
        if client_thread.isOn:
            client_thread.session_socket.send(full_message.encode('utf8'))
```

这是全程序被调用次数最多的方法，**任何**消息（欢迎、聊天、离开、关闭通知）都从这里出去。
它把"显示"和"广播"绑在一起，好处是服务端看到的和客户端收到的**完全一致**，
你打开 `log-2026-11-10-12-11-23.txt` 会发现内容和界面一模一样——因为是同一个字符串。

代价有三个，都是真问题：

| 问题 | 说明 |
| --- | --- |
| **跨线程写界面** | 这个方法会被 `SessionThread` 调用（工作线程），里面直接 `AppendText`。wx 控件**不是线程安全的**，多个人同时说话就可能偶发崩溃/断言失败 |
| **遍历时可能被改** | `for ... in self.client_dict.values()` 期间若有别人 `remove_client`，会抛 `RuntimeError: dictionary changed size during iteration` |
| **一个发失败，全军覆没** | `send()` 抛 `BrokenPipeError`（对方已断）会中断整个 for，**剩下的客户端这条消息就收不到了**，异常还会炸掉当前会话线程 |

### 3.8 `remove_client`（L97–L104）

```python
if username in self.client_dict:
    self.client_dict.pop(username)
```

就一行，但它是"按名字删"——如果两个客户端重名，删掉的可能是**另一个人**（§6.7）。
另外它只删字典，不关 socket、不置 `isOn = False`，清理职责被拆到了 `SessionThread.run` 末尾，两处配合才能算干净。

### 3.9 `save_log_to_file`（L106–L117）

```python
base_path = os.path.dirname(os.path.abspath(__file__))   # 存到脚本所在目录
filename = f'log-{time.strftime("%Y-%m-%d-%H-%M-%S")}.txt'
log_data = self.read_text.GetValue()                      # 直接抄界面文本
```

优点：简单、够用，日志内容天然带时间戳和分隔线。
隐患：
- **精确到秒**，一秒内点两次会互相覆盖；
- **存到脚本目录**，如果以后用 PyInstaller 打包成 exe，`__file__` 可能落在只读目录；
- **只存界面文本**，界面被清空或程序崩了，历史就没了（此时应该另存一份内存列表）。

### 3.10 `stop_server`（L119–L136）：题目要求的"三步走"

```python
message = '服务器通知：聊天室即将在2秒之后关闭！谢谢!'
self.show_message_and__send_message(message)              # ① 先发通知
for client_thread in self.client_dict.values():           # ② 再发"规定内容"
    if client_thread.isOn:
        client_thread.session_socket.send('laoxiao^leave^laoxiao'.encode('utf8'))
time.sleep(2)                                             # ③ 等两秒
sys.exit(0)                                               # ④ 杀进程
```

顺序是对的，符合课件要求（先通知 → 再发关闭确认 → 关掉服务端窗口）。
但有两个实现层面的硬伤：

**（1）`time.sleep(2)` 跑在 GUI 主线程里。**
`stop_server` 是按钮回调，运行在主线程。这 2 秒内窗口**完全假死**：不重绘、点不动、拖不动。
正确姿势是把这 2 秒交给 `wx.CallLater(2000, ...)`，让主线程继续转。

**（2）`sys.exit(0)` 是最粗暴的退出方式。**
我实测过（wxPython 4.3.2，从按钮事件里调 `sys.exit(0)`）：**进程会立即结束，MainLoop 后面的代码不再执行**。
所以"能关掉"，但代价是：
- 监听 socket 和所有会话 socket 都没有 `close()`，靠操作系统兜底，端口可能停留在 TIME_WAIT；
- 没有任何清理逻辑（不删字典、不置标志位）；
- 如果哪天把这段逻辑挪到子线程，`sys.exit` 就只会杀掉那个子线程，主窗口反而活着——行为完全变了。

**（3）这 2 秒里服务器自己在空转。**
② 发的指令让客户端 `isOn = False` 并 `close` 了 socket；而服务器这边对应的 `SessionThread` 还阻塞在 `recv`，
一收到"对端关闭"就返回空串 `b''`，然后进入 §3.11 描述的死循环。**停止服务器的 2 秒，CPU 是满的。**

### 3.11 `SessionThread.run`（L150–L167）：全程序最容易踩坑的地方

```python
def run(self):
    while self.isOn:
        recv_message = self.session_socket.recv(1024).decode('utf8')   # 阻塞
        if recv_message == 'laoxiao^leave^laoxiao':
            self.isOn = False
            self.session_socket.send('laoxiao^leave^laoxiao')          # 回执
            self.server_frame.show_message_and__send_message(f'服务器通知：{self.username} 离开聊天室！')
            self.server_frame.remove_client(self.username)
        else:
            self.server_frame.show_message_and__send_message(f'{self.username}: {recv_message}')
    self.session_socket.close()
```

正常路径没问题：收到指令 → 标志位归零 → 回执 → 广播离开 → 删字典 → 循环退出 → 关 socket。

**但 `recv` 返回空串这一支完全没处理。** 对端关闭时 `recv` 返回 `b''`，`.decode()` 之后是 `''`，
`'' == 'laoxiao^leave^laoxiao'` 为 False → 进入 else 分支 → 广播 `'张三: '` → 下一轮 `recv` 又是 `b''`……

我按这段代码的逻辑做了实测（对端 close 后空跑 0.5 秒）：

```
0.5 秒内 else 分支执行次数: 435555        ≈ 87 万次/秒
第一次 recv 返回: ''
```

也就是说，**客户端只要不是点「离开」而是直接关窗口/断网**，服务器就会以 87 万次/秒的速度：
往界面 `AppendText`（跨线程）+ 向所有客户端 `send` 空消息 + 抢 GIL。
结果：界面卡死，其他客户端被空消息刷屏，`send` 到已断开的连接再抛 `BrokenPipeError`，线程带着异常死掉。

**这一条是整个项目最严重的 bug，而且触发成本极低——关掉客户端窗口就行。**

---

## 4. 客户端拆解（`02客户端开发.py`）

### 4.1 界面（L10–L46）

四段纵向布局，一眼能看懂：

```
[进入聊天室] [离开聊天室]      ← FlexGridSizer（横向）
┌────────────────────────┐
│ 只读：聊天记录 400×260   │
└────────────────────────┘
┌────────────────────────┐
│ 可编辑：输入 400×140     │
└────────────────────────┘
[重置] [发送]                 ← FlexGridSizer（横向）
```

窗口 `400×520`，控件全部定尺寸，同样存在**不可缩放 + 内容溢出**的问题。
另外注意 `clear_button`（重置）在 L34 创建了，但 L49–L51 **只绑定了三个按钮，没有绑定它**——
所以「重置」按钮现在是**摆设**，点了没反应。这是个典型的"写完忘绑"。

### 4.2 `connect_server`（L56–L66）

```python
self.client_socket = socket(AF_INET, SOCK_STREAM)
self.client_socket.connect(('127.0.0.1', 8080))    # 阻塞，且在 GUI 主线程里
self.client_socket.send(self.username.encode('utf8'))   # 第一包 = 用户名
self.is_on = True
t = Thread(target=self.recv_data); t.daemon = True; t.start()
```

两次阻塞操作（`connect` + `send`）都在**主线程**里跑，服务器没启动时会直接卡住界面直到超时。
更要紧的是**没有任何 try/except**：服务器没开时 `ConnectionRefusedError` 会从按钮回调里冒出来，
用户看到的是"点了没反应（控制台一堆红字）"，而不是"连接失败，请先启动服务器"。

### 4.3 `recv_data`（L68–L83）

```python
while self.is_on:
    message = self.client_socket.recv(1024).decode('utf8')
    if message == 'laoxiao^leave^laoxiao':
        self.is_on = False
    else:
        self.log_text.AppendText(message)
        self.log_text.AppendText('-' * 50 + '\n')
self.client_socket.close(); self.client_socket = None
```

和服务端对称，问题也对称：
- **空串没判断**：服务器被强杀（不是点停止）时，`recv` 返回 `b''` → 死循环往 `log_text` 里塞 `''` 和分隔线，界面冻死；
- **没有 try/finally**：`ConnectionResetError` 一抛，`close()` 那两行就跳过了，socket 泄漏，`is_on` 还停在 True；
- **跨线程写控件**：`AppendText` 在工作线程里调用（同 §3.7）。

### 4.4 `send_message`（L85–L95）

```python
if self.is_on:
    message = self.input_text.GetValue().strip()
    if message:
        self.client_socket.send(message.encode('utf8'))
        self.input_text.SetValue('')
```

有 `is_on` 守卫、有空值判断，是全文件写得最稳的一段。
一个容易误会的点：**自己发的消息自己是能看到的**——因为服务器会把消息广播给所有人（包括发送者），
客户端不需要本地回显，这个设计是对的。真正缺的是**发送失败的反馈**：`send` 抛异常时既不清空输入框也没有提示，
用户只能从控制台的 traceback 知道消息没发出去。

### 4.5 `leave`（L98–L109）

```python
# self.is_on = False        ← 被注释掉了
self.client_socket.send('laoxiao^leave^laoxiao'.encode('utf8'))
```

设计意图写得很清楚（L101 注释）：**发指令，等服务器回执，收到回执后再确认离开**。这是"两阶段退出"，比直接 `close` 更讲礼貌。

但实现上有三个坑：
1. **没判断 `client_socket` 是否为 None**：没连接就点「离开」→ `AttributeError: 'NoneType' object has no attribute 'send'`；
2. **连点两次**：第一次已经走完流程把 socket 置 None，第二次同样炸；
3. **服务器不回执就永远挂着**：比如服务器已经挂了，`send` 可能成功（进了缓冲区）也可能抛 `BrokenPipe`，两种都没有处理。

### 4.6 入口（L111–L116）

```python
username = input('请输入一个用户名:')
app = wx.App(); frame = MyClientFrame(username); frame.Show(); app.MainLoop()
```

- 用 `input()` 拿名字 → 只能用 `python xxx.py` 启动，`pythonw` / 双击运行会拿不到输入而崩溃；
- 不校验空串、重复、长度；
- 用户名以**第一包明文**发过去，服务器完全信任它（谁都能冒充别人）。

---

## 5. 线程模型与数据流

### 5.1 谁在什么时候碰什么

| 数据 | 写的人 | 读的人 | 加锁？ |
| --- | --- | --- | --- |
| `self.client_dict` | `server_work`（accept 线程）<br>`SessionThread.run`（N 个会话线程） | 广播循环（任意线程） | ❌ 无 |
| `self.read_text`（wx 控件） | GUI 主线程 + **所有会话线程** | 用户 | ❌ 无 |
| `self.log_text`（wx 控件） | GUI 主线程 + 收信线程 | 用户 | ❌ 无 |
| `SessionThread.isOn` | 自己的线程 | 广播循环（别的线程） | ❌ 无（bool 赋值原子，勉强能忍） |
| `self.client_socket` | 主线程 / 收信线程 | 同左 | ❌ 无 |

### 5.2 一条消息的完整旅程

```
小明在客户端输入"你好"点发送
  → 客户端 send_message()          [客户端主线程]
  → socket 发送 "你好"
  → 服务器 SessionThread.recv()     [小明的会话线程]
  → server_frame.show_message_and__send_message("小明: 你好")
       ├─ read_text.AppendText(...)         ← 跨线程写服务器界面
       └─ for 每个会话: send("小明: 你好 \n 时间：...")   ← 广播
  → 小红客户端 recv_data()          [小红的收信线程]
  → log_text.AppendText(...)        ← 跨线程写客户端界面
```

整条链路上有**三次跨线程 UI 调用**。在消息不密集时"看起来没问题"，因为 wx 底层碰巧没崩；
一旦几个人同时刷屏，就可能出现界面错乱、断言弹窗甚至进程退出。**这是"能跑"和"可靠"之间的分界线。**

---

## 6. 缺陷清单

> 严重度：**P0** = 会导致卡死/崩溃/数据错乱；**P1** = 功能缺失或异常未处理；**P2** = 体验与代码质量。

### P0

| # | 问题 | 位置 | 成因 | 复现 | 修法 |
| --- | --- | --- | --- | --- | --- |
| 6.1 | 客户端非正常退出 → 服务器 87 万次/秒死循环 | 服务端 L153–164 | `recv` 返回 `b''` 未判断，走 else 分支 | 连接客户端后**直接点窗口右上角关闭** | `if not recv_message: break` + `try/finally` 清理（§7.2） |
| 6.2 | 停止服务器时同样死循环 2 秒 | 服务端 L130–136 | 客户端先关 socket，服务端会话线程开始空转 | 点「停止服务」后看任务管理器 CPU | 同上；停止前先把 `isOn` 置 False 再关 socket |
| 6.3 | 跨线程操作 wx 控件 | 服务端 L88–89，客户端 L79–80 | 工作线程直接 `AppendText` | 多人同时发言 | 统一用 `wx.CallAfter(self.read_text.AppendText, ...)`（§7.3） |
| 6.4 | 广播时字典被修改 → `RuntimeError` | 服务端 L92 | `for ... in dict.values()` 期间别人 `pop` | A 说话的同时 B 点离开 | 遍历前 `list(...)` 快照 |
| 6.5 | 一个客户端断线，广播中断，其他人收不到 | 服务端 L95 | `send` 抛异常打断 for 循环 | 两人在线，其中一个拔网线，另一个发消息 | 每个 `send` 单独 `try/except`，失败就清理该用户 |
| 6.6 | 单点阻塞：客户端连上不发用户名，全服卡死 | 服务端 L66 | 用户名 `recv` 在 accept 循环里 | `telnet 127.0.0.1 8080` 连上不发数据 | 给 `settimeout(5)`，或挪进会话线程收 |

### P1

| # | 问题 | 位置 | 说明 |
| --- | --- | --- | --- |
| 6.7 | 重名覆盖 | 服务端 L71 / L104 | `client_dict[name] = t1` 直接覆盖；前者退出时会 `pop` 掉**后者**的条目，导致后者"消息再也收不到" |
| 6.8 | 长消息被拆包 | 两端 `recv(1024)` | 一条 >1024 字节的消息会被拆成多条广播，还可能把 `laoxiao^leave^laoxiao` 切两半导致指令失效 |
| 6.9 | 连接失败无提示 | 客户端 L59 | 服务器没启动 → `ConnectionRefusedError` 直接抛到事件循环 |
| 6.10 | 重复点「启动服务」崩溃 | 服务端 L50 | 第二次 `bind` 同一端口 → `OSError`，无人捕获 |
| 6.11 | 「重置」按钮没绑定 | 客户端 L34 / L49–51 | 点了没反应，纯摆设 |
| 6.12 | 重复点「离开」崩溃 | 客户端 L109 | `client_socket` 已为 None，`AttributeError` |
| 6.13 | 无 `SO_REUSEADDR` | 服务端 L50 | 重启常报端口占用 |
| 6.14 | 无超时机制 | 两端所有 socket | 半开连接（对方断网）会永久占一个线程 |

### P2

| # | 问题 | 说明 |
| --- | --- | --- |
| 6.15 | 控件尺寸写死、窗口不可缩放 | 定尺寸 + `ALIGN_CENTER`，日志框还超出客户区约 40 px |
| 6.16 | `sys.exit(0)` 粗暴退出 | 不关 socket、无清理；且换线程后行为会变（实测见 §3.10） |
| 6.17 | 命名不统一 | `show_message_and__send_message`（双下划线）、`isOn` vs `is_on` |
| 6.18 | 魔法字符串散落 | `'laoxiao^leave^laoxiao'` 出现 4 次，改一处漏三处 |
| 6.19 | 日志文件名精确到秒 | 同秒覆盖；存脚本目录，打包后可能只读 |
| 6.20 | 硬编码 `id=101` | 服务端和客户端窗口都用 101，正确做法是 `wx.ID_ANY` |
| 6.21 | 明文无鉴权 | 谁都能用任意用户名进入，仅适合本地/内网教学 |

---

## 7. 最小改动修复方案

> 目标：**不改架构、不换协议**，只把上面 P0/P1 补上。每段都可以直接替换原函数。

### 7.1 先加一个常量和两个工具

```python
LEAVE_FLAG = 'laoxiao^leave^laoxiao'      # 全局只此一处

def safe_send(sock, text):
    """发送永不抛异常：失败返回 False，由调用方决定是否清理这个用户"""
    try:
        sock.sendall(text.encode('utf8'))   # sendall 保证发完，send 可能只发一部分
        return True
    except OSError:
        return False
```

> 顺带说：原来用 `send()`，它只保证"放进内核缓冲区"，不保证发完。大消息用 `sendall()` 更稳。

### 7.2 修死循环（服务端 `SessionThread.run`）

```python
def run(self):
    try:
        while self.isOn:
            data = self.session_socket.recv(1024)
            if not data:                     # ← 关键：对端关闭，必须立刻退出
                break
            try:
                text = data.decode('utf8')
            except UnicodeDecodeError:       # 分包导致半个汉字，直接丢弃
                continue

            if text == LEAVE_FLAG:
                safe_send(self.session_socket, LEAVE_FLAG)
                break
            self.server_frame.on_chat(self.username, text)
    except OSError:
        pass
    finally:                                 # 不管怎么退出都清理
        self.isOn = False
        self.session_socket.close()
        self.server_frame.remove_client(self.username)
        self.server_frame.on_system(f'服务器通知：{self.username} 离开聊天室！')
```

要点：**`if not data` 一定要放在最前面**；清理逻辑放 `finally`，让"正常离开"和"意外断线"走同一条路。

### 7.3 修跨线程 + 修广播鲁棒性

```python
def _ui(self, text):                      # 所有写界面的地方都走这里
    wx.CallAfter(self.read_text.AppendText, text)

def broadcast(self, full_message):        # 只负责广播，显示另做
    for thread in list(self.client_dict.values()):   # 快照，避免遍历时被改
        if thread.isOn and not safe_send(thread.session_socket, full_message):
            thread.isOn = False              # 发不出去 = 这个用户已经不在了
            self.client_dict.pop(thread.username, None)

def on_chat(self, username, text):
    full = f'{username}: {text} \n 时间：{time.strftime("%Y-%m-%d %H:%M:%S")} \n' + '-' * 50 + '\n'
    self._ui(full)
    self.broadcast(full)

def on_system(self, text):
    full = f'{text} \n 时间：{time.strftime("%Y-%m-%d %H:%M:%S")} \n' + '-' * 50 + '\n'
    self._ui(full)
    self.broadcast(full)
```

> `on_chat` / `on_system` 就是把原来的 `show_message_and__send_message` 拆成"聊天"和"系统"两个入口，
> 内部共用 `_ui`（线程安全显示）和 `broadcast`（容错广播）。原来那一个方法要同时管显示、广播、异常，责任太重了。

### 7.4 修 `stop_server`（不卡界面、不 `sys.exit`）

```python
def stop_server(self, event):
    if not self.server_socket:
        return
    self.broadcast(f'服务器通知：聊天室即将在2秒之后关闭！谢谢! \n')  # ① 通知
    for thread in list(self.client_dict.values()):
        thread.isOn = False
        safe_send(thread.session_socket, LEAVE_FLAG)                # ② 关闭确认
    self.server_socket.close()
    self.server_socket = None
    wx.CallLater(2000, self.Close)          # ③ 两秒后关自己，主线程一直在转
```

`self.Close()` 会触发窗口关闭、`MainLoop` 结束、进程正常退出——比 `sys.exit(0)` 干净，
而且**客户端窗口不受影响**（它只把控件复位），正好满足作业要求。

### 7.5 修客户端四处

```python
def connect_server(self, event):
    if self.is_on:
        return
    try:
        self.client_socket = socket(AF_INET, SOCK_STREAM)
        self.client_socket.connect(('127.0.0.1', 8080))
        self.client_socket.sendall(self.username.encode('utf8'))
    except OSError as e:
        wx.MessageBox(f'连接失败：{e}\n请先启动服务器', '提示')
        self.client_socket = None
        return
    self.is_on = True
    Thread(target=self.recv_data, daemon=True).start()

def recv_data(self):
    try:
        while self.is_on:
            data = self.client_socket.recv(1024)
            if not data:                    # 服务器没了
                break
            text = data.decode('utf8', 'replace')
            if text == LEAVE_FLAG:
                break
            wx.CallAfter(self.log_text.AppendText, text + '-' * 50 + '\n')
    except OSError:
        pass
    finally:
        self.is_on = False
        if self.client_socket:
            self.client_socket.close()
            self.client_socket = None
        wx.CallAfter(self.log_text.AppendText, '—— 已断开连接 ——\n')

def leave(self, event):
    if not self.is_on or not self.client_socket:   # ← 判空，防连点
        return
    safe_send(self.client_socket, LEAVE_FLAG)      # 等 recv 线程收到回执后自己收尾
```

---

## 8. 如果想再往前走一步

现在的两份脚本把「协议 / 网络 / 界面」揉在一个文件里，能跑但不好改。
拆成四层是很自然的下一步：

```
protocol.py     消息编解码（一行一条 JSON）      ← 替掉魔法字符串
chat_server.py  纯网络逻辑（无 wx 依赖，可单测）  ← 替掉 server_work + SessionThread
chat_client.py  纯网络逻辑（无 wx 依赖）
*_gui.py        只做「按钮 → 调逻辑」和「回调 → 刷界面」
```

拆分带来的三个直接好处：

1. **能脱机测试**：不用开窗口，直接起服务器 + 两个客户端对象跑断言；
2. **跨线程问题只在一个地方收口**（GUI 层统一 `wx.CallAfter`）；
3. **协议升级只改一个文件**：比如加"私聊"只需在协议里加 `to` 字段，业务代码不动。

（同目录之外的 `03-chatroom` 就是这个结构的完整实现，可以作为对照参考。）

---

## 9. 这份代码真正值得学的东西

**写对了的部分**（值得记住）：

1. **阻塞调用必须离开主线程**——`accept`、`recv`、`connect` 一个都不能留在 GUI 线程；
2. **一人一线程**的会话模型，是理解并发服务器的入门范本；
3. **按用户名做字典键**，让"广播"和"移除"都变成一行代码；
4. **两阶段退出**（请求 → 回执 → 确认），比直接 `close` 更接近真实协议设计；
5. **界面与日志共用同一个字符串**，日志文件天然可读。

**踩到的坑**（比写对的更值得学）：

1. `recv` 返回空 `b''` **不是"没消息"，而是"连接断了"**——这是 TCP 编程第一坑；
2. **标志位管不住阻塞**：`isOn = False` 无法唤醒一个卡在 `recv` 里的线程，只能靠关 socket 或超时；
3. **wx 控件不是线程安全的**，跨线程必须 `wx.CallAfter`；
4. **遍历容器时不要假设它不变**；
5. **`sys.exit` 在主线程和在子线程里，效果完全不同**。

---

## 10. 自测题（检验是否真读懂了）

1. 把 `bind(('', 8080))` 改成 `bind(('127.0.0.1', 8080))`，局域网还能连吗？为什么？
2. 客户端把窗口直接关掉，服务端会发生什么？请指出具体是哪一行导致的。
3. 为什么 `self.isOn = False` 之后，`run()` 里的 `recv` 还会继续阻塞？
4. 两个客户端都叫"张三"，先后进入再先后离开，最后 `client_dict` 里还剩谁？为什么？
5. 把 `sys.exit(0)` 改成在 `SessionThread` 里调用，会发生什么？

---

## 附录：函数—行号索引

| 文件 | 符号 | 行号 |
| --- | --- | --- |
| 服务端 | `MyServerFrame.__init__` | 13–45 |
| 服务端 | `start_server` | 47–56 |
| 服务端 | `server_work` | 58–75 |
| 服务端 | `show_message_and__send_message` | 77–95 |
| 服务端 | `remove_client` | 97–104 |
| 服务端 | `save_log_to_file` | 106–117 |
| 服务端 | `stop_server` | 119–136 |
| 服务端 | `SessionThread.__init__` | 143–148 |
| 服务端 | `SessionThread.run` | 150–167 |
| 服务端 | 入口 | 171–176 |
| 客户端 | `MyClientFrame.__init__` | 10–54 |
| 客户端 | `connect_server` | 56–66 |
| 客户端 | `recv_data` | 68–83 |
| 客户端 | `send_message` | 85–95 |
| 客户端 | `leave` | 98–109 |
| 客户端 | 入口 | 111–116 |
