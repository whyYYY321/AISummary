# Python基础编程知识总结 - 2026-11-07

> 关联：[Python 高级编程知识总结](/python/advanced)

---

## 1. Python 入门与开发环境 ★

### 1.1 语言定位

编程语言是人和计算机交流的语言。Python 是一门**解释型、交互式、面向对象、也面向函数**的脚本语言：

- **解释型**：开发过程中没有独立编译环节，写完直接运行。
- **交互式**：可以在 `>>>` 提示符后逐行执行代码，边写边验证。
- **面向对象**：支持把数据与行为封装进类。
- **面向函数**：支持函数式写法，便于递归计算。
- **上手成本低**：语法接近自然语言，适合作为第一门语言。

### 1.2 解释器

解释器的作用是**运行代码**——把人类可读的源码翻译成机器能执行的指令，相当于两种语言之间的翻译官。

| 解释器 | 说明 |
|--------|------|
| CPython | 官方实现，基于 C 语言开发，目前使用最广（默认就是它） |
| IPython | 基于 CPython 的交互式增强版，用得相对少 |
| Jython | 运行在 Java 平台，把 Python 代码编译成 Java 字节码执行 |
| IronPython | 运行在 .NET 平台，编译成 .NET 字节码执行 |

版本上分 `Python 2.x` 与 `Python 3.x`，实际开发用 **3.8 及以上**（3.6 / 3.7 / 3.8 / 3.9 / 3.10 均可），下载地址 `https://www.python.org/downloads/windows/`。

### 1.3 两种执行方式

**交互式**：输入一行执行一行，适合试验语法。

```bash
cd Python安装目录
python                    # 进入交互式环境
>>> print("hello world")
>>> exit()                # 退出交互式
```

**文件式**：代码写进 `.py` 文件，可重复运行，是正式写法。

```bash
cd 程序所在目录
python 文件名.py
```

### 1.4 开发工具

可选 IDE 有 PyCharm、VS Code、Jupyter、IDEA 等。PyCharm 是专门的 Python IDE，内置工程管理、智能提示、语法高亮、代码跳转、调试、解释器管理等功能，分**专业版（收费）**与**社区版（免费）**。

---

## 2. 注释与变量 ★

### 2.1 注释

注释是给人看的说明文字，**不参与执行**。

| 形式 | 写法 | 说明 |
|------|------|------|
| 单行注释 | `# 内容` | 快捷键 `Ctrl + /` |
| 多行注释 | `''' 内容 '''` 或 `""" 内容 """` | 本质是三引号字符串，未被引用时不起作用 |

常用代码模板（新建文件自动填充）：

```python
# @Time : ${DATE} ${TIME}
# @Author : 老肖老师
# @Version : V1.0
# @IDE : ${PRODUCT_NAME}
# @Project : ${PROJECT_NAME}
```

### 2.2 变量的本质

程序处理的所有数据都在变量里。可以这样理解：内存像一栋酒店，每个房间对应一块内存地址，房号就是**变量名**，住进去的客人就是**变量值**。有了变量名，才能在庞大的内存里快速定位数据。

```python
格式: 变量名 = 值
使用: 变量名
```

```python
name = "张三"
age = 23
print(name, age)      # 张三 23
```

### 2.3 标识符规则

- 由数字、字母、下划线组成
- **不能以数字开头**
- 不能使用 Python 内置关键字（`if`、`for`、`class`、`def`、`None` 等）
- **严格区分大小写**（`Name` 与 `name` 是两个变量）

### 2.4 命名习惯

- 见名知义：`user_name` 好过 `a`
- 多个单词用下划线连接（蛇形命名）：`your_name`、`employee_list`
- 类名用大驼峰：`EmployeeManagerSystem`

### 2.5 数据类型与 type()

`type()` 用来检测数据类型（8个）：

```python
print(type(10))        # <class 'int'>
print(type(3.14))      # <class 'float'>
print(type("abc"))     # <class 'str'>
print(type(True))      # <class 'bool'>
print(type([1, 2]))    # <class 'list'>
print(type((1, 2)))    # <class 'tuple'>
print(type({'a': 1}))  # <class 'dict'>
print(type({1, 2}))    # <class 'set'>
```

---

## 3. 输入、类型转换与输出格式化 ★

### 3.1 input

```python
name = input("请输入姓名：")
```

- 程序执行到 `input` 会**暂停等待**，输入完成后才继续向下执行。
- 接收到的数据一般存进变量备用。
- **无论输入什么，`input` 返回的都是字符串**。Python 是强类型语言，`"18"` 不等于 `18`。

```python
age = input("请输入年龄：")
print(type(age))       # <class 'str'>
print(age + 1)         # 报错：TypeError，字符串不能和整数相加
```

### 3.2 类型转换

| 函数 | 作用 | 示例 |
|------|------|------|
| `int(x)` | 转整数 | `int("18")` → `18`；`int(3.9)` → `3`（截断，不四舍五入） |
| `float(x)` | 转浮点 | `float("3.14")` → `3.14` |
| `str(x)` | 转字符串 | `str(18)` → `"18"` |
| `list(x)` | 转列表 | `list("abc")` → `['a', 'b', 'c']` |
| `tuple(x)` | 转元组 | `tuple([1, 2])` → `(1, 2)` |
| `eval(x)` | 按 Python 表达式求值 | `eval("1 + 2")` → `3`；`eval("[1,2]")` → `[1, 2]` |

`eval` 能"还原"字面量结构，写文件读写时常用，但它会执行任意表达式，**不要用于不可信的外部输入**。

### 3.3 % 占位符格式化

```python
name = "张三"
age = 23
score = 95.5

print("我叫%s，今年%d岁，成绩%.2f分" % (name, age, score))
# 我叫张三，今年23岁，成绩95.50分
```

| 占位符 | 含义 | 技巧 |
|--------|------|------|
| `%s` | 字符串 | **也能输出数字**，最通用 |
| `%d` | 整数 | `%06d` 表示不足 6 位左侧补 0，超出则原样输出 |
| `%f` | 浮点 | `%.2f` 保留 2 位小数（会四舍五入） |

```python
print("%06d" % 42)     # 000042
print("%.2f" % 3.14159)  # 3.14
```

浮点数存在**精度问题**：计算机只能处理二进制，十进制小数转二进制再转回来会发生截断，所以 `0.1 + 0.2` 不等于 `0.3`。

### 3.4 f-string

更直观的写法，在字符串前加 `f`，用 `{}` 直接嵌表达式：

```python
print(f"我叫{name}，今年{age}岁")
print(f"明年我{age + 1}岁")
print(f"成绩保留两位：{score:.2f}")
```

### 3.5 转义字符与 print 的 end

| 转义符 | 作用 |
|--------|------|
| `\n` | 换行 |
| `\t` | 制表符，相当于一个 Tab（4 个空格） |
| `\\` | 输出一个反斜杠 |
| `\'` `\"` | 在同类引号内部输出引号 |

`print()` 默认带 `end="\n"`，所以每次打印自动换行；改成别的结束符就能连续输出：

```python
print("a", end="")
print("b", end="")
print("c")            # abc
```

---

## 4. 运算符 ★

分五类：算术、赋值、复合赋值、比较、逻辑。

### 4.1 算术运算符

| 运算符 | 含义 | 示例 |
|--------|------|------|
| `+` | 加 | `3 + 2 → 5` |
| `-` | 减 | `3 - 2 → 1` |
| `*` | 乘 | `3 * 2 → 6` |
| `/` | 除 | `7 / 2 → 3.5`（结果一定是 float） |
| `//` | 整除 | `7 // 2 → 3`（向下取整） |
| `%` | 取余 | `7 % 2 → 1` |
| `**` | 幂 | `2 ** 3 → 8` |

`**` 除幂运算外还能开方，配合 `pow()` 使用：

```python
print(2 ** 3)        # 8，2 的立方
print(16 ** 0.5)     # 4.0，16 的平方根
print(27 ** (1/3))   # 3.0，27 的立方根
print(pow(2, 3))     # 8
print(pow(6, 1/3))   # 1.817...，6 的立方根
```

### 4.2 赋值运算符

`=` 把右侧的值绑定给左侧变量。**先计算右侧，再赋值**。

```python
a = 10
b = c = 20          # 连续赋值
a, b = 1, 2         # 同时赋值
a, b = b, a         # 交换两个变量，无需中间变量
```

### 4.3 复合赋值运算符

| 写法 | 等价于 |
|------|--------|
| `a += b` | `a = a + b` |
| `a -= b` | `a = a - b` |
| `a *= b` | `a = a * b` |
| `a /= b` | `a = a / b` |
| `a //= b` | `a = a // b` |
| `a %= b` | `a = a % b` |
| `a **= b` | `a = a ** b` |

### 4.4 比较运算符

| 运算符 | 含义 |
|--------|------|
| `==` | 相等 |
| `!=` | 不等 |
| `>` `<` `>=` `<=` | 大小比较 |

比较的结果一定是 `bool`。**`==` 比较值，`is` 比较是否为同一对象**（内存地址相同）。

### 4.5 逻辑运算符

| 运算符 | 含义 | 说明 |
|--------|------|------|
| `and` | 与 | 两边都为真才为真；左边为假时**短路**，右边不执行 |
| `or` | 或 | 有一边为真即为真；左边为真时短路 |
| `not` | 非 | 取反 |

```python
age = 20
print(age > 18 and age < 60)   # True
print(not age > 18)            # False
```

### 4.6 综合案例：BMI 指数

```python
h = float(input('请输入身高(单位:米)\t'))
w = float(input('请输入体重(单位:千克)\t'))
# input 返回的都是字符串，必须先转成 float 才能参与计算
bmi = w / h ** 2
print(f'你的身高是:{h}米，', end='')
print(f'你的体重是:{w}千克，', end='')
print('我的BMI体质指数是: %.2f' % bmi)
```

---

## 5. 流程控制 ★★

分两类：**条件语句**（按条件选择性执行）和**循环语句**（重复执行）。

### 5.1 if / elif / else

```python
if 条件1:
    条件1成立执行的代码
elif 条件2:          # 可以有 0 个或多个
    条件2成立执行的代码
else:               # 可以有 0 个或 1 个，且必须放最后
    以上都不成立执行的代码
```

- `if` 必须有，`elif` 可以没有，`else` 最多一个
- **缩进决定代码块归属**，同一代码块必须缩进一致（4 个空格）
- 条件判断自上而下，命中一个分支后其余分支不再判断

### 5.2 if 嵌套

```python
if 条件1:
    条件1成立执行的代码
    if 条件2:
        条件2成立执行的代码
```

内层 `if` 必须处在**外层条件成立后的缩进内部**。

### 5.3 三目（三元）运算

用一个表达式完成简单的二选一赋值：

```python
值1 if 条件 else 值2
```

```python
a, b = 10, 20
max_num = a if a > b else b    # 20
```

### 5.4 while 循环

```python
while 条件:
    条件成立重复执行的代码
```

适合**次数不确定**、靠条件退出的场景（如菜单循环、猜数游戏）。

### 5.5 for 循环与 range

```python
for 临时变量 in 序列:
    重复执行的代码
```

`range([开始点,] 结束点 [, 间隔])` 生成整数序列，**口诀：包头不包尾**。

```python
for i in range(5):        # 0 1 2 3 4
    print(i)

for i in range(1, 6):     # 1 2 3 4 5
    print(i)

for i in range(0, 10, 2): # 0 2 4 6 8
    print(i)

for i in range(5, 0, -1): # 5 4 3 2 1，倒序
    print(i)
```

### 5.6 break 与 continue

| 关键字 | 作用 |
|--------|------|
| `break` | 结束**当前整个循环**，跳出循环体，执行循环后面的代码 |
| `continue` | **跳过本次**循环剩下的语句，直接进入下一次条件判断，循环不结束 |

二者**只能用于循环中**，且**只对最内层循环有效**；嵌套循环要逐层 `break`。

```python
for i in range(1, 6):
    if i == 3:
        continue          # 跳过 3，继续 4、5
    print(i)              # 1 2 4 5
```

### 5.7 循环中的 else

`else` 下的代码在**循环正常结束**（没被 `break` 打断）时执行：

```python
for i in range(3):
    print(i)
else:
    print("循环正常结束")   # 会执行

for i in range(3):
    if i == 1:
        break
else:
    print("循环正常结束")   # 不会执行
```

这个特性常用于「查找不到」的分支：循环里找到就 `break`，`else` 负责提示没找到。

### 5.8 案例：猜数游戏

系统随机生成 1~10 的整数，最多猜 3 次，输入 `yes/y` 继续、`no/n` 退出。

```python
import random

print("-" * 50)
print("欢迎来到 老肖 的《猜数游戏》")
print("规则一：系统每次会自动生成一个1~10之间的随机数")
print("规则二：每次游戏最多只能猜三次")
print("规则三：进入游戏或者继续玩，输入：yes或者y")
print("规则四：离开游戏，输入：no或者n")
print("-" * 50)

while True:
    answer = random.randint(1, 10)
    for chance in range(1, 4):
        guess = int(input(f"第{chance}次，请输入你猜的数字："))
        if guess == answer:
            print("恭喜你，猜对了！")
            break
        elif guess > answer:
            print("猜大了")
        else:
            print("猜小了")
    else:
        print(f"三次机会用完，正确答案是{answer}")

    again = input("继续玩请输入 yes/y，退出输入 no/n：").strip().lower()
    if again in ("no", "n"):
        break
```

---

## 6. 序列：字符串、列表、元组 ★★

### 6.1 序列的共性

字符串、列表、元组都是**序列**：元素有先后顺序、每个元素都有编号（下标）。

**下标（索引）**：从 0 开始往后数，也可以从 -1 开始倒数。

```python
name = "abcdefg"
print(name[0])    # a
print(name[-1])   # g
```

**切片**：`序列[开始:结束:步长]`，**包头不包尾**。

```python
name = "abcdefg"

print(name[2:5:1])   # cde
print(name[2:5])     # cde（步长默认 1 可省略）
print(name[:5])      # abcde（开始省略表示从头）
print(name[1:])      # bcdefg（结束省略表示到尾）
print(name[:])       # abcdefg（全都省略表示整体）
print(name[::2])     # aceg
print(name[:-1])     # abcdef，-1 表示倒数第一个
print(name[-4:-1])   # def
print(name[::-1])    # gfedcba，步长为负表示倒序
```

**通用运算符**：

| 操作 | 说明 |
|------|------|
| `+` | 拼接两个同类型序列 |
| `+=` | 与原序列拼接并重新绑定 |
| `*` | 重复生成元素，如 `"ab" * 3 → "ababab"` |
| `*=` | 重复后重新绑定 |
| `< <= > >= == !=` | 依次比较元素，一旦不同立即返回结果 |
| `数据 in 序列` | 成员判断，返回 bool |
| `数据 not in 序列` | 反向成员判断 |

**通用内置函数**：`len(x)` 长度、`max(x)` 最大值、`min(x)` 最小值、`sum(x)` 求和（元素必须是数值）。

### 6.2 字符串

**定义**：用单引号、双引号、三引号都可以；三引号可跨行。字符串由一个个字符组成。

```python
var1 = 'Hello World!'
var2 = "Python \t Runoob"
var3 = '''第一行
第二行'''
```

字符串是**不可变**的：所有"修改"方法都返回新字符串，原串不变。

**常用方法**：

| 方法 | 作用 | 示例 |
|------|------|------|
| `find(sub)` | 查找子串位置，找不到返回 `-1` | `"abc".find("b") → 1` |
| `index(sub)` | 同 `find`，找不到**报错** | `"abc".index("z")` → ValueError |
| `count(sub)` | 子串出现次数 | `"aab".count("a") → 2` |
| `replace(old, new)` | 替换，返回新串 | `"aab".replace("a", "c") → "ccb"` |
| `split(sep)` | 按分隔符切分为列表 | `"a,b".split(",") → ['a','b']` |
| `join(iter)` | 用当前串连接序列 | `"-".join(['a','b']) → "a-b"` |
| `strip()` | 去掉两端空白 | `"  a  ".strip() → "a"` |
| `upper()` / `lower()` | 全大写 / 全小写 | `"Ab".lower() → "ab"` |
| `startswith(s)` / `endswith(s)` | 前缀 / 后缀判断 | 返回 bool |
| `isdigit()` | 是否全为数字 | `"123".isdigit() → True` |

```python
s = "  Hello Python  "
print(s.strip())                     # Hello Python
print(s.strip().replace(" ", "-"))   # Hello-Python
print("a,b,c".split(","))            # ['a', 'b', 'c']
```

### 6.3 列表

**定义**：由一系列变量组成的**可变**序列容器，可一次存多个数据，且数据类型可以不同。

```python
lst = [数据1, 数据2, 数据3]
```

**常用操作**：

| 操作 | 说明 |
|------|------|
| 下标 / 切片 | 查找、修改（`lst[0] = 100`）、截取 |
| `index(x)` | 返回指定数据第一次出现的下标 |
| `count(x)` | 统计出现次数 |
| `len(lst)` | 元素个数（内置函数） |
| `append(x)` | 末尾追加**一个**元素 |
| `extend(seq)` | 末尾追加一个序列，**逐个拆开**加入 |
| `insert(i, x)` | 在指定下标处插入 |
| `pop(i)` | 删除指定下标（默认最后一个）并**返回**该值 |
| `del lst[i]` | `del` 是语句不是函数，按下标删除 |
| `remove(x)` | 删除**第一个**匹配项 |
| `reverse()` | 原地逆序 |
| `sort()` | 原地排序；`sort(key=..., reverse=True)` 可自定义 |
| `for` 遍历 | 逐个取出元素 |

```python
lst = [1, 2]
lst.append([3, 4])     # [1, 2, [3, 4]]   整个列表当一个元素
lst2 = [1, 2]
lst2.extend([3, 4])    # [1, 2, 3, 4]     拆开逐个加
```

**append 与 extend 的区别是最常考的点**：前者加"一个东西"，后者把序列"展开"再逐个加。

### 6.4 元组

**定义**：由一系列变量组成的**不可变**序列容器。一旦创建，不能增、删、改元素。

```python
t1 = ()
t2 = (20,)          # 只有一个元素时，逗号不能省，否则是整数 20
t3 = (1, 2, 3)
t4 = 100, 200, 300  # 小括号可以省略，靠逗号识别
```

**支持的操作**：下标与切片（只读）、`index()`、`count()`、`len()`、`for` 遍历。

元组不可变的好处：可以作为字典的键、更省内存、多返回值天然用它。

### 6.5 三者对比

| 维度 | 字符串 str | 列表 list | 元组 tuple |
|------|-----------|-----------|------------|
| 定界符 | 引号 | `[]` | `()` |
| 可变性 | 不可变 | 可变 | 不可变 |
| 元素类型 | 只能是字符 | 任意类型 | 任意类型 |
| 典型用途 | 文本处理 | 需要增删改的集合 | 固定结构的数据、多返回值 |

---

## 7. 容器：字典与集合 ★★

### 7.1 容器的分类

凡是**能包含其他对象**的对象都叫容器，它是一种数据结构。Python 常用容器分三类：

| 类别  | 代表        | 特点                    |
| --- | --------- | --------------------- |
| 序列  | 列表、元组、字符串 | 每个元素有下标，**有序**        |
| 映射  | 字典        | 每个元素有名称（键），**无序**，键唯一 |
| 集合  | set       | 只存键不存值，**无序**、**不重复** |

### 7.2 字典

**定义**：用大括号，元素是**键值对**，键与值之间用冒号，项与项之间用逗号。**键必须唯一且不可变**。

```python
dict1 = {'name': '老肖', 'age': 40}
dict2 = {}                                   # 空字典
dict3 = dict([('name', 'zs'), ('age', 44)])  # 由列表套元组构造
dict4 = dict(name='zs', age=44)              # 关键字构造
```

**增 / 改 / 删**：

```python
d = {'name': 'zs'}
d['age'] = 20        # 键不存在 → 新增
d['age'] = 21        # 键已存在 → 修改
del d['age']         # 删除该项
```

**查**：

| 方式 | 说明 |
|------|------|
| `len(d)` | 项数 |
| `d[k]` | 取键 k 的值；**键不存在会报 KeyError** |
| `d.get(k[, 默认值])` | 取键 k 的值；键不存在返回 `None` 或指定默认值，**不报错** |
| `k in d` | 判断键是否存在（判断的是**键**，不是值） |

**常用方法**：

| 方法 | 作用 |
|------|------|
| `keys()` | 返回所有键 |
| `values()` | 返回所有值 |
| `items()` | 返回所有键值对，配合 `for k, v in d.items()` 遍历 |
| `pop(k)` | 删除指定键并**返回值** |
| `clear()` | 清空字典 |
| `fromkeys(seq, value)` | 用序列元素做键，批量生成新字典（值都是同一个） |

```python
d = {'name': 'zs', 'age': 20}
for k, v in d.items():
    print(k, v)

print(d.get('gender', '未知'))   # 未知，不报错
print(d['gender'])              # KeyError
```

### 7.3 集合 set

**定义**：由一系列**不重复的不可变类型**变量组成的**可变散列**容器。相当于"只有键没有值的字典"。

```python
s1 = {1, 2, 3}
s2 = set([1, 2, 2, 3])   # {1, 2, 3}，自动去重
s3 = set()               # 空集合只能用 set()
```

**注意**：`{}` 创建的是**空字典**，不是空集合。想建空集合必须 `set()`。

**特点**：

1. 元素不能重复，自动去重
2. 无序，**不支持下标和切片**
3. 只能放不可变类型（list 不能放进 set）

**常用操作**：`add(x)` 添加、`remove(x)` 删除（不存在报错）、`discard(x)` 删除（不存在不报错）、`in` 判断成员（效率远高于列表）。

```python
a = {1, 2, 3}
b = {2, 3, 4}
print(a & b)   # {2, 3} 交集
print(a | b)   # {1, 2, 3, 4} 并集
print(a - b)   # {1} 差集
```

### 7.4 可变与不可变

| 类型 | 可变性 | 存储机制 |
|------|--------|----------|
| `int` `float` `str` `bool` `tuple` | 不可变 | **按需分配**，内存中值无法更改，改值其实是新建对象 |
| `list` `dict` `set` | 可变 | 具有扩容能力，**预留空间**存储 |

```python
a = 10
b = a
a = 20
print(b)          # 10，a 改值时新建了对象，b 仍指向原来的 10

lst1 = [1, 2]
lst2 = lst1
lst1.append(3)
print(lst2)       # [1, 2, 3]，两者指向同一块内存
```

```python
a = [1, 2]
print(id(a))
a += [3]
print(id(a))      # id 不变，原地修改

t = (1, 2)
print(id(t))
t += (3,)
print(id(t))      # id 变了，元组不可变只能新建
```

---

## 8. 函数 ★★

### 8.1 定义与调用

函数是**组织好的、可重复使用的、实现特定功能的代码段**，能提高代码复用率和模块化程度。

```python
def 函数名(参数):
    代码1
    代码2
    ...

函数名(参数)      # 调用
```

**两条铁律**：

1. 参数可有可无，看需求
2. **必须先定义后使用**（定义要写在调用的上面）

### 8.2 四种参数

**① 位置参数（必要传参）**

按定义时的顺序依次传值，**个数与顺序必须一致**。

```python
def add(a, b):
    return a + b

add(1, 2)      # 3
add(1)         # 报错：缺少参数
```

**② 关键字参数**

调用时用 `键=值` 指定，**不受顺序限制**，可读性更好。

```python
def show(name, age):
    print(name, age)

show(age=20, name="zs")     # 关键字传参，顺序随意
```

**规则**：位置参数必须写在关键字参数前面。

```python
show("zs", age=20)     # 对
show(name="zs", 20)    # 报错：位置参数不能跟在关键字参数后
```

**③ 默认参数**

定义时给参数一个默认值，调用时可省略。**有默认值的参数必须放在无默认值的参数后面**。

```python
def show(name, age=18):
    print(name, age)

show("zs")         # zs 18
show("zs", 20)     # zs 20
```

**④ 不定长参数（可变参数）**

不确定会传多少个参数时使用：

```python
def sum_all(*args):          # 普通不定长，打包成元组
    return sum(args)

def show_info(**kwargs):     # 关键字不定长，打包成字典
    print(kwargs)

sum_all(1, 2, 3)                    # 6
show_info(name="zs", age=20)        # {'name': 'zs', 'age': 20}
```

### 8.3 返回值

`return` 用于返回结果并**立即结束函数**；不写 `return` 或只写 `return` 时返回 `None`。

```python
def f1():
    pass

def f2():
    return

def f3():
    return 1, 2        # 返回多个值，默认打包成元组 (1, 2)

print(f1())            # None
print(f2())            # None
print(f3())            # (1, 2)
```

`return` 后面也可以直接跟列表、字典，用来返回多个值并保留结构。

### 8.4 局部变量与全局变量

| 类型 | 定义位置 | 作用范围 | 生命周期 |
|------|----------|----------|----------|
| 局部变量 | 函数内部 | 仅该函数内 | 函数调用时创建，调用结束销毁 |
| 全局变量 | 函数外部 | 整个 `.py` 文件 | 模块加载到程序结束 |

不同函数可以有同名局部变量，互不影响。

**关键规则**：如果函数内部出现与全局变量同名的赋值，Python 会认为你在**定义一个新的局部变量**，而不是修改全局变量。要修改全局变量必须声明 `global`。

```python
num = 10

def change():
    num = 20        # 这里新建了局部变量，全局的 num 没变

def change2():
    global num      # 声明使用全局变量
    num = 20        # 真正修改全局变量

change()
print(num)          # 10
change2()
print(num)          # 20
```

### 8.5 默认参数的可变对象陷阱

```python
def test(a, lst1=[1, 2]):
    if a not in lst1:
        lst1.append(a)
    return lst1

print(test(3))    # [1, 2, 3]
print(test(4))    # [1, 2, 3, 4]  ← 不是 [1, 2, 4]
```

**原因**：默认参数的值在**函数定义时**就创建好并只创建一次，之后每次调用都复用同一个列表对象。正确做法是用 `None` 占位：

```python
def test(a, lst1=None):
    if lst1 is None:
        lst1 = []
    lst1.append(a)
    return lst1
```

---

## 9. 递归与高阶函数 ★★

### 9.1 递归函数

**定义**：在函数内部调用自己，并且**必须有退出条件（出口）**。

```python
def factorial(n):
    if n == 1:          # 出口
        return 1
    return n * factorial(n - 1)

print(factorial(5))     # 120
```

**典型应用**：

- 遍历一个文件夹下的所有文件（含子目录）
- 算法课里的快速排序、归并排序、树的遍历

**注意**：递归必须有出口，否则会无限调用直到 `RecursionError`；递归层数过深也有效率与栈溢出问题。

### 9.2 匿名函数 lambda

当一个函数**只有一句代码且只有返回值**时，可以用 lambda 简化：

```python
lambda 参数列表: 表达式
```

```python
fn1 = lambda a, b: a + b
print(fn1(1, 2))              # 3

fn2 = lambda a, b: a if a > b else b
print(fn2(1000, 500))         # 1000

print(lambda a: a)            # 直接打印输出的是内存地址，不是结果
```

**特点**：

- 参数可有可无，函数参数的规则完全适用
- 能接收任意数量参数，但**只能返回一个表达式的值**
- 表达式的结果就是返回值，不需要也不能写 `return`

**配合 sort 按指定字段排序**（最常见的用法）：

```python
students = [
    {'name': 'TOM', 'age': 20},
    {'name': 'ROSE', 'age': 19},
    {'name': 'Jack', 'age': 22}
]

students.sort(key=lambda x: x['name'])                  # 按姓名升序
students.sort(key=lambda x: x['name'], reverse=True)    # 按姓名降序
students.sort(key=lambda x: x['age'])                   # 按年龄升序
```

### 9.3 高阶函数

**定义**：把函数作为参数传入，或者返回值是另一个函数，这样的函数叫高阶函数。它是函数式编程的体现——用少量高度抽象的代码完成通用逻辑。

**① 参数是函数**

```python
# 需求：任意两个数字，先按指定规则处理，再求和

# 写法一：写死规则
def add_num(a, b):
    return abs(a) + abs(b)

# 写法二：把规则作为参数传进来
def sum_num(a, b, f):
    return f(a) + f(b)

print(sum_num(-1, 2, abs))     # 3，把内置函数 abs 当参数传进去
```

**② 返回值是函数**

```python
def sum_fun_b(*args):
    def sum_a():
        total = 0
        for n in args:
            total += n
        return total
    return sum_a          # 返回的是函数对象，不是调用结果

f = sum_fun_b(1, 2, 3)
print(f())                # 6
```

这种"返回内部函数"的写法正是**闭包**的雏形，高级篇会展开。

### 9.4 内置高阶函数

**map**：对序列每个元素应用函数，返回**迭代器**（要用 `list()` 转成列表才能看结果）。

```python
list1 = [1, 2, 3, 4, 5]

result = map(lambda x: x ** 2, list1)
print(result)          # <map object at 0x...>
print(list(result))    # [1, 4, 9, 16, 25]
```

**reduce**：把序列"归约"成一个值，需要从 `functools` 导入。

```python
from functools import reduce

list_a = [1, 2, 3, 4, 5]
print(reduce(lambda x, y: x + y, list_a))    # 15
```

执行过程：先取前两个元素运算，结果再与第三个元素运算，依次累加直到结束。可传第三个参数作为初始值（`reduce(f, seq, 初始值)`）。

**filter**：按函数返回值是 `True` 还是 `False` 决定元素保留与否。

```python
nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
result = filter(lambda n: n % 2 == 0, nums)
print(list(result))    # [2, 4, 6, 8, 10]
```

**sorted**：返回**新列表**，不改变原序列（对比 `list.sort()` 是原地排序）。

```python
print(sorted([36, 5, -12, 9, -21]))              # [-21, -12, 5, 9, 36]
print(sorted([36, 5, -12, 9, -21], key=abs))     # [5, 9, -12, -21, 36]
print(sorted(['bob', 'about', 'Zoo', 'Credit'], key=str.lower))
# ['about', 'bob', 'Credit', 'Zoo']
```

字符串默认按 **ASCII** 比较，大写字母 `Z`(90) 小于小写 `a`(97)，所以 `Zoo` 会排在 `bob` 前面；要忽略大小写就先用 `str.lower` 统一转小写再比。

**四者对比**：

| 函数 | 输入 | 输出 | 是否需要导入 |
|------|------|------|-------------|
| `map` | 函数 + 序列 | 迭代器（等长） | 否 |
| `filter` | 函数 + 序列 | 迭代器（长度 ≤ 原序列） | 否 |
| `reduce` | 函数 + 序列 | **单个值** | 是，`functools` |
| `sorted` | 序列 | 新列表（排序后） | 否 |

---

## 10. 文件与目录操作 ★★

### 10.1 IO 流

流（Stream）让程序用统一的方式访问不同的输入/输出源。把输入/输出源比作"水桶"，流就是"管道"，数据像水一样从源头（source）流向接收端（sink）。

**文件流**：源或目标是文件的流。

### 10.2 文件的基本操作

```python
# 1. 打开
f = open("test.txt", "r", encoding="utf-8")

# 2. 读
f.read()          # 读取全部内容；也可 read(1024) 读指定字节数
f.readline()      # 读一行
f.readlines()     # 读所有行，返回列表

# 3. 写
f.write("hello")

# 4. 指针操作
f.seek(0)         # 把指针移到文件开头
f.tell()          # 返回当前指针位置

# 5. 关闭
f.close()
```

`seek(偏移量, 起始位置)` 的起始位置：`0` 文件开头、`1` 当前位置、`2` 文件末尾。

`seek` 的典型用途是**覆盖写入**：先 `seek(0)` 回到开头再写，新内容会覆盖原位置，后面的旧内容仍保留。

### 10.3 访问模式

| 模式 | 含义 | 文件不存在时 | 是否清空原内容 |
|------|------|-------------|---------------|
| `r` | 只读 | 报错 | — |
| `w` | 只写 | 创建 | **是，清空** |
| `a` | 追加 | 创建 | 否，写在末尾 |
| `r+` | 读写 | 报错 | 否 |
| `w+` | 读写 | 创建 | 是 |
| `a+` | 读写 | 创建 | 否 |
| `rb` `wb` | 二进制读写 | — | 用于图片、视频等非文本文件 |

**`w` 会清空原文件**是最容易踩的坑：想保留原内容必须用 `a`。

**编码**：处理中文要注意 `encoding`。Windows 默认编码是 `gbk`，跨平台读写建议统一显式写 `encoding="utf-8"`，否则可能出现乱码或 `UnicodeDecodeError`。

### 10.4 with 语句

打开文件、数据库连接、socket 这类系统资源，用完**必须关闭**，否则极端情况下会出现 `Too many open files`（系统同时打开的文件数有限）。

`with` 会在代码块结束时**自动关闭资源**，即使中途抛异常也能保证关闭：

```python
with open("test.txt", "w", encoding="utf-8") as f:
    f.write("hello python")
```

推荐一律用 `with`，比手写 `try ... finally: f.close()` 更安全简洁。

### 10.5 os 模块

文件和目录操作要借助标准库 `os`：

```python
import os

os.name                     # 系统名，"nt" Windows，"posix" Linux/Mac
os.sep                      # 路径分隔符，Windows 是 \，Linux 是 /
os.getcwd()                 # 当前工作目录
os.getenv(key)              # 读取环境变量
os.listdir(path)            # 列出目录下所有文件和子目录名
os.chdir(path)              # 切换目录
os.mkdir(path)              # 创建单层目录
os.makedirs(path)           # 创建多层目录
os.rmdir(path)              # 删除单层空目录
os.removedirs(path)         # 递归删除空目录
os.remove(file)             # 删除文件
os.rename(old, new)         # 重命名文件或目录
os.path.abspath(path)       # 相对路径 → 绝对路径
os.path.split(path)         # 拆成 (目录, 文件名) 元组
os.path.isfile(path)        # 是否文件
os.path.isdir(path)         # 是否目录
os.path.exists(path)        # 是否存在
os.path.splitext(path)      # 拆出扩展名，如 ('a', '.txt')
os.path.join(path, *paths)  # 拼路径（跨平台安全）
os.path.basename(path)      # 取文件名
os.path.dirname(path)       # 取所在目录
os.path.getsize(path)       # 文件大小（字节）
```

**注意**：`mkdir` 只能建一层（父目录必须已存在），`makedirs` 会自动创建中间目录；`rmdir` 只能删空目录，非空会报错。

**拼路径一律用 `os.path.join`**，不要手写 `"a" + "/" + "b"`，否则换到 Windows 就出错。

### 10.6 案例：递归拷贝所有 .py 文件

需求：把某个目录（可能含子目录）下所有 `.py` 文件拷贝到另一个目录，并保持原有的子目录结构。

```python
import os

def copy_py(src, dst):
    if not os.path.exists(dst):
        os.makedirs(dst)

    for name in os.listdir(src):
        src_path = os.path.join(src, name)
        dst_path = os.path.join(dst, name)

        if os.path.isdir(src_path):
            copy_py(src_path, dst_path)        # 目录递归，目标路径同步下沉
        elif name.endswith(".py"):
            with open(src_path, "rb") as fr, open(dst_path, "wb") as fw:
                while True:
                    chunk = fr.read(10240)     # 每次 10KB，避免大文件占满内存
                    if not chunk:
                        break
                    fw.write(chunk)
            print("已拷贝：", dst_path)

copy_py(r"D:\Projects\PythonProjects\PythonProject\tch01", r"D:\temp\py_copy")
```

要点：**递归时目标路径必须跟着下沉**，否则所有子目录的文件会平铺到同一个文件夹里；读大文件要**分块读写**，不要一次性 `read()` 全部。

---

## 11. 面向对象基础 ★★★

### 11.1 类与对象

面向对象是一种抽象化的编程思想，核心是"一切皆对象"。

- **类**：对一系列具有相同**特征**（属性）和**行为**（方法）的事物的统称，是模板。
- **对象**：基于类创建出来的、真实存在的实例。

```python
class 类名():
    属性1
    属性2

    def 函数1(self):
        ...
```

```python
class Person():
    pass

p = Person()      # 创建对象，这个过程叫实例化
```

**命名规范**：类名用**大驼峰**（`EmployeeManagerSystem`），变量和函数用蛇形（`employee_list`）。

### 11.2 self 是什么

`self` 指**当前对象本身**。调用 `p.show()` 时，Python 自动把 `p` 传给 `self`，不用手动传。

```python
class Person:
    def __init__(self, name):
        self.name = name          # 给当前对象绑定属性

    def show(self):
        print(self.name)          # 访问当前对象的属性

p = Person("张三")
p.show()                          # 张三
```

**访问方式**：

| 位置 | 写法 |
|------|------|
| 类外部 | `对象名.属性` / `对象名.方法()` |
| 类内部 | `self.属性` / `self.方法()` |

### 11.3 魔术方法

形如 `__xx__()` 的函数叫魔法方法（魔术方法），具有特殊功能，会在特定时机**自动调用**。

**`__init__`**：初始化方法，创建对象时自动调用，不用手动调；`self` 由解释器自动传入。

```python
class Person:
    def __init__(self, name, age):
        self.name = name
        self.age = age

p = Person("张三", 23)      # 自动执行 __init__
```

**`__str__`**：`print(对象)` 时返回的内容。不定义时打印的是内存地址（如 `<__main__.Person object at 0x...>`）。

```python
class Person:
    def __init__(self, name):
        self.name = name

    def __str__(self):
        return f"我是{self.name}"

print(Person("张三"))       # 我是张三
```

**`__del__`**：对象被销毁时自动调用，用于释放资源。

```python
class Person:
    def __del__(self):
        print("对象被销毁了")

p = Person()
del p                       # 触发 __del__
```

### 11.4 类属性与实例属性

| 类型 | 归属 | 内存 | 访问 |
|------|------|------|------|
| 类属性 | 整个类共有 | **只占一份**，所有实例共享 | `类名.属性` |
| 实例属性 | 每个对象独有 | 每个对象各占一份 | `对象名.属性` |

```python
class Person:
    type_name = "人类"        # 类属性

    def __init__(self, name):
        self.name = name      # 实例属性

print(Person.type_name)       # 人类
p = Person("张三")
print(p.type_name)            # 人类，实例可以读到类属性
```

**规则**：类属性应通过**类名**修改。通过实例修改类属性，实际是给该实例**新建了一个同名实例属性**，类属性本身没变。

```python
p.type_name = "外星人"        # 只是给 p 新增了实例属性
print(p.type_name)            # 外星人
print(Person.type_name)       # 人类，类属性没变
```

什么时候用类属性：某项数据**所有对象始终一致**时（如"人类"这个类别名），用类属性更省内存。

### 11.5 类方法与静态方法

**类方法** `@classmethod`：第一个参数必须是**当前类**，习惯命名为 `cls`。既能通过类调用，也能通过实例调用。

```python
class Person:
    type_name = "人类"

    @classmethod
    def get_type(cls):
        return cls.type_name      # 通过 cls 访问类属性

print(Person.get_type())          # 人类
```

**静态方法** `@staticmethod`：既不需要 `self` 也不需要 `cls`，本质是"放在类里的普通函数"。

```python
class Person:
    @staticmethod
    def show_hello():
        print("欢迎")

Person.show_hello()
```

适用场景：方法里**既不用实例属性也不用类属性**时用静态方法，省掉不必要的参数传递，减少内存与性能开销。

**三种方法对比**：

| 类型 | 装饰器 | 第一个参数 | 能访问实例属性 | 能访问类属性 |
|------|--------|-----------|---------------|-------------|
| 实例方法 | 无 | `self` | 能 | 能（通过 `self.__class__`） |
| 类方法 | `@classmethod` | `cls` | 不能 | 能 |
| 静态方法 | `@staticmethod` | 无 | 不能 | 不能（要写全类名） |

---

## 12. 继承、重写与多态 ★★★

### 12.1 继承

继承描述多个类之间的所属关系：**子类默认继承父类的所有属性和方法**，实现代码复用。

**Python 中所有类默认继承 `object`**，`object` 是顶级基类。

```python
class Fruit:
    color = "绿色"

    def harvest(self, color):
        print(f"水果是：{color}的！")
        print("水果已经收获...")
        print(f"水果原来是{Fruit.color}的!")

class Apple(Fruit):
    color = "红色"

    def __init__(self):
        print("我是苹果")

class Orange(Fruit):
    color = "橙色"

    def __init__(self):
        print("我是橘子")

apple = Apple()
apple.harvest(apple.color)      # 子类直接复用父类方法

orange = Orange()
orange.harvest(orange.color)
```

**注意**：子类定义了自己的 `__init__` 后，父类的 `__init__` **不会自动执行**，需要显式调用 `super().__init__()`。

### 12.2 方法重写与 super

**重写**：父类的方法不完全适用于子类时，在子类中重新定义**同名方法**（名字必须一模一样）。

```python
class Person:
    def __init__(self, firstname, lastname):
        self.name = firstname
        self.family = lastname

    def myfunc(self):
        print("Hello my name is " + self.name)

class Student(Person):
    def __init__(self, fname, year, lname):
        super().__init__(fname, lname)     # 调用父类初始化
        self.graduationyear = year         # 子类自己的属性

    def welcome(self):
        print("Welcome", self.name, self.family, "to the class of", self.graduationyear)

x = Student("Elon", 2019, "Musk")
x.welcome()
```

**扩展父类方法的三个步骤**：

1. 在子类中重写父类的方法
2. 在需要的位置用 `super().父类方法()` 调用父类原有逻辑
3. 在其余位置写子类特有的代码

```python
class Animal:
    def speak(self):
        print("动物在叫")

class Dog(Animal):
    def speak(self):
        super().speak()          # 先执行父类的行为
        print("汪汪汪")           # 再补充子类的行为
```

**`super()` 的意义**：不用写死父类名字，多继承时能按 MRO 正确找到下一个类，重构更安全。

### 12.3 多继承与 MRO

Python 支持一个子类继承多个父类，**继承的先后顺序有讲究**。

```python
class A:
    def show(self):
        print("A")

class B:
    def show(self):
        print("B")

class C(A, B):
    pass

C().show()      # A
```

**查找规则**：调用方法时按继承顺序从左到右找，**第一个找到的就用**。如果第一个类里有同名方法但参数不匹配，**也不会去第二个父类找**，而是直接报错。

**MRO（方法解析顺序）**：Python 用 C3 算法把复杂继承结构里所有类映射成一个线性顺序，保证每个类只被构造一次，解决多继承的调用顺序问题。

```python
print(C.__mro__)      # (<class 'C'>, <class 'A'>, <class 'B'>, <class 'object'>)
print(C.mro())        # 同样可以看到顺序列表
```

### 12.4 私有属性与私有方法

在属性名或方法名前加**两个下划线** `__`，即可设为私有：**类外部不能访问，也不继承给子类**。

```python
class Person:
    def __init__(self):
        self.__age = 0          # 私有属性

    def get_age(self):          # 提供读取入口
        return self.__age

    def set_age(self, value):   # 提供修改入口
        if value < 0:
            print("年龄不能为负")
            return
        self.__age = value

p = Person()
print(p.__age)                  # 报错：AttributeError
print(p.get_age())              # 0
```

**底层原理**：Python 并没有真正的私有，而是把 `__age` 在编译时**改名**成了 `_Person__age`。所以 `p._Person__age` 其实仍能访问，但不该这么用。

**访问入口**：一般用 `get_xx()` 读取、`set_xx()` 修改，在 `set` 里做校验，这既能保护数据又保留可控的修改通道。

### 12.5 面向对象三大特性

| 特性 | 含义 | 落点 |
|------|------|------|
| **封装** | 把属性和方法写进类里，并用私有权限保护内部数据 | `__` 前缀、`get/set` 方法 |
| **继承** | 子类复用父类的属性和方法，并可重写 | `class 子(父)`、`super()` |
| **多态** | 传入不同对象，产生不同结果 | 同一方法名，不同类各自实现 |

```python
class Dog:
    def speak(self):
        print("汪汪")

class Cat:
    def speak(self):
        print("喵喵")

def make_speak(animal):
    animal.speak()       # 不关心具体类型，只看有没有 speak

make_speak(Dog())        # 汪汪
make_speak(Cat())        # 喵喵
```

多态的前提是**接口一致、实现不同**：调用方只依赖方法名，不依赖具体类型，新增类时不用改调用代码。

---

## 13. 模块与包 ★★

### 13.1 模块的概念

模块（Module）就是一个 `.py` 文件，能定义函数、类和变量，也能包含可执行代码。模块名就是文件名，所以**必须符合标识符命名规则**。

**五种导入方式**：

```python
import 模块名                       # 导入整个模块，用 模块名.函数() 调用
from 模块名 import 函数名            # 只导入某个函数，直接用 函数名()
from 模块名 import *                # 导入模块下所有内容（不推荐，易重名）
import 模块名 as 别名                # 起别名，简化长模块名
from 模块名 import 函数名 as 别名     # 给函数起别名
```

```python
import math
print(math.sqrt(16))

from math import sqrt
print(sqrt(16))

import numpy as np
```

### 13.2 自定义模块与 `__main__`

每个 `.py` 文件本身就是一个模块，可以被别的文件导入。

```python
# my_module1.py
def test1(a, b):
    print(a + b)

test1(10, 10)        # 直接在模块里写测试代码
```

问题：别的文件 `import my_module1` 时，这段测试代码也会被执行。

解决：把测试代码放进 `if __name__ == '__main__':` 里。

```python
# my_module1.py
def test1(a, b):
    print(a + b)

if __name__ == '__main__':
    test1(10, 10)    # 只有直接运行本文件时才执行，被导入时不执行
```

**原理**：`__name__` 是模块的内置变量。直接运行该文件时 `__name__` 等于 `'__main__'`；被别的文件导入时，`__name__` 等于模块名。

### 13.3 模块搜索路径

导入模块时，解释器的查找顺序：

1. **当前目录**
2. `PYTHONPATH` 环境变量里的每个目录
3. Python 安装目录及标准库目录

`sys.path` 可以看到完整搜索列表，必要时可以往里 `append` 自定义路径。

### 13.4 `__all__` 限制导出

模块里定义 `__all__` 列表后，`from 模块 import *` **只能导入列表里的名字**：

```python
# my_module2.py
__all__ = ['testA']

def testA():
    print('testA')

def testB():
    print('testB')
```

```python
from my_module2 import *
testA()      # 正常
testB()      # 报错 NameError
```

**重要**：`__all__` **只对 `from ... import *` 生效**。用 `import my_module2` 再 `my_module2.testB()` 仍然可以访问。

### 13.5 包

包是把多个相关模块组织起来的目录，体现结构化管理思想。**新建包时会自动生成 `__init__.py`**，它控制包的导入行为。

```
pkg1/
├── __init__.py
└── my_module.py
```

```python
import 包名.模块名
from 包名.模块名 import 目标
```

```python
from pkg1.my_module import test1
```

在 `__init__.py` 里写 `__all__ = ['模块1', '模块2']` 可以控制 `from 包名 import *` 允许导入的模块（同样只对这个写法生效）。

### 13.6 安装第三方库

```bash
pip install 库名                  # 安装最新版
pip install 库名==1.0.4           # 安装指定版本
pip list                          # 查看已安装的库
pip list -o                       # 查看哪些库有新版本
pip uninstall 库名                # 卸载
```

**换国内镜像源加速**（`-i` 指定源，默认官方源在国外所以很慢）：

```bash
pip install opencv-python -i https://pypi.tuna.tsinghua.edu.cn/simple/
```

| 镜像源 | 地址 |
|--------|------|
| 清华大学 | `https://pypi.tuna.tsinghua.edu.cn/simple/` |
| 中国科学技术大学 | `https://pypi.mirrors.ustc.edu.cn/simple/` |
| 豆瓣 | `https://pypi.douban.com/simple/` |
| 阿里云 | `http://mirrors.aliyun.com/pypi/simple/` |

---

## 14. 异常与 Debug ★★

### 14.1 什么是异常

执行时检测到的错误叫**异常**。大多数异常不会被程序自动处理，而是抛出 Traceback 终止程序：

```python
>>> 10 * (1/0)
ZeroDivisionError: division by zero

>>> 4 + spam*3
NameError: name 'spam' is not defined

>>> '2' + 2
TypeError: can only concatenate str (not "int") to str
```

| 异常类型 | 触发场景 |
|----------|----------|
| `ZeroDivisionError` | 除数为 0 |
| `NameError` | 使用未定义的变量 |
| `TypeError` | 类型不匹配（如字符串加整数） |
| `ValueError` | 类型对但值不合法（如 `int("abc")`） |
| `IndexError` | 下标越界 |
| `KeyError` | 字典键不存在 |
| `AttributeError` | 访问不存在的属性 |
| `FileNotFoundError` | 文件不存在 |
| `ImportError` | 导入失败 |

### 14.2 try / except

```python
try:
    可能发生错误的代码
except 异常类型1:
    捕获到该异常时执行的代码
except 异常类型2:
    捕获到该异常时执行的代码
```

**try 的工作原理**：

1. 先执行 `try` 子句
2. 没触发异常 → 跳过所有 `except`，`try` 语句正常结束
3. 触发异常 → **跳过 try 中剩下的代码**，若异常类型与某个 `except` 匹配，执行该分支，然后跳到整个 `try/except` 之后继续
4. 类型不匹配 → 异常向外层传递；没人处理就是未处理异常，程序终止

**类型必须对得上**才能捕获，所以常有多个 `except` 分别处理：

```python
try:
    f = open('myfile.txt')
    s = f.readline()
    i = int(s.strip())
except OSError as err:
    print("OS error:", err)
except ValueError:
    print("无法转换为整数")
except Exception as err:               # 兜底，放最后
    print(f"未预料到的错误：{err}")
```

`Exception` 是所有常规异常的基类，放最后可以兜底；`as err` 把异常对象取出来用。

### 14.3 强制抛出 raise

`raise` 主动触发异常；也可以用它把捕获到的异常重新抛出。

```python
try:
    raise NameError('HiThere')
except NameError:
    print('捕获到了 NameError')
```

### 14.4 else 与 finally

| 子句 | 执行时机 |
|------|----------|
| `else` | `try` 里**没有异常**时执行 |
| `finally` | **无论有没有异常都执行**，常用于清理（关闭文件、释放连接） |

```python
try:
    f = open('test.txt', 'r')
except Exception as result:
    f = open('test.txt', 'w')
else:
    print('没有异常')
finally:
    f.close()          # 一定会关闭
```

完整顺序：`try` → 有异常走 `except`，无异常走 `else` → 最后必走 `finally`。

### 14.5 自定义异常

自定义异常必须**直接或间接继承 `Exception`**，命名习惯以 `Error` 结尾。

```python
class TooShortInputError(Exception):
    def __init__(self, length, min_len):
        self.length = length
        self.min_len = min_len

    def __str__(self):
        return f'你输入的长度是{self.length}, 不能少于{self.min_len}个字符'

def main():
    try:
        con = input('请输入密码：')
        if len(con) < 3:
            raise TooShortInputError(len(con), 3)
    except Exception as result:
        print(result)          # 触发 __str__
    else:
        print('密码已经输入完成')
```

自定义异常一般只提供属性，保持简单，让处理程序能提取错误信息即可。

### 14.6 PyCharm 断点调试

**打/取消断点**：在行号左侧点一下，该行变红；再点一次取消。**必须用 Debug 方式运行才生效**。断点打在有报错嫌疑、或即将抛异常的代码**前面**，可以打多个。

**调试快捷键**：

| 操作 | 快捷键 | 说明 |
|------|--------|------|
| 显示执行点 | `F10` | 显示当前所有断点位置 |
| Step Over | `F8` | 单步执行，**不进入**子函数内部，把子函数当整体一步过 |
| Step Into | `F7` | 单步执行，**进入**子函数内部 |
| Step Into My Code | `Alt + Shift + F7` | 执行下一行但跳过第三方库 |
| Force Step Into | `Alt + Shift + F7` | 强制进入，包括库代码和构造对象 |
| Step Out | `Shift + F8` | 跳出当前子函数，返回上一层 |
| Run to Cursor | `Alt + F9` | 直接运行到光标处 / 下一个断点 |

断点命中后该行变蓝，表示**已到达但尚未执行**该行代码；此时可以查看所有变量的当前值。

---

## 15. 综合项目：企业员工管理系统 ★

### 15.1 需求

用面向对象思想实现员工管理系统：

1. 员工数据存在文件里
2. 员工字段：姓名、年龄、性别、手机号、是否离职
3. 功能：添加、删除、修改、查询、显示全部、保存、退出

### 15.2 对象分析

| 类 | 职责 |
|----|------|
| `Employee` | 特征：姓名、年龄、性别、手机号、是否离职；行为：输出整体信息、转成字典 |
| `EmployeeManagerSystem` | 加载数据、显示欢迎界面、增删改查、保存、退出、程序入口 |

### 15.3 实体类

```python
class Employee(object):
    """员工类"""

    # is_leave=0 表示在职，1 表示离职
    def __init__(self, name, gender, age, mobile_number, is_leave=0):
        self.name = name
        self.age = age
        self.gender = gender
        self.mobile_number = mobile_number
        self.is_leave = False if is_leave == 0 else True

    def __str__(self):
        msg = '离职' if self.is_leave else '在职'
        return f'{self.name}\t{self.age}\t{self.gender}\t{self.mobile_number}\t{msg}'
```

对象转字典的两种写法（保存到文件时要用）：

```python
e = Employee('张三', '女', 23, '123456')
print(e.__dict__)    # {'name': '张三', 'age': 23, ...}
print(vars(e))       # 同上，效果一致
```

### 15.4 管理类骨架

```python
from employee import Employee
import os

class EmployeeManagerSystem(object):

    def __init__(self):
        self.employee_data_file = 'employee.data'          # 数据文件
        self.employee_data_file_backup = 'employee.data.backup'  # 上次保存前的备份
        self.employee_list = []                            # 内存中的员工列表
        self.save_flag = True                              # 数据是否已保存

    def main(self):
        self.load_employee()
        while True:
            self.show_hello()
            menu_number = int(input('请输入你需要的功能编号:'))

            if menu_number == 7:
                self.go_out()
                break
            elif menu_number == 1:
                self.add_employee()
            elif menu_number == 2:
                self.del_employee()
            elif menu_number == 3:
                self.update_employee()
            elif menu_number == 4:
                self.search_employee()
            elif menu_number == 5:
                self.show_all_employee()
            elif menu_number == 6:
                self.save_employee()

    @staticmethod
    def show_hello():
        print('欢迎进入企业员工管理系统')
        print('-' * 60)
        print('1:添加员工  2:删除员工  3:修改员工  4:查找员工')
        print('5:展示所有  6:保存数据  7:退出系统')
        print('-' * 60)
```

### 15.5 关键实现细节

**① 保存：先备份，再重写**

```python
def save_employee(self):
    # 1. 已有备份就先删掉（只保留一份备份）
    if os.path.exists(self.employee_data_file_backup):
        os.remove(self.employee_data_file_backup)
    # 2. 把当前数据文件改名成备份
    os.rename(self.employee_data_file, self.employee_data_file_backup)
    # 3. 重新创建数据文件并写入
    with open(self.employee_data_file, 'w', encoding='gbk') as f:
        new_list = []
        for emp in self.employee_list:
            new_list.append(emp.__dict__)     # 对象 → 字典
        f.write(str(new_list))                # 列表转字符串写盘
    self.save_flag = True                     # 标记已保存
```

**② 加载：文件不存在时自动创建**

```python
def load_employee(self):
    try:
        f = open(self.employee_data_file, 'r', encoding='gbk')
    except Exception:
        # 第一次运行，文件还不存在，创建空文件
        f = open(self.employee_data_file, 'w', encoding='gbk')
    else:
        data = f.read()
        if data:
            lst = eval(data)          # 字符串还原成列表
            for d in lst:
                self.employee_list.append(
                    Employee(d['name'], d['gender'], d['age'],
                             d['mobile_number'], d['is_leave']))
    finally:
        if f:
            f.close()
```

**③ 脏标记 save_flag**

增、删、改之后把 `save_flag` 置为 `False`；保存后置回 `True`。退出时检查，没保存就自动保存一次，防止数据丢失。

```python
def go_out(self):
    if not self.save_flag:
        self.save_employee()
    print('谢谢！程序退出！')
```

**④ 用 for...else 处理"查不到"**

```python
def search_employee(self):
    search_name = input('请输入要查询的员工姓名:')
    for emp in self.employee_list:
        if emp.name == search_name:
            print(emp)
            break
    else:
        print(f'没有找到名字叫{search_name}的员工')
```

循环里找到就 `break`，`else` 只在**没有 break**（即没找到）时执行，比额外设一个 flag 变量更简洁。

### 15.6 这个项目暴露的三个坑

1. **`emp.gender = new_name if new_sex else emp.gender`**：讲义代码在修改性别时误用了 `new_name`，导致改了姓名会连带把性别也改成新姓名。正确应为 `new_sex`。这类"复制粘贴改名漏改"的 bug 极难靠肉眼发现，拆分小函数或加单元测试能挡住。
2. **`eval()` 读文件**：能用但危险，文件内容只要被篡改成任意表达式就会执行。生产环境应换 `json` + `json.load`。
3. **`gbk` 编码**：Windows 默认能跑，但换到 Linux 或跨机器传文件就乱码，统一 `utf-8` 更稳。

---

## 16. 易错与薄弱点 ★★

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| `input` 返回类型 | 需要数值时先 `int()` / `float()` 转换 | 直接 `age + 1` | `input` 永远返回 `str`，类型不匹配会 `TypeError` |
| `= ` 与 `==` | 赋值用 `=`，判断用 `==` | `if a = 1:` | `=` 是赋值语句，不能出现在条件表达式里 |
| `append` vs `extend` | 加单个元素用 `append`，展开序列用 `extend` | `lst.append([3,4])` 期望得到 `[1,2,3,4]` | `append` 把整个列表当一个元素 |
| 循环中删除元素 | 用列表推导重建，或**从后往前**删 | `for x in lst: lst.remove(x)` | 边遍历边删会导致下标错位、漏删 |
| 默认参数是可变对象 | 用 `None` 占位后在函数内创建 | `def f(a, lst=[])` | 默认值只在定义时创建一次，被所有调用共享 |
| 函数内改全局变量 | 先 `global num` 声明 | 直接 `num = 20` | 不加 `global` 会新建同名局部变量，全局值不变 |
| 通过实例改类属性 | 用 `类名.属性 = 值` | `obj.属性 = 值` 后以为类属性变了 | 通过实例赋值是新建实例属性，遮蔽了类属性 |
| `w` 模式打开文件 | 要保留原内容用 `a` | 用 `w` 追加写 | `w` 会**先清空**文件再写 |
| `seek` 覆盖写 | 明确 `seek(0)` 后再写 | 以为会全部替换 | 覆盖写只替换等长内容，后面旧内容仍在 |
| 私有属性访问 | 用 `get_xx` / `set_xx` | `obj.__age` | 双下划线被改名为 `_类名__age`，外部访问报 `AttributeError` |
| `__all__` 作用范围 | 理解它只管 `from ... import *` | 以为 `import 模块` 也被限制 | `__all__` 只影响星号导入 |
| 多继承同名方法 | 明确继承顺序，必要时用 `super()` | 以为参数不匹配会自动找下一个父类 | 第一个父类找到同名方法就用，参数不匹配直接报错 |
| 元组单元素 | `(20,)` 逗号不能省 | `(20)` 当成整数 20 | 小括号在单元素时不表示元组，靠逗号识别 |
| 空集合创建 | `set()` | `s = {}` | `{}` 创建的是空字典 |
| 除零与整除 | 判断除数是否为 0；注意 `//` 向下取整 | `-7 // 2` 认为是 `-3` | `//` 是向下取整，结果是 `-4` |
| 浮点精度 | 比较用 `round` 或 `math.isclose` | `0.1 + 0.2 == 0.3` | 二进制无法精确表示多数十进制小数 |
| `return` 与 `print` 混用 | 要拿到值用 `return` | 函数里 `print` 完再 `x = f()` | `print` 只是输出，不产生返回值（得到 `None`） |
| 调试不生效 | 用 **Debug** 方式运行 | 普通 Run 后疑惑断点没停 | 断点只在 Debug 模式下生效 |

---

## 17. 知识点辨析

### 17.1 `is` vs `==`

| 维度 | `is` | `==` |
|------|------|------|
| 比较内容 | **内存地址**（是否同一对象） | **值**是否相等 |
| 可重载 | 不可 | 可通过 `__eq__` 自定义 |
| 典型用途 | 与 `None` / `True` / `False` 比较 | 业务数据的相等判断 |
| 示例 | `a is None` | `a == 0` |

小整数（-5~256）和短字符串有**驻留机制**，值相同往往就是同一对象，容易让人误以为 `is` 能比值——这是经典陷阱。

### 17.2 浅拷贝 vs 深拷贝

| 维度 | 浅拷贝 `copy.copy()` / `lst[:]` | 深拷贝 `copy.deepcopy()` |
|------|--------------------------------|--------------------------|
| 复制层级 | 只复制最外层容器 | 递归复制所有嵌套对象 |
| 内层可变对象 | **仍共享同一引用** | 完全独立 |
| 适用场景 | 一维列表、元素都是不可变类型 | 嵌套列表/字典 |

```python
import copy

a = [[1, 2], [3, 4]]
b = copy.copy(a)
b[0].append(99)
print(a)      # [[1, 2, 99], [3, 4]]，内层被改
```

### 17.3 列表 vs 元组 vs 集合 vs 字典

| 维度 | list | tuple | set | dict |
|------|------|-------|-----|------|
| 定界符 | `[]` | `()` | `{}` / `set()` | `{}` |
| 有序 | 有序 | 有序 | **无序** | 有序（3.7+ 插入序） |
| 可变 | 可变 | 不可变 | 可变 | 可变 |
| 重复元素 | 允许 | 允许 | **不允许** | 键不允许重复 |
| 下标访问 | 支持 | 支持 | **不支持** | 按键访问 |
| 查找效率 | O(n) | O(n) | **O(1)** | **O(1)** |

去重优先用 `set`，按名取值优先用 `dict`，需要顺序和重复用 `list`，固定结构用 `tuple`。

### 17.4 `sort()` vs `sorted()`

| 维度 | `list.sort()` | `sorted(iterable)` |
|------|---------------|--------------------|
| 作用对象 | 只能用于列表 | 任意可迭代对象 |
| 返回值 | `None`（**原地修改**） | 新的排好序的列表 |
| 原数据 | 被改变 | 不变 |

`x = lst.sort()` 是最常见的错误——`x` 会是 `None`。

### 17.5 `break` vs `continue` vs `return`

| 关键字 | 作用范围 | 效果 |
|--------|----------|------|
| `break` | 当前循环 | 结束整个循环，执行循环后面的代码 |
| `continue` | 当前循环 | 跳过本次剩余语句，进入下一次判断 |
| `return` | 当前函数 | 结束函数并返回值，循环一并终止 |

只有 `return` 能一次跳出多层嵌套循环（把循环包进函数里）。

### 17.6 实例方法 vs 类方法 vs 静态方法

| 维度 | 实例方法 | 类方法 | 静态方法 |
|------|----------|--------|----------|
| 装饰器 | 无 | `@classmethod` | `@staticmethod` |
| 第一个参数 | `self`（实例） | `cls`（类） | 无 |
| 访问实例属性 | 可 | 不可 | 不可 |
| 访问类属性 | 可 | 可 | 需写全类名 |
| 典型用途 | 操作对象自身状态 | 工厂方法、操作类级配置 | 与类相关的工具函数 |

### 17.7 局部变量 vs 全局变量

| 维度 | 局部变量 | 全局变量 |
|------|----------|----------|
| 定义位置 | 函数内部 | 函数外部、模块级 |
| 作用范围 | 仅当前函数 | 整个文件 |
| 生命周期 | 函数调用期间 | 程序运行期间 |
| 修改方式 | 直接赋值 | 函数内需 `global` 声明 |
| 同名冲突 | 各函数互不影响 | 函数内同名赋值会新建局部变量，遮蔽全局 |

---

## 18. 练习代码索引

对应工程：`D:\Projects\PythonProjects\PythonProject\tch01`

| 章节 | 练习文件 |
|------|----------|
| 1 入门 | `01第一个python程序.py`、`02注释.py`、`03pycharm的快捷键.py` |
| 2 注释与变量 | `04变量.py` |
| 3 输入输出 | `05Python的输入.py`、`06输出格式化.py` |
| 4 运算符 | `07算术运算符.py`、`08复合赋值运算符.py`、`09条件运算符.py`、`10计算BMI.py` |
| 5 流程控制 | `11if语句的写法.py`、`12while循环语句.py`、`13for循环语句.py`、`14猜数游戏.py` |
| 6 序列 | `15字符串.py`、`16列表.py`、`17元祖.py`、`18序列的通用操作.py` |
| 7 容器 | `19字典.py`、`20Set集合.py`、`21可变和不可变类型.py` |
| 8 函数 | `22自定义函数.py`、`23函数中的参数.py`、`24函数的返回值.py`、`25局部变量和全局变量.py`、`26函数的易错题.py` |
| 9 递归与高阶 | `27递归函数.py`、`28lambda表达式.py`、`29高阶函数.py`、`30Python的内置高阶函数.py` |
| 10 文件与目录 | `31文件流操作.py`、`32文件夹相关操作.py`、`33文件操作综合案例.py` |
| 11 面向对象基础 | `34定义一个类.py`、`35类属性和对象属性.py`、`36类函数和静态函数.py` |
| 12 继承与多态 | `37单继承.py`、`38函数的重写.py`、`39多继承.py`、`40私有属性和函数.py`、`41多态.py` |
| 13 模块与包 | `42导入模块.py`、`43调用模块.py`、`44模块的限制.py`、`45包中模块的导入.py`、`my_module.py`、`my_module2.py`、`pkg1/` |
| 14 异常与 Debug | `46异常处理.py`、`47自定义异常.py` |
| 15 综合项目 | `企业员工管理系统/employee.py`、`企业员工管理系统/employee_system.py` |

**两个值得回头看的文件**：

- `26函数的易错题.py`：默认参数用可变对象的经典陷阱，能解释为什么第二次调用结果"不对"。
- `46异常处理.py`：`open()` 抛异常后 `f` 从未赋值，但 `finally` 里仍执行 `if f:`，会再抛 `UnboundLocalError`。正确做法是先 `f = None`，或直接用 `with`。
