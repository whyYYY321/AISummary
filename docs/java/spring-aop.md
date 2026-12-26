
# Spring AOP 知识总结 - 2026-07-27 ★★★

## Wiki-Link 连接表
| 源文件 | 关联 |
|--------|------|
| [JavaEE 学习路径](/java/) | MOC 枢纽页 |
| [Spring IoC & DI](/java/spring-ioc-di) | 前置知识：IoC/DI |

---

## 1. 代理模式 ★★

> 来源：SpringProxy01/proxydemo、proxydemo02、proxydemo03

代理模式：为其他对象提供一种代理以控制对这个对象的访问。代理对象在客户端和目标对象之间起到中介作用。

### 1.1 静态代理

手动编写代理类，代理类与被代理类实现同一个接口。

| 角色 | 类 | 说明 |
|------|-----|------|
| 接口 | `Rent` | 定义行为规范 |
| 真实对象(房东) | `Host` | 实现 `Rent`，核心业务 |
| 代理对象(中介) | `HouseProxy` | 持有 `Host`，增强 + 委托 |

```java
// 接口
public interface Rent {
    Object rentHouse(double money);
}

// 真实对象
public class Host implements Rent {
    public Object rentHouse(double money) {
        System.out.println("房东的房子被出租了，租金：" + money);
        return new Object();
    }
}

// 代理对象
public class HouseProxy implements Rent {
    private Host host;
    public HouseProxy(Host host) { this.host = host; }

    public Object rentHouse(double money) {
        kanfang();   // 前置增强
        Object house = host.rentHouse(money * 0.8);  // 委托
        baojie();    // 后置增强
        return house;
    }
}
```

> **缺点**：每个真实对象都需要一个代理类，类爆炸。

### 1.2 JDK 动态代理

利用 `java.lang.reflect.Proxy` 和 `InvocationHandler`，运行时动态生成代理类。**真实对象必须实现接口**。

| 步骤 | 说明 |
|------|------|
| 1. 定义接口 `Rent` | 代理和真实对象共同规范 |
| 2. 真实对象 `Host` 实现 `Rent` | 核心业务 |
| 3. `Emp implements InvocationHandler` | 代理逻辑在 `invoke()` 中 |
| 4. `Proxy.newProxyInstance()` | 生成代理对象 |

```java
// InvocationHandler 实现
public class Emp implements InvocationHandler {
    private Host host;
    public void setHost(Host host) { this.host = host; }

    public Object invoke(Object proxy, Method method, Object[] args) throws Throwable {
        System.out.println("看房子");   // 前置增强
        Object o = method.invoke(host, args);  // 反射调用真实方法
        System.out.println("售后服务"); // 后置增强
        return o;
    }
}

// 客户端
Rent proxy = (Rent) Proxy.newProxyInstance(
    Customer.class.getClassLoader(),  // 类加载器
    new Class[]{Rent.class},          // 代理类实现的接口
    emp                               // InvocationHandler
);
proxy.rent(5000);
```

`Proxy.newProxyInstance` 三个参数：

| 参数 | 含义 |
|------|------|
| `ClassLoader loader` | 类加载器，用于加载生成的代理类 |
| `Class<?>[] interfaces` | 代理类需要实现的接口列表 |
| `InvocationHandler h` | 代理对象真正要做的事（回调） |

### 1.3 CGLib 动态代理

当真实对象**没有实现接口**时，JDK 动态代理不适用。CGLib 通过生成目标类的子类来实现代理。

```java
// 真实对象 - 没有接口
public class Host {
    public Object rent(double money) {
        System.out.println("房东租房，租金：" + money);
        return new Object();
    }
}

// MethodInterceptor 实现
public class Emp implements MethodInterceptor {
    private Host host;
    public Emp(Host host) { this.host = host; }

    public Object intercept(Object o, Method method, Object[] objects,
                            MethodProxy methodProxy) throws Throwable {
        System.out.println("签合同");         // 前置
        Object obj = method.invoke(host, objects);  // 委托
        System.out.println("售后服务");       // 后置
        return obj;
    }
}

// 客户端
Enhancer en = new Enhancer();
en.setSuperclass(Host.class);           // 设置父类
en.setCallback(new Emp(new Host()));    // 设置回调
Host proxy = (Host) en.create();        // 创建代理（Host子类）
proxy.rent(5000);
```

---

## 2. Spring AOP 概念与作用 ★★★

> 来源：SpringAOPDemo01/02/02_Annotation

### 2.1 核心概念

| 概念 | 说明 | 类比 |
|------|------|------|
| **切面 (Aspect)** | 横切关注点的模块化，包含通知 + 切点 | 增强功能的集合 |
| **通知 (Advice)** | 切面在特定连接点执行的动作 | 具体增强逻辑 |
| **切点 (Pointcut)** | 匹配连接点的谓词，定义"在哪里"增强 | 定位规则 |
| **连接点 (JoinPoint)** | 程序执行中的某个点（方法调用/异常抛出） | 可增强的时机 |
| **目标对象 (Target)** | 被代理的真实对象 | 房东 |
| **织入 (Weaving)** | 将切面应用到目标对象创建代理的过程 | 整合过程 |

### 2.2 通知类型

| 通知类型 | 接口/注解 | 执行时机 |
|---------|----------|---------|
| 前置通知 | `MethodBeforeAdvice` / `@Before` | 目标方法调用前 |
| 后置通知 | `AfterReturningAdvice` / `@AfterReturning` | 目标方法正常返回后 |
| 环绕通知 | `MethodInterceptor` / `@Around` | 包围目标方法（前后都可） |
| 异常通知 | `ThrowsAdvice` / `@AfterThrowing` | 目标方法抛出异常后 |
| 最终通知 | - / `@After` | 无论是否异常都执行（类似 finally） |

### 2.3 AOP 作用

- 日志记录、性能监控
- 事务管理（Spring 声明式事务基于 AOP）
- 权限校验、安全控制
- 缓存处理
- 统一异常处理

---

## 3. Schema-based 实现 ★★

> 来源：SpringAOPDemo01/applicationContext.xml

基于 Spring XML 配置文件的传统 AOP 方式，每种通知需实现 Spring 定义的接口。

### 3.1 通知类实现

| 通知 | 实现接口 | 关键方法 |
|------|---------|---------|
| 前置 | `MethodBeforeAdvice` | `before(Method, Object[], Object)` |
| 后置 | `AfterReturningAdvice` | `afterReturning(Object, Method, Object[], Object)` |
| 环绕 | `MethodInterceptor`(AOP联盟) | `invoke(MethodInvocation)` |
| 异常 | `ThrowsAdvice` | `afterThrowing(Exception)` |

```java
// 前置通知
public class MyBeforeAdvice implements MethodBeforeAdvice {
    public void before(Method method, Object[] args, Object target) {
        // method: 被调用的方法; args: 方法参数; target: 目标对象
    }
}

// 环绕通知
public class MyAroundAdvice implements MethodInterceptor {
    public Object invoke(MethodInvocation invocation) throws Throwable {
        // 前置逻辑
        Object obj = invocation.proceed();  // 调用切点方法
        // 后置逻辑
        return obj;
    }
}

// 异常通知 - 方法签名必须是 public void afterThrowing(Exception ex)
public class MyThrowAdvice implements ThrowsAdvice {
    public void afterThrowing(Exception ex) { }
}
```

### 3.2 XML 配置

```xml
<!-- 构建通知对象 -->
<bean id="before" class="com.msb.advice.MyBeforeAdvice"/>
<bean id="after"  class="com.msb.advice.MyAfterAdvice"/>
<bean id="around" class="com.msb.advice.MyAroundAdvice"/>
<bean id="throw"  class="com.msb.advice.MyThrowAdvice"/>

<aop:config>
    <!-- 定义切点：execution(返回值 包.类.方法(参数)) -->
    <aop:pointcut id="p1"
        expression="execution(void com.msb.service.impl.UserServiceImpl.b(int))"/>

    <!-- 给切点加入通知 -->
    <aop:advisor advice-ref="before" pointcut-ref="p1"/>
    <aop:advisor advice-ref="after"  pointcut-ref="p1"/>
    <aop:advisor advice-ref="around" pointcut-ref="p1"/>
    <aop:advisor advice-ref="throw"  pointcut-ref="p1"/>
</aop:config>
```

> **缺点**：每个通知必须实现特定接口，侵入性强；配置繁琐。

---

## 4. AspectJ 实现 ★★

> 来源：SpringAOPDemo02/applicationContext.xml

AspectJ 方式不需要实现接口，只需在 XML 中配置通知方法。Spring 支持 AspectJ 的切点表达式语言。

### 4.1 通知类（普通 Java 类）

```java
public class MyAspectJAdvice {
    // 各通知方法参数必须与 XML 中 arg-names 一致
    public void before(int n) { ... }
    public void after(int n) { ... }
    public void mythrow(int n, Exception ex) { ... }
    public Object around(ProceedingJoinPoint p, int n) throws Throwable {
        // 环绕通知 必须 包含 ProceedingJoinPoint 参数
        Object o = p.proceed();  // 执行切点方法
        return o;
    }
}
```

### 4.2 XML 配置

```xml
<bean id="aspectj" class="com.msb.advice.MyAspectJAdvice"/>

<aop:config>
    <aop:aspect ref="aspectj">
        <!-- 切点表达式：execution(* 包路径.*.*(..)) and args(n) -->
        <aop:pointcut id="p4"
            expression="execution(* com.msb.service.impl.*.*(..)) and args(n)"/>

        <aop:before  method="before"  pointcut-ref="p4" arg-names="n"/>
        <aop:after-returning method="after" pointcut-ref="p4" arg-names="n"/>
        <aop:after-throwing  method="mythrow" pointcut-ref="p4"
                             arg-names="n,ex" throwing="ex"/>
        <aop:around  method="around"  pointcut-ref="p4"/>
    </aop:aspect>
</aop:config>
```

### 4.3 execution 切点表达式

```
execution(返回值类型 包路径.类名.方法名(参数类型))
```

| 通配符 | 含义 | 示例 |
|--------|------|------|
| `*` | 匹配任意一个部分 | `* com.msb.*.*(..)` |
| `..`（参数） | 匹配任意参数 | `b(..)` |
| `..`（包路径） | 匹配多级包 | `com.msb..*` |

| 表达式 | 含义 |
|--------|------|
| `* com.msb.service.impl.*.*(..)` | service.impl 包下所有类的所有方法 |
| `void com.msb.service.impl.UserServiceImpl.b(int)` | 精确匹配 b(int) 方法 |
| `void com.msb.service.impl.UserServiceImpl.*(..)` | UserServiceImpl 中所有 void 方法 |

### 4.4 after 与 after-returning 的区别

| | `aop:after` | `aop:after-returning` |
|---|-------------|----------------------|
| 异常时执行 | ✅ 执行 | ❌ 不执行 |
| 类似 | `finally` | 正常 return 后 |

---

## 5. 注解实现（简化 AspectJ） ★★★

> 来源：SpringAOPDemo02_Annotation

最简洁的方式，用注解替代 XML 配置。

### 5.1 通知类

```java
@Component  // 构建对象
@Aspect     // 声明这是一个切面
public class MyAspectJAdvice {

    @Pointcut("execution(* com.msb.service.impl.*.*(..))")
    public void a() {}  // 定义切点，方法体为空

    @Before("a()")
    public void before() { ... }

    @After("a()")
    public void after() { ... }

    @AfterThrowing(pointcut = "a()", throwing = "ex")
    public void mythrow(Exception ex) { ... }

    @Around("a()")
    public Object around(ProceedingJoinPoint p) throws Throwable {
        Object o = p.proceed();
        return o;
    }
}
```

### 5.2 XML 最小配置

```xml
<!--加入扫描注解所在的包：多个包用逗号分隔开-->
<context:component-scan base-package="com.msb.service,com.msb.advice"/>
<!--扫描AOP的注解-->
<aop:aspectj-autoproxy expose-proxy="true"/>
```

`<aop:aspectj-autoproxy/>` 自动为 `@Aspect` 标注的 Bean 创建代理。

### 5.3 注解对照表

| 注解                | 作用               | 对应 Schema               |
| ----------------- | ---------------- | ----------------------- |
| `@Aspect`         | 声明切面类            | `<aop:aspect>`          |
| `@Pointcut`       | 定义切点             | `<aop:pointcut>`        |
| `@Before`         | 前置通知             | `<aop:before>`          |
| `@AfterReturning` | 后置通知（正常返回）       | `<aop:after-returning>` |
| `@AfterThrowing`  | 异常通知             | `<aop:after-throwing>`  |
| `@After`          | 最终通知（类似 finally） | `<aop:after>`           |
| `@Around`         | 环绕通知             | `<aop:around>`          |

---

## 6. Spring AOP 底层原理 ★★★

Spring AOP 底层根据目标对象是否实现接口自动选择代理方式：

| 条件  | 代理方式           | 说明           |
| --- | -------------- | ------------ |
| 有接口 | **JDK 动态代理**   | 基于接口，生成接口实现类 |
| 无接口 | **CGLib 动态代理** | 生成目标类的子类     |

- Spring AOP 默认使用 JDK 动态代理
- 可通过 `proxy-target-class="true"` 强制使用 CGLib
- Spring Boot 2.x 默认使用 CGLib

---

## 7. 易错/薄弱点 ★★

| 易错点                          | 正确                                        | 错误              | 原因分析                                            |
| ---------------------------- | ----------------------------------------- | --------------- | ----------------------------------------------- |
| `ThrowsAdvice` 方法签名          | `public void afterThrowing(Exception ex)` | 自定义方法名或不规范的参数类型 | `ThrowsAdvice` 是标记接口，方法签名必须严格匹配，否则不执行           |
| `after` vs `after-returning` | `@After` 无论异常与否都执行                        | 认为两者等价          | `@After` 类似 finally，`@AfterReturning` 仅在正常返回后执行 |
| 环绕通知参数                       | 必须有 `ProceedingJoinPoint`                 | 遗漏该参数           | 没有 `ProceedingJoinPoint.proceed()` 无法调用切点方法     |
| 注解实现时忘记 `@Aspect`            | ★★★必须同时加 `@Component` + `@Aspect`         | 只加 `@Component` | 缺少 `@Aspect` Spring 不会识别为切面                     |
| JDK 代理需要接口                   | 目标对象必须有接口                                 | 无接口时使用 JDK 代理   | 无接口时需改用 CGLib                                   |
| 注解方式忘记开启 AOP                 | XML 中需要 `<aop:aspectj-autoproxy/>`        | 只配置扫描包          | 不开启自动代理，`@Aspect` 注解不生效                         |

---

## 8. 知识点辨析

### 8.1 JDK 动态代理 vs CGLib 动态代理

|           | JDK 动态代理                                 | CGLib 动态代理                                         |
| --------- | ---------------------------------------- | -------------------------------------------------- |
| 依赖        | JDK 自带 `java.lang.reflect`               | 需引入 `cglib` 库                                      |
| 要求        | 目标对象必须实现接口                               | 目标对象不能是 final 类                                    |
| 原理        | 生成接口实现类                                  | 生成目标类的子类                                           |
| 核心类       | `Proxy`, `InvocationHandler`             | `Enhancer`, `MethodInterceptor`                    |
| 回调方法      | `invoke(Object proxy, Method, Object[])` | `intercept(Object, Method, Object[], MethodProxy)` |
| Spring 默认 | 有接口时默认                                   | 无接口时 / Boot 2.x 默认                                 |

### 8.2 Schema-based vs AspectJ vs 注解

|       | Schema-based | AspectJ (XML) | 注解   |
| ----- | ------------ | ------------- | ---- |
| 侵入性   | 高（需实现接口）     | 低             | 低    |
| 配置复杂度 | 高            | 中             | 低    |
| 灵活性   | 低            | 高             | 高    |
| 推荐度   | ❌ 已过时        | ⚠️ 少用         | ✅ 推荐 |

### 8.3 @Before / @After / @Around 执行顺序

```
@Around 前置 → @Before → 目标方法 → @AfterReturning / @AfterThrowing → @After → @Around 后置
```

---

> 📝 **说明**：代码来源 `day16-day18-Spring`，涵盖代理模式、Schema-based、AspectJ 及注解三种 Spring AOP 实现方式。
