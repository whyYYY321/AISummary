
# Spring JDBC 与事务管理 知识总结 - 2026-07-28 ★★

## Wiki-Link 连接表
| 源文件 | 关联 |
|--------|------|
| [JavaEE 学习路径](/java/) | MOC 枢纽页 |
| [Spring IoC & DI](/java/spring-ioc-di) | 前置：IoC/DI 容器 |
| [Spring AOP](/java/spring-aop) | 前置：AOP（事务底层基于 AOP） |

---

## 1. Spring JDBC 概述 ★

Spring JDBC 是 Spring 框架对 JDBC 的封装，核心是 **`JdbcTemplate`** 模板类。

| 维度   | 原生 JDBC                                 | JdbcTemplate                            |
| ---- | --------------------------------------- | --------------------------------------- |
| 连接管理 | 手动获取/关闭 Connection                      | 自动管理（由 DataSource 提供）                   |
| 异常处理 | 检查型 SQLException                        | 统一转为 Spring 的 DataAccessException（非检查型） |
| 资源释放 | 手动 close ResultSet/Statement/Connection | 自动释放                                    |
| 代码量  | 大量样板代码                                  | 简洁，关注 SQL 和参数即可                         |

> 来源：`SpringJDBC011/applicationContext.xml`

---

## 2. DataSource 与 JdbcTemplate 配置 ★

> 来源：`SpringJDBCDemo01/src/main/resources/applicationContext.xml`

### 2.1 引入外部属性文件

```xml
<!-- 加载 db.properties，后续可用 ${...} 占位符引用 -->
<context:property-placeholder location="db.properties"></context:property-placeholder>
```

### 2.2 配置 C3P0 数据源

```xml
<bean id="dataSource" class="com.mchange.v2.c3p0.ComboPooledDataSource">
    <property name="driverClass" value="${jdbc.driver}"></property>
    <property name="jdbcUrl" value="${jdbc.url}"></property>
    <property name="user" value="${jdbc.user}"></property>
    <property name="password" value="${jdbc.password}"></property>
</bean>
```

### 2.3 配置 JdbcTemplate

```xml
<bean id="jdbcTemplate" class="org.springframework.jdbc.core.JdbcTemplate">
    <property name="dataSource" ref="dataSource"></property>
</bean>
```

### 2.4 db.properties

```properties
jdbc.driver=com.mysql.cj.jdbc.Driver
jdbc.url=jdbc:mysql://127.0.0.1:3306/sj?useSSL=false&useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Shanghai
jdbc.user=root
jdbc.password=root
```

---

## 3. JdbcTemplate CRUD 操作 ★★

> 来源：`SpringJDBC011/src/test/.../SpringJdbcTest01.java`、`SpringJDBCDemo01/src/main/.../AccountDaoImpl.java`

### 3.1 查询单值（queryForObject）

```java
@Autowired
private JdbcTemplate jdbcTemplate;

// 无参：查询总记录数
String sql = "select count(1) from tb_account";
Integer total = jdbcTemplate.queryForObject(sql, Integer.class);

// 有参：按 userId 查询
String sql2 = "select count(1) from tb_account where user_id = ?";
Integer total2 = jdbcTemplate.queryForObject(sql2, Integer.class, 1);
```

### 3.2 查询单个对象（queryForObject + RowMapper）

```java
String sql = "select * from tb_account where account_id = ?";
Account account = jdbcTemplate.queryForObject(sql,
    (ResultSet rs, int rowNum) -> {
        Account a = new Account();
        a.setAccountId(rs.getInt("account_id"));
        a.setAccountName(rs.getString("account_name"));
        // ...其他字段
        return a;
    }, accountId);
```

### 3.3 查询列表（query + RowMapper）

```java
String sql = "select * from tb_account where user_id = ?";
List<Account> list = jdbcTemplate.query(sql,
    (ResultSet rs, int rowNum) -> {
        Account a = new Account();
        a.setAccountId(rs.getInt("account_id"));
        // ...其他字段
        return a;
    }, userId);
```

> **RowMapper**：将结果集每一行映射为 Java 对象，Lambda 方式最简洁。

### 3.4 增删改（update）

```java
// 新增
String sql = "insert into tb_account (...) values (?,?,?,?,now(),now(),?)";
Object[] objs = {name, type, money, remark, userId};
int row = jt.update(sql, objs);

// 更新
String sql2 = "update tb_account set account_name = ? where account_id = ?";
int row2 = jt.update(sql2, name, id);

// 删除
String sql3 = "delete from tb_account where account_id = ?";
int row3 = jt.update(sql3, accountId);
```

| 操作 | 方法 | 返回 |
|------|------|------|
| 增/删/改 | `update(String sql, Object... args)` | 受影响行数 int |
| 查询单值 | `queryForObject(String sql, Class<T> type, Object... args)` | 单值 T |
| 查询单对象 | `queryForObject(String sql, RowMapper<T>, Object... args)` | 对象 T |
| 查询列表 | `query(String sql, RowMapper<T>, Object... args)` | `List<T>` |

---

## 4. 批量操作 ★★

> 来源：`AccountDaoImpl.addAccountBatch()` / `updateAccountBatch()` / `deleteAccountBatch()`

```java
// 批量新增
String sql = "insert into tb_account (...) values (?,?,?,?,now(),now(),?)";
int[] nums = jt.batchUpdate(sql, new BatchPreparedStatementSetter() {
    @Override
    public void setValues(PreparedStatement ps, int i) throws SQLException {
        Account account = accounts.get(i);
        ps.setString(1, account.getAccountName());
        ps.setString(2, account.getAccountType());
        // ...
    }

    @Override
    public int getBatchSize() {
        return accounts.size();  // 总批次数
    }
});
// 返回nums.length  影响的记录条数
```

| 方法 | 说明 |
|------|------|
| `setValues(ps, i)` | 为每一条记录设置参数，`i` 为当前记录的索引 |
| `getBatchSize()` | 返回总共操作的记录数 |

---

## 5. 获取自增主键（KeyHolder） ★★

> 来源：`AccountDaoImpl.addAccountReturnKey()`

```java
String sql = "insert into tb_account (...) values (?,?,?,?,now(),now(),?)";

KeyHolder keyHolder = new GeneratedKeyHolder();

jt.update(con -> {
    // 预编译 SQL，并指定 RETURN_GENERATED_KEYS
    PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
    ps.setString(1, account.getAccountName());
    ps.setString(2, account.getAccountType());
    // ...
    return ps;
}, keyHolder);

// 获取生成的主键值
int key = keyHolder.getKey().intValue();
```

| 组件                                 | 作用                         |
| ---------------------------------- | -------------------------- |
| `GeneratedKeyHolder`               | 持有自动生成的主键                  |
| `Statement.RETURN_GENERATED_KEYS`  | 告诉 JDBC 返回自增主键             |
| `PreparedStatementCreator`（Lambda） | 创建 PreparedStatement 并设置参数 |

---

## 6. 动态 SQL 拼接 ★

> 来源：`AccountDaoImpl.queryAccountByParams()`

```java
List<Object> params = new ArrayList<>();
String sql = "select * from tb_account where 1=1";

if (userId != null) {
    sql += " and user_id = ?";
    params.add(userId);
}
if (accountName != null && !"".equals(accountName)) {
    sql += " and account_name like concat('%',?,'%')";
    params.add(accountName);
}
if (createTime != null && !"".equals(createTime)) {
    sql += " and create_time < ?";
    params.add(createTime);
}

// 将集合转为数组
Object[] objects = params.toArray();
List<Account> list = jt.query(sql, rowMapper, objects);
```

> **技巧**：`where 1=1` 保证后续条件都能以 `and` 开头，避免判断第一个条件是否要加 `where`。

---

## 7. Spring 整合 JUnit4 ★

> 来源：`SpringJdbcTest01.java` / `BaseTest.java`

```java
@RunWith(SpringJUnit4ClassRunner.class)           // 使用 Spring 整合 JUnit4 的类启动测试
@ContextConfiguration(locations = "classpath:applicationContext.xml")  // 加载配置文件
public class SpringJdbcTest01 {
    @Autowired
    private JdbcTemplate jdbcTemplate;  // 容器中的 Bean 可直接注入

    @Test
    public void testQueryCount() { ... }
}
```

| 注解 | 作用 |
|------|------|
| `@RunWith(SpringJUnit4ClassRunner.class)` | 用 Spring 的 Runner 启动测试（JUnit 4.12+） |
| `@ContextConfiguration(locations = "...")` | 指定 Spring 配置文件路径（必须含 `classpath:`） |

> **抽取 BaseTest**：将公共注解抽取到父类，子类直接继承即可。

```java
@RunWith(SpringJUnit4ClassRunner.class)
@ContextConfiguration(locations = "classpath:applicationContext.xml")
public class BaseTest { }

// 子类
public class TestTX01 extends BaseTest {
    @Autowired
    private AccountService as;
    // ...
}
```

---

## 8. Spring 事务管理 ★★★

> 来源：`SpringTX/applicationContext.xml`、`AccountService.java`

### 8.1 什么是事务

**事务**是一组不可分割的操作单元，要么全部成功，要么全部失败回滚（ACID）。

### 8.2 配置事务管理器

```xml
<!-- 数据源事务管理器 -->
<bean id="transactionManager" class="org.springframework.jdbc.datasource.DataSourceTransactionManager">
    <property name="dataSource" ref="dataSource"></property>
</bean>
```

### 8.3 声明式事务（XML）

```xml
<!-- 事务通知 -->
<tx:advice id="t" transaction-manager="transactionManager">
    <tx:attributes>
        <tx:method name="update*" timeout="5" 
                   no-rollback-for="java.lang.ArithmeticException" 
                   propagation="REQUIRED" isolation="DEFAULT"/>
    </tx:attributes>
</tx:advice>

<!-- 事务切面：将通知织入 service 层方法 -->
<aop:config>
    <aop:pointcut id="pt" expression="execution(* com.msb.service.*.*(..))"/>
    <aop:advisor advice-ref="t" pointcut-ref="pt"/>
</aop:config>
```

| `<tx:method>` 属性  | 说明                  |
| ----------------- | ------------------- |
| `name`            | 方法名匹配模式（支持 `*` 通配符） |
| `propagation`     | 事务传播行为              |
| `isolation`       | 隔离级别                |
| `timeout`         | 超时时间（秒）             |
| `read-only`       | 是否只读                |
| `rollback-for`    | 指定哪些异常回滚            |
| `no-rollback-for` | 指定哪些异常不回滚           |

### 8.4 注解式事务（推荐）★★★

**启用事务注解扫描**：

```xml
<tx:annotation-driven></tx:annotation-driven>
```

**在业务方法上加 `@Transactional`**：

```java
@Service
public class AccountService {
    @Autowired
    private AccountDao ad;

    @Transactional(propagation = Propagation.REQUIRED)
    public int updateAccount(Integer outid, Integer inid, Double money) {
        // 账户A 支出
        ad.outAccount(outid, money);
        // 若此处异常，前面操作自动回滚
        // int a = 1 / 0;
        // 账户B 收入
        ad.inAccount(inid, money);
        return 1;
    }
}
```

### 8.5 @Transactional 注解详解 ★★★

| 属性 | 说明 | 可选值 |
|------|------|--------|
| `propagation` | 事务传播行为 | REQUIRED, REQUIRES_NEW, SUPPORTS 等 |
| `isolation` | 隔离级别 | DEFAULT, READ_UNCOMMITTED, READ_COMMITTED, REPEATABLE_READ, SERIALIZABLE |
| `timeout` | 超时时间（秒） | 默认 -1（永不超时） |
| `readOnly` | 只读事务 | true/false |
| `rollbackFor` | 触发回滚的异常类 | Exception.class 等 |
| `noRollbackFor` | 不触发回滚的异常类 | ArithmeticException.class 等 |

### 8.6 事务传播行为（Propagation）★★

| 传播行为 | 说明 |
|----------|------|
| **REQUIRED**（默认） | 有事务则加入，没有则新建（最常用） |
| REQUIRES_NEW | 总是新建事务，挂起当前事务 |
| SUPPORTS | 有事务则加入，没有则非事务运行 |
| NOT_SUPPORTED | 非事务运行，挂起当前事务 |
| MANDATORY | 必须在事务中，否则抛异常 |
| NEVER | 非事务运行，有事务则抛异常 |
| NESTED | 嵌套事务 |

> **重点**：`REQUIRED` 是默认也是最常用的。转账场景中，若中间抛异常，整个方法回滚。

### 8.7 声明式事务原理 ★★

声明式事务的底层是 **AOP**（`tx:advice` + `aop:config` 或 `@Transactional` + `tx:annotation-driven`）：
- Spring 为带 `@Transactional` 的 Bean 生成代理对象
- 代理对象在方法前后执行事务管理（开启/提交/回滚）
- 内部通过 `DataSourceTransactionManager` 管理 Connection

---

## 9. 项目构建架构

### 9.1 Maven 多模块聚合

> 来源：父级 `pom.xml`

```xml
<groupId>com.msb</groupId>
<artifactId>Spring6</artifactId>
<version>1.0-SNAPSHOT</version>
<packaging>pom</packaging>
<modules>
    <module>SpringJDBC011</module>
    <module>SpringJDBCDemo01</module>
    <module>SpringTX</module>
    <!-- ...其他模块 -->
</modules>
```

### 9.2 模块分层架构（以 SpringTX 为例）

```
SpringTX/
├── pom.xml                            # 子模块 POM（继承父 POM）
└── src/
    ├── main/
    │   ├── java/com/msb/
    │   │   ├── pojo/Account.java      # 实体层：数据库表映射（POJO）
    │   │   ├── dao/
    │   │   │   ├── AccountDao.java     # DAO 接口：定义数据访问规范
    │   │   │   └── impl/
    │   │   │       └── AccountDaoImpl.java  # DAO 实现：@Repository + JdbcTemplate
    │   │   └── service/
    │   │       └── AccountService.java      # 业务层：@Service + @Transactional
    │   └── resources/
    │       ├── applicationContext.xml  # Spring 主配置
    │       └── db.properties           # 数据库连接配置
    └── test/
        └── java/com/msb/test/
            ├── BaseTest.java           # 测试基类（JUnit4 + Spring 整合）
            └── TestTX01.java           # 具体测试类
```

### 9.3 三层架构职责

| 层 | 包 | 注解 | 职责 |
|----|-----|------|------|
| **实体层** | `pojo` | 无 | 数据库表 → Java 对象（ORM 映射） |
| **数据访问层** | `dao` | `@Repository` | 封装数据库 CRUD，使用 JdbcTemplate |
| **业务层** | `service` | `@Service` + `@Transactional` | 业务逻辑 + 事务管理 |

### 9.4 依赖注入链路

```
applicationContext.xml
    │
    ├── dataSource (C3P0) ← db.properties
    │       │
    │       └── jdbcTemplate.setDataSource(dataSource)
    │               │
    │               ├── @Autowired → AccountDaoImpl (JdbcTemplate)
    │               │
    │               └── @Autowired → AccountService (AccountDao)
    │                       │
    │                       └── @Transactional
    │
    ├── transactionManager.setDataSource(dataSource)
    │
    └── tx:annotation-driven (启用 @Transactional)
```

---

## 10. 易错/薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| `tx:annotation-driven` 忘记配置 | XML 中必须配置 `<tx:annotation-driven/>` | 只加 `@Transactional` 不加 XML 配置 | Spring 不会扫描事务注解，事务不生效 |
| `@Transactional` 方法非 public | 必须标注在 **public** 方法上 | 标注在 private/protected 方法上 | Spring AOP 代理只能拦截 public 方法 |
| 同类方法调用事务失效 | 通过注入的代理对象调用 | 同类中 `this.method()` 调用 | `this` 是原始对象，不是代理，不触发 AOP |
| `rollbackFor` 默认只回滚 RuntimeException | 检查型异常需显式配置 | 认为所有异常都会回滚 | Spring 默认对 RuntimeException/Error 回滚 |
| `queryForObject` 查不到数据 | 无记录时抛 EmptyResultDataAccessException | 认为返回 null | 需用 try-catch 处理或改用 query |
| `KeyHolder` 获取主键失败 | `ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)` | `ps = con.prepareStatement(sql)` | 缺少第二个参数，不会返回自增主键 |
| 批量操作 `getBatchSize` 返回错误 | 返回 `list.size()` 或 `array.length` | 返回固定数字 | 与实际数据量不匹配导致执行异常 |

---

## 11. 知识点辨析

### 11.1 JdbcTemplate vs MyBatis

| 维度 | JdbcTemplate | MyBatis |
|------|-------------|---------|
| SQL 定位 | 代码中写 SQL | XML/注解中写 SQL |
| 结果映射 | 手动 RowMapper/Lambda | 自动映射（resultMap/resultType） |
| 动态 SQL | 手动拼接 | 标签 `<if>` `<where>` `<foreach>` |
| 适用场景 | 简单 SQL、小项目 | 复杂查询、大型项目 |
| 学习成本 | 低 | 中 |

### 11.2 编程式事务 vs 声明式事务

| 维度 | 编程式事务 | 声明式事务 |
|------|-----------|-----------|
| 实现 | `TransactionTemplate` / 手动 `commit/rollback` | `@Transactional` / XML `<tx:advice>` |
| 侵入性 | 高（代码中写事务逻辑） | 低（注解/配置即完成） |
| 灵活性 | 高（精确控制） | 中 |
| 推荐度 | 少用 | ★ 推荐 |

### 11.3 `@Transactional` vs `<tx:advice>`

| 维度 | 注解 `@Transactional` | XML `<tx:advice>` |
|------|----------------------|--------------------|
| 配置方式 | 注解 + `tx:annotation-driven` | XML 声明 |
| 粒度 | 方法级 | 通配符匹配 |
| 直观性 | 高（直接看方法） | 低（需查 XML） |
| 推荐度 | ★★ 推荐 | 少用 |

### 11.4 REQUIRED vs REQUIRES_NEW

| 维度 | REQUIRED | REQUIRES_NEW |
|------|----------|--------------|
| 已有事务时 | 加入当前事务 | 挂起当前，新建事务 |
| 回滚影响 | 一起回滚 | 独立提交/回滚 |
| 适用场景 | 大多数业务 | 日志记录（独立于业务事务） |

---

> 📁 对应代码：`day16-day18-Spring\SpringJDBC011`、`SpringJDBCDemo01`、`SpringTX`
> 📄 课件来源：01-课件/17-Spring JDBC - 事务.pdf
