# Python高级编程知识总结 - 2026-11-09

> 关联：[Python 基础编程知识总结](/python/basic)｜[Python 网络与并发编程知识总结](/python/network-concurrency)

---

## 1. 时间处理 ★

### 1.1 time 库的三个核心概念

`time` 是 Python 处理时间的标准库，提供获取系统时间并格式化输出的功能，但能力不如 `datetime` 完整。

| 概念 | 说明 |
|------|------|
| **时间戳** | 从格林威治时间 1970-01-01 00:00:00（北京时间 1970-01-01 08:00:00）起至现在的**总秒数**，是一个浮点数 |
| **struct_time** | 把年、月、日、时、分、秒等变量打包在一起的元组结构 |
| **格式化字符串** | 按模板把时间展示成人能读的样子 |

Python 获取时间的常见套路是：**先拿时间戳，再转成需要的时间格式**。

### 1.2 time 常用函数

```python
import time

time.time()             # 当前时间戳，如 1793155677.123
time.sleep(1.5)         # 阻塞 1.5 秒
time.perf_counter()     # 高精度计时器，适合测性能（取差值才有意义）

t = time.localtime()    # 本地时区的 struct_time
g = time.gmtime()       # UTC 的 struct_time
print(t.tm_year, t.tm_mon, t.tm_mday, t.tm_wday)   # tm_wday: 0=周一

time.strftime("%Y-%m-%d %H:%M:%S", t)     # 格式化输出
time.strptime("2026-11-09", "%Y-%m-%d")   # 字符串 → struct_time
time.mktime(t)                            # struct_time → 时间戳
```

**常用格式符**：

| 格式符 | 含义 | 格式符 | 含义 |
|--------|------|--------|------|
| `%Y` | 四位年份 | `%H` | 24 小时制小时 |
| `%m` | 月份（01-12） | `%M` | 分钟 |
| `%d` | 日（01-31） | `%S` | 秒 |
| `%j` | **当年第几天**（001-366） | `%a` / `%A` | 星期缩写 / 全称 |
| `%w` | 星期（0=周日） | `%%` | 输出一个 % |

### 1.3 datetime 模块的五大类

| 类 | 用途 |
|----|------|
| `datetime.date` | 只处理年、月、日 |
| `datetime.time` | 只处理时、分、秒、微秒 |
| `datetime.datetime` | 日期 + 时间的综合体 |
| `datetime.timedelta` | 时间间隔，用于时间加减 |
| `datetime.tzinfo` | 时区信息 |

### 1.4 date 类

```python
import datetime

d = datetime.date(2019, 12, 3)      # 构造 date 对象
d = datetime.date.today()           # 今天的 date

print(d)                            # 2019-12-03
print(d.year, d.month, d.day)       # 属性只读
print(d.timetuple())                # 转成 struct_time
print(d.weekday())                  # 0=周一 ... 6=周日
print(d.isoweekday())               # 1=周一 ... 7=周日
print(d.isocalendar())              # (年, 第几周, 星期几)
print(d.strftime('%Y/%m/%d'))       # 2019/12/03
print(d.replace(year=2020))         # 生成新的 date，原对象不变
```

### 1.5 time 类

表示时、分、秒、微秒：

```python
from datetime import time

t = time(10, 58, 59)
print(t.hour, t.minute, t.second, t.microsecond)   # 属性

t.replace(hour=9)      # 生成新对象，原对象不变
t.isoformat()          # "10:58:59"
t.strftime('%H:%M')    # 10:58
```

### 1.6 datetime 类

```python
from datetime import datetime, timedelta

c = datetime.now().date()                    # 只取日期部分
d = datetime.now().timetuple()               # 时间序列
e = datetime.now().timetuple().tm_mon        # 单独取月份

print(datetime.now().strftime('%Y/%m/%d %H:%M:%S'))

# 字符串 → datetime
l = datetime.strptime("2020-08-18 16:58:46", "%Y-%m-%d %H:%M:%S")

# 时间戳互转
print(datetime.now().timestamp())             # datetime → 时间戳（秒）
print(datetime.fromtimestamp(1564229940.62))  # 时间戳 → datetime

# 世界时间与本地时间
g = datetime.utcnow()                         # UTC
h = datetime.now()                            # 本地
print(h - g)                                  # 时差（北京时间通常 8 小时）
```

**牢记两个方法的区别**：

| 方法 | 作用 | 记忆点 |
|------|------|--------|
| `strftime` | datetime → 字符串 | **f** = format，格式化输出 |
| `strptime` | 字符串 → datetime | **p** = parse，解析输入 |

### 1.7 timedelta 类

表示时间差，可直接实例化，也可由两个 datetime 相减得到。参数顺序：`days, seconds, microseconds, milliseconds, minutes, hours, weeks`。

```python
td = timedelta(days=1, hours=6)
print(td)                                    # 1 day, 6:00:00

# 日期加减
f = datetime.now().date() + timedelta(days=2)     # 往后 2 天
g = datetime.now() + timedelta(hours=2)           # 往后 2 小时
h = datetime.now() + timedelta(hours=-2)          # 往前 2 小时（用负值）

# 两个时间相减得到 timedelta
ini = datetime.strptime('2020/8/3 23:00:51', '%Y/%m/%d %H:%M:%S')
end = datetime.strptime('2020/9/1 7:48:50', '%Y/%m/%d %H:%M:%S')
print(type(end - ini))          # <class 'datetime.timedelta'>
print((end - ini).days)         # 只取天数部分（向下取整）
```

**注意**：`.days` 取的是**整数天**，不足一天的零头被丢掉；要精确到秒就用 `.total_seconds()`。

### 1.8 题目一：判断是当年的第几天

```python
from datetime import datetime

input_date_str = input('请输入一个日期: ')
input_date = datetime.strptime(input_date_str, '%Y-%m-%d')
days = int(input_date.strftime("%j"))      # %j 直接给当年第几天

print(f'{input_date_str} 是{input_date.date().year}年中的第{days}天')
```

另外两种等价写法：

```python
input_date.timetuple().tm_yday             # 用 tm_yday 属性
(input_date.date() - date(input_date.year, 1, 1)).days + 1   # 手算
```

### 1.9 题目二：求上个月最后一天

**思路**：本月 1 号往前减 1 天，就是上个月最后一天。

```python
from datetime import date, timedelta

today = date.today()
first_day_this_month = date(day=1, month=today.month, year=today.year)
last_day_last_month = first_day_this_month - timedelta(days=1)
print(last_day_last_month)
```

同一个套路可以求**本月最后一天**：下月 1 号减 1 天。

---

## 2. 迭代器、可迭代对象与生成器 ★★

### 2.1 迭代器对象

满足以下**三个条件**的对象就是迭代器：

1. 类中定义了 `__iter__` 和 `__next__`
2. `__iter__` 返回 `self`（自身）
3. `__next__` 返回下一个数据，没有数据时抛出 `StopIteration`

```python
class MyRange():
    def __init__(self, num):
        self.num = num
        self.counter = -1        # 从 -1 开始，第一次 next 返回 0

    def __iter__(self):
        return self

    def __next__(self):
        self.counter += 1
        if self.counter == self.num:
            raise StopIteration()      # 迭代结束的信号
        return self.counter

obj = MyRange(3)
print(next(obj))    # 0
print(next(obj))    # 1
print(next(obj))    # 2
print(next(obj))    # 抛 StopIteration
```

关键点：**`__next__` 必须自己记住"走到哪了"**（这里用 `self.counter`），这就是迭代器"有状态"的含义。

### 2.2 for 循环的本质

`for` 循环其实是三步的语法糖：

1. 用 `iter()` 拿到可迭代对象的**迭代器**
2. 反复对迭代器调 `next()`
3. 捕获 `StopIteration` 异常，退出循环

```python
obj2 = MyRange(3)
for item in obj2:      # 先调 __iter__ 拿迭代器，再反复 next()
    print(item)        # 0 1 2
```

所以**任何实现了迭代器协议的对象都能被 for 遍历**，不需要下标。

### 2.3 可迭代对象

**定义**：如果一个类实现了 `__iter__`，并且它返回一个迭代器，那么它创建的对象就是可迭代对象。

```python
class Foo():
    def __iter__(self):
        return MyRange(3)     # 返回一个迭代器

obj1 = Foo()                  # obj1 是可迭代对象
for item in obj1:             # 可以被 for 遍历
    print(item)
```

**两者的关系**：

| 概念 | 判定条件 | 关系 |
|------|----------|------|
| 迭代器 | 同时实现 `__iter__` 和 `__next__` | **迭代器一定是可迭代对象** |
| 可迭代对象 | 只实现 `__iter__`，且返回一个迭代器 | 可迭代对象**不一定是**迭代器 |

一句话：**可迭代对象负责"能遍历"，迭代器负责"知道遍历到哪了"**。`range`、`list` 是可迭代对象但本身不是迭代器，它们的 `__iter__` 每次返回一个新的迭代器。

```python
from collections.abc import Iterable, Iterator

lst = [1, 2, 3]
print(isinstance(lst, Iterable))       # True
print(isinstance(lst, Iterator))       # False
print(isinstance(iter(lst), Iterator)) # True
```

### 2.4 迭代器的优缺点

**优点**：

1. 提供了**不依赖索引**的通用取值方式，任何可迭代对象都能用同一套写法遍历
2. **省内存**：每次只把一个元素加载进内存，取完即释放，理论上只占一条数据的空间

**缺点**：

1. 只能**单向往后**取，不能回退，也不能按索引取指定某个值
2. **无法预知长度**，不能提前知道还剩多少

### 2.5 生成器

**生成器本质上是一种特殊的迭代器**，用函数写法就能实现迭代器协议，不必手写 `__iter__` / `__next__`。

只要函数里出现 `yield`，它就变成生成器函数。调用它时**函数体不会执行**，而是返回一个生成器对象；每次 `next()` 才执行到下一个 `yield` 并交出值。

```python
def generator_func():
    v1 = yield 1
    print(f'hello {v1}')
    v1 = yield 2
    print(f'value1 is {v1}')
    v2 = yield 3
    print(f'value2 is {v2}')

g = generator_func()

print(hasattr(g, '__iter__'))   # True，生成器就是迭代器
print(hasattr(g, '__next__'))   # True
print(g.__next__())             # 1，执行到第一个 yield 暂停
print(g.__next__())             # 2，从上次暂停处继续
print(g.send(100))              # hello 100 -> 3，send 把 100 传给上一个 yield
```

**yield 的七个要点**：

1. `yield` 把一个普通函数**变成生成器**
2. 调用该函数**不会立即执行代码**，只返回生成器对象
3. `next()` 时函数开始执行，遇到 `yield` **暂停并返回值**
4. 再次 `next()` 从**暂停处继续**，直到下一个 `yield`；没有 `yield` 了就抛 `StopIteration`
5. 执行过程是不断 **执行 → 中断 → 执行 → 中断**
6. `send(x)` = `next()` + **把 x 传给上次暂停的 yield 表达式**
7. `close()` 关闭生成器，之后无论还有没有 `yield` 都抛 `StopIteration`

**`send` 的使用约束**：首次必须用 `next()` 或 `send(None)` 启动生成器，不能直接 `send(非 None)`，否则报 `TypeError`——因为此时还没有"暂停的 yield"能接收值。

### 2.6 案例：获取所有质数的生成器

```python
def generator_prime():
    i = 2
    yield i                  # 2 是最小的质数
    while True:
        i += 1
        for j in range(2, i):
            if i % j == 0:
                break        # 能整除，不是质数
        else:
            yield i          # for 正常结束（没有 break）才是质数

g = generator_prime()
print(next(g))   # 2
print(next(g))   # 3
print(next(g))   # 5
```

这个例子把两个知识点串起来了：**生成器 + `for...else`**。`for...else` 的 `else` 只在循环没被 `break` 时执行，正好对应"没找到能整除的数，所以是质数"。而且因为是生成器，**质数序列可以无限取下去而不占内存**。

### 2.7 生成器表达式

也叫生成器推导式，语法和列表推导式几乎一样，只是把方括号换成圆括号：

```python
print([x for x in range(6)])     # [0, 1, 2, 3, 4, 5]   列表，立即算出全部
print((x for x in range(6)))     # <generator object ...>  生成器，惰性求值

numbers = (x for x in range(6))
print(hasattr(numbers, '__iter__'))   # True
print(hasattr(numbers, '__next__'))   # True
print(next(numbers))                  # 0
```

**列表推导式 vs 生成器表达式**：

| 维度 | `[x for x in ...]` | `(x for x in ...)` |
|------|--------------------|---------------------|
| 返回 | 完整的 list | 生成器对象 |
| 求值时机 | **立即**算完所有元素 | **惰性**，取一个算一个 |
| 内存占用 | 与元素个数成正比 | 恒定（只存当前值） |
| 遍历次数 | 可反复遍历 | **只能遍历一次**，耗尽即空 |
| 适用场景 | 需要多次使用、元素不多 | 数据量大、只需用一遍 |

---

## 3. 闭包 ★★

### 3.1 定义

在**函数嵌套**的前提下，内部函数使用了外部函数的变量（含参数），并且外部函数**返回了内部函数**——这个内部函数就叫闭包。

```python
def set_name(name):              # 外部函数
    def say_hello(info):         # 内部函数，用到了外部的 name
        print(name + ": " + info)
    return say_hello             # 返回内部函数

tom = set_name("张三")
tom("你好!")                     # 张三: 你好!
tom("你好, 在吗?")               # 张三: 你好, 在吗?
```

注意 `tom = set_name("张三")` 执行完后，`set_name` 已经调用结束，但 `name` 的值并没有消失——它被闭包**保留在内存里**了。

### 3.2 构成闭包的三个条件

1. 函数嵌套（函数里再定义函数）
2. 内部函数使用了外部函数的变量（含外部函数的参数）
3. 外部函数返回了内部函数

三条**缺一不可**。只嵌套不使用外部变量，不构成闭包；使用了但没返回，也不构成。

### 3.3 修改闭包中的外部变量

内部函数里对外部变量**直接赋值**，Python 会认为你在定义一个新的局部变量，外部变量并没有被修改。要修改必须用 `nonlocal`：

```python
def func_out(num1):
    def func_inner(num2):
        nonlocal num1        # 声明：这里用的是外部的 num1
        num1 = 10            # 真正修改外部变量
        result = num1 + num2
        print("结果是:", result)

    print(num1)              # 1
    func_inner(1)            # 结果是: 11
    print(num1)              # 10，外部变量已被修改
    return func_inner

f = func_out(1)
f(2)
```

**不加 `nonlocal` 会怎样**：

```python
def outer():
    name = "张三"
    def inner():
        name = "李四"        # 新建了局部变量，外部的 name 没变
        print("内部:", name)  # 李四
    inner()
    print("外部:", name)      # 张三

outer()
```

### 3.4 闭包的典型用途

| 用途 | 说明 |
|------|------|
| 保存状态 | 计数器、累加器，不依赖全局变量 |
| 延迟计算 | 先把参数存起来，真正调用时再算 |
| 装饰器 | 装饰器本质上就是闭包（见下一节） |
| 工厂函数 | 根据参数生成"配置好"的函数 |

```python
def counter():
    count = 0
    def add():
        nonlocal count
        count += 1
        return count
    return add

c = counter()
print(c(), c(), c())     # 1 2 3  状态被闭包保留
```

---

## 4. 装饰器 ★★★

### 4.1 定义

装饰器是**给已有函数增加额外功能的函数**，本质上就是一个闭包。

**三个特点**：

1. 不修改已有函数的**源代码**
2. 不修改已有函数的**调用方式**
3. 给已有函数**增加额外功能**

```python
def decorator(fn):            # fn 是目标函数
    def inner():
        '''执行函数之前做的事'''
        fn()                  # 执行被装饰的函数
        '''执行函数之后做的事'''
    return inner
```

`@装饰器名` 是语法糖，`@check` 完全等价于 `comment = check(comment)`：

```python
def check(fn):
    print("装饰器函数执行了")
    def inner():
        print("请先登录....")
        fn()
    return inner

@check
def comment():
    print("发表评论")

# 等价写法：comment = check(comment)
comment()
```

**执行时机要分清**：`@check` 在**函数定义时**就执行了一次（所以"装饰器函数执行了"这行只打印一次），而 `inner` 里的内容在**每次调用时**执行。

### 4.2 案例一：统计函数执行时间

```python
import time
from functools import wraps

def timer(func):
    @wraps(func)                      # 保留原函数的名字和文档
    def inner():
        start_time = time.time()
        func()
        wait_time = time.time() - start_time
        print("%s 运行时间:" % func.__name__, wait_time)
    return inner

@timer
def test_1():
    time.sleep(1)
    print("test1")

test_1()
print(test_1.__name__)      # 有 @wraps 时是 test_1；没有则是 inner
```

**为什么必须加 `@wraps`**：不加的话，`test_1` 这个名字已经被替换成了 `inner` 函数，`__name__` 变成 `inner`，文档字符串也丢了，调试和日志里都会看到错的名字。

**为什么必须写 `return result`**：上面这个 `timer` 没有返回值，被装饰的函数如果本来有返回值就会被吞掉。通用写法应该是：

```python
def timer(func):
    @wraps(func)
    def inner(*args, **kwargs):
        start = time.time()
        result = func(*args, **kwargs)     # 接住返回值
        print(f"{func.__name__} 耗时 {time.time() - start:.4f}s")
        return result                      # 原样返回
    return inner
```

`*args, **kwargs` 让装饰器能适配**任意参数签名**的函数，这是通用装饰器的必备写法。

### 4.3 案例二：带参数的装饰器

需求：为多个函数加认证功能（账号密码存在文件里），登录成功一次后，后续函数无需再输入；文件名可自定义。

**难点**：`@装饰器(参数)` 的写法要求装饰器本身"先接收参数、再接收函数"。而装饰器只能接收一个参数且是函数类型，所以要在外面**再套一层函数**来接参数。

```python
import os, sys, time
from functools import wraps

user_login_flag = False        # 全局登录状态


def login(password_file):
    """带参数的装饰器：password_file 为存用户信息的文件"""
    def login_decorator(func):
        # 装饰阶段的准备：先把用户信息读出来
        users = []
        if os.path.exists(password_file):
            with open(password_file, encoding='utf8') as f:
                for line in f.readlines():
                    users.append(eval(line))      # 每行一个字典
        else:
            choice = input('是否要创建新用户(Y/N):')
            if choice in ('Y', 'y'):
                with open(password_file, mode='w', encoding='utf8') as f:
                    user = {'username': input('请输入新用户的用户名:'),
                            'password': input('请输入新用户的密码:')}
                    users.append(user)
                    f.write(str(user) + '\n')
            else:
                print('没有用户信息，直接退出')
                sys.exit(1)

        @wraps(func)
        def inner(*args, **kwargs):
            global user_login_flag
            if user_login_flag is False:            # 还没登录
                un = input('请输入登陆的用户名:')
                pwd = input('请输入登陆的密码:')
                for u in users:
                    if un == u['username'] and pwd == u['password']:
                        print(f'欢迎{un}登陆成功！！')
                        user_login_flag = True
                        break
                else:
                    print('你输入的用户名或密码错误！！')
                    sys.exit(1)
            if user_login_flag:
                func(*args, **kwargs)

        return inner
    return login_decorator


@login('my_user.txt')       # 先把 'my_user.txt' 传给 login，返回真正的装饰器
def test1():
    time.sleep(1)
    print('test1函数执行了')
```

**三层结构记忆法**：

```
login(password_file)          ← 第一层：接收装饰器参数
    └── login_decorator(func) ← 第二层：接收被装饰的函数
            └── inner()       ← 第三层：真正替代原函数执行
```

### 4.4 装饰器类的写法

用类实现装饰器，关键是实现 `__call__`，让实例变成**可调用对象**。

```python
class Check(object):
    def __init__(self, fn):
        self.__fn = fn            # 初始化时保存被装饰的函数

    def __call__(self, *args, **kwargs):
        print("请先登陆...")
        self.__fn()               # 调用时执行装饰逻辑

@Check
def comment():
    print("发表评论")

comment()      # 等价于 Check(comment)()
```

`@Check` 等价于 `comment = Check(comment)`，此时 `comment` 已经是一个 `Check` 实例；再 `comment()` 就会触发 `__call__`。

### 4.5 property 装饰器

把方法**当作属性**来用：访问属性时自动执行方法，可以省掉 `get_xx()` / `set_xx()` 这类调用括号，同时还能在赋值时做校验。

```python
class Person(object):

    def __init__(self):
        self.__age = 0

    @property
    def age(self):                # 读取时会执行这里
        return self.__age

    @age.setter
    def age(self, new_age):       # 赋值时会执行这里
        if new_age >= 150:
            print("成精了")
        else:
            self.__age = new_age

p = Person()
print(p.age)      # 0，注意没有括号
p.age = 100       # 走 setter，校验通过
print(p.age)      # 100
p.age = 1000      # 走 setter，被拦下，值仍是 100
```

**关键点**：

- `@property` 装饰的方法名 = 属性名，调用时**不加括号**
- `@age.setter` 里的 `age` 必须是同一个属性名
- 方法内部用私有属性 `__age` 存真实值，对外只暴露校验后的属性
- 只写 `@property` 不写 `setter` → 该属性**只读**

### 4.6 装饰器的叠放顺序

多个装饰器叠在一起时，**靠近函数的先被装饰**，执行时**靠近函数的先执行**：

```python
@A
@B
def f():
    pass

# 等价于 f = A(B(f))
# 调用 f() 时：A 的前置逻辑 → B 的前置逻辑 → f → B 的后置 → A 的后置
```

可以理解为"包洋葱"：`A` 是最外层，`f` 在最里面。

---

## 5. 正则表达式 ★★

### 5.1 re 模块的五个查找函数

| 函数 | 匹配范围 | 返回 | 说明 |
|------|----------|------|------|
| `match` | **从开头**匹配 | 匹配对象或 `None` | 只匹配一个，非开头即失败 |
| `search` | **任意位置**扫描 | 匹配对象或 `None` | 只匹配一个，找到就返回 |
| `fullmatch` | **整串完全匹配** | 匹配对象或 `None` | 常用于格式校验 |
| `findall` | 任意位置 | **列表** | 找出所有匹配，无匹配返回 `[]` |
| `finditer` | 任意位置 | **迭代器** | 找出所有匹配，惰性返回 |

```python
import re

s = 'python123python666python888'

r = re.match('python', s)
print(r)              # <re.Match object; span=(0, 6), match='python'>
print(r.span())       # (0, 6)  匹配到的下标区间
print(r.group())      # python  匹配到的内容

print(re.search('python', s))        # 从任意位置找
print(re.findall('python', s))       # ['python', 'python', 'python']
```

**匹配对象的三个常用方法**：`group()` 取内容、`span()` 取位置区间、`group(n)` 取第 n 个分组。

**选哪个函数**：

- 校验整串格式（手机号、邮箱、QQ）→ `fullmatch`
- 只关心有没有、第一次出现在哪 → `search`
- 要求必须从头开始 → `match`
- 提取所有匹配项 → `findall`

### 5.2 元字符分类

**① 表示字符**

| 元字符 | 含义 | 元字符 | 含义 |
|--------|------|--------|------|
| `.` | 任意一个字符（默认不含换行） | `\d` | 数字，等价 `[0-9]` |
| `[]` | 字符集合，任选其一 | `\D` | 非数字 |
| `[a-z]` | 小写字母范围 | `\w` | 字母、数字、下划线、**汉字** |
| `[^0-9]` | 取反：非数字 | `\W` | 非 `\w` |
| `\s` | 空白（空格、Tab、换行） | `\S` | 非空白 |

```python
print(re.match("[0123456789]", "7Hello").group())   # 7
print(re.match("[0-9]", "7Hello").group())          # 7，等价写法
```

**② 表示数量**

| 元字符 | 含义 |
|--------|------|
| `*` | 0 次或多次 |
| `+` | 1 次或多次 |
| `?` | 0 次或 1 次 |
| `{m}` | 恰好 m 次 |
| `{m,n}` | m 到 n 次 |
| `{m,}` | 至少 m 次 |

```python
print(re.match("[A-Z][a-z]*", "Aabcdef").group())      # Aabcdef
print(re.match("[a-zA-Z_]+[\w]*", "_name").group())    # _name
print(re.match("[1-9]?[0-9]", "7").group())            # 7
```

数量词默认**贪婪**（尽可能多匹配），在后面加 `?` 变成非贪婪：`.*?` 表示"尽量少地匹配"。

**③ 表示边界**

| 元字符 | 含义 |
|--------|------|
| `^` | 字符串开头（在中括号内表示**取反**） |
| `$` | 字符串结尾 |
| `\b` | 单词边界 |

```python
tel1 = 'awhahlf@163.com，affafaf@163.com'
tel2 = '  awhahlf@163.com，affafaf@163.com'

print(re.search(r"^[a-zA-Z][\w_]{5,17}@163\.com", tel1))   # 匹配成功
print(re.search(r"^[a-zA-Z][\w_]{5,17}@163\.com", tel2))   # None，开头是空格

print(re.search("[^0-9]", "123789"))     # None，全是数字
print(re.search("^[0-9]", "123789"))     # 匹配到 1
```

`^` 的两种含义是最容易混的点：**在中括号外是"开头"，在中括号内是"取反"**。

**④ 表示分组**

| 元字符 | 含义 |
|--------|------|
| `\|` | 或，分支匹配 |
| `(...)` | 分组，可整体加数量词，也便于单独取值 |
| `\1` `\2` | 反向引用，重复第 n 个分组匹配到的内容 |
| `(?P<name>...)` | 给分组命名 |
| `(?P=name)` | 引用命名分组 |

```python
print(re.match("[1-9]?\d$|100", "78").group())     # 78
print(re.match("[1-9]?\d$|100", "100").group())    # 100

# 分组 + 或
print(re.match(r"\w{4,20}@(163|126|qq)\.com", "test@126.com").group())

# 反向引用：前后标签必须一致
print(re.match(r"<([a-zA-Z]*)>\w*</\1>", "<html>hh</html>").group())

# 命名分组
r = re.match(r'<(?P<tag>\w+)>(?P<msg>.+)</(?P=tag)>$', '<html>hello</html>')
print(r.group('tag'))    # html
print(r.group('msg'))    # hello
```

反向引用 `\1` 的价值：`<html>hello</h1>` 这种标签不匹配的串会被正确判定为**不合法**，而单纯写 `</\w+>` 会误判为通过。

### 5.3 八个案例

**① 匹配账号**

要求：只能是数字、字母、下划线；不能以数字开头；长度 6~16。

```python
s = 'xzq_2234w'
result = re.match(r'^[a-z_][a-z\d_]{5,15}$', s)
print(result)
# 首字符 1 位 + 后续 5~15 位 = 总长 6~16 位
```

**② 匹配密码**

要求：不含 `!@#¥%^&*`；以字母开头；长度 6~12。

```python
s = 'xzq_2234w'
result = re.match(r'[a-z][^!@#¥%^&*]{5,11}', s)
```

**③ 匹配 QQ 号**

要求：5~11 位纯数字，首位不能是 0。

```python
s = '10086111222'
result = re.match(r'[1-9]\d{4,10}$', s)     # 首位 1 位 + 后续 4~10 位
```

**④ 检索所有 .py 文件**

```python
s = '1.py 2.png ssx.csv qaq.txt xzq.py'
print(re.findall(r'\w+\.py\b', s))          # ['1.py', 'xzq.py']
```

`\b` 保证 `.py` 后面是边界，避免把 `x.pyc` 也算进来。

**中文文件名要补上中文范围** `[\u4e00-\u9fa5]`：

```python
s = '1.py 2.png ssx.csv qaq.txt xzq.py 测试.py'
print(re.findall(r'[\u4e00-\u9fa5\w]+\.py\b', s))   # ['1.py', 'xzq.py', '测试.py']
```

**⑤ 验证邮箱**

要求：只能是 163 / 126 / qq 邮箱；`@` 前 5~11 位。

```python
email = '738473800@qq.com'
result = re.match(r'\w{5,11}@(163|126|qq)\.(com|cn)$', email)
```

**⑥ 匹配座机号**

要求：`区号-号码`，区号 3 或 4 位，号码 8 位。

```python
phone = '010-12345678'
result = re.match(r'(\d{3}|\d{4})-(\d{8})$', phone)
print(result.group())     # 010-12345678
print(result.group(1))    # 010   区号
print(result.group(2))    # 12345678  号码
```

**⑦ 提取标签内容（标签不要）**

```python
s2 = '<html>hello</html>'
result = re.match(r'<([0-9A-z]+)>(.+)</\1>$', s2)
print(result.group(1))    # html   标签名
print(result.group(2))    # hello  标签内容
```

**⑧ 提取数字并求和**

要求：提取正负数（含整数和小数）并求和。`"-3.14good87nice19bye"` → -3.14 + 87 + 19 = 102.86。

```python
import re
from functools import reduce

s = '-3.14good87nice19bye'
nums = re.findall(r'-?\d+\.?\d*', s)          # ['-3.14', '87', '19']
result = reduce(lambda x, item: x + float(item), nums, 0)
print(result)                                  # 102.86
```

正则拆解：`-?` 可选负号、`\d+` 整数部分、`\.?` 可选小数点、`\d*` 可选小数部分。

**⑨ 匹配整数或小数**

要求：含正负数，正数前可有 `+`。

```python
s = '-3.14'
result = re.fullmatch(r'[+-]?(0|[1-9]\d*)(\.\d+)?', s)
```

`[+-]?` 符号可选、`(0|[1-9]\d*)` 整数部分（禁止前导 0 如 `007`）、`(\.\d+)?` 小数部分可选。

### 5.4 写正则的通用步骤

1. **先拆需求**：把"必须满足的条件"逐条列出来
2. **逐条翻译**：每个条件对应一段元字符
3. **选对函数**：整串校验用 `fullmatch`，局部查找用 `search`/`findall`
4. **加锚点**：校验格式时一定补 `^...$`，否则部分匹配也算成功
5. **测试边界**：空串、只差一位、超长、非法字符各试一遍

---

## 6. 一切皆对象与元类 ★★

### 6.1 类本身也是对象

在 Python 里，只要用了 `class` 关键字，解释器就会在内存中**创建一个对象**，名字就是类名。这个对象（类）自己拥有"创建实例"的能力，所以它是类；但它的本质仍然是一个对象。

```python
class Person(object):
    pass
```

**Python 中两种对象**：

- **类型（类）对象**：可以被实例化、被继承 → `Person`
- **非类型（实例）对象**：不能被实例化和继承 → `p = Person()`

`int` 是对象，`2` 也是对象，函数、类、变量都是对象。**能用到的都可以称为对象。**

**对象之间的两种关系**：

| 关系 | 描述 | 例子 |
|------|------|------|
| 父子关系（继承） | 被继承的是父类，继承的是子类 | `Animal` ↔ `Dog` |
| 类型实例关系 | 一个是另一个的具体实现 | `Person` ↔ `p = Person()` |

**两个关键属性**：

| 属性 | 含义 |
|------|------|
| `__class__` | 这个对象是**谁创建的**（它的类型） |
| `__bases__` | 这个类的**父类**是谁 |

```python
class Person(object):
    pass

print(Person.__class__)    # <class 'type'>   类是由 type 创建的
p = Person()
print(p.__class__)         # <class '__main__.Person'>
print(Person.__bases__)    # (<class 'object'>,)  父类是 object

print(int.__class__)       # <class 'type'>
print(int.__bases__)       # (<class 'object'>,)
```

**两条链的顶点**：

- **`type` 是"创建关系"的顶点**：所有对象都创建自 `type`
- **`object` 是"继承关系"的顶点**：所有类都继承自 `object`

### 6.2 type：所有类的元类

`str` 用来创建字符串，`int` 用来创建整数，**`type` 就是用来创建类的类**。

类本身不过是 `type` 类的一个实例。定义类的语句结束时，Python 真正执行的是 `type` 的 `__call__`：

```python
class Person(object):
    name = 1

# 等价于
Person = type('Person', (object,), {'name': 1})
```

内部进一步调用：

```python
type.__new__(typeclass, classname, superclasses, attributedict)
type.__init__(class_, classname, superclasses, attributedict)
```

**验证**：

```python
c1 = Person
print(c1.name)                  # 1

c2 = type('Person', (object,), {'name': 1})   # 用 type 动态造一个类
print(c2.name)                  # 1

p1, p2 = c1(), c2()
print(p1.__class__)             # <class '__main__.Person'>
print(p2.__class__)             # <class '__main__.Person'>
```

结论三条：

1. `type` 可以创建类
2. `type` 创建的对象拥有创建对象的能力（也就是类）
3. `type` 是所有类的元类（metaclass）

**`type(name, bases, dict)` 三个参数**：类名、父类元组、属性字典。这就是"动态创建类"的入口。

### 6.3 元类的定义

元类不是某个具体的类名，而是一个**概念**：创建类的类。它让我们能在类创建时**拦截并修改**类的结构。

**写法一：用函数做元类**

需求：把类中所有公有属性名改成大写，私有属性（`__` 开头）除外。

```python
def UpperMetaClass(class_name, class_parents, class_attrs):
    print(class_attrs)                  # 原始属性字典
    new_attrs = {}
    for name, value in class_attrs.items():
        if not name.startswith('__'):
            new_attrs[name.upper()] = value
        else:
            new_attrs[name] = value
    return type(class_name, class_parents, new_attrs)

class Person(object, metaclass=UpperMetaClass):
    name = 'zhangsan'
    __age = 33

print(Person.NAME)      # zhangsan，属性名已被改成大写
```

元类函数接收三个参数（正好对应 `type()` 的三项），**返回一个新的类对象**。

**写法二：用类做元类**

继承 `type`，重写 `__new__`：

```python
class UpperMetaClass(type):

    def __new__(cls, class_name, class_parents, class_attrs):
        new_attrs = dict(
            (name, value) if name.startswith('__') else (name.upper(), value)
            for name, value in class_attrs.items()
        )
        return super().__new__(cls, class_name, class_parents, new_attrs)

class Person(object, metaclass=UpperMetaClass):
    name = 'zhangsan'
    __age = 33
```

**为什么重写 `__new__` 而不是 `__init__`**：`__new__` 负责**创建**类对象，此时还能改属性字典；`__init__` 拿到的是已经创建好的类，改结构已经晚了。

### 6.4 元类的执行顺序

类创建时，元类的钩子依次执行：

1. 元类的 `__new__`（创建类对象，可改结构）
2. 元类的 `__init__`（初始化类对象）
3. 实例化该类时，元类的 `__call__`（拦截实例创建）

理解这三步是读懂单例模式的前提。

---

## 7. 单例模式 ★

**目标**：一个类在整个程序中**只产生一个实例**，所有地方拿到的都是同一个对象。适用于配置管理、连接池、日志器等场景。

### 7.1 方式一：重写 `__new__`

```python
class SingletonPerson(object):

    def __new__(cls, *args, **kwargs):
        if not hasattr(cls, '_instance'):        # 第一次创建
            cls._instance = super().__new__(cls)
        return cls._instance                     # 之后都返回同一个

p1 = SingletonPerson()
p2 = SingletonPerson()
print(p1 is p2)      # True
```

**`__new__` 与 `__init__` 的分工**：

- `__new__` 负责**创建**对象（决定返回哪个实例）
- `__init__` 负责**初始化**对象（每次实例化都会执行）

所以单例只保证"对象是同一个"，**`__init__` 仍会重复执行**，状态会被后一次覆盖。要避免这一点，需要在 `__init__` 里加"已初始化"判断：

```python
class Singleton:
    _instance = None

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self, name=None):
        if self._initialized:      # 已初始化过就跳过
            return
        self.name = name
        self._initialized = True
```

### 7.2 方式二：用元类控制

元类的 `__call__` 会在**实例化时**被触发，在这里做单例判断，对所有使用该元类的类都生效：

```python
class SingletonMetaClass(type):

    def __init__(self, *args, **kwargs):        # 类创建时执行一次
        print("执行元类中的 __init__")
        self._abc = None
        super().__init__(*args, **kwargs)

    def __call__(self, *args, **kwargs):        # 每次实例化时执行
        print("执行元类中的 __call__")
        if self._abc is None:
            self._abc = super().__call__(*args, **kwargs)
        return self._abc

class Person(object, metaclass=SingletonMetaClass):
    pass

p1 = Person()
p2 = Person()
print(p1 is p2)      # True
```

**注意 `self._abc` 的位置**：它挂在**类对象**上（不是实例），因为 `__call__` 里的 `self` 是"类"本身。用 `_abc` 而不是 `_instance`，是为了和方式一区分开。

### 7.3 两种方式对比

| 维度 | 重写 `__new__` | 元类 `__call__` |
|------|---------------|-----------------|
| 作用范围 | 只影响**当前类** | 影响**所有使用该元类的类** |
| 代码量 | 少，直观 | 多，需要理解元类 |
| 可复用性 | 低，每个单例类都要写一遍 | 高，写一次处处可用 |
| 理解成本 | 低 | 高 |
| 适用场景 | 单个类需要单例 | 一批类都需要单例 |

另外还有"模块级单例"这种更简单的做法：把对象直接放在模块顶层，Python 的模块只加载一次，天然就是单例。

---

## 8. 易错与薄弱点 ★★

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| `strftime` 与 `strptime` | f=format 输出，p=parse 解析 | 两个混用 | 名字差一个字母，方向完全相反 |
| `.days` 只取整天 | 需要精确秒数用 `.total_seconds()` | 以为 `.days` 是精确值 | 不足一天的部分被直接丢弃 |
| `timedelta` 往前减 | 用负值 `timedelta(hours=-2)` 或直接 `-` | `timedelta(hours=-2)` 写成 `+` 再取反对象 | 加减方向搞反，结果时间相反 |
| 时间戳当本地时间 | 用 `localtime` / `fromtimestamp` 转换 | 直接展示 `time.time()` | 时间戳是 UTC 秒数，不含时区信息 |
| 迭代器耗尽后 | 需要重复遍历就重新创建 | 对同一个迭代器 for 两次 | 迭代器有状态，只能用一遍 |
| `__next__` 忘记抛异常 | 结束时 `raise StopIteration` | 返回 `None` 或不返回 | 结束时返回 `None` 会让 for 循环无限继续 |
| 迭代器 vs 可迭代对象 | 只实现 `__iter__` 是可迭代对象 | 把 list 说成迭代器 | list 是 Iterable 但不是 Iterator |
| 首次 `send` 非 None | 先 `next()` 或 `send(None)` 启动 | 直接 `g.send(1)` | 还没有暂停的 yield 能接收值，抛 TypeError |
| 生成器表达式只能用一次 | 需要多次用就转成 list | 对生成器 for 两次 | 惰性求值，取完即空 |
| 闭包直接改外部变量 | 加 `nonlocal` 声明 | 直接 `num1 = 10` | 不加声明会新建局部变量，外部值不变 |
| 装饰器吞掉返回值 | `result = func(...)` 后 `return result` | 只写 `func()` | 没 return 时原函数变成返回 None |
| 装饰器不支持参数 | 用 `*args, **kwargs` | `def inner():` | 参数固定会导致带参函数报错 |
| 缺 `@wraps` | 加上保留 `__name__` 和文档 | 以为名字还是原函数 | 装饰后函数名被替换成 `inner` |
| 带参装饰器层级 | 三层：参数 → 函数 → inner | 只写两层 | `@dec(arg)` 要求装饰器前多一层接参数 |
| `match` 当校验用 | 整串校验用 `fullmatch` 或加 `^...$` | `re.match` 就算通过 | `match` 只要求开头匹配，后面多余内容照样成功 |
| `^` 含义混淆 | 括号外是开头，括号内是取反 | `[^0-9]` 当开头 | 位置不同语义完全不同 |
| 数量词贪婪 | 需要最少匹配加 `?` | `.*` 一次吃到结尾 | 默认贪婪，`.*?` 才是非贪婪 |
| `\1` 反向引用 | 括号与引用编号对应 | 多组时引用错编号 | 编号按左括号出现顺序从 1 开始 |
| 单例只重写 `__new__` | 还要处理 `__init__` 重复执行 | 以为单例状态只初始化一次 | `__init__` 每次实例化都执行，后者覆盖前者 |
| 元类改属性时机 | 重写 `__new__` 才能改结构 | 重写 `__init__` | `__init__` 拿到的是已创建好的类，改不动属性字典 |
| `__bases__` 与 `__class__` | `__class__` 看谁创建，`__bases__` 看父类 | 两个混用 | 一个是类型实例关系，一个是继承关系 |

---

## 9. 知识点辨析

### 9.1 可迭代对象 vs 迭代器

| 维度 | 可迭代对象 Iterable | 迭代器 Iterator |
|------|--------------------|-----------------|
| 必须实现 | `__iter__` | `__iter__` + `__next__` |
| 是否有状态 | 无（每次 `iter()` 可产生新迭代器） | 有（记住走到哪） |
| 能否用 `next()` | 不能 | 能 |
| 能否反复遍历 | 能 | 只能一次 |
| 典型例子 | list、tuple、str、dict、range | 生成器、`map`/`filter` 的返回值、`iter(list)` |

判定口诀：**能 `iter()` 的是可迭代对象，能 `next()` 的是迭代器**；迭代器一定可迭代，反之不成立。

### 9.2 生成器 vs 普通函数

| 维度 | 普通函数 | 生成器函数 |
|------|----------|-----------|
| 关键字 | `return` | `yield` |
| 调用结果 | 直接执行完毕并返回值 | 返回生成器对象，**不执行函数体** |
| 执行方式 | 一次跑完 | 分段执行，遇 `yield` 暂停 |
| 内存 | 一次产出全部结果 | 一次只产出一个值 |
| 重复调用 | 每次都从头执行 | 从上次暂停处继续 |

### 9.3 `return` vs `yield`

| 维度 | `return` | `yield` |
|------|----------|---------|
| 函数状态 | **终止**函数 | **暂停**函数，可恢复 |
| 产出次数 | 一次 | 多次 |
| 后续执行 | 不可能 | 可以继续 |
| 所在函数类型 | 普通函数 | 生成器函数 |

生成器里写 `return` 会**结束生成器**（`StopIteration`），所以一个生成器里 `yield` 可以有多个，`return` 只会出现在末尾或提前终止的分支。

### 9.4 闭包 vs 装饰器

| 维度 | 闭包 | 装饰器 |
|------|------|--------|
| 本质 | 函数嵌套 + 使用外部变量 + 返回内部函数 | **闭包的一种应用** |
| 目的 | 保存状态、延迟计算 | 在不改源码和调用方式的前提下增强函数 |
| 关系 | 更宽泛的概念 | 更具体的用法 |
| 形态 | 任意内部函数 | 接收函数、返回替代函数 |

一句话：**装饰器一定是闭包，闭包不一定是装饰器**。

### 9.5 `global` vs `nonlocal`

| 维度 | `global` | `nonlocal` |
|------|----------|-----------|
| 作用对象 | 模块级（全局）变量 | **外层函数**的局部变量 |
| 使用位置 | 函数内部 | 嵌套的内部函数 |
| 不存在时 | 会自动新建全局变量 | **必须已存在**，否则报错 |
| 典型场景 | 修改统计计数、登录状态 | 闭包里累加、修改外部状态 |

### 9.6 `__new__` vs `__init__`

| 维度 | `__new__` | `__init__` |
|------|-----------|-----------|
| 职责 | **创建**对象 | **初始化**对象 |
| 返回值 | 必须返回实例 | 只能返回 `None` |
| 执行顺序 | 先 | 后 |
| 调用次数 | 每次实例化都调用（可返回已有对象） | 每次都调用，且作用在 `__new__` 返回的对象上 |
| 典型用途 | 单例、不可变类型定制 | 设置属性 |

单例只重写 `__new__` 时，`__init__` 依然每次都跑，这是理解单例"状态被覆盖"的关键。

### 9.7 `match` vs `search` vs `fullmatch`

| 维度 | `match` | `search` | `fullmatch` |
|------|---------|----------|-------------|
| 起始位置 | 必须**从头** | 任意位置 | 必须**整串** |
| 结尾要求 | 不要求 | 不要求 | 必须到**末尾** |
| 匹配个数 | 1 个 | 1 个 | 1 个（整串） |
| 典型用途 | 已知格式从开头开始 | 找出是否包含某模式 | **格式校验** |
| 示例 | `match("ab", "abc")` 成功 | `search("bc", "abc")` 成功 | `fullmatch("ab", "abc")` 失败 |

**校验类需求一律用 `fullmatch`**，否则 `"13800138000123"` 这种超长串也可能被 `match` 判为合法。

### 9.8 `findall` vs `finditer`

| 维度 | `findall` | `finditer` |
|------|-----------|------------|
| 返回 | 列表（全部结果） | 迭代器 |
| 内存 | 一次性装下所有结果 | 惰性，逐个产出 |
| 有分组时 | 返回分组内容（可能变元组） | 返回匹配对象，可取 `group()` |
| 适用 | 结果数量可控 | 结果可能很多 |

### 9.9 单例的两种实现

| 维度 | 重写 `__new__` | 元类 `__call__` |
|------|---------------|-----------------|
| 拦截点 | 创建对象时 | 类被调用时 |
| 作用范围 | 单个类 | 所有使用该元类的类 |
| 是否需处理 `__init__` | **需要**（会重复执行） | 不需要（`__call__` 只返回缓存实例） |
| 代码可复用性 | 低 | 高 |
| 理解难度 | 低 | 高 |

---

## 10. 练习代码索引

对应工程：`D:\Projects\PythonProjects\PythonProject\tch03`

| 章节 | 练习文件 |
|------|----------|
| 1 时间处理 | `时间处理/01time库的操作.py`、`02date对象.py`、`03time对象的操作.py`、`04datetime对象的操作.py`、`05timedelta对象的操作.py`、`06课堂作业.py` |
| 2 迭代器与生成器 | `迭代器和生成器/01创建迭代器对象.py`、`02可迭代对象.py`、`03生成器1.py`、`04所有质数的生成器.py` |
| 3 闭包 | `闭包和装饰器/01定义闭包.py`、`02在闭包中修改外部函数的变量.py` |
| 4 装饰器 | `闭包和装饰器/03装饰器.py`、`04装饰器2.py`、`05装饰器3.py`、`06装饰器类的写法.py`、`07property装饰器.py` |
| 5 正则表达式 | `正则表达式/01match函数.py`、`02正则表达式.py`、`03正则表达式的案例.py` |
| 6 元类 | `面向对象的进阶/01类也是对象.py`、`02type元类的理解.py`、`03定义元类1.py`、`04定义元类2.py` |
| 7 单例模式 | `面向对象的进阶/05单例模式1.py`、`06单例模式2.py` |

**三个值得反复看的文件**：

- `迭代器和生成器/03生成器1.py`：`send` 双向通信的完整验证，注意首次必须用 `next()` 启动。
- `闭包和装饰器/05装饰器3.py`：带参数装饰器的三层结构，是装饰器最容易绕晕的地方。
- `面向对象的进阶/06单例模式2.py`：元类版单例，把 `__init__` / `__call__` 的执行时机打印出来，很适合单步调试观察。
