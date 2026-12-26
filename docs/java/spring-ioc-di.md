
# Spring IoC-DI 与整合 MyBatis 知识总结 - 2026-07-25

## Wiki-Link 连接表

| 源文件                      | 关联            |
| ------------------------ | ------------- |
| [JavaEE 学习路径](/java/)         | MOC 枢纽页       |
| [FreeMarker](/java/freemarker) | 前置：模板引擎       |
| [JSP](/java/jsp)        | 前置：JSP        |
| [Servlet 进阶](/java/servlet-advanced)  | 前置：Servlet 进阶 |

---

## 1. Spring 框架概述

### 1.1 什么是 Spring ★

Spring 是一个**轻量级的控制反转（IoC）和面向切面编程（AOP）的容器框架**。

| 特性     | 说明                                         |
| ------ | ------------------------------------------ |
| 轻量级    | 非侵入式，不强制继承/实现 Spring 类                     |
| IoC 容器 | 对象创建、管理交由容器，实现解耦                           |
| AOP    | 面向切面编程，统一处理横切关注点（日志、事务）                    |
| 一站式    | 整合持久层（MyBatis/JdbcTemplate）、表现层（SpringMVC） |

### 1.2 传统开发 vs Spring ★★

| 维度   | 传统方式          | Spring 方式   |
| ---- | ------------- | ----------- |
| 对象创建 | `new` 关键字，硬编码 | IoC 容器统一管理  |
| 依赖关系 | 代码中写死         | 配置/注解注入     |
| 耦合度  | 高，修改需改源码      | 低，配置即可切换    |
| 测试   | 困难，依赖具体实现     | 容易，可注入 Mock |

---

## 2. IoC - 控制反转 ★★★

> **核心思想**：把对象创建和依赖管理的控制权从代码中反转给 Spring 容器。

### 2.1 IoC 容器核心接口

| 接口                 | 说明                               |
| ------------------ | -------------------------------- |
| BeanFactory        | 最基础的 IoC 容器，延迟加载（getBean 时才创建）   |
| ApplicationContext | BeanFactory 的子接口，启动时预加载所有单例 Bean |

```java
// 加载 Spring 配置文件，启动容器
ApplicationContext ac = new ClassPathXmlApplicationContext("applicationContext.xml");
```

### 2.2 获取 Bean 的两种方式

```java
// 方式1：通过 id + 强制转换
Person p1 = (Person) ac.getBean("p");

// 方式2：通过 id + 类型（推荐，避免强转）
Person p2 = ac.getBean("p", Person.class);
```

### 2.3 底层原理：自己实现 IoC ★★

> 来源：`SpringIoCDiy/MyClassPathXmlApplicationContext.java`

```java
public class MyClassPathXmlApplicationContext implements MyFactory {
    List<MyBean> listbeans = new ArrayList<>();
    Map map = new HashMap();

    public MyClassPathXmlApplicationContext(String xmlpath) {
        parseXml(xmlpath);   // 1. 解析 XML，读取 bean 的 id 和 class
        instanceBean();       // 2. 反射创建对象，放入 Map
    }

    private void instanceBean() {
        for (MyBean bean : listbeans) {
            Object object = Class.forName(bean.getClazz()).newInstance();
            map.put(bean.getId(), object);
        }
    }

    @Override
    public Object getBean(String id) {
        return map.get(id);
    }
}
```

> **关键步骤**：XML 解析（dom4j + XPath）→ 反射 Class.forName().newInstance() → Map 存储

---

## 3. Bean 对象实例化方式 ★

> 来源：`SpringDemo02/applicationContext.xml`

### 3.1 方式1：构造器实例化（最常用）

```xml
<bean id="person" class="com.msb.pojo.Person"></bean>
```

### 3.2 方式2：实例工厂方法

```xml
<!-- 先构建工厂对象 -->
<bean id="factory" class="com.msb.factory.PetStore"></bean>
<!-- 通过工厂对象的方法创建 bean -->
<bean id="an" factory-bean="factory" factory-method="getAnimal">
    <constructor-arg name="petName" value="猫"></constructor-arg>
</bean>
```

对应 Java 代码：

```java
public class PetStore {
    public Animal getAnimal(String petName) {
        if ("猫".equals(petName)) return new Cat();
        else if ("狗".equals(petName)) return new Dog();
        return null;
    }
}
```

### 3.3 方式3：静态工厂方法

```xml
<!-- 直接通过类调用静态方法，无需先实例化工厂 -->
<bean id="an2" class="com.msb.factory.PetStore" factory-method="getAnimal2">
    <constructor-arg name="petName" value="狗"></constructor-arg>
</bean>
```

| 对比 | 实例工厂 | 静态工厂 |
|------|---------|---------|
| 需要 factory-bean | 是 | 否 |
| 方法类型 | 普通方法 | static 方法 |
| 工厂对象 | 容器会创建 | 不需要创建 |

---

## 4. IoC 属性注入（DI - 依赖注入）★★★

> 来源：`SpringDemo03/applicationContext.xml`、`SpringDemo04/applicationContext.xml`

### 4.1 构造注入（Constructor Injection）

通过 `<constructor-arg>`  标签，利用构造器给属性赋值。

| 属性    | 说明              | 示例         |
| ----- | --------------- | ---------- |
| name  | 按参数名匹配（**最常用**） | name="cid" |
| index | 按参数索引匹配         | index="0"  |
| type  | 按参数类型匹配         | type="int" |
| value | 基本类型/String 赋值  | value="1"  |
| ref   | 引用另一个 Bean      | ref="c5"   |

```xml
<!-- name 属性：按参数名赋值 -->
<bean id="c2" class="com.msb.pojo.Clazz">
    <constructor-arg name="cid" value="1"></constructor-arg>
    <constructor-arg name="cname" value="java506班"></constructor-arg>
</bean>

<!-- 组合使用三种属性 -->
<bean id="c5" class="com.msb.pojo.Clazz">
    <constructor-arg type="int" index="0" name="cid" value="4"></constructor-arg>
    <constructor-arg type="java.lang.String" index="1" name="cname" value="java999班"></constructor-arg>
</bean>

<!-- 引用类型注入：ref -->
<bean id="stu" class="com.msb.pojo.Student">
    <constructor-arg name="age" value="18"></constructor-arg>
    <constructor-arg name="name" value="露露"></constructor-arg>
    <constructor-arg name="clazz" ref="c5"></constructor-arg>
</bean>
```

### 4.2 设置注入（Setter Injection）★

通过 &lt;property&gt; 标签，利用 setter 方法给属性赋值。

```xml
<!-- p 命名空间简化写法 -->
<bean id="c" class="com.msb.pojo.Clazz" p:cid="1" p:cname="java302班"></bean>
<bean id="stu" class="com.msb.pojo.Student" p:age="18" p:name="露露" p:clazz-ref="c"></bean>
```

### 4.3 集合类型注入

```xml
<bean id="p" class="com.msb.pojo.Person">
    <!-- 数组注入 -->
    <property name="arr">
        <array>
            <value>aaa</value>
            <value>bbb</value>
        </array>
    </property>
    <!-- List 注入 -->
    <property name="list">
        <list>
            <value>aaa</value>
            <value>bbb</value>
        </list>
    </property>
    <!-- Set 注入 -->
    <property name="set">
        <set>
            <value>aaa</value>
            <value>bbb</value>
        </set>
    </property>
    <!-- Map 注入（entry key 属性写法） -->
    <property name="map">
        <map>
            <entry key="22" value="小明"></entry>
        </map>
    </property>
    <!-- 赋空值 -->
    <property name="map"><null></null></property>
</bean>
```

### 4.4 构造注入 vs 设置注入

| 维度 | 构造注入 | 设置注入 |
|------|---------|---------|
| 依赖强制性 | 必须提供所有构造参数 | 可部分注入 |
| 不可变性 | 可配合 final 字段 | 不能用于 final |
| 循环依赖 | 无法解决 | Spring 可处理（三级缓存） |
| 适用场景 | 必须依赖 | 可选依赖 |

### 4.5 自动装配（Autowire）

> 来源：`SpringDemo05/applicationContext.xml`

```xml
<!-- byName：按属性名匹配容器中的 bean id -->
<!-- byType：按属性类型匹配容器中的 bean -->
<!-- constructor：按构造参数类型匹配 -->

<bean id="s" class="com.msb.pojo.Student" autowire="constructor"></bean>
```

| autowire 值 | 匹配规则 |
|-------------|---------|
| byName | 属性名 = bean 的 id |
| byType | 属性类型 = bean 的 class（同类型只能有一个） |
| constructor | 构造参数类型匹配 |
| no | 默认值，不自动装配 |

---

## 5. Scope 属性 ★★

> 来源：`SpringDemo05/applicationContext02.xml`

```xml
<!-- scope="singleton"：单例，全局唯一实例（默认） -->
<bean id="p" class="com.msb.pojo.Person" scope="singleton"></bean>

<!-- scope="prototype"：多例，每次 getBean 都创建新对象 -->
<bean id="p" class="com.msb.pojo.Person" scope="prototype"></bean>
```

| scope 值 | 创建时机 | 对象数量 |
|----------|---------|---------|
| singleton（默认） | 容器启动时 | 整个容器只有 1 个 |
| prototype | 每次 getBean() | 每次新建 |

```java
// singleton 验证：两次获取的是同一对象
Person s1 = ac.getBean("p", Person.class);
Person s2 = ac.getBean("p", Person.class);
System.out.println(s1 == s2); // true

// prototype 验证：每次获取不同对象
// s1 == s2 → false
```

### 5.1 lazy-init：懒加载

```xml
<!-- lazy-init="true"：延迟到第一次 getBean 时才创建对象 -->
<bean id="p" class="com.msb.pojo.Person" lazy-init="true"></bean>
```

| lazy-init | 含义                       |
| --------- | ------------------------ |
| false（默认） | 容器启动时立马创建 singleton bean |
| true      | 第一次 getBean() 时才创建       |

> **注意**：lazy-init 只对 scope="singleton" 有意义。prototype 本身就是用到才创建。

---

## 6. Bean 生命周期 ★★

> 来源：`SpringDemo05/Animal.java`、`SpringDemo05/applicationContext03.xml`

```java
public class Animal implements InitializingBean {
    public Animal() {
        System.out.println("构造器的调用");          // ① 构造
    }

    // 方式1：实现 InitializingBean 接口
    @Override
    public void afterPropertiesSet() throws Exception {
        System.out.println("afterPropertiesSet()");  // ② 初始化
    }

    // 方式2：通过 init-method 指定初始化方法
    // public void init() { ... }

    // 方式3：通过 destroy-method 指定销毁方法
    public void destory() {
        System.out.println("bean对象被销毁");         // ③ 销毁
    }
}
```

```xml
<bean id="an" class="com.msb.pojo.Animal" destroy-method="destory"></bean>
```

### 6.1 生命周期流程

```
┌────────────────┐
│ ① 实例化     │  → 构造器 / 工厂方法
├────────────────┤
│ ② 属性注入   │  → setter / 构造注入
├────────────────┤
│ ③ 初始化     │  → afterPropertiesSet() / init-method
├────────────────┤
│ ④ 使用       │  → getBean() 获取
├────────────────┤
│ ⑤ 销毁       │  → destroy-method / DisposableBean
└────────────────┘
```

| 阶段  | 触发方式                                                    |
| --- | ------------------------------------------------------- |
| 实例化 | 构造器或工厂方法                                                |
| 初始化 | InitializingBean.afterPropertiesSet() 或 init-method     |
| 销毁  | DisposableBean.destroy() 或 destroy-method（需 ac.close()） |

> **注意**：销毁方法只在 scope="singleton" 且容器显式 close() 时触发。prototype 容器不管理销毁。

---

## 7. IoC 注解支持 ★★

> 来源：`SpringMyBatisDemo/applicationContext.xml`、`SpringMyBatisDemo/UserServiceImpl.java`

### 7.1 组件注解

| 注解          | 说明    | 层次         |
| ----------- | ----- | ---------- |
| @Component  | 通用组件  | 任意层        |
| @Service    | 业务层组件 | Service    |
| @Repository | 持久层组件 | DAO        |
| @Controller | 表现层组件 | Controller |

```java
// 默认 bean 名 = 类名首字母小写：userServiceImpl
// 也可自定义名字：
@Service("usi")
public class UserServiceImpl implements UserService { ... }
```

### 7.2 依赖注入注解

```java
@Repository
public class AccountDaoImpl implements AccountDao {
    @Autowired          // 按类型自动注入
    JdbcTemplate jt;

    @Autowired
    @Qualifier("usi")   // 按名称精确指定（配合 @Autowired 使用）
    UserService us;
}
```

| 注解         | 注入方式                         |
| ---------- | ---------------------------- |
| @Autowired | 按类型（byType）注入                |
| @Qualifier | 配合 @Autowired，按 id 指定        |
| @Resource  | JDK 注解，默认 byName，找不到则 byType |

### 7.3 开启注解扫描

```xml
<!-- 必须在 XML 中开启组件扫描 -->
<context:component-scan base-package="com.msb.service,com.msb.mapper,com.msb.test"></context:component-scan>

<!-- 加载外部属性文件 -->
<context:property-placeholder location="classpath:a.properties"></context:property-placeholder>
```

---

## 8. Spring 整合 MyBatis 登录案例 ★★★

> 来源：`SpringMyBatisDemo/`

### 8.1 整合架构

```
┌──────────────────────────────────┐
│         web.xml / Tomcat         │
├──────────────────────────────────┤
│  UserServlet (@WebServlet)       │  ← Controller 层
├──────────────────────────────────┤
│  UserServiceImpl (@Service)      │  ← Service 层
├──────────────────────────────────┤
│  UserMapper (Mapper接口)          │  ← Mapper 层
│  UserMapper.xml (SQL)            │
├──────────────────────────────────┤
│  SqlSessionFactoryBean           │  ← MyBatis-Spring 整合
│  DataSource (DriverManager)      │  ← 数据源
├──────────────────────────────────┤
│  MySQL (数据表)                   |  ← 数据库
└──────────────────────────────────┘
```

### 8.2 Spring XML 核心配置

**applicationContext.xml**

```xml
<!-- ① 数据源(数据库连接) -->
<bean id="dataSource" class="org.springframework.jdbc.datasource.DriverManagerDataSource">
    <property name="driverClassName" value="com.mysql.cj.jdbc.Driver"></property>
    <property name="url" value="jdbc:mysql://localhost:3306/sm?..."></property>
    <property name="username" value="root"></property>
    <property name="password" value="root"></property>
</bean>

<!-- ② SqlSessionFactory -->
<bean id="factory" class="org.mybatis.spring.SqlSessionFactoryBean">
    <property name="dataSource" ref="dataSource"></property>
    <property name="typeAliasesPackage" value="com.msb.pojo"></property>
</bean>

<!-- ③ Mapper 扫描（动态代理生成 Mapper 实现类） -->
<bean class="org.mybatis.spring.mapper.MapperScannerConfigurer">
    <property name="sqlSessionFactoryBeanName" value="factory"></property>
    <property name="basePackage" value="com.msb.mapper"></property>
</bean>

<!-- ④ 注解扫描 -->
<context:component-scan base-package="com.msb.service,com.msb.mapper,com.msb.test"></context:component-scan>
```

### 8.3 三层代码实现

**UserMapper 接口 + XML：**

```java
public interface UserMapper {
    User selectOneUser(String uname, String pwd);
}
```

```xml
<mapper namespace="com.msb.mapper.UserMapper">
    <select id="selectOneUser" resultType="user">
        select * from t_user where username=#{param1} and password=#{param2}
    </select>
</mapper>
```

**UserServiceImpl：**

```java
@Service("usi")
public class UserServiceImpl implements UserService {
    @Autowired
    UserMapper userMapper;

    @Override
    public User selectOneUser(String uname, String pwd) {
        return userMapper.selectOneUser(uname, pwd);
    }
}
```

**UserServlet（前端控制器）：**

```java
@WebServlet("/loginServlet")
public class UserServlet extends HttpServlet {
    private UserService us;

    @Override
    public void init() throws ServletException {
        ApplicationContext ac = new ClassPathXmlApplicationContext("applicationContext.xml");
        us = (UserServiceImpl) ac.getBean("usi");
    }

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp) {
        // 接收参数 → 调用 Service → 判断结果 → 转发/响应
        User user = us.selectOneUser(uname, pwd);
        if (user != null) {
            req.getRequestDispatcher("index.jsp").forward(req, resp);
        } else {
            resp.getWriter().write("登录失败");
        }
    }
}
```

### 8.4 整合流程总结

| 步骤 | 关键组件 |
|------|---------|
| 1. 数据源 | DriverManagerDataSource |
| 2. SqlSessionFactory | SqlSessionFactoryBean |
| 3. Mapper 代理 | MapperScannerConfigurer → 动态代理生成实现类 |
| 4. 注解扫描 | context:component-scan → @Service @Autowired |
| 5. Servlet 入口 | @WebServlet → init() 中加载 Spring 容器 |

---

## 9. 易错/薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| lazy-init 只对 singleton 生效 | scope="singleton" lazy-init="true" | 对 prototype 设置 lazy-init | prototype 本身就是延迟创建 |
| prototype Bean 生命周期 | Spring 只创建不管理销毁 | 期望 close() 时销毁 prototype | prototype 创建后交予调用者，容器不再追踪 |
| @Autowired 按类型注入 | 同类型只有一个 Bean 时正常 | 同类型多个 Bean 时报错 | 需配合 @Qualifier 指定 id |
| MapperScannerConfigurer 属性 | sqlSessionFactoryBeanName（字符串值） | sqlSessionFactory（ref 方式） | Spring 要求用 BeanName 避免提前初始化 |
| 静态工厂方法 | 指定 class + factory-method | 加 factory-bean | 静态方法无需实例化工厂对象 |

---

## 10. 知识点辨析

### 10.1 @Component vs @Service vs @Repository

| 维度 | @Component | @Service | @Repository |
|------|-------------|-----------|---------------|
| 语义 | 通用组件 | 业务层 | 持久层 |
| 功能 | 基础 Bean 注册 | 同 Component + 业务语义 | 同 Component + 异常转换 |
| 使用建议 | 不确定层次时 | Service 层 | DAO 层 |

### 10.2 @Autowired vs @Resource

| 维度 | @Autowired | @Resource |
|------|-------------|-------------|
| 来源 | Spring | JDK（javax.annotation） |
| 默认策略 | byType | byName → byType |
| 配合注解 | @Qualifier 指定名称 | name 属性指定名称 |
| 是否必须 | required=false 可选 | 默认必须 |

### 10.3 构造注入 vs 设置注入

| 维度 | 构造注入 | 设置注入 |
|------|---------|---------|
| 时机 | 对象创建时 | 创建后调用 setter |
| 不可变 | ✅ 支持 final | ❌ 不支持 |
| 循环依赖 | ❌ 无法解决 | ✅ Spring 三级缓存解决 |
| 适用 | 必须依赖 | 可选依赖 |

### 10.4 singleton vs prototype

| 维度 | singleton | prototype |
|------|-----------|-----------|
| 创建时机 | 容器启动时（或 lazy 延迟） | 每次 getBean() |
| 实例数 | 1 个 | N 个 |
| 生命周期 | 容器管理全生命周期 | 容器只创建，不销毁 |
| 适用 | 无状态 Bean（Service/DAO） | 有状态 Bean |

---

> 📂 对应代码：`Spring6`  
> 📄 课件来源：01-课件/16-Spring IOC DI - 整合MyBatis.pdf
