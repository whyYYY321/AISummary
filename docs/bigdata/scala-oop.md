# Scala 面向对象知识总结 - 2026-09-18

> 关联：[大数据模块首页](/bigdata/) · [大数据阶段一面试真题](/bigdata/interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [Scala 基础语法](/bigdata/scala-basic) | 前置：数据类型、方法、函数。本篇的「成员方法」就是那里的 `def`；而「函数」是 `val` 定义的 `FunctionN` 对象，两者不是一回事 |
| [Scala 高阶函数](/bigdata/scala-higher-order) | 同级（同日）：面向对象讲"把数据和行为封装进类"，高阶函数讲"把函数当数据传"；两者在 **匿名类 vs 匿名函数** 上交汇（§8.6） |
| [大数据阶段一面试真题](/bigdata/interview) | 同级：阶段一 Scala 面试题出处 |

> 来源：Scala-面向对象.md（桌面大纲）§1 ~ §6
> 主题：类和对象（属性/方法/访问权限/构造器/单例对象/伴生对象）、样例类、继承与重写、抽象类、匿名类、特质
> 验证说明：本篇所有可运行代码、以及"哪些属性组合能重写"的完整规则矩阵，均用本机 **Scala 2.12.17 实际编译运行**过；表中的报错文字直接摘自编译器输出。大纲中与实测不符之处已在正文标注。

---

## 1. 类和对象

### 1.1 面向对象的四个基本特征

| 特征 | 含义 | 在 Scala 里的落点 |
|------|------|------------------|
| **对象唯一性** | 每个对象都有独立的身份（引用） | `new 类名` 产生新对象；`object` 则是**全局唯一**的单例 |
| **抽象性（封装性）** | 隐藏内部细节，只暴露必要的接口 | `private` / `private[this]` / `protected` 访问权限控制 |
| **继承性** | 子类复用并扩展父类 | `extends` 单继承 + `trait` 多混入 |
| **多态性（多形性）** | 同一调用在不同对象上有不同表现 | 父类引用指向子类对象、**方法重写**（override） |

### 1.2 成员属性

```scala
// 定义成员属性
val name = "zhangsan"          // 常量：只有 getter
val age = 18
var gender: String = "男"      // 变量：有 getter + setter

// 使用 _ 初始化成员变量时，变量必须声明数据类型
var address: String = _        // null（不是空串！见 §7 易错点）
var phone: Long = _            // 0
```

**`val` 和 `var` 编译后生成的东西不一样**（`javap` 实测）：

```scala
class P1(val a: Int, var b: Int, c: Int)
```

| 主构造器参数写法 | 编译后生成的成员/方法 | 是否算"成员属性" |
|----------------|-------------------|----------------|
| `val a: Int` | `private final int a` + `public int a()` | ✅ 只有 getter，不可修改 |
| `var b: Int` | `private int b` + `public int b()` + `public void b_$eq(int)` | ✅ getter + setter |
| `c: Int`（无 `val`/`var`） | **什么都不生成**，只是构造器的参数 | ❌ 不是成员 |

> `b_$eq(int)` 就是 Scala 里**setter 的方法名**。所以 `p.b = 2` 本质是调用 `p.b_$eq(2)`。

### 1.3 成员方法

```scala
def eat(): Unit = {
  println("吃饭")
}
```

> 成员方法隶属于类/对象，是"行为"；`val` 定义的函数是独立的 `FunctionN` 对象。二者的完整区别见 [Scala 基础语法](/bigdata/scala-basic) §7.3。

### 1.4 访问权限

四种权限，从紧到松：

| 修饰符 | 可见范围 | 说明 |
|--------|---------|------|
| `private[this]` | **只有当前对象自己** | 连**伴生对象**都访问不了（实测报错 `value s is not a member of C`） |
| `private` | 当前类 + **伴生对象** | 同类不同实例之间也能互访 |
| `protected` | 当前类 + 子类（Scala 中**不包含同包其他类**） | 与 Java 不同：Java 的 protected 还放开同包 |
| 默认（不写） | 公开 | 相当于 Java 的 `public` |
| `private[包名]` | 指定包内可见 | 包级封装，Scala 独有的写法 |

```scala
class User {
  // 私有成员属性
  private var name: String = _

  // 设置私有成员属性的公开方法
  def setName(name: String): Unit = this.name = name

  // 获取私有成员属性的公开方法
  def getName(): String = this.name
}
```

> 这就是**封装**的标准写法：属性私有 + 公开的存取方法。Scala 更推荐直接写 `var name: String = _` 让编译器生成 `name` / `name_$eq`，只在需要校验逻辑时才手写存取方法。

### 1.5 构造器

**主构造器**：写在类名后面的参数列表，**类体中所有不在方法里的语句都是构造代码块**，new 的时候依次执行。

```scala
class 类名(val|var 参数名: 类型 = 默认值, val|var 参数名: 类型 = 默认值, ...) {
    // 语句块（构造代码块）
    // 成员方法
}
```

**辅助构造器**：用 `def this(...)` 定义，**第一行必须调用主构造器或其他辅助构造器**（最终一定要落到主构造器上）。

```scala
def this(参数名: 类型, 参数名: 类型, ...) {
    this(...)        // 第一行：调用主构造器或其他辅助构造器
    // 辅助构造器代码
}
```

```scala
class Student(val name: String, var age: Int) {
  println("主构造器执行")            // 构造代码块

  def this(name: String) {           // 辅助构造器
    this(name, 18)                   // 必须第一行调用主构造器
    println("辅助构造器执行")
  }
}
new Student("张三", 20)              // 主构造器执行
new Student("李四")                  // 主构造器执行 → 辅助构造器执行
```

> 主构造器参数带 `val` / `var` 才是属性；不带修饰符的参数只能在构造代码块和成员方法里用，不会成为成员（§1.2 表）。

### 1.6 单例对象与伴生对象

**单例对象**：`object` 定义，全局只有一个实例；**没有构造器**，所以**不能被 `new`**（实测 `new O` 报 `not found: type O`）。

```scala
object 单例对象名 { }
```

单例对象除了没有构造器外，可以拥有类的所有特性——**Scala 用它来模拟 Java 的 static 成员**。

**伴生对象**：一个 `class` 和一个 `object` **同名**时，这个 object 叫伴生对象，这个 class 叫伴生类。

| 规则 | 说明 |
|------|------|
| 同名 | 伴生对象和伴生类必须**名字相同** |
| 同文件 | 必须在**同一个 Scala 源文件**中 |
| 互访私有 | 两者可以互相访问 `private` 成员 |
| 例外 | 成员若声明为 `private[this]`，**连伴生对象也访问不了**（只能在当前对象内用） |

```scala
class Counter {
  private var count = 0
}

object Counter {
  def of(c: Counter): Int = c.count        // ✅ 可以访问伴生类的 private
  // def x(c: Counter): Int = c.own      // ❌ 若 count 是 private[this] 就报错
}
```

---

## 2. 样例类（case class）

样例类是一种**特殊的类，一般用于保存数据**：

```scala
case class 样例类名(val|var 成员属性1: 类型1, 成员属性2: 类型2, ...) { }

case class Person(name: String, age: Int)
val p = Person("张三", 18)          // 不用 new，直接"函数式"创建
```

编译器会自动生成：

| 自动生成 | 作用 | 实测结果 |
|---------|------|---------|
| 伴生对象 + `apply` | 创建对象时**可以省略 `new`** | `Person("张三", 18)` |
| `unapply` | **支持模式匹配**（解构） | `Person.unapply(p)` → `Some((张三,18))` |
| `toString` | 打印出成员内容 | `Person(张三,18)` |
| `equals` / `hashCode` | **按内容比较**，不是比引用 | `p == Person("张三", 18)` → `true` |
| `copy` | 复制对象并改部分字段（原对象不变） | `p.copy(age = 19)` → `Person(张三,19)` |
| 参数默认是 `val` | 成员天然只读 | 加 `var` 才可改 |
| 实现 `Serializable` | 可序列化 | 便于网络传输 / 存储 |

```scala
p match {
  case Person(n, a) => println(s"匹配: name=$n age=$a")
}
```

> 样例类是 Scala 里**最常被大数据用到的特性**：Spark 中常用来给数据集建模（`case class User(id: Long, name: String)` 直接映射成表的 schema），因为拿它既能当对象用，又能直接模式匹配解构。

---

## 3. 继承 ★★

### 3.1 extends 与构造顺序

```scala
class|object A类 extends B类 { }
```

Scala 是**单继承**：一个类只能有一个父类；但可以同时混入多个特质（§6）。

**构造顺序（实测）**：父类构造器 → 特质构造器（**从左到右**）→ 子类构造代码块。

```scala
abstract class Animal { }                              // 无打印
trait Logger { }                                       // 无打印
trait Timestamp { println("  Timestamp 特质构造") }
class Service extends Animal with Logger with Timestamp
// 输出：  Timestamp 特质构造     ← 只有 Timestamp 有构造语句，正好证明"特质在父类之后、按从左到右"执行
```

### 3.2 方法重写

- 子类重写父类的**方法**必须用 **`override`** 修饰，否则报 `method f needs 'override' modifier`（实测）
- 用 **`super`** 访问父类的成员方法
- 父类里 `final` 修饰的方法**不能被重写**

```scala
class Person(val name: String) {
  def hello(): String = s"我是 $name"
}
class Student(name: String) extends Person(name) {
  override def hello(): String = super.hello() + "，是学生"
}
```

### 3.3 属性重写规则矩阵（Scala 2.12.17 实测全表）

大纲的结论是"父类用 `var` 修饰的变量，子类不能重写，子类只能重写 `val` 定义的属性"。实测后发现比这句话更细，**完整矩阵**如下：

| 父类成员 | 子类 `override val` | 子类 `override var` | 子类 `override def` |
|---------|-------------------|-------------------|-------------------|
| **具体 `val x`** | ✅ 可以 | ❌ `variable x needs to be a stable, immutable value` | ❌ `method x needs to be a stable, immutable value` |
| **具体 `var x`** | ❌ `variable x cannot override a mutable variable` | ❌ 同上 | ❌ 同上 |
| **具体 `def x`** | ✅ 可以 | ❌ `variable x overrides nothing` | ✅ 可以 |
| **抽象 `val x`** | ✅ 可以（`override` 可省） | ❌ 同具体 `val` | ❌ 同具体 `val` |
| **抽象 `var x`** | ❌ 子类会报 `needs to be abstract` | ✅ 可以（`override` 可省） | ❌ 子类会报 `needs to be abstract` |
| **抽象 `def x`** | ✅ 可以（`override` 可省） | ✅ 可以（var 的 getter + setter 同时满足） | ✅ 可以（`override` 可省） |

三条可以直接背的结论：

1. **具体的 `var` 谁也重写不了**（子类 val / var / def 全部报错）——所以大纲那句"父类用 var 修饰的变量，子类不能重写"是**对的**。
2. **`def` 可以被 `val` 升级成"算一次就固定"**（`def` → `val` 合法）；反过来 `val` 不能变成 `def` 或 `var`。
3. **抽象 `var` 只能由 `var` 实现**：因为抽象 `var` 需要 getter + setter 两个方法，`val` / `def` 只能提供 getter。

### 3.4 类型判断与转换

```scala
isInstanceOf[类型]     // 判断：是不是该类型（含子类），返回 Boolean
asInstanceOf[类型]     // 转换：把引用当成目标类型使用
```

```scala
val d: Animal = new Dog
d.isInstanceOf[Animal]      // true（Dog 是 Animal 的子类）
d.isInstanceOf[String]      // false
val a = d.asInstanceOf[Animal]
```

> 实测提醒：当编译器已经知道两者毫无关系时，`isInstanceOf` 会给出 `fruitless type test` **警告**——类型判断写错了编译期就能看出来。
> 更 Scala 的做法是用**模式匹配**（`case p: Person => ...`）代替 `isInstanceOf` + `asInstanceOf` 的组合，样例类的 `unapply` 让这件事更自然。

---

## 4. 抽象类

| 概念 | 定义 |
|------|------|
| **抽象属性** | **没有初始化值**的变量，如 `val name: String` |
| **抽象方法** | **没有方法体**的方法，如 `def speak(): String` |

```scala
// 定义抽象类
abstract class 抽象类名 {
    // 定义抽象属性
    val|var 抽象属性名: 类型
    // 定义抽象方法
    def 方法名(参数: 参数类型, ...): 返回类型
}
```

```scala
abstract class Animal {
  val name: String                       // 抽象属性
  def speak(): String                    // 抽象方法
  def info(): String = s"$name: ${speak()}"   // 抽象类里也可以有具体方法
}

class Dog extends Animal {
  val name = "dog"                       // 实现抽象属性（override 可省）
  def speak(): String = "wang"           // 实现抽象方法
}
```

四条要点（均已实测）：

- **抽象类不能直接实例化**：`new Animal` 报 `class A is abstract; cannot be instantiated`
- 抽象类里**可以有具体属性/具体方法**，也可以有构造器
- 子类必须实现**全部**抽象内容；没实现完，子类自己也得声明为 `abstract`（实测：抽象 `var` 只给 `val` 实现 → `class C needs to be abstract, since variable x ... is not defined`）
- **实现抽象成员时 `override` 可以省略**（重写**具体**成员则必须写）

---

## 5. 匿名类

**匿名类**：没有名字的类，直接在 `new` 的时候用 `{ }` 把抽象内容实现掉。

```scala
new 父类名() {
    // 重写父类中所有的抽象内容
}
```

两个典型使用场景：

| 场景 | 说明 | 示例 |
|------|------|------|
| **1. 对象方法仅调用一次** | 用完即弃，不值得单独定义一个类 | `new Greeter { def greet = "hi" }.greet` |
| **2. 作为方法的参数传递** | 临时实现一个接口/抽象类传给方法 | `use(new Greeter { def greet = "as param" })` |

```scala
abstract class Greeter { def greet(): String }

// 场景 1：只调用一次
println(new Greeter { def greet(): String = "hi from anon" }.greet())

// 场景 2：作为方法参数
def use(g: Greeter): String = g.greet()
println(use(new Greeter { def greet(): String = "as param" }))
```

> 实测匿名类的运行时类型是 `外部对象$$anon$1`（如 `T$$anon$1`），编译期会生成一个匿名子类。

---

## 6. 特质 trait ★★★

### 6.1 定位与优势

```scala
trait 特质名 { }
```

- 特质可以提高代码的**复用性**
- 特质可以提高代码的**扩展性和可维护性**
- 类与特质之间也是**继承关系**：类与类之间只支持**单继承**，但**类与特质之间可以"多继承"**（混入多个特质）

> 一句话理解：`trait` 是 Scala 版的"接口 + 可选实现"——比 Java 8 之前的接口强大，又不像继承那样只能有一条链。

### 6.2 特质里可以有什么

特质中可以有**具体的属性、抽象属性、具体的方法以及抽象方法**：

```scala
trait Logger {
  val prefix: String = "[LOG]"        // 具体属性
  def tag: String                     // 抽象属性
  def log(msg: String): Unit =        // 具体方法
    println(s"$prefix $msg")
  def level(): Int                    // 抽象方法
}
```

| 内容 | 是否允许 | 说明 |
|------|---------|------|
| 抽象方法 | ✅ | 只写签名，等着实现类补 |
| 具体方法 | ✅ | 直接给默认实现（等价 Java 8 的 `default` 方法） |
| 抽象属性 | ✅ | `val x: Int`，不能用 `_` 初始化 |
| 具体属性 | ✅ | 可以给初值 |
| **构造参数** | ❌ | 实测 `trait T(val x: Int)` 报 `traits or objects may not have parameters`（§6.6） |

### 6.3 三种继承关系

**1. 类继承特质**：继承多个特质时用 **`with`** 关键字隔开（第一个用 `extends`）。

```scala
class Service extends Animal with Logger with Timestamp
```

> 注意：如果类**已经有父类**，父类用 `extends`，特质全部跟在 `with` 后面；如果**没有父类**，第一个特质用 `extends`，其余用 `with`。

**2. 特质继承特质**

```scala
trait A { def a: Int }
trait B extends A { def b: Int }
class C extends B { def a = 1; def b = 2 }
```

**3. 特质继承类**（实测通过）：特质可以继承一个类，相当于给这个类及其子类"挂"上一组新能力。

```scala
class A { def f = 1 }
trait T extends A { def g = f + 1 }    // 特质继承类
class C extends T                      // C 同时拿到 f 和 g
```

### 6.4 富接口 / 瘦接口

| 类型 | 定义 | 例子 |
|------|------|------|
| **瘦接口** | **只有抽象内容**的特质 | `trait Flyer { def fly(): Unit }` |
| **富接口** | **既有抽象内容又有具体内容**的特质 | 上面 §6.2 的 `Logger`（`log` 有实现、`level` 没有） |

> 实测：富接口的抽象方法由子类实现、具体方法可直接调用——`class C extends Rich { def abs = 21 }` 可以直接用 `concrete`。

### 6.5 对象混入 trait

**类和特质之间无任何继承关系**，但通过特定关键字可以让该类的**对象**具有指定特质中的成员：

```scala
val|var 对象名 = new 类 with 特质
```

```scala
class Base { def who = "base" }
trait Extra { def extra = "extra" }

val mixed = new Base with Extra
mixed.who      // base
mixed.extra    // extra（Base 本身并没有这个成员）
```

> 关键理解：混入**发生在创建对象的那一刻**，得到的是"`Base` 与 `Extra` 的匿名子类型"的对象；不是给 `Base` 这个类本身加成员，所以别的 `new Base` 对象依然没有 `extra`。

### 6.6 构造机制

- **每个特质只有一个无参数的构造器**——实测 `trait T(val x: Int)` 直接报 `traits or objects may not have parameters`，这是 trait 与抽象类最本质的差别之一
- 特质里的 `println(...)` / `val x = ...` 之类的语句就是它的构造代码
- 构造顺序：**父类 → 特质（按 `with` 从左到右）→ 子类**（§3.1 实测输出）

---

## 7. 易错/薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| 以为 `= _` 是"空串 / 空集合" | `var address: String = _` 得到 **`null`** | 大纲注释写的 `// ""`（空串） | `_` 是"用该类型的**默认值**初始化"：`String`/`AnyRef` → `null`，数值 → `0`，`Boolean` → `false`（实测） |
| `_` 初始化不写类型 | `var phone: Long = _` | `var x = _` | 实测报 `unbound placeholder parameter`——`_` 的默认值取决于类型，不写类型编译器无从下手 |
| 想重写父类的 `var` | 把父类设计成抽象 `var`，或改用 `val` + 方法暴露修改 | 父类 `var x`，子类 `override var x` | 具体 `var` 会被编译成一对 getter/setter 方法，Scala 干脆禁止重写：`variable x cannot override a mutable variable`（实测） |
| 用 `var` 重写父类 `val` | 保持 `val`，或把父类改成 `var`（但这违背不可变风格） | `class P { val x = 1 }` + 子类 `override var x` | 报 `variable x needs to be a stable, immutable value`：父类承诺"值稳定"，子类不能改成可变的 |
| 抽象 `var` 用 `val` 实现 | 用 `var` 实现抽象 `var` | `abstract class P { var x: Int }` + 子类 `val x = 1` | 抽象 `var` 需要 **getter + setter 两个成员**，`val` 只提供 getter → `class C needs to be abstract, since variable x ... is not defined` |
| 重写忘写 `override` | `override def hello(): String = …` | `def hello(): String = …` | 报 `method f needs 'override' modifier`；**注意反过来**：实现**抽象**成员时 `override` 可省，不算错 |
| 父类构造器里读子类重写的属性 | 让父类只做参数校验、把取值推迟到方法调用时 | `abstract class P { val x: String; println(x) }` + 子类 `val x = "子类值"` | 构造顺序是"父类先构造"，那时子类属性**还没赋值**，实测打印 `null`（数值类型则是 `0`）——经典初始化顺序陷阱 |
| 把单例对象当成类来 `new` | 直接用 `对象名.成员` | `object O {}` 然后 `new O` | `object` 没有构造器，实测报 `not found: type O`；它的成员相当于静态成员 |
| 以为伴生对象能访问一切私有成员 | `private` 可以互访；需要更严就用 `private[this]` | 以为 `private[this]` 也能被伴生对象访问 | `private[this]` 表示"只有**当前对象**能访问"，实测伴生对象访问直接报 `value s is not a member of C` |
| 抽象类被直接 `new` | 用子类或**匿名类**实例化 | `new 抽象类()` | 实测报 `class A is abstract; cannot be instantiated` |
| 给特质加构造参数 | 特质只放无参构造器；需要参数就改用抽象类，或把参数做成抽象属性 | `trait T(val x: Int)` | 实测 `traits or objects may not have parameters`——特质**永远只有一个无参构造器** |
| 用 `==` 比较两个普通对象的内容 | 普通类比**引用**，要按内容比就重写 `equals`，或直接用 `case class` | `new Plain(1) == new Plain(1)` 期望 true | 实测结果是 `false`（编译器还警告 `comparing a fresh object using == will always yield false`）；样例类因为自动生成 `equals`，所以 `Person("a",1) == Person("a",1)` 才是 `true`。呼应 [Scala 基础语法](/bigdata/scala-basic) §10.3 |
| 混入特质后以为类被改了 | 混入只影响**这一个对象** | 以为 `new Base with Extra` 之后，别的 `new Base` 也有 `extra` | `with` 是在**创建对象**时生成匿名子类型，`Base` 类本身没变 |

---

## 8. 知识点辨析

### 8.1 抽象类 vs 特质

| 维度 | 抽象类（abstract class） | 特质（trait） |
|------|------------------------|--------------|
| 关键字 | `abstract class` | `trait` |
| 构造器 | 可以有**带参数的**主/辅构造器 | **只有一个无参数构造器**（不能带参数，实测报错） |
| 数量限制 | 一个类**只能 extends 一个**父类 | 一个类可以 `with` **多个**特质 |
| 内容 | 抽象属性/抽象方法 + 具体属性/具体方法 | 同样两者都有（§6.2） |
| 继承关系 | 类继承类；特质也可继承类（§6.3） | 特质可继承特质、可继承类 |
| 实例化 | 都不能直接 `new`，可用匿名类 | 不能单独 `new`，只能被类/对象混入 |
| 与 Java 对应 | `abstract class` | `interface`（比 Java 8 之前的接口更强：可有具体属性和方法） |
| 选用 | 需要**构造参数**、需要"是一个（is-a）"的强关系 | 需要**多继承能力**、按"具备某种能力（can-do）"横向扩展 |

### 8.2 class vs object vs case class

| 维度 | `class` | `object` | `case class` |
|------|---------|---------|--------------|
| 实例个数 | 可 `new` 多个 | **全局唯一**（单例） | 可创建多个 |
| 能否 `new` | ✅ | ❌（`not found: type O`） | ✅ 但通常**省略 `new`**（自动 `apply`） |
| 构造器 | 主 + 辅助 | 无 | 主构造器，可带默认值 |
| 自动生成 | 无 | 无 | `apply` / `unapply` / `toString` / `equals` / `hashCode` / `copy` |
| `==` 语义 | 比引用 | 单例本身就唯一 | **比内容** |
| 典型用途 | 描述一类对象 | 工具类、常量、模拟 static、伴生对象 | 保存数据、模式匹配、Spark 建模 |

### 8.3 private vs private[this] vs protected

| 维度 | `private` | `private[this]` | `protected` |
|------|-----------|-----------------|-------------|
| 同类其他实例 | ✅ 可访问 | ❌ **只有自己（this）** | ✅ |
| 伴生对象 | ✅ 可访问 | ❌ 实测报 `value s is not a member of C` | ❌ |
| 子类 | ❌ | ❌ | ✅ |
| 同包其他类 | ❌ | ❌ | ❌（**与 Java 不同**） |
| 一句话 | 类级私有 | 对象级私有 | 只对子类开放 |

### 8.4 主构造器 vs 辅助构造器

| 维度 | 主构造器 | 辅助构造器 |
|------|---------|-----------|
| 写法 | 写在**类名后的参数列表** | 写在类体里的 `def this(...)` |
| 数量 | 只有 1 个 | 可以有多个 |
| 参数修饰 | 可加 `val` / `var` 变成成员（§1.2） | 参数**不能**加 `val` / `var` |
| 相互调用 | —— | **第一行必须**调用主构造器或其他辅助构造器 |
| 构造代码 | 类体中不在方法里的语句 | 方法体内代码 |

### 8.5 具体成员重写 vs 抽象成员实现

| 维度 | 重写具体成员 | 实现抽象成员 |
|------|------------|------------|
| `override` | **必须写**，否则报 `needs 'override' modifier` | **可省**（写了也不错） |
| 父类是否有实现 | 有，可以用 `super` 复用 | 无，必须自己给 |
| 能否省略 | 不能 | 不能（少实现一个，子类自己就得 abstract） |

### 8.6 匿名类 vs 匿名函数

| 维度 | 匿名类 | 匿名函数 |
|------|--------|---------|
| 语法 | `new 父类/特质 { 重写 }` | `(参数) => 表达式` |
| 本质 | 一个**没有名字的子类**，运行时是 `外部$$anon$1` | 一个 `FunctionN` **对象**（见 [Scala 高阶函数](/bigdata/scala-higher-order)） |
| 解决什么 | 只调用一次的**对象**、或临时实现接口 | 只调用一次的**逻辑**、内联传给高阶函数 |
| 典型场景 | `new Greeter { def greet = "hi" }` | `list.map(x => x * 2)` |
| 选用 | 需要重写**多个**成员、需要保留对象状态 | 只有一段计算逻辑 |

### 8.7 样例类的 == vs 普通类的 ==

| 维度 | `case class` | 普通 `class` |
|------|-------------|-------------|
| `==` 比较 | **内容**（自动生成 `equals`） | **引用**（继承自 `AnyRef`） |
| 实测 | `Person2("a",1) == Person2("a",1)` → `true` | `new Plain(1) == new Plain(1)` → `false` |
| `hashCode` | 按内容生成 → 可安全放入 `Set` / 当 `Map` 的 key | 按对象身份，内容相同也不同 |
| 编译期提示 | —— | 比较两个"新对象"时警告 `will always yield false` |

### 8.8 isInstanceOf vs asInstanceOf

| 维度 | `isInstanceOf[T]` | `asInstanceOf[T]` |
|------|------------------|------------------|
| 作用 | **判断**：运行时的类型是不是 `T`（含子类） | **转换**：把引用当作 `T` 使用 |
| 返回值 | `Boolean` | 目标类型的引用 |
| 失败时 | 返回 `false` | 抛 `ClassCastException` |
| 编译期 | 类型明显不相关时给 `fruitless type test` 警告 | 不会帮你检查 |
| 推荐 | 优先用**模式匹配** `case p: Person => …` 替代这一对组合 | —— |

---

> ✅ 本篇的规则与代码均用本机 Scala 2.12.17 实测：§3.3 的属性重写矩阵（6 类父类成员 × 3 种子类写法 = 18 种组合逐一编译）、§7 的报错原文、`javap` 的 `val`/`var` 字节码差异，以及 `_` 初始化的默认值、构造顺序、样例类自动方法。
> 📌 承接关系：[Scala 基础语法](/bigdata/scala-basic) 讲"数据类型 / 方法 / 函数"，本篇讲"用类把数据和行为封装起来，并靠继承与特质复用"；下一步 Spark 里 `case class` 建模 + `trait` 混入会大量复用本篇内容，而"匿名类 vs 匿名函数"的分界正好接上同日写的 [Scala 高阶函数](/bigdata/scala-higher-order)。
