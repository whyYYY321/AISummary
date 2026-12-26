
# SpringBoot 知识总结 - 2026-08-03 ★★★

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [JavaEE 学习路径](/java/) | MOC 枢纽页 |
| [SpringMVC](/java/springmvc) | 前置：SpringMVC |
| [Spring JDBC 与事务](/java/spring-jdbc-tx) | 前置：JDBC/事务 |
| [Spring IoC & DI](/java/spring-ioc-di) | 前置：IoC/DI |

---

## 1. SpringBoot 概述 ★★★

> 来源：21-SpringBoot第一天.pdf、SpringBootDemo01、SpringBootDemoQuick

### 1.1 什么是 SpringBoot

Spring Boot 是 Spring 公司的顶级项目，号称"零 XML 配置的 Spring 框架"，本质是对 Spring 的更深层封装（自动配置），并不是一门新技术。

| 原 Spring/SpringMVC 痛点 | SpringBoot 解决方式 |
|---|---|
| 配置文件多（applicationContext.xml、springmvc.xml、web.xml） | 零 XML，少量配置写入 properties/yml |
| 依赖版本手动管理，易冲突 | 启动器（Starter）+ 父项目版本仲裁 |
| 依赖插件/外部 Tomcat | 内嵌 Tomcat（默认端口 8080），jar 直接运行 |
| 需要 WAR 包部署 | 内嵌容器，`java -jar` 即可部署 |

### 1.2 启动器（Starter）概念

启动器本质就是一个依赖（Maven POM），把某一技术场景相关的多个 jar 包 + 自动配置封装在一起：

- 官方启动器命名：`spring-boot-starter-xxxx`（如 `spring-boot-starter-web`）
- 第三方启动器命名：`xxxx-spring-boot-starter`（如 `mybatis-spring-boot-starter`）
- 作用：导入一个启动器 = 导入整组依赖 + 版本统一 + 自动配置生效；以后整合任何技术，首先考虑导入对应启动器

### 1.3 版本选择

| 版本类型 | 含义 | 能否用于工作 |
|---|---|---|
| SNAPSHOT | 快照版/开发版 | 不能用 |
| CURRENT | 最新版，不一定稳定 | 慎用 |
| GA | General Availability 正式发布版 | 必选 |
| PRE | 里程碑版 | 慎用 |

### 1.4 启动类 @SpringBootApplication ★★★

```java
@SpringBootApplication  // = @SpringBootConfiguration + @EnableAutoConfiguration + @ComponentScan
public class MyApplication {
    public static void main(String[] args) {
        // 以该类为参照，扫描同包或子包中的注解
        SpringApplication.run(MyApplication.class, args);
    }
}
```

| 组成注解 | 作用 |
|---|---|
| @SpringBootConfiguration | 内含 @Configuration，启动类即 IOC 容器配置类 |
| @EnableAutoConfiguration | 开启自动配置：@Import(AutoConfigurationImportSelector.class)，从 META-INF/spring/...AutoConfiguration.imports 批量导入 142 个自动配置类，按 @ConditionalOnXxx 按需生效 |
| @ComponentScan | 扫描启动类同包及子包注解（@Controller/@Service/@Repository 等） |

> 注意事项：启动类必须放在包的根目录下（如 com.msb），否则扫描不到 Controller/Service/Mapper。

---

## 2. SpringBoot 配置文件 ★★

> 来源：21-SpringBoot第一天.pdf、SpringBootDemoQuick

### 2.1 全局配置文件

- 文件名必须是 `application`，支持 `.properties` / `.yml` / `.yaml` 三种格式
- 官方推荐 YML 格式，yaml 与 yml 无区别

```yaml
server:
  port: 8888                 # 配置 Tomcat 监听端口（默认 8080）
  servlet:
    context-path: /hello     # 配置项目上下文路径（默认 /）
```

```properties
server.port=8888
server.servlet.context-path=/hello
```

> 注意事项：key 不能随便写，需参照官方 API：https://docs.spring.io/spring-boot/docs/current/reference/html/application-properties.html

### 2.2 配置文件加载顺序

| 场景 | 规则 |
|---|---|
| 同一目录下 properties 与 yml 共存 | 先读 properties；相同属性 properties 优先，不同属性合并生效 |
| 不同目录（8 个位置） | config/ 优先于项目根目录，再优先于 resources（classpath），最后 resources/config |

### 2.3 多环境切换（Profile）

```yaml
# 主配置 application.yml
spring:
  profiles:
    active: dev    # 切换环境：dev / test / prod
```

按 `application-{profile}.yml` 命名（如 `application-dev.yml`），通过 `spring.profiles.active` 动态切换。

### 2.4 resources 目录结构

| 目录 | 作用 |
|---|---|
| static | 静态资源（图片/js/css/html），访问路径不加 static 前缀，不会被服务器解析 |
| templates | 视图页面（Thymeleaf/FreeMarker），不能直接 URL 访问，必须先走控制器（类似 WEB-INF） |
| config | 可选目录，放置配置文件（非默认自带） |

> 注意事项：IDEA 中 static 下静态资源修改后有时不生效，需 Maven 面板 clean 后重新编译；浏览器访问前先 Ctrl+F5 清缓存。
---

## 3. 依赖总览：SpringBoot 整合各技术所需依赖 ★★★

> 来源：21-SpringBoot第一天.pdf、22-SpringBoot第二天.pdf、day21-day22_SpringBoot 各模块 pom.xml

### 3.1 依赖速查表

| 整合技术          | 依赖坐标                                                       | 版本          | 作用                                                                |
| ------------- | ---------------------------------------------------------- | ----------- | ----------------------------------------------------------------- |
| Web 开发        | `org.springframework.boot:spring-boot-starter-web`         | 父项目管理       | 内嵌 Tomcat + SpringMVC + JSON(Jackson)，Web 开发基础启动器                 |
| 单元测试          | `org.springframework.boot:spring-boot-starter-test`        | 父项目管理       | JUnit5 + MockMvc，scope=test                                       |
| MyBatis       | `org.mybatis.spring.boot:mybatis-spring-boot-starter`      | 3.0.2（自写）   | 整合 MyBatis：自动配置 SqlSessionFactory、Mapper 代理                       |
| MyBatis 测试    | `org.mybatis.spring.boot:mybatis-spring-boot-starter-test` | 3.0.2（自写）   | Mapper 层测试，scope=test                                             |
| MySQL 驱动      | `com.mysql:mysql-connector-j`                              | 父项目管理       | JDBC 驱动，scope=runtime                                             |
| Lombok        | `org.projectlombok:lombok`                                 | 父项目管理       | 简化实体类（@Data/@AllArgsConstructor/@NoArgsConstructor），optional=true |
| Druid 连接池     | `com.alibaba:druid-spring-boot-starter`                    | 1.2.11（自写）  | 数据库连接池 + 监控控制台                                                    |
| Thymeleaf     | `org.springframework.boot:spring-boot-starter-thymeleaf`   | 父项目管理       | 官方推荐模板引擎（代替 JSP）                                                  |
| FreeMarker    | `org.springframework.boot:spring-boot-starter-freemarker`  | 父项目管理       | 模板引擎                                                              |
| PageHelper 分页 | `com.github.pagehelper:pagehelper-spring-boot-starter`     | 1.4.6（自写）   | MyBatis 分页插件                                                      |
| MyBatis-Plus  | `com.baomidou:mybatis-plus-boot-starter`                   | 3.5.3.1（自写） | MyBatis 增强：BaseMapper/IService/QueryWrapper/分页                    |
| API 文档        | `org.springdoc:springdoc-openapi-starter-webmvc-ui`        | 自写          | 生成 OpenAPI/Swagger 文档（代替已停更的 springfox）                           |
| 热部署           | `org.springframework.boot:spring-boot-devtools`            | 父项目管理       | 修改代码自动快速重启，runtime + optional=true                                |
| 数据校验          | `org.springframework.boot:spring-boot-starter-validation`  | 父项目管理       | 参数校验（Hibernate Validator），Boot2.3 起独立成 starter                    |
| War 部署        | `org.springframework.boot:spring-boot-starter-tomcat`      | 父项目管理       | 排除内嵌 Tomcat，scope=provided                                        |
| 打包插件          | `org.springframework.boot:spring-boot-maven-plugin`        | 父项目管理       | 打可执行 jar 包                                                        |

### 3.2 版本管理机制 ★★

- 项目继承父工程 `spring-boot-starter-parent`，其父工程 `spring-boot-dependencies` 内置大部分技术版本（版本仲裁中心），所以 `spring-boot-starter-*`、`mysql-connector-j`、`lombok` 等无需写版本号
- 第三方依赖（MyBatis/MyBatis-Plus/Druid/PageHelper/SpringDoc）父项目未管理，必须自行声明版本
- 想覆盖父项目版本 → 利用 Maven 就近原则，在自己 pom 中指定版本即可

> 注意事项：SpringBoot3 整合 PageHelper 必须使用 1.4.6 以上版本，否则不生效；依赖版本选错会造成不兼容，严重阻碍开发进度。

---

## 4. 案例详解：SpringBoot 整合 MyBatis ★★★

> 来源：SpringBootM3、SpringBootMybatisDemo01、SpringBootM7（课件 CRUD 案例）

### 4.1 依赖（pom.xml）

```xml
<!--Spring启动器：web开发起步依赖-->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
<!--Mybatis启动器（第三方，需指定版本）-->
<dependency>
    <groupId>org.mybatis.spring.boot</groupId>
    <artifactId>mybatis-spring-boot-starter</artifactId>
    <version>3.0.2</version>
</dependency>
<!--MySQL驱动（父项目管理版本）-->
<dependency>
    <groupId>com.mysql</groupId>
    <artifactId>mysql-connector-j</artifactId>
    <scope>runtime</scope>
</dependency>
<!--Lombok：简化 JavaBean 编写-->
<dependency>
    <groupId>org.projectlombok</groupId>
    <artifactId>lombok</artifactId>
    <optional>true</optional>
</dependency>
```

> 注意事项：使用 Lombok 需 IDEA 安装插件并勾选 Enable annotation processing（Settings -> Compiler -> Annotation Processors），否则注解不生效。

### 4.2 配置文件（application.yml）

```yaml
spring:
  datasource:
    type: com.alibaba.druid.pool.DruidDataSource  # 可选：底层使用 Druid 连接池
    driver-class-name: com.mysql.cj.jdbc.Driver
    url: jdbc:mysql://127.0.0.1:3306/msbsys?characterEncoding=utf8&useSSL=false&serverTimezone=Asia/Shanghai
    username: root
    password: root

mybatis:
  mapper-locations: classpath:mapper/*.xml   # 扫描 resources/mapper 下的 XML 映射文件
  type-aliases-package: com.msb.pojo          # 实体类包别名，XML 中可直接写 resultType="User"

# 只开启 Mapper 层 SQL 日志（不改变日志类型和规则）
logging:
  level:
    com.msb.mapper: trace
```

| 配置项 | 作用 |
|---|---|
| spring.datasource.* | 数据源配置（驱动、URL、用户名、密码） |
| mybatis.mapper-locations | XML 映射文件位置（XML 方式必配，注解方式可省） |
| mybatis.type-aliases-package | 实体类包别名，resultType 可省略包名 |

### 4.3 实体类（Lombok 简化）

```java
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {
    private Integer uid;
    private String uname;
    private String pwd;
    private String realname;
    private Integer identity;
}
```

### 4.4 Mapper 层：注解方式 vs XML 方式

**方式一：注解配置（接口上写 SQL，无需 XML）**

```java
public interface UserMapper {
    @Select("select * from t_user")
    List<User> selectAllUsers();
}
```

**方式二：XML 配置（推荐用于复杂 SQL）**

```java
public interface UserMapper {
    List<User> selectAllUsers();   // 接口只声明方法
}
```

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE mapper
        PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
        "https://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="com.msb.mapper.UserMapper">
    <!-- namespace 必须是接口全限定名，id 必须是接口方法名 -->
    <select id="selectAllUsers" resultType="User">
        select * from t_user
    </select>
</mapper>
```

| 注意点 | 说明 |
|---|---|
| XML 放 resources/mapper 下 | 必须配置 `mybatis.mapper-locations`，否则找不到 |
| XML 放 src/main/java 同包下 | 需在 pom 配置资源拷贝插件把 `**/*.xml` 打进 classpath（不推荐） |
| XML 文件名 | 与接口分开后名字随意，靠 namespace 关联，不必同名 |
| resultType | 配置别名包后可写 `User`，否则写全限定名 `com.msb.pojo.User` |

### 4.5 启动类扫描 Mapper

```java
@SpringBootApplication
@MapperScan("com.msb.mapper")   // 扫描整个 mapper 包，生成 Mapper 代理对象
public class SpringBootMybatisDemo01Application {
    public static void main(String[] args) {
        SpringApplication.run(SpringBootMybatisDemo01Application.class, args);
    }
}
```

> 注意事项：也可以在 Mapper 接口上加 @Mapper，但只对该接口生效；推荐 @MapperScan 一次扫描整个包。

### 4.6 Service 层

```java
@Service
public class UserServiceImpl implements UserService {
    @Autowired
    private UserMapper userMapper;   // 注入 Mapper 代理对象

    @Override
    public List<User> findAllUsers() {
        return userMapper.selectAllUsers();
    }
}
```

### 4.7 Controller 层

```java
@Controller
public class UserController {
    @Autowired
    private UserService userService;

    @RequestMapping("/findAll")
    @ResponseBody   // 将方法返回值转成 JSON 响应
    public List<User> findAll() {
        return userService.findAllUsers();
    }
}
```

访问 `http://localhost:8080/findAll` 返回 JSON，整个整合流程与之前 SSM 相比零 XML 配置。

### 4.8 CRUD 完整案例（RESTful）★

```java
public interface UserMapper {
    User selectOneUser(Integer uid);   // 查询一条
    int save(User user);               // 保存
    int update(User user);             // 更新
    int delete(Integer uid);           // 删除
}
```

```xml
<select id="selectOneUser" parameterType="int" resultType="User">
    select * from t_user where uid = #{arg0}
</select>
<insert id="save" parameterType="User">
    insert into t_user (uid,uname,pwd) values (#{uid},#{uname},#{pwd})
</insert>
<update id="update" parameterType="User">
    update t_user set uname=#{uname},pwd=#{pwd} where uid=#{uid}
</update>
<delete id="delete" parameterType="int">
    delete from t_user where uid=#{arg0}
</delete>
```

```java
@Controller
public class UserController {
    @Autowired
    private UserService userService;

    @GetMapping("/user/{uid}")          // 查询：GET /user/1
    @ResponseBody
    public User select(@PathVariable Integer uid) { ... }

    @PostMapping("/user")               // 新增：@RequestBody 接收 JSON
    @ResponseBody
    public int save(@RequestBody User user) { ... }

    @PutMapping("/user")                // 修改
    @ResponseBody
    public int update(@RequestBody User user) { ... }

    @DeleteMapping("/user/{uid}")       // 删除
    @ResponseBody
    public int delete(@PathVariable Integer uid) { ... }
}
```

> 注意事项：Mapper 方法单参数时，XML 参数占位符用 `#{arg0}`（或 `#{param1}`）；实体参数直接写属性名 `#{uname}`。

## 5. 案例详解：SpringBoot 整合 MyBatis-Plus ★★★

> 来源：22-SpringBoot第二天.pdf（SpringBootM12 案例）；原则：只增强不改变

### 5.1 依赖（pom.xml）

```xml
<!--web启动器-->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
<!--mysql驱动依赖-->
<dependency>
    <groupId>com.mysql</groupId>
    <artifactId>mysql-connector-j</artifactId>
    <scope>runtime</scope>
</dependency>
<!--lombok依赖-->
<dependency>
    <groupId>org.projectlombok</groupId>
    <artifactId>lombok</artifactId>
    <optional>true</optional>
</dependency>
<!--mybatis-plus启动器（第三方，需指定版本）-->
<dependency>
    <groupId>com.baomidou</groupId>
    <artifactId>mybatis-plus-boot-starter</artifactId>
    <version>3.5.3.1</version>
</dependency>
<!--druid连接池-->
<dependency>
    <groupId>com.alibaba</groupId>
    <artifactId>druid-spring-boot-starter</artifactId>
    <version>1.2.11</version>
</dependency>
```

### 5.2 配置文件

```yaml
spring:
  datasource:
    type: com.alibaba.druid.pool.DruidDataSource
    driver-class-name: com.mysql.cj.jdbc.Driver
    url: jdbc:mysql://localhost:3306/msbsys?serverTimezone=Asia/Shanghai&useSSL=false&characterEncoding=utf8
    username: root
    password: root
    druid:
      initial-size: 5          # 初始化连接数
      max-active: 30           # 最大连接数
      min-idle: 5              # 最小连接数
      max-wait: 60000          # 获取连接最大等待时间(ms)
      validation-query: SELECT 1 FROM DUAL
      filters: stat,wall,slf4j # SQL监控/防火墙/日志
      stat-view-servlet:
        login-username: admin
        login-password: admin
        url-pattern: /druid/*
        enabled: true

mybatis:
  type-aliases-package: com.msb.pojo   # 起别名
  # mapper-locations 可省略：MP 使用 BaseMapper 无需手写 XML
```

> 注意事项：MyBatis-Plus 配置方式与 MyBatis 一致（数据源、别名等）；使用 BaseMapper 后无需再配 mapper-locations，除非有自定义 XML。

### 5.3 实体类（表/字段映射注解）

```java
@Data
@NoArgsConstructor
@AllArgsConstructor
@TableName("t_user")             // 对应数据库表 t_user；表名与类名一致时可省略
public class User {
    @TableField(exist = false)   // 数据库表中不存在的字段必须加，否则查询报错
    private Integer a;
    @TableField("uid")           // 指定数据库字段名；与属性名一致时可省略
    private Integer id;
    private String uname;
    private String pwd;
    private String realname;
    private Integer identity;
}
```

### 5.4 Mapper 层（继承 BaseMapper）

```java
public interface UserMapper extends BaseMapper<User> {
    // 基础 CRUD 方法全部内置，无需写方法、无需写 XML
}
```

### 5.5 Service 层（IService + ServiceImpl）

```java
public interface UserService extends IService<User> {
}
```

```java
@Service
public class UserServiceImpl extends ServiceImpl<UserMapper, User> implements UserService {
    // ServiceImpl 两个泛型：第一个=要注入的 Mapper，第二个=实体类
    // 基础方法无需实现；特殊逻辑可自行添加
}
```

### 5.6 启动类

```java
@SpringBootApplication
@MapperScan("com.msb.mapper")
public class SpringBootM12Application { ... }
```

### 5.7 CRUD 测试（QueryWrapper 条件构造器）★★

```java
@SpringBootTest
class SpringBootM12ApplicationTests {
    @Autowired
    private UserService userService;

    @Test
    void test01() {
        List<User> list = userService.list();   // 查询全部
    }

    @Test
    void test02() {
        // QueryWrapper 在原有 SQL 上拼接 where 条件，适用查询/删除/更新
        QueryWrapper<User> q = new QueryWrapper<>();
        q.ge("uid", 5);                 // uid >= 5
        List<User> list = userService.list(q);
    }

    @Test
    void test03() {
        QueryWrapper<User> q = new QueryWrapper<>();
        q.ge("uid", 5).eq("uname", "fh");  // 多条件链式追加
        List<User> list = userService.list(q);
    }

    @Test
    void test04() {
        QueryWrapper<User> q = new QueryWrapper<>();
        q.eq("uname", "fh");
        User one = userService.getOne(q);   // 查询单个
    }

    @Test
    void test05() {
        boolean save = userService.save(new User(...));  // 单个新增；批量用 saveBatch(集合)
    }

    @Test
    void test06() {
        QueryWrapper<User> q = new QueryWrapper<>();
        q.eq("uid", "111");
        boolean update = userService.update(user, q);  // 参数1=新数据，参数2=where 条件
    }

    @Test
    void test07() {
        QueryWrapper<User> q = new QueryWrapper<>();
        q.eq("uid", "111");
        boolean remove = userService.remove(q);   // 条件删除
    }
}
```

QueryWrapper 常用方法：`eq`(等于)、`ne`(不等于)、`gt/ge`(大于/大于等于)、`lt/le`(小于/小于等于)、`like`(模糊)、`between`、`in`、`orderByAsc/Desc`。

### 5.8 分页（自带分页插件，替代 PageHelper）★

```java
@Configuration
public class PageConfig {
    @Bean
    public MybatisPlusInterceptor mybatisPlusInterceptor() {
        MybatisPlusInterceptor interceptor = new MybatisPlusInterceptor();
        PaginationInnerInterceptor p = new PaginationInnerInterceptor();
        p.setOverflow(false);         // 是否轮回：查到最后一条是否轮回到第一条
        p.setMaxLimit(500L);          // 单页最大数量
        p.setDbType(DbType.MYSQL);    // 数据库类型
        interceptor.addInnerInterceptor(p);
        return interceptor;
    }
}
```

```java
QueryWrapper<User> qw = new QueryWrapper<>();
qw.lt("uid", 5);
Page<User> page = userService.page(new Page<>(1, 3), qw);  // 当前页1，每页3条
List<User> list = page.getRecords();
page.getTotal();     // 总记录数
page.getPages();     // 总页数
page.getCurrent();   // 当前页
page.getSize();      // 页大小
```

> 注意事项：分页插件不配置 MybatisPlusInterceptor 时，page() 只是内存假分页；必须配置拦截器才会真正生成 limit 语句。

---

### 4.9 整合 PageHelper 分页 ★

```xml
<dependency>
    <groupId>com.github.pagehelper</groupId>
    <artifactId>pagehelper-spring-boot-starter</artifactId>
    <version>1.4.6</version>   <!-- SpringBoot3 必须 >= 1.4.6 -->
</dependency>
```

```java
@Service
public class UserServiceImpl implements UserService {
    @Override
    public PageInfo<User> findAllUsers(int pageNum, int pageSize) {
        PageHelper.startPage(pageNum, pageSize);    // ① 开启分页（只对下一条 SQL 生效）
        List<User> users = userMapper.selectAllUsers();
        PageInfo<User> info = new PageInfo<>(users); // ② PageInfo 封装分页结果
        return info;
    }
}
```

```java
@GetMapping("/user/list")
@ResponseBody
public PageInfo<User> selectAll(int pageNum, int pageSize) {
    return userService.findAllUsers(pageNum, pageSize);
}
```

PageInfo 常用字段：`total`（总记录数）、`pages`（总页数）、`list`（当前页数据）、`pageNum`、`pageSize`、`hasNextPage`、`hasPreviousPage`、`navigatepageNums`（页码导航数组）。

---

## 6. 整合 Druid 连接池 ★★

> 来源：21-SpringBoot第一天.pdf、SpringBootMybatisDemo01/application.yml

```xml
<dependency>
    <groupId>com.alibaba</groupId>
    <artifactId>druid-spring-boot-starter</artifactId>
    <version>1.2.11</version>
</dependency>
```

| 配置项 | 作用 |
|---|---|
| spring.datasource.type | 指定底层连接池为 com.alibaba.druid.pool.DruidDataSource |
| druid.initial-size / max-active / min-idle | 初始化连接数 / 最大连接数 / 最小连接数 |
| druid.max-wait | 连接被占满时最大等待时间（60000ms = 1min） |
| druid.validation-query | 探测连接是否有效（SELECT 1 FROM DUAL） |
| druid.filters | stat(监控)/wall(防火墙)/slf4j(日志) |
| druid.stat-view-servlet | 监控控制台：url-pattern=/druid/*，enabled=true 才可访问 |

启动后访问 `http://localhost:8080/druid/` 查看连接池监控后台（登录 admin/admin）。

> 注意事项：连接池技术解决传统 JDBC 频繁创建/销毁连接的性能问题，预创建连接并复用，控制最大连接数防止服务器崩溃。

---

## 7. 整合 Thymeleaf ★

> 来源：SpringBootDemo04、SpringBootM4

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-thymeleaf</artifactId>
</dependency>
```

- 官方推荐模板引擎，代替 JSP（SpringBoot 默认 jar 打包，JSP 不支持在 jar 中编译）
- 页面放 `resources/templates/`，不能直接 URL 访问，必须先走 Controller
- Controller 返回视图名，自动到 `classpath:/templates/` 找对应 `.html`（ThymeleafProperties 默认前缀/后缀已内置）

```html
<html lang="en" xmlns:th="http://www.thymeleaf.org">
<span th:text="${msg1}"></span>              <!-- 输出文本，双标签用 th:text -->
<input type="text" th:value="${msg2}">       <!-- 表单 value，单标签用 th:value -->
<span th:if="${msg3}>=30">男生</span>          <!-- 判断，比较符号写在 ${} 外面 -->
<tr th:each="u,i : ${msg5}">                  <!-- 循环：u 为元素，i 为迭代状态 -->
    <td th:text="${u.id}"></td>
    <td th:text="${i.count}"></td>            <!-- count 从1计数，index 从0索引 -->
    <td th:text="${i.size}"></td>             <!-- 集合长度 -->
</tr>
<a th:href="@{/show2(id=1)}">跳转</a>          <!-- URL 表达式，多参数逗号分隔 -->
```

工具类：`${#strings.length(msg)}`、`${#dates.format(date,'yyyy-MM-dd')}`、`${#dates.year(date)}`；域对象：request 直接 `${req}`，session 用 `${session.ses}`，application 用 `${application.app}`。

---

## 8. 整合 FreeMarker ★

> 来源：SpringBootDemo05、SpringBootM5

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-freemarker</artifactId>
</dependency>
```

```yaml
spring:
  freemarker:
    suffix: .ftl                 # 模板后缀（SpringBoot2.2 之后默认 .ftlh）
    content-type: text/html
    charset: UTF-8
    template-loader-path: classpath:/views/   # 视图存放目录，默认 templates/
```

> 注意事项：SpringBoot 2.2.0 之后模板默认后缀由 `.ftl` 改为 `.ftlh`（默认按 HTML 转码输出，更安全），使用 `.ftl` 可能无法正常映射展示。

---

## 9. 整合 SpringDoc API 文档 ★★

> 来源：22-SpringBoot第二天.pdf

```xml
<dependency>
    <groupId>org.springdoc</groupId>
    <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
</dependency>
```

SpringDoc 是 OpenAPI 规范的实现（底层基于 Swagger3）；SpringFox 2020 年已停止更新且只支持 SpringBoot2.x，高版本 SpringBoot 推荐 SpringDoc。

| 注解 | 位置 | 作用 |
|---|---|---|
| @Tag(name, description) | 类上 | 说明模块名称与作用 |
| @Operation(summary) | 方法上 | 说明方法作用 |
| @Parameter / @Parameters | 方法上 | 说明请求参数（name/value/required） |
| @ApiResponses / @ApiResponse | 方法上 | 说明响应/错误信息（code/message） |
| @Schema(description) | 实体类/属性上 | 说明模型字段 |

访问地址：
- 文档页：`http://localhost:8080/swagger-ui/index.html`
- JSON：`http://localhost:8080/v3/api-docs`
- YAML：`http://localhost:8080/v3/api-docs.yaml`
- 自定义路径：`springdoc.swagger-ui.path=/swagger-ui.html`

---

## 10. 整合 JUnit5 单元测试 ★★

> 来源：22-SpringBoot第二天.pdf

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-test</artifactId>
    <scope>test</scope>
</dependency>
```

```java
@SpringBootTest   // 找到启动类走一遍，容器构建后测试类内才能注入对象
class SpringBootM7ApplicationTests {
    @Autowired
    private UserService userService;

    @Test
    void contextLoads() {
        System.out.println(userService.findOneUser(1));
    }

    @BeforeEach   // 每个测试方法前执行
    public void before() { }

    @AfterEach    // 每个测试方法后执行
    public void after() { }
}
```

MockMvc 测试 Controller（不启动 Web 容器）：

```java
@SpringBootTest
@AutoConfigureMockMvc   // 测试控制器需要 MockMvc 环境
class SpringBootM7ApplicationTests2 {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void contextLoads() throws Exception {
        MockHttpServletRequestBuilder request = MockMvcRequestBuilders.get("/user/1")
                .accept(MediaType.APPLICATION_JSON);
        mockMvc.perform(request)
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andReturn().getResponse().getContentAsString();
    }
}
```

| 注意事项 | 说明 |
|---|---|
| 测试类名 | 不能叫 Test |
| 测试方法 | 必须 public/default、返回值 void、无参数 |
| SpringBoot2.4 之前 | 需 `@RunWith(SpringRunner.class)` + `@SpringBootTest(classes={启动类.class})` |

---

## 11. 热部署 DevTools ★

> 来源：22-SpringBoot第二天.pdf

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-devtools</artifactId>
    <scope>runtime</scope>    <!-- 编译时不参与，参与测试和打包 -->
    <optional>true</optional>
</dependency>
```

```yaml
spring:
  devtools:
    restart:
      enabled: true                 # 开启热部署
      additional-paths: src/main/java   # 这些路径下内容修改后无需重启
      exclude: WEB-INF/**
```

原理：使用两个 ClassLoader，一个加载不变的第三方 jar，另一个 restart ClassLoader 监听 classpath 文件变化并快速重建，实现快速重启（不是真正热加载）。IDEA 需开启 Build Project automatically 并允许 auto-make，浏览器关闭缓存。

> 注意事项：热部署本质是快速重启，会清空 session，登录用户需重新登录；static/templates 等资源目录修改只重新加载不重启应用。

---

## 12. 事务支持 ★★

> 来源：22-SpringBoot第二天.pdf

MyBatis 底层基于 JDBC，事务管理器使用 `DataSourceTransactionManager`（PlatformTransactionManager 接口的 JDBC 实现）。SpringBoot 启动时自动配置，直接使用注解即可：

```java
@Service
public class UserServiceImpl implements UserService {
    @Autowired
    private UserMapper userMapper;

    @Override
    @Transactional(propagation = Propagation.REQUIRED)  // 默认 REQUIRED：有事务则加入，无则新建
    public int deleteUserById(Integer uid) {
        int num = userMapper.delete(uid);
        int a = 1 / 0;   // 抛异常，事务回滚，数据库数据不会被删除
        return num;
    }
}
```

> 注意事项：不加 @Transactional 时，SQL 已执行即使后面报错也不会回滚（数据被删除但后台报错）；service 层每个增删改方法前都应加 @Transactional(propagation = Propagation.REQUIRED)。

---

## 13. 异常处理 ★★

> 来源：22-SpringBoot第二天.pdf

| 方式 | 说明 |
|---|---|
| 方式2：错误页面 | 整合 Thymeleaf 建 error.html、FreeMarker 建 error.ftl，SpringBoot 自动跳转；按状态码命名（如 404.html）可区分不同异常；查找顺序先 error 目录再 templates 目录 |
| 方式3A：@ExceptionHandler | 局部异常处理，只对当前 Controller 生效 |
| 方式3B：@ControllerAdvice + @ExceptionHandler | 全局异常处理（最常用） |
| 配置类方式 | @Configuration + @Bean SimpleMappingExceptionResolver（xml 转 Java，麻烦不推荐） |

```java
@ControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(value = ArithmeticException.class)
    public String handler() {
        return "myerror";   // 返回异常页面
    }
}
```

---

## 14. 数据校验 Validation ★★

> 来源：22-SpringBoot第二天.pdf

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
</dependency>
```

```java
public class User {
    @NotBlank(message = "用户名不能为空!")
    private String userName;

    @NotBlank(message = "用户密码不能为空!")
    @Length(min = 6, max = 10, message = "密码长度至少6位但不超过10位!")
    private String userPwd;
}
```

```java
@PostMapping("/user")
public int save(@RequestBody @Valid User user) {   // @Valid 触发参数校验
    return 0;
}
```

常用注解：`@NotNull`（不能为 null，可以是空串）、`@NotBlank`（trim 后也不能为空串）、`@NotEmpty`（集合/数组 size 不能为 0）、`@Size`、`@Min/@Max`、`@Pattern`（正则）、`@Email`、`@Past/@Future`、`@Range`、`@Length`。

> 注意事项：@NotNull / @NotBlank / @NotEmpty 是高频易错点：字符串推荐 @NotBlank，集合/数组/Map 推荐 @NotEmpty。

---

## 15. Bean 管理（配置类）★

> 来源：22-SpringBoot第二天.pdf

SpringBoot 无 XML，用 @Configuration 配置类替代 applicationContext.xml，@Bean 方法替代 bean 标签：

```java
@Configuration   // 当前类为配置类，相当于 xml
public class MyConfig {
    @Bean("s")   // 相当于 <bean id="s">；不写名字默认方法名
    public Student getStudent() {
        Student s = new Student();
        s.setId(1);
        s.setName("zs");
        return s;
    }
}
```

| 注入规则 | 说明 |
|---|---|
| @Autowired | 先按类型注入；该类型有多个再按名字 |
| @Autowired + @Qualifier("s2") | 同类型多个 Bean 时按名字指定 |
| @Bean 方法参数 | 默认从容器取同类型对象注入（仅配置类中生效），多个同类型可加 @Qualifier |

---

## 16. 拦截器 ★★

> 来源：22-SpringBoot第二天.pdf

```java
@Component
public class LoginInterceptor implements HandlerInterceptor {
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if (request.getSession().getAttribute("uname") != null) {
            return true;   // 已登录，放行
        }
        response.sendRedirect("login.html");
        return false;      // 未登录，不放行
    }
}
```

```java
@Configuration
public class MyConfig implements WebMvcConfigurer {
    @Autowired
    private LoginInterceptor loginInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // 拦截所有路径，放行登录相关 URL 与静态资源
        registry.addInterceptor(loginInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns("/login", "/login.html", "/css/**", "/js/**", "/images/**");
    }
}
```

> 注意事项：excludePathPatterns 与 addPathPatterns 冲突时 exclude 生效；登录页内引用的静态资源也要放行，否则图片等被拦截。

---

## 17. 打包与部署 ★

> 来源：22-SpringBoot第二天.pdf

**jar 包（推荐）**：IDEA Maven 执行 `clean compile package -Dmaven.test.skip=true`，target 下生成 jar；`java -jar xxx.jar` 直接运行（内嵌 Tomcat）。

**war 包**：
1. pom 排除内嵌 Tomcat：`spring-boot-starter-tomcat` 设置 scope=provided
2. 启动类继承 SpringBootServletInitializer 并重写 configure，指定外部 Tomcat 的启动入口
3. 打包后放入外部 Tomcat 的 webapps 目录，启动自动解压访问

```java
@SpringBootApplication
@MapperScan("com.msb.mapper")
public class SpringBootM7Application extends SpringBootServletInitializer {
    public static void main(String[] args) {
        SpringApplication.run(SpringBootM7Application.class, args);
    }
    @Override
    protected SpringApplicationBuilder configure(SpringApplicationBuilder builder) {
        return builder.sources(SpringBootM7Application.class);   // 告诉 web 容器程序入口
    }
}
```

---

## 18. 易错/薄弱点汇总 ★★

| 易错点 | 正确写法/用法 | 错误写法/用法 | 原因分析 |
|---|---|---|---|
| 启动类位置 | 放在包根目录（如 com.msb） | 放在 java 文件夹下或深层子包 | @ComponentScan 只扫启动类同包及子包 |
| YML 语法 | `port: 8888`（冒号后必须有空格） | `port:8888`、Tab 缩进、大小写错 | YML 靠缩进表示层级，无空格解析失败 |
| Mapper 接口扫描 | 启动类加 @MapperScan("com.msb.mapper") | 忘了扫描直接 @Autowired | 接口无代理对象，注入失败 |
| Mapper XML 找不到 | XML 放 resources/mapper + 配置 mapper-locations | XML 放 java 包且未配资源拷贝插件 | 编译后 XML 不在 classpath |
| 单参数占位符 | `#{arg0}` / `#{param1}` | `#{uid}` | MyBatis 单参数默认参数名为 arg0/param1 |
| @TableField(exist=false) | 非表字段必须标注 | 不标直接查询 | MP 会把多余字段拼进 SQL 报错 |
| PageHelper 版本 | SpringBoot3 用 1.4.6+ | 旧版本 | 旧版本与 SpringBoot3 不兼容 |
| MP 分页不生效 | 配置 MybatisPlusInterceptor | 直接 page() | 无拦截器只是内存假分页 |
| Lombok 不生效 | 装插件 + 勾选 annotation processing | 只加依赖 | IDEA 需注解处理器支持 |
| 静态资源路径 | 访问 /images/demo.png | 访问 /static/images/demo.png | static 是默认根目录，路径不含 static |
| 热部署 | devtools + IDEA 自动编译 + 关浏览器缓存 | 只加依赖 | classpath 不变化不会重启 |
| 事务 | 增删改方法加 @Transactional | 忘记加 | SQL 已提交，后续异常不回滚产生脏数据 |
| JSP | SpringBoot 用 Thymeleaf/FreeMarker | 想用 JSP | jar 包不支持 JSP 编译 |
| 校验注解 | 字符串 @NotBlank、集合 @NotEmpty | 三者混用 | 语义不同，null/空串/空集合判定不同 |

---

## 19. 知识点辨析

### 19.1 MyBatis vs MyBatis-Plus

| 维度 | MyBatis | MyBatis-Plus |
|---|---|---|
| 定位 | 半自动 ORM 框架，SQL 由开发者编写 | MyBatis 增强版，只增强不改变 |
| Mapper 层 | 手写接口方法 + SQL（注解或 XML） | 继承 BaseMapper，内置基础 CRUD |
| Service 层 | 手写接口 + 实现类 | 继承 IService / ServiceImpl |
| 条件查询 | SQL 里手写 where | QueryWrapper 链式拼接 |
| 分页 | 整合 PageHelper | 自带分页插件（MybatisPlusInterceptor + Page） |
| 适用场景 | 复杂 SQL、SQL 可控性强 | 简单 CRUD 为主，开发效率高 |

### 19.2 注解配置 vs XML 配置（MyBatis）

| 维度 | 注解配置 | XML 配置 |
|---|---|---|
| 写法 | 接口方法上 @Select/@Insert 等 | 接口 + mapper XML（namespace 关联） |
| 配置 | 无需 mapper-locations | 必须配置 mapper-locations |
| 适用 | 简单 SQL | 复杂 SQL、动态 SQL（`<if>` / `<foreach>`） |

### 19.3 PageHelper vs MyBatis-Plus 分页

| 维度 | PageHelper | MP 分页插件 |
|---|---|---|
| 使用方式 | PageHelper.startPage + PageInfo 包装 | page(new Page<>(n, size), wrapper) |
| 依赖 | pagehelper-spring-boot-starter | mybatis-plus 自带 |
| 返回结果 | PageInfo（total/list/pages/导航） | Page（getRecords/getTotal/getPages） |

### 19.4 局部异常 vs 全局异常

| 维度 | @ExceptionHandler | @ControllerAdvice + @ExceptionHandler |
|---|---|---|
| 作用范围 | 单个 Controller | 所有 Controller |
| 使用场景 | 特定控制单元特殊处理 | 统一异常兜底（最常用） |

### 19.5 jar 包 vs war 包部署

| 维度 | jar | war |
|---|---|---|
| 容器 | 内嵌 Tomcat，java -jar 直接运行 | 外部 Tomcat |
| 适用 | 独立应用/微服务（推荐） | 传统服务器部署 |
| 额外配置 | 无 | 排除内嵌 Tomcat + 继承 SpringBootServletInitializer |

### 19.6 application.properties vs application.yml

| 维度 | properties | yml |
|---|---|---|
| 语法 | key=value 平铺 | 缩进层级 |
| 冗余 | 前缀重复冗长 | 相同前缀只写一次，简洁 |
| 优先级 | 同目录下 properties 优先 | 次之 |
| 推荐度 | 均可 | 官方推荐 |

---

## 20. 学习路径建议

1. 先掌握 SpringBoot 核心（启动器 + 自动配置 + 启动类），理解为什么不用写 XML
2. 重点练习 MyBatis 两种 Mapper 写法（注解/XML）→ CRUD → PageHelper 分页，形成三层架构肌肉记忆
3. 再切换到 MyBatis-Plus，对比 BaseMapper/IService/QueryWrapper 与原生 MyBatis 的差异，学会按场景选择
4. 业务功能按需整合：Druid → 事务 → 异常 → 校验 → 拦截器 → SpringDoc → 热部署 → 打包部署
