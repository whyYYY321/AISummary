# 多人聊天室 —— 按运行流程走一遍

> 对象：`D:\Projects\PythonProjects\PythonProject\tch02\多人聊天室`
> 配套文档：《项目代码拆解分析.md》（那篇是"按代码结构拆"，这篇是"按运行顺序走"）
> 两个文件：`01服务器端开发.py`（177 行）、`02客户端开发.py`（117 行）

---

## 0. 这份文档怎么读

每一步都按同一个格式写：

```text
  [谁触发]        用户点了什么 / 系统做了什么
  [跑在哪条线程]  GUI 主线程？accept 线程？会话线程？
  [执行了什么]    具体代码（带行号）
  [此刻状态]      client_dict 里有什么、socket 处于什么状态
  [谁在阻塞]      这时候程序"停"在哪一行
```

**先记住三句话，全文都在解释它们：**

1. 一个进程里同时有 **4 类线程**：GUI 主线程、accept 线程、N 个会话线程、客户端的收信线程。
2. 程序大部分时间**什么都没干**，只是**几处 `accept`/`recv` 在阻塞等待**。
3. 所有"看起来自动发生"的事情，都是"某个阻塞点被唤醒"的结果。

---

## 1. 全景：把线程摆出来

```text
  线程                谁创建的             数量           长期停在哪
  ──────────────────────────────────────────────────────────────────────────
  服务器 GUI 主线程    wx.App.MainLoop()    1              等界面事件（点击/重绘）
  服务器 accept 线程   start_server L54     1              accept()   L64
  服务器会话线程       server_work  L69     N（每人一个）   recv()     L153
  客户端 GUI 主线程    wx.App.MainLoop()    每人 1         等界面事件
  客户端收信线程       connect_server L64   每人 1         recv()     L75
```

**3 个阻塞点**（全文的"主角"）：`accept` / 服务端 `recv` / 客户端 `recv`。

---

## 2. 阶段 0：一切开始之前

```text
  项             值                                              出处
  ──────────────────────────────────────────────────────────────────────────
  监听地址       ('', 8080) → 所有网卡                            服务端 L50
  客户端连的地址 127.0.0.1:8080                                   客户端 L59
  依赖           wx（界面）、socket、threading                    两端文件头
  前置条件       服务器必须先启动，否则客户端 connect 直接抛异常  —
```

两边是**两个独立进程**，谁都不 import 谁，只靠 TCP 说三条约定的话（首包=用户名、原文=消息、`laoxiao^leave^laoxiao`=离开指令）。

---

## 3. 阶段 1：服务器窗口起来（还没启动服务）

**谁触发**：`python 01服务器端开发.py`
**跑在**：主线程

```text
  ① L173  app = wx.App()                                   创建应用实例，一个进程只能有一个
  ② L174  MyServerFrame()                                  进 __init__（L13）
  ③ L14   super().__init__(None, 101, '彦辉的服务器', …)   创建窗口本体，515×580
  ④ L17   pl = wx.Panel(parent=self)                       面板，装控件的容器
  ⑤ L22–27                                                 造三个按钮，塞进 FlexGridSizer
  ⑥ L30                                                    造只读文本框（日志区）
  ⑦ L32–34 box = wx.BoxSizer(VERTICAL)                     按钮行 + 日志框，纵向排列
  ⑧ L36   pl.SetSizer(box)                                 布局生效（此时才量出控件位置）
  ⑨ L39–41 self.Bind(…)                                    三个按钮各接一个处理函数
  ⑩ L45   self.client_dict = {}                            关键状态诞生：空的用户表
  ⑪ L175–176 frame.Show() + app.MainLoop()                 进入事件循环
```

**此刻状态**：`client_dict = {}`，端口**还没被占用**（`bind` 在 `start_server` 里）。
**谁在阻塞**：主线程停在 `MainLoop()` 里等事件——窗口能拖能点，但点「启动服务」之前什么都没发生。

> 注意：`save_log_button` 现在也能点（没做禁用），会存一个只有空白的日志文件。

---

## 4. 阶段 2：点「启动服务」

**谁触发**：点按钮 → L39 绑定 → `start_server`（L47）
**跑在**：主线程 **→ 立刻转交子线程**

```python
self.server_socket = socket(AF_INET, SOCK_STREAM)   # L49 1. 创建 TCP socket
self.server_socket.bind(('', 8080))                  # L50 2. 绑定端口（此时端口才被占用）
self.server_socket.listen(5)                         # L51 3. 开始监听，排队长 5
self.server_thread = Thread(target=self.server_work) # L54 4. accept 会阻塞 → 必须子线程
self.server_thread.daemon = True                     # L55 主窗口关了别拖着进程
self.server_thread.start()                           # L56
```

```text
  时刻           主线程                                  accept 线程
  ──────────────────────────────────────────────────────────────────────────
  start() 之后   立刻回到 MainLoop，窗口依旧能点        进入 server_work，卡在 L64 accept()
  控制台         —                                      打印"服务器开始启动，准备接受客户端的连接"（L60）
```

**此刻状态**：`client_dict = {}`；监听 socket 已 bind + listen；操作系统里有一个"等待连接的队列"。
**谁在阻塞**：accept 线程卡在 `accept()`；主线程该干嘛干嘛。

这就是"服务已就绪"的准确含义——**不是有个循环在跑，而是有一行代码停在 `accept` 上等着**。

---

## 5. 阶段 3：客户端窗口起来

**谁触发**：`python 02客户端开发.py`
**跑在**：主线程（**先控制台，后窗口**）

```text
  ① L112  username = input('请输入一个用户名:')                    窗口还没出来，先在控制台读名字
  ② L113  app = wx.App()                                          建应用
  ③ L114  MyClientFrame(username)                                 进 __init__（L10）
  ④ L11   super().__init__(…, f'{username}的客户端', …, (400,520)) 标题就带上了名字
  ⑤ L14–15 self.is_on = None / self.client_socket = None           两个关键状态先置空
  ⑥ L19–37                                                        两行按钮 + 日志框 + 输入框
  ⑦ L40–46                                                        纵向盒布局，SetSizer 生效
  ⑧ L49–51                                                       绑定「进入」「发送」「离开」（「重置」漏绑）
  ⑨ L54   self.username = username                                名字存起来，连接时才发
  ⑩ L115–116 Show() + MainLoop()                                  窗口出现
```

**此刻状态**：`client_socket = None`、`is_on = None`。界面能点，但点「发送」会因为 `if self.is_on` 为假而静默无效。
**谁在阻塞**：主线程在 `MainLoop`。没有任何网络线程——**还没连**。

---

## 6. 阶段 4：点「进入聊天室」（最关键的握手）

这一拍要**两边一起看**。

### 6.1 客户端侧（主线程）

```python
self.client_socket = socket(AF_INET, SOCK_STREAM)      # L58 建 socket
self.client_socket.connect(('127.0.0.1', 8080))        # L59 三次握手（阻塞！主线程）
self.client_socket.send(self.username.encode('utf8'))  # L61 第一包 = 用户名
self.is_on = True                                      # L62
t = Thread(target=self.recv_data); t.daemon = True     # L64 起守护线程
t.start()                                              # L66 线程启动
```

`connect` 在主线程里跑，服务器没开时会**卡界面**直到超时/拒绝（异常还没人接，见分析文档 §6.9）。

### 6.2 服务器侧（accept 线程被唤醒）

```python
session_socket, client_addr = self.server_socket.accept()   # L64 返回！产生一条新连接
username = session_socket.recv(1024).decode('utf8')         # L66 读出"张三"
t1 = SessionThread(username, session_socket, self)          # L69 造会话线程
t1.daemon = True                                            # L70
self.client_dict[username] = t1                             # L71 登记：{张三: t1}
t1.start()                                                  # L72
self.show_message_and__send_message(f'服务器通知: 欢迎{username} 进入聊天室！')  # L74
```

### 6.3 这一拍之后，多了一条线程

```text
        之前                      之后
  ┌──────────────┐        ┌────────────────────────────────┐
  │ 主线程        │        │ 主线程                          │
  │ accept 线程   │   →    │ accept 线程（又回到 accept 阻塞）│
  └──────────────┘        │ 会话线程-张三（卡在 recv）      │ ← 新增
                          │ 客户端收信线程-张三（卡在 recv）│ ← 新增
                          └────────────────────────────────┘
```

**此刻状态**：`client_dict = {'张三': <SessionThread>}`；服务器日志区多了一行"欢迎张三…+时间+分隔线"；
张三客户端的日志区**也**出现同样一行（因为广播里包含他自己）。

**谁在阻塞**：4 个线程各就各位——accept 线程回到 `accept`，张三的会话线程在 `recv`，客户端的收信线程在 `recv`，两个主线程在 `MainLoop`。**全系统静默等待**。

> 这一拍埋了两个隐患：
> ① L66 的 `recv` 写在 accept 循环里，名字迟迟不来就卡住整个服务（单点阻塞）；
> ② `client_dict[username] = t1` 是直接覆盖，**同名会顶掉前一个人**。

---

## 7. 阶段 5：发一条消息（数据完整走一圈）

**谁触发**：张三在输入框打字，点「发送」（L50）或…其实只绑了按钮，回车不触发
**跑在**：客户端主线程 → 服务端会话线程 → 各客户端收信线程

### 7.1 六跳

```text
  跳  位置              代码                                                        说明
  ───────────────────────────────────────────────────────────────────────────────────────────────
①客户端主线程      L92  message = self.input_text.GetValue().strip()            取输入，去首尾空格
②客户端主线程      L94  self.client_socket.send(message.encode('utf8'))         发原文，不带名字
③服务端会话线程    L153 recv_message = self.session_socket.recv(1024).decode()  阻塞点被唤醒
④服务端会话线程    L164 show_message_and__send_message(f'{self.username}: …')   加上"张三: "前缀
⑤服务端会话线程    L87–89 拼时间戳 → read_text.AppendText(…)                     显示到服务器界面
⑥服务端会话线程    L92–95 遍历 client_dict.values() → send(full_message)        挨个发给所有人
```

### 7.2 收到之后的客户端

```python
message = self.client_socket.recv(1024).decode('utf8')   # L75
if message == 'laoxiao^leave^laoxiao': ...              # L76 不是指令
else:
    self.log_text.AppendText(message)                   # L79 追加正文（已含时间戳）
    self.log_text.AppendText('-' * 50 + '\n')           # L80 补分隔线
```

> 分隔线是**客户端补的**，服务器发的是"正文 + 时间"，所以两边看起来一样。
> 打开 `log-2026-11-10-12-11-23.txt` 能看到同样的排版——因为日志就是抄的服务器界面文本。

### 7.3 一条消息里的三次跨线程写界面

```text
客户端主线程  ──send──▶  服务端会话线程  ──AppendText──▶ 服务器 read_text   ❗跨线程
                              │
                              └──send(all)──▶ 各客户端收信线程 ──AppendText──▶ 客户端 log_text  ❗跨线程
```

**此刻状态**：`client_dict` 不变；两个窗口各多一条记录；服务器日志文件内容 = 界面内容。
**谁在阻塞**：发完之后，所有人回到各自的 `recv` / `MainLoop`，继续等。

---

## 8. 阶段 6：点「离开聊天室」（两阶段退出）

**谁触发**：点「离开」（L51 → L98）
**跑在**：客户端主线程发起，服务端会话线程接力

### 8.1 七步确认

```text
  步  谁                代码                                              发生什么
  ────────────────────────────────────────────────────────────────────────────────────────────────
  ①  客户端主线程      L109 send('laoxiao^leave^laoxiao')                只发指令，本地什么都不改
                                                                        （L108 的 is_on=False 被注释掉了）
  ②  服务端会话线程    L154 收到 → L156 self.isOn = False                标志位归零
  ③  服务端会话线程    L158 send('laoxiao^leave^laoxiao')               回执给本人
  ④  服务端会话线程    L159–160 show_message_and__send_message(…离开…)   广播给所有人（自己还没删，所以自己也收到）
  ⑤  服务端会话线程    L162 remove_client(username) → L103–104 pop       从字典移除
  ⑥  服务端会话线程    L151 while self.isOn 为假 → 退出循环 → L166 close 服务端 socket 关闭
  ⑦  客户端收信线程    L76 收到回执 → L77 is_on=False → 退出 → L82 close 客户端 socket 关闭
```

### 8.2 状态变化

```text
之前： client_dict = {'张三': t1, '小红': t2}
之后： client_dict = {'小红': t2}          # t1 退出、socket 关闭
```

客户端的 `client_socket` 变成 `None`，`is_on = False`，**但窗口不关**。
于是：点「发送」→ `if self.is_on` 为假 → 静默无效；点「离开」第二次 → **`None.send` 报 AttributeError**。
想再进，点「进入聊天室」会重新建 socket、重新起收信线程（旧日志保留）。

**谁在阻塞**：服务端和客户端的 `recv` 都因 socket 关闭而退出，两条线程**消失**（不是阻塞，是结束）。

---

## 9. 阶段 7：点「保存聊天记录」（随时可做）

**谁触发**：点按钮 → L40 → `save_log_to_file`（L106）
**跑在**：服务器主线程（**纯本地操作，不碰网络**）

```python
base_path = os.path.dirname(os.path.abspath(__file__))        # L112 脚本所在目录
filename = f'log-{time.strftime("%Y-%m-%d-%H-%M-%S")}.txt'    # L113 精确到秒
log_data = self.read_text.GetValue()                          # L115 抄界面全部文本
open(full_path, 'w', encoding='utf8').write(log_data)         # L116-117
```

**此刻状态**：磁盘上多了 `log-2026-11-10-12-11-23.txt`，内容是界面日志的完整快照。
**没有弹窗、没有提示**——点完"什么都没发生"是正常的，去目录里看就行。

> 注意：它抄的是**界面文本**，所以"你保存之前界面上有什么"就是"文件里有什么"，包括欢迎语和分隔线。

---

## 10. 阶段 8：点「停止服务」

**谁触发**：点按钮 → L41 → `stop_server`（L119）
**跑在**：**服务器 GUI 主线程**（这是问题所在）

```python
message = '服务器通知：聊天室即将在2秒之后关闭！谢谢!'
self.show_message_and__send_message(message)                  # L129 ① 先广播通知
for client_thread in self.client_dict.values():               # L130 ② 再发规定内容
    if client_thread.isOn:
        client_thread.session_socket.send('laoxiao^leave^laoxiao'.encode('utf8'))
time.sleep(2)                                                  # L135 ③ 主线程被冻住 2 秒
sys.exit(0)                                                    # L136 ④ 直接杀进程
```

### 10.1 这 2 秒里，五个动作同时发生

```text
  主体                    行为
  ──────────────────────────────────────────────────────────────────────────────
  服务器 主线程           卡在 sleep(2)，窗口不重绘、按钮点不动（假死）
  各 客户端收信线程        收到通知 → 显示；收到标记 → is_on=False → close() 退出
  各 服务端会话线程        对方 socket 一关，recv 立刻返回 b'' → 进入死循环
                          （L163 else 分支狂广播空消息）
  服务器 界面             被上面的死循环跨线程疯狂 AppendText
  CPU                     被空转拉满（实测约 87 万次/秒）
```

### 10.2 为什么"看起来"又正常

因为 `sleep(2)` 一结束就 `sys.exit(0)`，**进程整个死掉，那些死循环也随之消失**。
用户看到的只是"窗口卡了 2 秒然后关掉了"——实际内部是"空转 2 秒后暴力退出"。

### 10.3 退出方式对比

```text
  做法                              结果
  ──────────────────────────────────────────────────────────────────────────────
  现在：sys.exit(0)                 进程立刻结束；socket 一个都没 close()，靠 OS 兜底；
                                    端口可能 TIME_WAIT
  更好：wx.CallLater(2000, Close)   主线程不冻结；走正常关闭流程；客户端照旧复位
```

**此刻状态**：服务器进程消失，端口释放（可能短暂 TIME_WAIT）；客户端窗口**还在**，`is_on=False`、`client_socket` 已被收信线程置 None，界面停在最后一条"服务器通知…"。

---

## 11. 阶段 9：进程结束后的残留

```text
  对象                    状态              说明
  ──────────────────────────────────────────────────────────────────────
  服务器进程              已退出            sys.exit(0)，无清理逻辑
  监听 socket             OS 回收           没 close()，可能 TIME_WAIT
  会话 socket（N 条）      OS 回收           同上
  client_dict             随进程消失        没清也没关系
  客户端进程              还活着            窗口不关是正确的（作业要求）
  客户端 socket           已 close()        收信线程收到标记后自己关的
  日志文件                已落盘            只有手动点过「保存」才有
```

再启动服务器：**立刻重启可能报 `Address already in use`**——因为没有 `SO_REUSEADDR`（L50 缺）也没有 `close()`。

---

## 12. 四条"不走主流程"的支路

主流程能跑通，是因为每一步都按剧本走。真实使用中这四条支路都会触发：

### 12.1 客户端直接关窗口（最常见的"事故"）

```text
期望：客户端发离开指令 → 服务器优雅清理
实际：socket 被 OS 关掉 → 服务器 recv 返回 b'' → '' != 离开指令 → 走 else 分支
       → 广播 "张三: " → 再 recv 又是 b'' → 无限循环（87 万次/秒）
```

断点就在 **L154 的判断**：只判了"是不是离开指令"，没判"是不是空"。
正确写法加一行 `if not recv_message: break` 即可。

### 12.2 服务器被强杀（任务管理器结束进程）

客户端侧完全对称：L75 `recv` 返回 `b''` → 不是指令 → L79 往日志框塞空串 → 死循环，界面冻死。

### 12.3 两个同名的人

```text
张三(A) 进 → client_dict['张三'] = tA
张三(B) 进 → client_dict['张三'] = tB      # tA 被覆盖，但 tA 的线程还在跑
张三(A) 退 → remove_client('张三')          # 删掉的是 tB！
```

后果：张三(B) 从此**收不到广播**（不在字典里了），但他的线程还在正常 `recv`。

### 12.4 一条超长消息

`recv(1024)` 只是缓冲区大小。发 5000 字节会被拆成 5 次 `recv`，服务器也就广播 5 次，
界面上看起来是消息被切成几段。更糟的情况：`laoxiao^leave^laoxiao` 刚好被切成两半 → 指令失效，走 else 分支当成普通聊天内容。

---

## 13. 全程状态追踪

```text
  阶段                      client_dict                  服务端阻塞点              客户端阻塞点
  ────────────────────────────────────────────────────────────────────────────────────────────────────
  1 服务器窗口起来          {}                           —（主线程在 MainLoop）    —
  2 点启动                  {}                           accept 线程 → accept()    —
  3 客户端窗口起来          {}                           accept()                  无网络线程
  4 点进入（张三）          {'张三': t1}                 accept() + t1 → recv()    收信线程 → recv()
  4′ 小红也进               {'张三': t1, '小红': t2}     accept() + 两个 recv()    两条收信线程 recv()
  5 发消息                  不变                         会话线程 recv 被唤醒      收信线程被唤醒
                                                         → 回到 recv               → 回到 recv
  6 张三离开                {'小红': t2}                 t1 结束，只剩 accept()+t2 张三的收信线程结束
  7 保存记录                不变                         不变                      不变
  8 点停止                  被清（随进程消失）           主线程 sleep(2) → exit    各收信线程收到标记后退出
```

---

## 14. 一页速查：8 个"此刻谁在等"

```text
  时刻                      在等的那一行                      等的是
  ──────────────────────────────────────────────────────────────────────────────
  服务已启动、没人连        服务端 L64  accept()              新连接
  有人连上但没发名字        服务端 L66  recv()                用户名（会卡住整个服务）
  一切就绪、没人说话        服务端 L153 recv() × N            某人的消息
  客户端已连接、没人说话    客户端 L75  recv()                服务器推来的消息
  点了离开、等回执          客户端 L75  recv()                那一条 laoxiao^leave^laoxiao
  点停止后的 2 秒           服务端主线程 L135 sleep(2)        时间（界面假死）
  客户端被强杀              服务端 L153 recv() 返回 b''       已断开，但代码没判空 → 空转
  连接时服务器没开          客户端 L59  connect()             三次握手失败 → 抛异常
```

---

## 15. 如果把流程画成一句话

> **点「启动」把 `accept` 丢进子线程 → 点「连接」三次握手 + 报名字 → 服务器为每人开一条线程守着 `recv` → 谁发消息，谁的线程醒来、往所有人的 socket 写一遍 → 发 `laoxiao^leave^laoxiao` 就等于"我要走了"，服务器回执并把他从字典里划掉 → 点「停止」先吼一声、再发同一个标记、冻住 2 秒、然后整个进程自尽。**

流程本身是通的，所有毛病都出在**"没按剧本走的时候"**——这也是为什么分析文档里 21 条问题，有 6 条都指向同一件事：**没人处理 `recv` 返回空串**。
