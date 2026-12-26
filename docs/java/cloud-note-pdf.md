# 云R记（cloud-note）项目开发笔记

> 本文由课件《云R记.pdf》（165 页）转换整理，完整保留正文、代码块与 80 张项目截图。

## 1. 学习内容

![云R记项目截图 01](/java/cloudnote/cloudnote-01.webp)

## 2. 项目简介

云R记软件就是用于记录日常生活点滴。一款跨平台的简单快速的个人记事备忘工具，并且能够实现 PC、移动设备和云端之间的信息同步，简洁高效。将会议记录、日程安排、生活备忘，奇思妙想、快乐趣事以及任何突发灵感都可快速记录到系统中。

本系统采用 B/S 架构，使用 BootStrap + Jsp + Servlet + MySQL+Tomcat 开发，使用 Maven 构建，采用 Junit 单元测试、Log4j 搭建日志、使用 POI 导入导出报表，操作 DB 使用大名鼎鼎的DBUtil，同时 V2 版本使用 MongoDB 数据库，底层使用 Redis 做缓存，采用 Git 进行分布式版本控制开发。

本项目包含用户模块、类型模块、云记模块、数据报表、首页模块这几个核心模块，核心主旨是掌握功能的分析以及前后台数据交互。

## 3. 项目流程

| 阶段 | 文档 |
| --- | --- |
| 立项 | 成立项目，执行实施 |
| 调研 | 调研报告 |
| 需求分析 | 需求分析报告（面向客户），《需求规格说明书》 |
| 规格分析 | 规格分析文档（面向技术人员） |
| 前端 | 静态页面 |
| 后端 | 数据库设计报告、开发规范文档 |
| 编码 | 单元测试 |
| 测试 | 测试文档 |
| 实施 | 上线报告 |
| 需求变更 | ...... |

## 4. 需求分析

### 4.1. 功能分析

![云R记项目截图 02](/java/cloudnote/cloudnote-02.webp)

### 4.2. 技术选型

- JSP
- Servlet
- Jquery及插件
- Ueditor
- log4j
- Junit

### 4.3. 技术细节

- 增删改查
- 免登录：Session 和 Cookie
- 非法访问：过滤器 Filter
- 文件上传
- 分页
- Ajax：Dom操作
- 富文本编辑器

### 4.4. 开发环境

IDEA + Maven + MySQL + Jdk1.8 + Tomcat

## 5. 数据库设计

根据系统架构设计，本系统采用简单灵巧的 MySQL 数据库，遵循关系型数据库标准，符合三范式设计，一切从简，相关表如下。

### 5.1. E-R图表

![云R记项目截图 03](/java/cloudnote/cloudnote-03.webp)

### 5.2. 表结构详情

#### 5.2.1. 用户表

**tb_user**

| 字段名称 | 字段类型 | 字段描述 |
| --- | --- | --- |
| userId | int | 主键，自增 |
| uname | varchar | 用户名称 |
| upwd | varchar | 用户密码 |
| nick | varchar | 用户昵称 |
| head | varchar | 用户头像 |
| mood | varchar | 用户心情 |

#### 5.2.2. 类型表

**tb_note_type**

| 字段名称 | 字段类型 | 字段描述 |
| --- | --- | --- |
| typeId | int | 主键，自增 |
| typeName | varchar | 类型名称 |
| userId | int | 用户ID |

#### 5.2.3. 云记表

**tb_note**

| 字段名称 | 字段类型 | 字段描述 |
| --- | --- | --- |
| noteId | int | 主键，自增 |
| title | varchar | 标题 |
| content | text | 内容 |
| typeId | int | 类型ID |
| pubTime | datetime | 发布时间 |
| lon | float | 经度 |
| lat | float | 纬度 |

## 6. 环境搭建

### 6.1. 创建项目

#### 6.1.1. 新建项目

选择"File" ——> "New" ——> "Project..." ，选择 "Maven"，设置JDK 版本，选择 Maven Web 项目的模板

![云R记项目截图 04](/java/cloudnote/cloudnote-04.webp)

#### 6.1.2. 设置项目信息

设置项目的名称、存放的工作空间，以及对应的 GroupId

![云R记项目截图 05](/java/cloudnote/cloudnote-05.webp)

#### 6.1.3. 配置Maven

![云R记项目截图 06](/java/cloudnote/cloudnote-06.webp)

#### 6.1.4. 项目结构

创建好 Maven Web项目之后，对应的目录结构如下：

![云R记项目截图 07](/java/cloudnote/cloudnote-07.webp)

#### 6.1.5. 修改配置

在 pomx.xml 配置文件中，修改配置、添加依赖与插件

```xml
<properties>
  <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  <maven.compiler.source>1.8</maven.compiler.source>
  <maven.compiler.target>1.8</maven.compiler.target>
</properties>

<dependencies>

  <!-- junit 测试 -->
  <dependency>
    <groupId>junit</groupId>
    <artifactId>junit</artifactId>
    <version>4.12</version>
    <scope>test</scope>
  </dependency>

  <!-- web servlet -->
  <dependency>
    <groupId>javax.servlet</groupId>
    <artifactId>javax.servlet-api</artifactId>
    <version>4.0.1</version>
    <scope>provided</scope>
  </dependency>

  <!-- 日志打印相关的jar -->
  <dependency>
    <groupId>org.slf4j</groupId>
    <artifactId>slf4j-log4j12</artifactId>
    <version>1.7.2</version>
  </dependency>
  <dependency>
    <groupId>org.slf4j</groupId>
    <artifactId>slf4j-api</artifactId>
    <version>1.7.2</version>
  </dependency>

  <!-- mysql 驱动包 -->
  <dependency>
    <groupId>mysql</groupId>
    <artifactId>mysql-connector-java</artifactId>
    <version>8.0.19</version>
  </dependency>

  <!-- json 依赖 -->
  <dependency>
    <groupId>com.alibaba</groupId>
    <artifactId>fastjson</artifactId>
    <version>1.2.62</version>
  </dependency>

  <!-- hutool工具集 -->
  <dependency>
    <groupId>cn.hutool</groupId>
    <artifactId>hutool-all</artifactId>
    <version>5.4.7</version>
  </dependency>

  <!-- commons-io 依赖 -->
  <dependency>
    <groupId>commons-io</groupId>
    <artifactId>commons-io</artifactId>
    <version>2.4</version>
  </dependency>

  <!-- 添加百度编辑器ueditor支持 -->
  <dependency>
    <groupId>commons-fileupload</groupId>
    <artifactId>commons-fileupload</artifactId>
    <version>1.3.1</version>
  </dependency>

  <!-- jstl依赖 -->
  <dependency>
    <groupId>javax.servlet</groupId>
    <artifactId>jstl</artifactId>
    <version>1.2</version>
  </dependency>

  <!-- lombok插件 -->
  <dependency>
    <groupId>org.projectlombok</groupId>
    <artifactId>lombok</artifactId>
    <version>1.18.12</version>
    <scope>provided</scope>
  </dependency>

</dependencies>

<build>
  <finalName>lezijie-note</finalName>

  <plugins>
    <!-- 编译环境插件 -->
    <plugin>
 <groupId>org.apache.maven.plugins</groupId>
      <artifactId>maven-compiler-plugin</artifactId>
      <version>2.3.2</version>
      <configuration>
        <source>1.8</source>
        <target>1.8</target>
        <encoding>UTF-8</encoding>
      </configuration>
    </plugin>

    <!-- Tomcat插件 -->
    <plugin>
 <groupId>org.apache.tomcat.maven</groupId>
      <artifactId>tomcat7-maven-plugin</artifactId>
      <version>2.1</version>
      <configuration>
        <port>8080</port> <!-- 启动端口 默认:8080 -->
        <path>/note</path> <!-- 项目的站点名，即对外访问路径 -->
        <server>tomcat7</server> <!-- 服务器名称 -->
      </configuration>
    </plugin>

  </plugins>
</build>
```

### 6.2. 分层思想

在项目的 src/main 目录下，新建 java 目录（源文件夹）与resources 目录（资源文件夹）。

![云R记项目截图 08](/java/cloudnote/cloudnote-08.webp)

定义包结构

![云R记项目截图 09](/java/cloudnote/cloudnote-09.webp)

**Java**的几种对象(PO，VO，DAO，BO，POJO)解释

1. PO

    persistant object 持久对象，可以看成是与**数据库**中的表相映射的 Java 对象。

    最简单的 PO 就是对应数据库中某个表中的一条记录，多个记录可以用 PO 的集合。

    PO 中应该不包含任何对数据库的操作。

2. VO :

    value object 值对象。通常用于业务层之间的数据传递，和 PO一样也是仅仅包含数据而已。

    但应是抽象出的业务对象，可以和表对应,也可以不,这根据业务的需要。

3. DAO

    data access object 数据访问对象，此对象用于访问数据库。

    通常和 PO 结合使用，DAO 中包含了各种数据库的操作方法。

    通过它的方法，结合 PO 对数据库进行相关的操作。

4. BO

    business object 业务对象，封装业务逻辑的 java 对象。

    通过调用 DAO 方法，结合 PO，VO 进行业务操作。

5. POJO

    plain ordinary Java object 简单无规则 java 对象。

### 6.3. 数据库连接

#### 6.3.1. 配置文件

在 src/main/resources 目录下，新建 db.properties 文件

```properties
# 连接MYSQL数据库的配置文件 注：等号的前后不要写空格
# 驱动名
jdbcName=com.mysql.cj.jdbc.Driver
# 数据库连接 （ db_lezijie_note是数据库的名称）
dbUrl=jdbc:mysql://localhost:3306/db_lezijie_note?useUnicode=true&characterEncoding=utf8&serverTimezone=GMT%2B8&useSSL=false
# 数据库的连接账号 （账号基本上都是root）
dbName=root
# 数据库的连接密码 （每个人的数据库密码可能不一致，需要修改）
dbPwd=root1234
```

#### 6.3.2. 编写 DBUtil

在 com.lezijie.note.util 目录下，新建 Java 类

```java
/**
 * 数据库的工具类
 *  1、得到数据库连接
 *  2、关闭资源
 *
 */
public class DBUtil {

    // 定义配置对象
    private static Properties properties = new Properties();

    static {
        try {
            // 加载配置文件（输入流）
            InputStream in = DBUtil.class.getClassLoader().getResourceAsStream("db.properties");
            // 通过load()方法将输入流加载到配置文件对象中
            properties.load(in);
            // 通过配置对象的getProperty()方法得到驱动名，加载驱动
 Class.forName(properties.getProperty("jdbcName"));
        } catch (Exception e) {
            e.printStackTrace(); // 打印异常
        }
    }

    /**
     * 得到数据库连接
     *
     * @return
     */
    public static Connection getConnection() {
        Connection connection = null;
        try {
            // 得到数据库连接信息
            String dbUrl = properties.getProperty("dbUrl");
            String dbName = properties.getProperty("dbName");
            String dbPwd = properties.getProperty("dbPwd");
            // 得到数据库连接
            connection = DriverManager.getConnection(dbUrl, dbName, dbPwd);
        } catch (Exception e) {
            e.printStackTrace();
        }
        return connection;
    }

    /**
     * 关闭资源
     * 当资源对象不为空时，关闭资源
     *
     * @param resultSet
     * @param preparedStatement
     * @param connection
     */
    public static void close(ResultSetresultSet, PreparedStatement preparedStatement, Connection connection) {
        try {
            if (resultSet != null) {
                resultSet.close(); // 关闭资源
            }
            if (preparedStatement != null) {
                preparedStatement.close(); // 关闭资源
            }
            if (connection != null) {
                connection.close(); // 关闭资源
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
```

### 6.4. 单元测试

#### 6.4.1. 测试目录

在 src/main 目录下，新建 test 目录（测试目录），新建 java 目录（测试源文件夹）

![云R记项目截图 10](/java/cloudnote/cloudnote-10.webp)

#### 6.4.2. 测试数据库

在 test/java 目录的 com.lezijie.note 包下，新建测试类

```java
/**
 * 单元测试类
 */
public class TestDB {

    @Test
    public void testConnection() {
 System.out.println(DBUtil.getConnection());
    }

}
```

测试成功

![云R记项目截图 11](/java/cloudnote/cloudnote-11.webp)

### 6.5. 使用日志

#### 6.5.1. 配置文件

在 src/main/resources 目录下，新建 log4j.properties 文件

```properties
### 设置###stdout,
log4j.rootLogger = all,D,E,stdout

### 输出信息到控制台 ###
log4j.appender.stdout = org.apache.log4j.ConsoleAppender
log4j.appender.stdout.Target = System.out
log4j.appender.stdout.layout = org.apache.log4j.PatternLayout
log4j.appender.stdout.layout.ConversionPattern =[%-5p] %d{yyyy-MM-dd HH:mm:ss,SSS}method:%l%n%m%n

### 输出DEBUG 级别以上的日志到=D://logs/log.log ###
log4j.appender.D = org.apache.log4j.DailyRollingFileAppender
log4j.appender.D.File = D://logs/log.log
log4j.appender.D.Append = true
log4j.appender.D.Threshold = DEBUG
log4j.appender.D.layout = org.apache.log4j.PatternLayout
log4j.appender.D.layout.ConversionPattern = %-d{yyyy-MM-dd HH:mm:ss}  [ %t:%r ] - [ %p ]  %m%n

### 输出ERROR 级别以上的日志到=E://logs/error.log###
log4j.appender.E = org.apache.log4j.DailyRollingFileAppender
log4j.appender.E.File =E://logs/error.log
log4j.appender.E.Append = true
log4j.appender.E.Threshold = ERROR
log4j.appender.E.layout = org.apache.log4j.PatternLayout
log4j.appender.E.layout.ConversionPattern = %-d{yyyy-MM-dd HH:mm:ss}  [ %t:%r ] - [ %p ]
```

#### 6.5.2. 使用方式

```text
// 使用日志工厂类，记入日志
private static Logger logger = LoggerFactory.getLogger(DBUtil.class);
```

```java
// 记录日志
logger.info("在{}时，获取数据库连接", new SimpleDateFormat("yyyy-MM-ddHH:mm:ss").format(new Date()));
```

## 7. 用户模块

```text
用户模块
    通过用户行为来区分 actionName
        用户登录                         login
        进入个人中心                userCenter
        加载头像             userHead
        验证昵称的唯一性      checkNick
        修改用户信息          updateUser
        用户退出             logout
```

### 7.1. 用户登录

#### 7.1.1. 登录页面

![云R记项目截图 12](/java/cloudnote/cloudnote-12.webp)

在 src/main/wabapp 目录下，新建 statics 文件夹，将静态资源拷贝进来（js、css、images及相关插件）

![云R记项目截图 13](/java/cloudnote/cloudnote-13.webp)

**1. HTML 转换为 JSP**

在 wabapp 目录下，新建 login.jsp 页面，将 login.html 里面的内容拷贝到 login.jsp 中

**2. 修改路径**

修改引入的 js 、css、images 资源的路径

**3. 访问页面**

在浏览器中，通过http://localhost:8080/note/login.jsp访问

#### 7.1.2. 前端实现

```js
/**
    * 用户登录表单校验
    *  注：表单元素需要设置那么属性值
    */
function checkLogin() {

  // 1. 获取用户名称与密码
  var userName = $("#userName").val(); // 用户名
  var userPwd = $("#userPwd").val(); // 密码

  // 2. 判断用户名或密码是否为空
  if (isEmpty(userName)) {
    // 如果为空，则提示用户
    $("#msg").html("用户名称不能为空！");
    return;
  }
  if (isEmpty(userPwd)) {
    // 如果为空，则提示用户
    $("#msg").html("用户密码不能为空！");
    return;
  }

  // 3. 如果不为空，提交表单
  $("#loginForm").submit();
}
```

#### 7.1.3. 思路分析

```text
整体思路：
    1. 获取参数 （姓名、密码）
    2. 参数的非空校验  （ResultInfo的封装类，用来封装响应结果  状态码、提示信息、返回的对象）
        如果为空
            设置ResultInfo对象的状态码和提示信息
            将ResultInfo对象设置request作用域中
            请求转发跳转到登录页面
            return
    3. 如果不为空，通过用户名查询用户对象
    4. 判断用户对象是否为空
        如果为空
            设置ResultInfo对象的状态码和提示信息
            将ResultInfo对象设置request作用域中
            请求转发跳转到登录页面
            return
    5. 如果用户对象不为空，将数据库中查询到的用户对象的密码与前台传递的密码作比较 （将密码加密后再比较）
        如果密码不正确
            设置ResultInfo对象的状态码和提示信息
            将ResultInfo对象设置request作用域中
            请求转发跳转到登录页面
            return
    6. 如果密码正确
        将用户信息存到session作用域中
        判断用户是否选择记住密码（rem的值是1）
            如果是，将用户姓名与密码存到cookie中，设置失效时间，并响应给客户端
            如果否，清空原有的cookie对象
        重定向跳转到index页面

分层思想：
    Web层：（控制层：接收参数、响应数据）
        1. 获取参数 （姓名、密码）
        2. 调用Service层的方法，返回ResultInfo对象
        3. 判断是否登录成功
            如果失败
                将resultInfo对象设置到request作用域中
                请求转发跳转到登录页面
            如果成功
                将用户信息设置到session作用域中
                判断用户是否选择记住密码（rem的值是1）
                    如果是，将用户姓名与密码存到cookie中，设置失效时间，并响应给客户端
                    如果否，清空原有的cookie对象
                重定向跳转到index页面

    Service层：（业务逻辑层：参数判断、业务逻辑处理）
        1. 判断参数是否为空
            如果为空
                设置ResultInfo对象的状态码和提示信息
                返回resultInfo对象
        2. 如果不为空，通过用户名查询用户对象
        3. 判断用户对象是否为空
                如果为空
                    设置ResultInfo对象的状态码和提示信息
                    返回resultInfo对象
        4. 如果用户对象不为空，将数据库中查询到的用户对象的密码与前台传递的密码作比较 （将密码加密后再比较）
               如果密码不正确
                    设置ResultInfo对象的状态码和提示信息
                    返回resultInfo对象
        5. 如果密码正确
            设置ResultInfo对象的状态码和提示信息
        6. 返回resultInfo对象

    Dao层：（数据访问层：数据库中的增删改查操作）
        通过用户名查询用户对象， 返回用户对象
            1. 获取数据库连接
            2. 定义sql语句
            3. 预编译
            4. 设置参数
            5. 执行查询，返回结果集
            6. 判断并分析结果集
            7. 关闭资源
```

#### 7.1.4. 后端实现

**7.1.4.1. User**

```java
/**
 * 用户类
 */
@Getter
@Setter
public class User {

    private Integer userId; // 用户ID，主键
    private String uname; // 用户名称
    private String upwd; // 用户密码
    private String nick; // 用户昵称
    private String head; // 用户头像
    private String mood; // 用户心情

}
```

**7.1.4.2. UserDao**

通过用户名查询用户对象，返回 User 对象

```java
/**
 * 通过用户名查询用户对象， 返回用户对象
 * @param userName
 * @return
 */
public User queryUserByName(String userName) {
    User user = null;
    Connection connection = null;
    PreparedStatement preparedStatement = null;
    ResultSet resultSet = null;

    try {
        // 1. 获取数据库连接
        connection = DBUtil.getConnetion();
        // 2. 定义sql语句
        String sql = "select * from tb_userwhere uname = ?";
        // 3. 预编译
        preparedStatement = connection.prepareStatement(sql);
        // 4. 设置参数
        preparedStatement.setString(1, userName);
        // 5. 执行查询，返回结果集
        resultSet = preparedStatement.executeQuery();
        // 6. 判断并分析结果集
        if (resultSet.next()) {
            user = new User();
 user.setUserId(resultSet.getInt("userId"));
            user.setUname(userName);
 user.setHead(resultSet.getString("head"));
 user.setMood(resultSet.getString("mood"));
 user.setNick(resultSet.getString("nick"));
 user.setUpwd(resultSet.getString("upwd"));
        }
    } catch (Exception e) {
        e.printStackTrace();
    } finally {
        // 7. 关闭资源
 DBUtil.close(resultSet,preparedStatement,connection);
    }

   return user;
}
```

**7.1.4.3. UserService**

```java
/**
 * 用户登录
 * @param userName
 * @param userPwd
 * @return
 */
public ResultInfo<User> userLogin(String userName, String userPwd) {
    ResultInfo<User> resultInfo = new ResultInfo<>();

    // 数据回显：当登录实现时，将登录信息返回给页面显示
    User u = new User();
    u.setUname(userName);
    u.setUpwd(userPwd);
    // 设置到resultInfo对象中
    resultInfo.setResult(u);

    //  1. 判断参数是否为空
    if (StrUtil.isBlank(userName) || StrUtil.isBlank(userPwd)) {
        // 如果为空 设置ResultInfo对象的状态码和提示信息
        resultInfo.setCode(0);
        resultInfo.setMsg("用户姓名或密码不能为空！");
        // 返回resultInfo对象
        return resultInfo;
    }

    // 2. 如果不为空，通过用户名查询用户对象
    User user = userDao.queryUserByName(userName);

    // 3. 判断用户对象是否为空
    if (user == null) {
        // 如果为空,设置ResultInfo对象的状态码和提示信息
        resultInfo.setCode(0);
        resultInfo.setMsg("该用户不存在！");
        // 返回resultInfo对象
        return resultInfo;
    }

    //  4. 如果用户对象不为空，将数据库中查询到的用户对象的密码与前台传递的密码作比较 （将密码加密后再比较）
    // 将前台传递的密码按照MD5算法的方式加密
    userPwd = DigestUtil.md5Hex(userPwd);
    // 判断加密后的密码是否与数据库中的一致
    if (!userPwd.equals(user.getUpwd())) {
        // 如果密码不正确
        resultInfo.setCode(0);
        resultInfo.setMsg("用户密码不正确！");
        return resultInfo;
    }

    resultInfo.setCode(1);
    resultInfo.setResult(user);
    return resultInfo;
}
```

**7.1.4.4. UserServlet**

判断用户行为

```java
@WebServlet("/user")
public class UserServlet extends HttpServlet {

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 接收用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为，调用对应的方法
        if ("login".equals(actionName)) {

            // 用户登录
            userLogin(request, response);

        }
    }
}
```

用户登录

```java
/**
 * 用户登录
 * @param request
 * @param response
 */
private void userLogin(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

    // 1. 获取参数 （姓名、密码）
    String userName = request.getParameter("userName");
    String userPwd = request.getParameter("userPwd");

    // 2. 调用Service层的方法，返回ResultInfo对象
    ResultInfo<User> resultInfo = userService.userLogin(userName, userPwd);

    // 3. 判断是否登录成功
    if (resultInfo.getCode() == 1) { // 如果成功
        //  将用户信息设置到session作用域中
 request.getSession().setAttribute("user", resultInfo.getResult());
        //  判断用户是否选择记住密码（rem的值是1）
        String rem = request.getParameter("rem");
        // 如果是，将用户姓名与密码存到cookie中，设置失效时间，并响应给客户端
        if ("1".equals(rem)) {
             // 得到Cookie对象
            Cookie cookie = new Cookie("user",userName +"-"+userPwd);
            // 设置失效时间
            cookie.setMaxAge(3*24*60*60);
            // 响应给客户端
            response.addCookie(cookie);
        } else {
            // 如果否，清空原有的cookie对象
            Cookie cookie = new Cookie("user", null);
            // 删除cookie，设置maxage为0
            cookie.setMaxAge(0);
            // 响应给客户端
            response.addCookie(cookie);
        }
        // 重定向跳转到index页面
        response.sendRedirect("index");

    } else { // 失败
        // 将resultInfo对象设置到request作用域中
        request.setAttribute("resultInfo", resultInfo);
        // 请求转发跳转到登录页面
 request.getRequestDispatcher("login.jsp").forward(request, response);
    }
}
```

#### 7.1.5. 主页页面

![云R记项目截图 14](/java/cloudnote/cloudnote-14.webp)

**1. HTML 转换为 JSP**

将静态资源文件夹中的主页页面的内容拷贝到 index.jsp 中

**2. 修改路径**

修改引入的 js 、css、images 资源的路径

**3. 提取页面**

找到变(中间) 的内容和不变(上与左边)的内容

![云R记项目截图 15](/java/cloudnote/cloudnote-15.webp)

将可变的内容放入到其他的 jsp ，使用 jsp:include 导入

![云R记项目截图 16](/java/cloudnote/cloudnote-16.webp)

note.jsp 页面的内容为：

```html
<div class="col-md-9">
  <div class="data_list">

    <div class="data_list_title">
      <span class="glyphicon glyphiconglyphicon-th-list"></span>&nbsp;云记列表
    </div>

    <div class="note_datas">
      <ul>
        <li>『 2016-08-04』&nbsp;&nbsp;<a href="note?act=view&amp;noteId=28">123</a> </li>
        <li>『 2016-08-04』&nbsp;&nbsp;<a href="note?act=view&amp;noteId=27">我们</a> </li>
      </ul>
    </div>

    <nav style="text-align: center">
      <ul class="pagination   center">
        <li class="active"><a href="main#">1</a></li>
        <li><a href="main?act=&amp;val=&amp;valStr=&amp;current=2">2</a></li>
        <li><a href="main?act=&amp;val=&amp;valStr=&amp;current=3">3</a></li>
        <li><a href="main?act=&amp;val=&amp;valStr=&amp;current=4">4</a></li>
        <li><a href="main?act=&amp;val=&amp;valStr=&amp;current=5">5</a></li>
        <li><a href="main?act=&amp;val=&amp;valStr=&amp;current=2"><span>»</span></a></li>
      </ul>
    </nav>

    </div>
</div>
```

在 index.jsp 页面中包含 note/note.jsp 页面

```html
<jsp:include page="note/list.jsp"></jsp:include>
```

### 7.2. 工具类

#### 7.2.1. BaseDao工具类

```java
/**
 * 基础的JDBC操作类
 *      更新操作 （添加、修改、删除）
 *      查询操作
 *          1. 查询一个字段 （只会返回一条记录且只有一个字段；常用场景：查询总数量）
 *          2. 查询集合
 *          3. 查询某个对象
 */
public class BaseDao {

    /**
     * 更新操作
     *  添加、修改、删除
     *  1. 得到数据库连接
     *  2. 定义sql语句 （添加语句、修改语句、删除语句）
     *  3. 预编译
     *  4. 如果有参数，则设置参数，下标从1开始 （数组或集合、循环设置参数）
     *  5. 执行更新，返回受影响的行数
     *  6. 关闭资源
     *
     *  注：需要两个参数:sql语句、所需参数的集合
     *
     * @param sql
     * @param params
     * @return
     */
    public static int executeUpdate(String sql, List<Object> params) {
        int row = 0; // 受影响的行数
        Connection connection = null;
        PreparedStatement preparedStatement = null;

        try {
            // 得到数据库连接
            connection = DBUtil.getConnetion();
            // 预编译
            preparedStatement = connection.prepareStatement(sql);
            // 如果有参数，则设置参数，下标从1开始
            if (params != null && params.size()> 0) {
                // 循环设置参数，设置参数类型为Object
                for (int i = 0; i < params.size(); i++){
 preparedStatement.setObject(i+1, params.get(i));
                }
            }
            // 执行更新，返回受影响的行数
            row = preparedStatement.executeUpdate();
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            // 关闭资源
            DBUtil.close(null, preparedStatement, connection);
        }

        return row;
    }

    /**
     * 查询一个字段 （只会返回一条记录且只有一个字段；常用场景：查询总数量）
     *  1. 得到数据库连接
     *  2. 定义sql语句
     *  3. 预编译
     *  4. 如果有参数，则设置参数，下标从1开始 （数组或集合、循环设置参数）
     *  5. 执行查询，返回结果集
     *  6. 判断并分析结果集
     *  7. 关闭资源
     *
     *  注：需要两个参数:sql语句、所需参数的集合
     *
     * @param sql
     * @param params
     * @return
     */
    public static Object findSingleValue(String sql, List<Object> params) {
        Object object = null;
        Connection connection = null;
        PreparedStatement preparedStatement = null;
        ResultSet resultSet = null;

        try {
            // 获取数据库连接
            connection = DBUtil.getConnetion();
            // 预编译
            preparedStatement = connection.prepareStatement(sql);
            // 如果有参数，则设置参数，下标从1开始
            if (params != null && params.size()> 0) {
                // 循环设置参数，设置参数类型为Object
                for (int i = 0; i < params.size(); i++){
 preparedStatement.setObject(i+1, params.get(i));
                }
            }
            // 执行查询，返回结果集
            resultSet = preparedStatement.executeQuery();
            // 判断并分析结果集
            if (resultSet.next()) {
                object = resultSet.getObject(1);
            }

        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            // 关闭资源
            DBUtil.close(resultSet, preparedStatement, connection);
        }

        return object;
    }

    /**
     * 查询集合 （JavaBean中的字段与数据库中表的字段对应）
     *  1. 获取数据库连接
     *  2. 定义SQL语句
     *  3. 预编译
     *  4. 如果有参数，则设置参数，下标从1开始 （数组或集合、循环设置参数）
     *  5. 执行查询，得到结果集
     *  6. 得到结果集的元数据对象（查询到的字段数量以及查询了哪些字段）
     *  7. 判断并分析结果集
     *      8. 实例化对象
     *      9. 遍历查询的字段数量，得到数据库中查询到的每一个列名
     *      10. 通过反射，使用列名得到对应的field对象
     *      11. 拼接set方法，得到字符串
     *      12. 通过反射，将set方法的字符串反射成类中的指定set方法
     *      13. 通过invoke调用set方法
     *      14. 将对应的JavaBean设置到集合中
     *  15. 关闭资源
     * @param sql
     * @param params
     * @param cls
     * @return
     */
    public static List queryRows(String sql, List<Object> params, Class cls) {
        List list = new ArrayList();
        Connection connection = null;
        PreparedStatement preparedStatement = null;
        ResultSet resultSet = null;

        try{
            // 得到数据库连接
            connection = DBUtil.getConnetion();
            // 预编译
            preparedStatement = connection.prepareStatement(sql);
            // 如果有参数，则设置参数，下标从1开始
            if (params != null && params.size()> 0) {
                // 循环设置参数，设置参数类型为Object
                for (int i = 0; i < params.size(); i++){
 preparedStatement.setObject(i+1, params.get(i));
                }
            }
            // 执行查询，返回结果集
            resultSet = preparedStatement.executeQuery();

            // 得到结果集的元数据对象（查询到的字段数量以及查询了哪些字段）
            ResultSetMetaData resultSetMetaData= resultSet.getMetaData();
            // 得到查询的字段数量
            int fieldNum  = resultSetMetaData.getColumnCount();

            // 判断并分析结果集
            while (resultSet.next()) {
                // 实例化对象
                Object object = cls.newInstance();
                // 遍历查询的字段数量，得到数据库中查询的每一个列名
                for (int i = 1; i <= fieldNum;i++) {
                    // 得到查询的每一个列名
                    // getColumnLabel()：获取列名或别名
                    // getColumnName()：获取列名
                    String columnName = resultSetMetaData.getColumnLabel(i); // 如果是tb_user,userId字段
                    // 通过反射，使用列名得到对应的field对象
                    Field field = cls.getDeclaredField(columnName);
                    // 拼接set方法，得到字符串
                    String setMethod = "set" +columnName.substring(0,1).toUpperCase() +columnName.substring(1);
                    // 通过反射，将set方法字符串反射成类中对应的set方法
                    Method method = cls.getDeclaredMethod(setMethod, field.getType());
                    // 得到查询的每一个字段对应的值
                    Object value = resultSet.getObject(columnName);
                    // 通过invoke方法调用set方法
                    method.invoke(object, value);
                }
                // 将Javabean设置到集合中
                list.add(object);
            }

        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            DBUtil.close(resultSet, preparedStatement, connection);
        }
        return list;
    }

    /**
     * 查询对象
     * @param sql
     * @param params
     * @param cls
     * @return
     */
    public static Object queryRow(String sql, List<Object> params, Class cls) {
        List list = queryRows(sql, params, cls);
        Object object = null;
        // 如果集合不为空，则获取查询的第一条数据
        if (list != null && list.size() > 0) {
            object = list.get(0);
        }

        return object;
    }

}
```

#### 7.2.2. 字符乱码处理

```java
/**
 *
 * 字符乱码处理过滤器
 *
 * 请求乱码解决
    乱码原因：
        服务器默认的解析编码为ISO-8859-1，不支持中文。
    乱码情况：
        POST请求
            Tomcat7及以下版本    乱码
            Tomcat8及以上版本    乱码

        GET请求
             Tomcat7及以下版本    乱码
             Tomcat8及以上版本    不乱码

    解决方案：
        POST请求：
            无论是什么版本的服务器，都会出现乱码。
            需要通过request.setCharacterEncoding("UTF-8")设置编码格式。（只针对POST请求有效）
        GET请求
            Tomcat8及以上版本，不会乱码，不需要处理。
            Tomcat7及以下版本，需要单独处理。
                new String(request.getParamater("xxx").getBytes("ISO-8859-1"),"UTF-8");

 */
@WebFilter("/*") // 过滤所有资源
public class EncodingFilter implements Filter {

    @Override
    public void init(FilterConfig filterConfig)throws ServletException { }

    @Override
    public void destroy() { }

    @Override
    public void doFilter(ServletRequestservletRequest, ServletResponseservletResponse, FilterChain filterChain)throws IOException, ServletException {
        // 基于HTTP
        HttpServletRequest request =(HttpServletRequest) servletRequest;
        HttpServletResponse response =(HttpServletResponse) servletResponse;

        // 处理POST请求 （只针对POST请求有效，GET请求不受影响）
        request.setCharacterEncoding("UTF-8");

        // 得到请求类型 （GET|POST）
        String method = request.getMethod();

        // 如果是GET请求，则判断服务器版本
        if ("GET".equalsIgnoreCase(method)) {// 忽略大小写比较
            // 得到服务器版本 Apache Tomcat/7.0.79
            String serverInfo = request.getServletContext().getServerInfo();
            // 通过截取字符串，得到具体的版本号
            String version = serverInfo.substring(serverInfo.lastIndexOf("/")+1,serverInfo.indexOf("."));
            // 判断服务器版本是否是Toncat7级以下
            if (version != null && Integer.parseInt(version) < 8) {
                // Tomcat7及以下版本的服务器的GET请求
                MyWapper myRequest = new MyWapper(request);
                // 放行处理后的资源
                filterChain.doFilter(myRequest, response);
                return;
            }
        }

        filterChain.doFilter(request,response);
    }

    /**
     * 1. 定义内部类 （类的本质是request对象）
     * 2. 继承 HttpServletRequestWrapper包装类
     * 3. 重写getarameterP()方法
     */
    class MyWapper extends HttpServletRequestWrapper {

        // 定义成员变量 HttpServletRequest对象 （提升构造器中request对象的作用域）
        private HttpServletRequest request;

        /**
         * 带参构造
         *  可以得到需要处理的request对象
         * @param request
         */
        public MyWapper(HttpServletRequestrequest) {
            super(request);
            this.request = request;
        }

        /**
         * 重写getParameter方法，处理乱码问题
         * @param name
         * @return
         */
        @Override
        public String getParameter(String name) {
            // 获取参数 （乱码的参数值）
            String value = request.getParameter(name);
            // 判断参数值是否为空
            if (StrUtil.isBlank(value)) {
                return value;
            }
            // 通过new String()处理乱码
            try {
                value = new String(value.getBytes("ISO-8859-1"), "UTF-8");
            } catch (Exception e) {
                e.printStackTrace();
            }
            return value;
        }
    }
}
```

#### 7.2.3. 非法访问拦截

```java
package com.lezijie.note.filter;

import com.lezijie.note.po.User;

import javax.servlet.*;
import javax.servlet.annotation.WebFilter;
import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

/**
 * 非法访问拦截
 *  拦截的资源：
 *      所有的资源   /*
 *
 *      需要被放行的资源
 *          1. 指定页面，放行（用户无需登录即可访问的页面；例：登录页面login.jsp、注册页面register.jsp等）
 *          2. 静态资源，放行（存放在statics目录下的资源；例：js、css、images等）
 *          3. 指定行为，放行（用户无需登录即可执行的操作；例：登录操作actionName=login等）
 *          4. 登录状态，放行（判断session作用域中是否有user对象；存在则放行，不存在，则拦截跳转到登录页面）
 *
 *     如果以上判断都不满足，则拦截跳转到登录页面
 *
 */
@WebFilter("/*")
public class LoginAccessFilter implements Filter {
    @Override
    public void init(FilterConfig filterConfig)throws ServletException {

    }

    @Override
    public void doFilter(ServletRequestservletRequest, ServletResponse servletResponse, FilterChain filterChain) throws IOException, ServletException {
        // 基于HTTP
        HttpServletRequest request =(HttpServletRequest) servletRequest;
        HttpServletResponse response =(HttpServletResponse) servletResponse;

        // 得到访问的路径
        String path = request.getRequestURI();// 格式：项目路径/资源路径

        // 1. 指定页面，放行（用户无需登录的即可访问的页面；例：登录页面login.jsp、注册页面register.jsp等）
        if (path.contains("/login.jsp")) {
            filterChain.doFilter(request, response);
            return;
        }

        // 2. 静态资源，放行 （存放在statics目录下的资源；例如：js、css、images等）
        if (path.contains("/statics")) {
            filterChain.doFilter(request, response);
            return;
        }

        // 3. 指定行为，放行 （用户无需登录即可执行的操作；例如：登录操作actionName=login等）
        if (path.contains("/user")) {
            // 得到用户行为
            String actionName = request.getParameter("actionName");
            // 判断是否是登录操作
            if ("login".equals(actionName)) {
                filterChain.doFilter(request, response);
                return;
            }
        }

        // 4. 登录状态，放行（判断session作用域中是否存在user对象；存在则放行，不存在，则拦截跳转到登录页面）
        // 获取Session作用域中的user对象
        User user = (User)request.getSession().getAttribute("user");
        // 判断user对象是否为空
        if (user != null) {
            filterChain.doFilter(request, response);
            return;
        }

        // 拦截请求，重定向跳转到登录页面
        response.sendRedirect("login.jsp");
    }

    @Override
    public void destroy() { }
}
```

#### 7.2.4. 自动登录

在非法访问拦截的基础上，添加免登录操作

```text
免登录（自动登录）
    通过Cookie和Session对象实现
    什么时候使用免登录：
        当用户处于未登录状态，且去请求需要登录才能访问的资源时，调用自动登录功能
    目的：
        让用户处于登录状态（自动调用登录方法）
    实现：
        从Cookie对象中获取用户的姓名与密码，自动执行登录操作
            1、获取cookie数组
            2、判断cookie数组
            3、遍历cookie数组，获取指定的cookie对象（name为user的cookie对象）
            4、得到指定cookie对象的value    （姓名与密码：userName-userPwd）
            5、通过split()方法将value字符串转换成数组
            6、从数组中别得到姓名和密码
            7、请求转发跳转到登录操作    user?actionName=login&userName=姓名&userPwd=密码
            return;
```

```java
/**
 * 免登录 （自动登录）
 *      从Cookie对象中获取用户的姓名与密码，自动执行登录操作
 */
// 1. 获取Cookie数组  request.getCookies()
Cookie[] cookies = request.getCookies();
// 2. 判断Cookie数组
if (cookies != null && cookies.length > 0) {
    // 3. 遍历Cookie数组，获取指定的Cookie对象 （name为user的cookie对象）
    for (Cookie cookie: cookies) {
        if ("user".equals(cookie.getName())) {
            // 4. 得到对应的cookie对象的value （姓名与密码：userName-userPwd）
            String value = cookie.getValue(); //admin-123456
            // 5. 通过split()方法将value字符串分割成数组
            String[] val = value.split("-");
            // 6. 从数组中分别得到对应的姓名与密码值
            String userName = val[0];
            String userPwd = val[1];
            // 7. 请求转发到登录操作  user?actionName=login&userName=姓名&userPwd=密码
            String url = "user?actionName=login&rem=1&userName="+userName+"&userPwd="+userPwd;
 request.getRequestDispatcher(url).forward(request,response);
            // 8. return
            return;
        }

    }
}
```

### 7.3. 退出登录

#### 7.3.1. 思路分析

```text
前端：
    设置超链接的请求地址  user?actionName=logout
后台：
    1. 销毁Session对象
    2. 删除Cookie对象
    3. 重定向跳转到登录页面
```

#### 7.3.2. 前端实现

![云R记项目截图 17](/java/cloudnote/cloudnote-17.webp)

在 index.jsp 页面中，设置退出操作对应的请求路径

![云R记项目截图 18](/java/cloudnote/cloudnote-18.webp)

#### 7.3.3. 后端实现

```java
@WebServlet("/user")
public class UserServlet extends HttpServlet {

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 接收用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为，调用对应的方法
        if ("login".equals(actionName)) {

            // 用户登录
            userLogin(request, response);

        } else if ("logout".equals(actionName)) {

            // 用户退出
            userLogOut(request, response);

        }
    }
}
```

```java
/**
 * 用户退出
 * @param request
 * @param response
 */
private void userLogOut(HttpServletRequestrequest, HttpServletResponse response) throws IOException {
    // 1. 销毁Session对象
    request.getSession().invalidate();
    // 2. 删除Cookie对象
    Cookie cookie = new Cookie("user", null);
    cookie.setMaxAge(0); // 设置0，表示删除cookie
    response.addCookie(cookie);
    // 3. 重定向跳转到登录页面
    response.sendRedirect("login.jsp");
}
```

### 7.4. 个人中心

#### 7.4.1. 思路分析

```text
前台：
    设置超链接的访问地址 user?actionName=userCenter
    通过el表达式获取session作用域中的用户信息
后台：
    1. 设置首页动态包含的页面值
    2. 请求转发跳转到index.jsp
```

#### 7.4.2. 前端实现

![云R记项目截图 19](/java/cloudnote/cloudnote-19.webp)

修改 index.jsp 页面中对应的导航菜单的请求地址

```html
<li <c:if test="${menu_page=='user'}">class="active"</c:if>><a href="user?actionName=userCenter"><i class="glyphicon glyphicon-user"></i>&nbsp;个人中心</a>
```

在 webapp 目录下，新建 user/info.jsp 页面，将个人中心页面的内容拷贝到 JSP 页面中

```html
<%@ page contentType="text/html;charset=UTF-8" language="java" isELIgnored="false" %>

<div class="col-md-9">
    <div class="data_list">
        <div class="data_list_title"><span class="glyphicon glyphicon-edit"></span>&nbsp;个人中心 </div>
        <div class="container-fluid">
            <div class="row" style="padding-top: 20px;">
                <div class="col-md-8">
                    <%--
                        表单类型 enctype="multipart/form-data"
                        提交方式  method="post"
                    --%>
                    <form class="form-horizontal" method="post" action="user" enctype="multipart/form-data" >
                        <div class="form-group">
                            <label for="nickName" class="col-sm-2 control-label">昵称:</label>
                            <div class="col-sm-3">
                                <input class="form-control" name="nick" id="nickName" placeholder="昵称" value="${user.nick}">
                            </div>
                            <label for="img" class="col-sm-2 control-label">头像:</label>
                            <div class="col-sm-5">
                                <input type="file" id="img" name="img">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="mood" class="col-sm-2 control-label">心情:</label>
                            <div class="col-sm-10">
                                <textarea class="form-control" name="mood" id="mood" rows="3">${user.mood}</textarea>
                            </div>
                        </div>
                        <div class="form-group">
                            <div class="col-sm-offset-2 col-sm-10">
                                <button type="submit" id="btn" class="btn btn-success" onclick="return updateUser();">修改</button>&nbsp;&nbsp;
                                <span style="color:red; font-size: 12px;" id="msg"></span>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="col-md-4">
                    <img style="width:240px;height:180px" src="user?actionName=userHead&imageName=${user.head}">
                </div>
            </div>
        </div>
    </div>
</div>
```

进入个人中心页面后，通过 el 表达式获取 Session 作用域中的user 对象

![云R记项目截图 20](/java/cloudnote/cloudnote-20.webp)

#### 7.4.3. 后端实现

```java
@WebServlet("/user")
public class UserServlet extends HttpServlet {

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航高亮
        request.setAttribute("menu_page","user");

        // 接收用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为，调用对应的方法
        if ("login".equals(actionName)) {

            // 用户登录
            userLogin(request, response);

        } else if ("logout".equals(actionName)) {

            // 用户退出
            userLogOut(request, response);

        } else if("userCenter".equals(actionName)) {

            // 进入个人中心
            userCenter(request, response);

        }
    }

  /**
   * 进入个人中心
   *  1. 设置首页动态包含的页面值
   *  2. 请求转发跳转到index.jsp
   * @param request
   * @param response
   */
  private void userCenter(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

      // 1. 设置首页动态包含的页面值
      request.setAttribute("changePage","user/info.jsp");
      // 2. 请求转发跳转到index
 request.getRequestDispatcher("index.jsp").forward(request, response);

  }

}
```

### 7.5. 加载头像

#### 7.5.1. 思路分析

```text
前台：
    设置img标签的src属性，请求后台加载头像
        src="user?actionName=userHead&imageName= 图片名称" （通过el表达式熊session中获取）

后台：
    1. 获取参数 （图片名称）
    2. 得到图片的存放路径（request.getServletContext().getealPathR("/")）
    3. 通过图片的完整路径，得到file对象
    4. 通过截取，得到图片的后缀
    5. 通过不同的图片后缀，设置不同的响应的类型
    6. 利用FileUtils的copyFile()方法，将图片拷贝给浏览器
```

#### 7.5.2. 前端实现

![云R记项目截图 21](/java/cloudnote/cloudnote-21.webp)

#### 7.5.3. 后端实现

```java
@WebServlet("/user")
public class UserServlet extends HttpServlet {

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航高亮
        request.setAttribute("menu_page","user");

        // 接收用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为，调用对应的方法
        if ("login".equals(actionName)) {

            // 用户登录
            userLogin(request, response);

        } else if ("logout".equals(actionName)) {

            // 用户退出
            userLogOut(request, response);

        } else if("userCenter".equals(actionName)) {

            // 进入个人中心
            userCenter(request, response);

        } else if("userHead".equals(actionName)) {

            // 加载头像
            userHead(request, response);

        }
    }

  /**
   * 加载头像
   * @param request
   * @param response
   */
  private void userHead(HttpServletRequestrequest, HttpServletResponse response) throws IOException {
      // 1. 获取参数 （图片名称）
      String head = request.getParameter("imageName");
      // 2. 得到图片的存放路径 （得到项目的真实路径：request.getServletContext().getealPathR("/")）
      String realPath = request.getServletContext().getRealPath("/WEB-INF/upload/");
      // 3. 通过图片的完整路径，得到file对象
      File file = new File(realPath + "/" +head);
      // 4. 通过截取，得到图片的后缀
      String pic = head.substring(head.lastIndexOf(".")+1);
      // 5. 通过不同的图片后缀，设置不同的响应的类型
      if ("PNG".equalsIgnoreCase(pic)) {
          response.setContentType("image/png");
      } else if ("JPG".equalsIgnoreCase(pic) ||"JPEG".equalsIgnoreCase(pic)) {
          response.setContentType("image/jpeg");
      } else if ("GIF".equalsIgnoreCase(pic)) {
          response.setContentType("image/gif");
      }
      // 6. 利用FileUtils的copyFile()方法，将图片拷贝给浏览器
      FileUtils.copyFile(file, response.getOutputStream());
  }

}
```

### 7.6. 验证昵称的唯一性

#### 7.6.1. 思路分析

```text
前台：
    昵称文本框的失焦事件  blur
        1. 获取昵称文本框的值
        2. 判断值是否为空
            如果为空，提示用户，禁用按钮，并return
        3. 判断昵称是否做了修改
            从session作用域中获取用户昵称 （如果在js中想要使用el表达式获取域对象，js需要写在JSP页面中，无法在js文件中获取）
            如果用户昵称与session中的昵称一致，则return
        4. 如果昵称做了修改
            发送ajax请求后台，验证昵称是否可用
                如果不可用，提示用户，并禁用按钮
                如果可用，清空提示信息，按钮可用

    昵称文本框的聚焦事件  focus
        1. 清空提示信息
        2. 按钮可用

后台：
    Web层：
        1. 获取参数（昵称）
        2. 从session作用域获取用户对象，得到用户ID
        3. 调用Service层的方法，得到返回的结果
        4. 通过字符输出流将结果响应给前台的ajax的回调函数
        5. 关闭资源

    Service层：
        1. 判断昵称是否为空
            如果为空，返回"0"
        2. 调用Dao层，通过用户ID和昵称查询用户对象
        3. 判断用户对象存在
            存在，返回"0"
            不存在，返回"1"

    Dao层：
        1. 定义SQL语句
            通过用户ID查询除了当前登录用户之外是否有其他用户使用了该昵称
                指定昵称  nick （前台传递的参数）
                当前用户  userId （session作用域中的user对象）
                String sql = "select * fromtb_user where nick = ? and userId != ?";
        2. 设置参数集合
        3. 调用BaseDao的查询方法
```

#### 7.6.2. 前端实现

```js
/**
 * 验证昵称的唯一性
    昵称文本框的失焦事件  blur
    昵称文本框的聚焦事件  focus
 */
$("#nickName").blur(function (){
    // 1. 获取昵称文本框的值
    var nickName = $("#nickName").val();
    // 2. 判断值是否为空
    if (isEmpty(nickName)) {
        //  如果为空，提示用户，禁用按钮，并return
        $("#msg").html("用户昵称不能为空！")
        $("#btn").prop("disabled", true);
        return;
    }
    // 3. 判断昵称是否做了修改
    // 从session作用域中获取用户昵称
    var nick = '${user.nick}';
    // 如果用户昵称与session中的昵称一致，则return
    if (nickName == nick) {
        return;
    }
    // 4. 如果昵称做了修改
    // 发送ajax请求后台，验证昵称是否可用
    $.ajax({
        type:"get",
        url:"user",
        data:{
            actionName:"checkNick",
            nick:nickName
        },
        success:function (code) {
            // 如果可用，清空提示信息，按钮可用
            if (code == 1) {
                // 1. 清空提示信息
                $("#msg").html("")
                // 2. 按钮可用
                $("#btn").prop("disabled", false);
            } else { // 如果不可用，提示用户，并禁用按钮
                // 1. 清空提示信息
                $("#msg").html("该昵称已存在，请重新输入！")
                // 2. 按钮可用
                $("#btn").prop("disabled", true);
            }
        }
    });
}).focus(function (){
    // 1. 清空提示信息
    $("#msg").html("")
    // 2. 按钮可用
    $("#btn").prop("disabled", false);
});
```

#### 7.6.3. 后端实现

**7.6.3.1. UserServlet**

```java
@WebServlet("/user")
public class UserServlet extends HttpServlet {

    private UserService userService = new UserService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航高亮
        request.setAttribute("menu_page","user");

        // 接收用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为，调用对应的方法
        if ("login".equals(actionName)) {

            // 用户登录
            userLogin(request, response);

        } else if ("logout".equals(actionName)) {

            // 用户退出
            userLogOut(request, response);

        } else if("userCenter".equals(actionName)) {

            // 进入个人中心
            userCenter(request, response);

        } else if("userHead".equals(actionName)) {

            // 加载头像
            userHead(request, response);

        }
    }

    /**
     * 验证昵称的唯一性
     * @param request
     * @param response
     */
    private void checkNick(HttpServletRequestrequest, HttpServletResponse response) throws IOException {
        // 1. 获取参数（昵称）
        String nick  = request.getParameter("nick");
        // 2. 从session作用域获取用户对象，得到用户ID
        User user = (User)request.getSession().getAttribute("user");
        // 3. 调用Service层的方法，得到返回的结果
        Integer code = userService.checkNick(nick, user.getUserId());
        // 4. 通过字符输出流将结果响应给前台的ajax的回调函数
        response.getWriter().write(code + "");
        // 5. 关闭资源
        response.getWriter().close();
    }

}
```

**7.6.3.2. UserService**

```java
/**
 * 验证昵称的唯一性
 * @param nick
 * @param userId
 * @return
 */
public Integer checkNick(String nick, Integer userId) {
    // 1. 判断昵称是否为空
    if (StrUtil.isBlank(nick)) {
        return 0;
    }
    // 2. 调用Dao层，通过用户ID和昵称查询用户对象
    User user = userDao.queryUserByNickAndUserId(nick, userId);

    // 3. 判断用户对象存在
    if (user != null) {
        return 0;
    }
    return 1;
}
```

**7.6.3.3. UserDao**

```java
/**
 * 通过昵称与用户ID查询用户对象
 * @param nick
 * @param userId
 * @return
 */
public User queryUserByNickAndUserId(String nick, Integer userId) {
    // 1. 定义SQL语句
    String sql = "select * from tb_user wherenick = ? and userId != ?";
    // 2. 设置参数集合
    List<Object> params = new ArrayList<>();
    params.add(nick);
    params.add(userId);
    // 3. 调用BaseDao的查询方法
    User user = (User) BaseDao.queryRow(sql, params, User.class);
    return user;
}
```

### 7.7. 修改用户信息

#### 7.7.1. 思路分析

```java
前台：
    文件上传表单
        1. 表单
            表单类型  enctype="multipart/form-data"
            提交方式  method="post"
        2. 表单元素
            设置name属性值（昵称、心情、头像）
            设置隐藏域存放用户行为actionName

后台：
    Web层：
        注：文件上传必须在Servlet类上提那家注解！！！@MultipartConfig
        1. 调用Service层的方法，传递request对象作为参数，返回resultInfo对象
        2. 将resultInfo对象存到request作用域中
        3. 请求转发跳转到个人中心页面 （user?actionName=userCenter）

    Service层：
        1. 获取参数（昵称、心情）
        2. 参数的非空校验（判断必填参数非空）
            如果昵称为空，将状态码和错误信息设置resultInfo对象中，返回resultInfo对象
        3. 从session作用域中获取用户对象（获取用户对象中默认的头像）
        4. 实现上上传文件
            1. 获取Part对象request.getPart("name"); name代表的是file文件域的name属性值
            2. 通过Part对象获取上传文件的文件名
            3. 判断文件名是否为空
            4. 获取文件存放的路径  WEB-INF/upload/目录中
            5. 上传文件到指定目录
        5. 更新用户头像 （将原本用户对象中的默认头像设置为上传的文件名）
        6. 调用Dao层的更新方法，返回受影响的行数
        7. 判断受影响的行数
            如果大于0，则修改成功；否则修改失败
        8. 返回resultInfo对象

    Dao层：
        通过用户ID修改用户信息
        1. 定义SQL语句
            String sql = "update tb_user setnick = ?, mood = ?, head = ? where userId = ? ";
        2. 设置参数集合
        3. 调用BaseDao的更新方法，返回受影响的行数
        4. 返回受影响的行数
```

#### 7.7.2. 前端实现

![云R记项目截图 22](/java/cloudnote/cloudnote-22.webp)

```js
/**
 * 表单提交校验
 *      满足条件，返回true，表示提交表单
 *      不满足条件，返回false，表示不提交表单
 * @returns {boolean}
 */
function updateUser() {

    // 获取昵称文本框的值
    var nickName = $("#nickName").val();
    // 判断值是否为空
    if (isEmpty(nickName)) {
        //  如果为空，提示用户，禁用按钮，并return
        $("#msg").html("用户昵称不能为空！")
        $("#btn").prop("disabled", true);
        return false;
    }

    // 唯一性 TODO

    return true;
}
```

#### 7.7.3. 后端实现

**7.7.3.1. UserServlet**

修改用户信息，包含文件上传功能，需要在 Servlet 类上添加注解@MultipartConfig

```java
@WebServlet("/user")
@MultipartConfig
public class UserServlet extends HttpServlet {

    private UserService userService = new UserService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {
        // 设置首页导航高亮
        request.setAttribute("menu_page","user");

        // 接收用户行为
        String actionName = request.getParameter("actionName");
        // 判断用户行为，调用对应的方法
        if ("login".equals(actionName)) {

            // 用户登录
            userLogin(request, response);

        } else if ("logout".equals(actionName)) {

            // 用户退出
            userLogOut(request, response);

        } else if("userCenter".equals(actionName)) {

            // 进入个人中心
            userCenter(request, response);

        } else if("userHead".equals(actionName)) {

            // 加载头像
            userHead(request, response);

        } else if("checkNick".equals(actionName)) {

            // 验证昵称的唯一性
            checkNick(request, response);

        } else if("updateUser".equals(actionName)) {

            // 修改用户信息
            updateUser(request, response);

        }
    }

  /**
   * 修改用户信息
   *   注：文件上传必须在Servlet类上提那家注解！！！@MultipartConfig
   * @param request
   * @param response
   */
  private void updateUser(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {
      // 1. 调用Service层的方法，传递request对象作为参数，返回resultInfo对象
      ResultInfo<User> resultInfo = userService.updateUser(request);
      // 2. 将resultInfo对象存到request作用域中
      request.setAttribute("resultInfo", resultInfo);
      // 3. 请求转发跳转到个人中心页面 （user?actionName=userCenter）
      request.getRequestDispatcher("user?actionName=userCenter").forward(request, response);
  }
}
```

**7.7.3.2. UserService**

```java
/**
 * 修改用户信息
 * @param request
 * @return
 */
public ResultInfo<User> updateUser(HttpServletRequest request) {
    ResultInfo<User> resultInfo = new ResultInfo<>();
    // 1. 获取参数（昵称、心情）
    String nick = request.getParameter("nick");
    String mood = request.getParameter("mood");

    // 2. 参数的非空校验（判断必填参数非空）
    if (StrUtil.isBlank(nick)) {
        // 如果昵称为空，将状态码和错误信息设置resultInfo对象中，返回resultInfo对象
        resultInfo.setCode(0);
        resultInfo.setMsg("用户昵称不能卫空！");
        return resultInfo;
    }

    // 3. 从session作用域中获取用户对象（获取用户对象中默认的头像）
    User user = (User)request.getSession().getAttribute("user");
    // 设置修改的昵称和头像
    user.setNick(nick);
    user.setMood(mood);

    // 4. 实现上上传文件
    try {
        // 1. 获取Part对象request.getPart("name"); name代表的是file文件域的name属性值
        Part part = request.getPart("img");
        // 2. 通过Part对象获取上传文件的文件名 (从头部信息中获取上传的文件名)
        String header = part.getHeader("Content-Disposition");
        // 获取具体的请求头对应的值
        String str = header.substring(header.lastIndexOf("=") + 2);
        // 获取上传的文件名
        String fileName = str.substring(0, str.length() - 1);
        // 3. 判断文件名是否为空
        if (!StrUtil.isBlank(fileName)) {
            // 如果用户上传了头像，则更新用户对象中的头像
            user.setHead(fileName);
            // 4. 获取文件存放的路径  WEB-INF/upload/目录中
            String filePath = request.getServletContext().getRealPath("/WEb-INF/upload/");
            // 5. 上传文件到指定目录
            part.write(filePath + "/" +fileName);
        }
    } catch (Exception e) {
        e.printStackTrace();
    }

    // 6. 调用Dao层的更新方法，返回受影响的行数
    int row = userDao.updateUser(user);
    // 7. 判断受影响的行数
    if (row > 0) {
        resultInfo.setCode(1);
        // 更新session中用户对象
 request.getSession().setAttribute("user", user);
    } else {
        resultInfo.setCode(0);
        resultInfo.setMsg("更新失败！");
    }

    return resultInfo;
}
```

**7.7.3.3. UserDao**

```java
/**
 * 通过用户ID修改用户信息
 * @param user
 * @return
 */
public int updateUser(User user) {
    // 1. 定义SQL语句
    String sql = "update tb_user set nick = ?, mood = ?, head = ? where userId = ? ";
    // 2. 设置参数集合
    List<Object> params = new ArrayList<>();
    params.add(user.getNick());
    params.add(user.getMood());
    params.add(user.getHead());
    params.add(user.getUserId());
    // 3. 调用BaseDao的更新方法，返回受影响的行数
    int row = BaseDao.executeUpdate(sql, params);
    return row;
}
```

## 8. 类型模块

```text
类型模块
    通过用户行为来区分 actionName
        查询类型列表          list
        删除类型             delete
        添加/修改类型         addOrUpdate
```

### 8.1. 查询类型列表

![云R记项目截图 23](/java/cloudnote/cloudnote-23.webp)

#### 8.1.1. 思路分析

```text
前台：
    给导航栏的"类型管理"超链接设置href属性值
        href="user?actionName=list"
    设置导航栏的高亮值
        后台通过请求域设置menu_page

    接收响应数据
        通过JSTl的if标签，判断类型集合是否存在
            如果不存在，则显示对应的提示信息（暂未查询到类型数据！）
            如果存在，通过JSTL的forEach标签进行遍历
        注：使用JSTL标签需要导入对应的依赖与核心标签库

后台：
    Web层：
        1. 获取Session作用域设置的user对象
        2. 调用Service层的查询方法，查询当前登录用户的类型集合，返回集合
        3. 将类型列表设置到request请求域中
        4. 设置首页动态包含的页面值
        5. 请求转发跳转到index.jsp页面

    Service层：
        1. 调用Dao层的查询方法，通过用户ID查询类型集合
        2. 返回类型集合

    Dao层：
        通过用户ID查询类型集合
        1. 定义SQL语句
            String sql = "selecttypeId,typeName,userId from tb_note_type whereuserId = ? ";
        2. 设置参数列表
        3. 调用BaseDao的查询方法，返回集合
        4. 返回集合
```

#### 8.1.2. 前端实现

修改 index.jsp 页面中对应的导航菜单的请求地址

```html
<li <c:if test="${menu_page=='type'}">class="active"</c:if>><a href="type?actionName=list"><i class="glyphicon glyphicon-list"></i>&nbsp;类别管理</a></li>
```

在 webapp 目录下，新建 type/list.jsp 页面，将类型管理页面的内容拷贝到 JSP 页面中

```html
<%@ page contentType="text/html;charset=UTF-8" language="java" isELIgnored="false" %>
<%@taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>

<div class="col-md-9">
    <div class="data_list">
        <div class="data_list_title">
            <span class="glyphicon glyphicon-list"></span>&nbsp;类型列表
            <span class="noteType_add">
                <button class="btn btn-sm btn-success" type="button" id="addBtn">添加类别</button>
            </span>
        </div>

        <div id="myDiv">
            <%-- 通过JSTl的if标签，判断类型集合是否存在 --%>
            <%--  如果不存在，则显示对应的提示信息（暂未查询到类型数据！） --%>
            <c:if test="${empty typeList}" >
                <h2>暂未查询到类型数据！</h2>
            </c:if>
            <c:if test="${!empty typeList}" >
            <%-- 如果存在，通过JSTL的forEach标签进行遍历 --%>
            <table id="myTable" class="tabletable-hover table-striped">
                <tbody>
                    <tr>
                        <th>编号</th>
                        <th>类型</th>
                        <th>操作</th>
                    </tr>
                    <%-- 遍历类型集合 --%>
                    <c:forEach items="${typeList}" var="item">
                        <tr id="tr_${item.typeId}">
                            <td>${item.typeId}</td>
                            <td>${item.typeName}</td>
                            <td>
                                <button class="btn btn-primary" type="button" onclick="openUpdateDialog(${item.typeId})">修改</button>&nbsp;
                                <button class="btn btn-danger del" type="button" onclick="deleteType(${item.typeId})">删除</button>
                            </td>
                        </tr>
                    </c:forEach>
                </tbody>
            </table>
            </c:if>
        </div>

    </div>

    <%-- 添加/修改的模态框  --%>
    <div class="modal fade" id="myModal" tabindex="-1" role="dialog" aria-labelledby="myModalLabel">
        <div class="modal-dialog" role="document">
            <div class="modal-content">
                <div class="modal-header">
                    <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                        <span aria-hidden="true">×</span></button>
                    <h4 class="modal-title" id="myModalLabel">新增</h4>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label for="typename">类型名称</label>
                        <input type="hidden" name="typeId" id="typeId">
                        <input type="text" name="typename" class="form-control" id="typeName" placeholder="类型名称">
                    </div>
                </div>
                <div class="modal-footer">
                    <span id="msg" style="font-size: 12px;color: red"></span>

                    <button type="button" class="btn btn-default" data-dismiss="modal">
                        <span class="glyphiconglyphicon-remove"></span>关闭</button>
                    <button type="button" id="btn_submit" class="btn btn-primary">
                        <span class="glyphiconglyphicon-floppy-disk"></span>保存</button>
                </div>
            </div>
        </div>
    </div>

</div>
```

进入类型管理页面后，通过 el 表达式获取后台作用域中的类型集合

![云R记项目截图 24](/java/cloudnote/cloudnote-24.webp)

#### 8.1.3. 后端实现

**8.1.3.1. NoteTypeServlet**

```java
@WebServlet("/type")
public class NoteTypeServlet extends HttpServlet {

    private NoteTypeService typeService = new NoteTypeService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航的高亮值
        request.setAttribute("menu_page","type");

        // 得到用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为
        if ("list".equals(actionName)) {

            // 查询类型列表
            typeList(request, response);

        }
    }

    /**
     * 查询类型列表
     * @param request
     * @param response
     */
    private void typeList(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {
        // 1. 获取Session作用域设置的user对象
        User user = (User)request.getSession().getAttribute("user");
        // 2. 调用Service层的查询方法，查询当前登录用户的类型集合，返回集合
        List<NoteType> typeList = typeService.findTypeList(user.getUserId());
        // 3. 将类型列表设置到request请求域中
        request.setAttribute("typeList", typeList);
        // 4. 设置首页动态包含的页面值
 request.setAttribute("changePage","type/list.jsp");
        // 5. 请求转发跳转到index.jsp页面
 request.getRequestDispatcher("index.jsp").forward(request, response);
    }

}
```

**8.1.3.2. NoteTypeService**

```java
/**
 * 查询类型列表
 * @param userId
 * @return
 */
public List<NoteType> findTypeList(Integer userId) {
    List<NoteType> typeList = typeDao.findTypeListByUserId(userId);
    return typeList;
}
```

**8.1.3.3. NoteTypeDao**

```java
/**
 * 通过用户ID查询类型集合
 * @param userId
 * @return
 */
public List<NoteType> findTypeListByUserId(Integer userId) {
    // 1. 定义SQL语句
    String sql = "select typeId,typeName,userIdfrom tb_note_type where userId = ? ";
    // 2. 设置参数列表
    List<Object> params = new ArrayList<>();
    params.add(userId);
    // 3. 调用BaseDao的查询方法，返回集合
    List<NoteType> list = BaseDao.queryRows(sql, params, NoteType.class);
    // 4. 返回集合
    return list;
}
```

### 8.2. 删除类型

#### 8.2.1. 思路分析

```text
前台：
    "删除"按钮绑定点击事件（传递参数：类型ID）
        1. 弹出提示框，询问用户是否确认删除
        2. 如果确认删除，发送ajax请求后台执行删除操作，返回resultInfo对象（类型ID）
            如果删除失败，code=0
                提示用户删除失败，msg=xxx
            如果删除成功，code=1
                准备工作：
                    1. 表格元素，设置id属性值id="myTable"
                    2. 表格的父元素div元素，设置id属性值 id="myDiv"
                    3. 表格的每一个tr元素，设置id属性值    id="tr_类型ID" （循环设置每一个tr的id属性值）
                    4. 左侧类型分组的导航列表项li元素，设置id属性值 id="tr_类型ID"
                1. 移除指定的tr记录
                    给table元素设置id属性值；给每一个tr添加id属性值
                    1. 通过id属性值，得到表格对象
                    2. 得到table元素的子元素tr的数量
                    3. 判断tr的数量 （判断是否有多条类型记录）
                        如果tr的数量等于2，表示只有一条类型记录，删除整个表格对象，并设置提示内容
                        如果tr的数量大于2，表示有多条类型记录，删除指定的tr对象

                2. 删除左侧类型分组的导航列表项
                    1. 给li元素设置id属性值
                    2. 通过id选择器获取指定的li元素，并移除

后台：
    Web层：
        1. 接收参数（类型ID）
        2. 调用Service的更新操作，返回ResultInfo对象
        3. 将ResultInfo对象转换成JSON格式的字符串，响应给ajax的回调函数

    Service层：
        1. 判断参数是否为空
        2. 调用Dao层，通过类型ID查询云记记录的数量
        3. 如果云记数量大于0，说明存在子记录，不可删除
            code=0，msg="该类型存在子记录，不可删除"，返回resultInfo对象
        4. 如果不存在子记录，调用Dao层的更新方法，通过类型ID删除指定的类型记录，返回受影响的行数
        5. 判断受影响的行数是否大于0
            大于0，code=1；否则，code=0，msg="删除失败"
        6. 返回ResultInfo对象

    Dao层：
        通过类型ID查询云记记录的数量，返回云记数量
        通过类型ID删除指定的类型记录，返回受影响的行数
```

#### 8.2.2. 前端实现

在 type/list.jsp 页面，设置相关属性的 id 属性值

![云R记项目截图 25](/java/cloudnote/cloudnote-25.webp)

在 index.jsp 页面，设置类型分组的 li 元素的 id 属性值（后面会循环获取并设置）

![云R记项目截图 26](/java/cloudnote/cloudnote-26.webp)

```js
/**
 * 删除类型
 *  "删除"按钮绑定点击事件（传递参数：类型ID）
 * @param typeId
 */
function deleteType(typeId){
    // 弹出提示框询问用户是否确认删除
    swal({
          title: "",  // 标题
          text: "<h3>您确认要删除该记录吗？</h3>",// 内容
          type: "warning", // 图标  errorsuccess    info  warning
          showCancelButton: true,  // 是否显示取消按钮
          confirmButtonColor: "orange", // 确认按钮的颜色
          confirmButtonText: "确定", // 确认按钮的文本
          cancelButtonText: "取消" // 取消按钮的文本
    }).then(function(){
        // 如果用户确认删除，则发送ajax请求
        $.ajax({
            type:"post",
            url:"type",
            data:{
                actionName:"delete",
                typeId:typeId
            },
            success:function (result) {
                // 判断是否删除成功
                if (result.code == 1) {
                    // 提示用户成功
                    swal("","<h3>删除成功！</h3>","success");
                    // 执行删除成功之后的DOM操作
                    deleteDom(typeId);
                } else {
                    // 提示用户失败
                    swal("","<h3>"+result.msg+"</h3>","error");
                }
            }
        });

    });
}

/**
 * 删除类型的DOM操作
     准备工作：
         1. 表格元素，设置id属性值   id="myTable"
         2. 表格的父元素div元素，设置id属性值id="myDiv"
         3. 表格的每一个tr元素，设置id属性值id="tr_类型ID" （循环设置每一个tr的id属性值）
         4. 左侧类型分组的导航列表项li元素，设置id属性值 id="tr_类型ID"
 * @param typeId
 */
function deleteDom(typeId) {
    // 1. 通过id属性值，得到表格对象
    var myTable = $("#myTable");
    // 2. 得到table元素的子元素tr的数量
    var trLength = $("#myTable tr").length;
    // 3. 判断tr的数量 （判断是否有多条类型记录）
    if (trLength == 2) {
        // 如果tr的数量等于2，表示只有一条类型记录，删除整个表格对象，并设置提示内容
        $("#myTable").remove();
        // 设置提示信息 （设置父元素div的id）
        $("#myDiv").html("<h2>暂未查询到类型数据！</h2>");
    } else {
        // 如果tr的数量大于2，表示有多条类型记录，删除指定的tr对象
        $("#tr_" + typeId).remove();
    }

    // 2. 删除左侧类型分组的导航列表项
    // 1. 给li元素设置id属性值
    // 2. 通过id选择器获取指定的li元素，并移除
    $("#li_"+typeId).remove();

}
```

#### 8.2.3. 后端实现

**8.2.3.1. NoteTypeServlet**

```java
@WebServlet("/type")
public class NoteTypeServlet extends HttpServlet {

    private NoteTypeService typeService = new NoteTypeService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航的高亮值
        request.setAttribute("menu_page","type");

        // 得到用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为
        if ("list".equals(actionName)) {

            // 查询类型列表
            typeList(request, response);

        } else if ("delete".equals(actionName)) {

            // 删除类型
            deleteType(request, response);

        }
    }

    /**
     * 删除类型
     * @param request
     * @param response
     */
    private void deleteType(HttpServletRequestrequest, HttpServletResponse response) {
        // 1. 接收参数（类型ID）
        String typeId = request.getParameter("typeId");
        // 2. 调用Service的更新操作，返回ResultInfo对象
        ResultInfo<NoteType> resultInfo = typeService.deleteType(typeId);
        // 3. 将ResultInfo对象转换成JSON格式的字符串，响应给ajax的回调函数
        JsonUtil.toJson(response, resultInfo);
    }

}
```

**8.2.3.2. JsonUtil**

```java
/**
 * 将对象转换成JOSN格式的字符串，响应给ajax的回调函数
 */
public class JsonUtil {

    public static void toJson(HttpServletResponse response, Object result) {
        try {
            // 设置响应类型及编码格式 （json类型）
 response.setContentType("application/json;charset=UTF-8");
            // 得到字符输出流
            PrintWriter out = response.getWriter();
            // 通过fastjson的方法，将ResultInfo对象转换成JSON格式的字符串
            String json = JSON.toJSONString(result);
            // 通过输出流输出JSON格式的字符串
            out.write(json);
            // 关闭资源
            out.close();
        } catch (Exception e) {
            e.printStackTrace();
        }

    }

}
```

**8.2.3.3. NoteTypeService**

```java
/**
 * 删除类型
 * @param typeId
 * @return
 */
public ResultInfo<NoteType> deleteType(String typeId) {
    ResultInfo<NoteType> resultInfo = new ResultInfo<>();
    // 1. 判断参数是否为空
    if (StrUtil.isBlank(typeId)) {
        resultInfo.setCode(0);
        resultInfo.setMsg("系统异常，请重试！");
        return resultInfo;
    }

    // 2. 调用Dao层，通过类型ID查询云记记录的数量
    long noteCount = typeDao.findNoteCountByTypeId(typeId);

    // 3. 如果云记数量大于0，说明存在子记录，不可删除
    if (noteCount > 0) {
        resultInfo.setCode(0);
        resultInfo.setMsg("该类型存在子记录，不可删除！！");
        return resultInfo;
    }

    // 4. 如果不存在子记录，调用Dao层的更新方法，通过类型ID删除指定的类型记录，返回受影响的行数
    int row = typeDao.deleteTypeById(typeId);

    // 5. 判断受影响的行数是否大于0
    if (row > 0) {
        resultInfo.setCode(1);
    } else {
        resultInfo.setCode(0);
        resultInfo.setMsg("删除失败！");
    }
    return resultInfo;
}
```

**8.2.3.4. NoteTypeDao**

```java
/**
 * 通过类型ID查询云记记录的数量，返回云记数量
 *
 * @param typeId
 * @return
 */
public long findNoteCountByTypeId(String typeId) {
    // 定义SQL语句
    String sql = "select count(1) from tb_notewhere typeId = ?";
    // 设置参数集合
    List<Object> params = new ArrayList<>();
    params.add(typeId);
    // 调用BaseDao
    long count = (long)BaseDao.findSingleValue(sql, params);
    return count;
}

/**
 * 通过类型ID删除指定的类型记录，返回受影响的行数
 * @param typeId
 * @return
 */
public int deleteTypeById(String typeId) {
    // 定义SQL语句
    String sql = "delete from tb_note_type wheretypeId = ?";
    // 设置参数集合
    List<Object> params = new ArrayList<>();
    params.add(typeId);
    // 调用BaseDao
    int row = BaseDao.executeUpdate(sql, params);
    return row;
}
```

### 8.3. 添加/修改类型

#### 8.3.1. 思路分析

```text
前台：
    准备工作：
        1. 设置隐藏域，并设置id属性值，用来存放类型ID
        2. 设置文本框，并设置id属性值，用来存放类型名称

    a、打开添加模态框
        绑定"添加类型"按钮的点击事件
        1. 设置添加模态框的标题
        2. 清空模态框中的文本框与隐藏域的值
        3. 打开添加模态框

    b、打开修改模态框
        1. 设置修改模态框的标题
        2. 将当前要修改的类型记录对应的类型id与类型名称，设置到模态框的隐藏域与文本框中
            2.1 通过id属性值，得到要修改的tr记录（id="tr_类型ID"）
            2.2 得到tr的具体的单元格
                类型名称    第二个单元格，下标是1，tr的子元素中的第二个
                类型ID      第一个单元格，下标是0，tr的子元素中的第一个
            2.3 将类型ID与类型名称赋值给模态框的隐藏域与文本框
        3. 利用模态框的ID属性值，调用show方法，打开模态框

    c、模态框的"保存"按钮，绑定点击事件
        【添加类型 或 修改类型】
        1. 获取参数
            添加操作：类型名称
            修改操作：类型名称、类型ID
        2. 判断参数是否为空（类型名称）
            如果为空，提示信息，并return
        3. 发送ajax请求后台，执行添加或修改功能，返回ResultInfo对象（通过类型ID是否为空来判断，如果为空，则为添加；如果不为空，则为修改）
            判断是否更新成功
                如果code=0，表示失败，提示用户失败
                如果code=1，表示成功，执行DOM操作
                    1. 关闭模态框
                    2. 判断类型ID是否为空
                        如果为空，执行添加的DOM操作
                            1. 添加tr记录
                                1.1. 拼接tr标签
                                1.2. 通过id属性值，获取表格对象
                                1.3. 判断表格对象是否存在 （长度是否大于0）
                                1.4. 如果表格存在，将tr标签追加到表格对象中
                                1.5. 如果表格不存在，则拼接表格及tr标签，将整个表格追加到div中
                            2. 添加左侧类型分组导航栏的列表项
                                2.1. 拼接li元素
                                2.3 设置ul标签的id属性值，将li元素追加到ul中
                        如果不为空，执行修改的DOM操作
                            1. 修改指定tr记录
                                 1. 通过id选择器，得到tr对象
                                 2. 修改tr指定单元格的文本值
                            2. 修改左侧类型分组导航栏的列表项
                                给左侧类型名称设置span标签，并指定id属性值，修改span元素的文本值

后台：
    Web层：
        1. 接收参数 （类型名称、类型ID）
        2. 获取Session作用域中的user对象，得到用户ID
        3. 调用Service层的更新方法，返回ResultInfo对象
        4. 将ResultInfo转换成JSON格式的字符串，响应给ajax的回调函数

    Service层：
        1. 判断参数是否为空 （类型名称）
            如果为空，code=0，msg=xxx，返回ResultInfo对象
        2. 调用Dao层，查询当前登录用户下，类型名称是否唯一，返回0或1
            如果不可用，code=0，msg=xxx，返回ResultInfo对象
        3. 判断类型ID是否为空
            如果为空，调用Dao层的添加方法，返回主键（前台页面需要显示添加成功之后的类型ID）
            如果不为空，调用Dao层的修改方法，返回受影响的行数
        4. 判断 主键/受影响的行数 是否大于0
            如果大于0，则更新成功
                code=1，result=主键
            如果不大于0，则更新失败
                code=0，msg=xxx

    Dao层：
        查询当前登录用户下，类型名称是否唯一
        添加方法，返回主键
        修改方法，返回受影响的行数
```

#### 8.3.2. 前端实现

**8.3.2.1. 加载模态框**

![云R记项目截图 27](/java/cloudnote/cloudnote-27.webp)

**8.3.2.2. 打开添加对话框**

![云R记项目截图 28](/java/cloudnote/cloudnote-28.webp)

```js
/**
 * 打开添加模态框
 *  绑定"添加类型"按钮的点击事件
 */
$("#addBtn").click(function (){
    // 设置添加模态框的标题
    $("#myModalLabel").html("新增类型");
    // 清空模态框中文本框与隐藏域的值
    $("#typeId").val("");
    $("#typeName").val("");
    // 清空提示信息
    $("#msg").html("");
    // 打开模态框
    $("#myModal").modal("show");
});
```

**8.3.2.3. 打开修改对话框**

![云R记项目截图 29](/java/cloudnote/cloudnote-29.webp)

```js
/**
 * 打开修改模态框
 *  绑定"修改"按钮的点击事件
 *      设置模态框中的类型名称文本框的id属性值；设置类型id对应的隐藏域，并指定id属性值
 * @param typeId
 */
function openUpdateDialog(typeId) {
    // 设置修改模态框的标题
    $("#myModalLabel").html("修改类型");

    // 得到当前修改按钮对应的类型记录
    // 通过id选择器，获取当前的tr对象
    var tr = $("#tr_"+typeId);
    // 得到tr具体的单元格的值 （第二个td，下标是1）
    var typeName = tr.children().eq(1).text();
    // 将类型名称设置给模态框中的文本框
    $("#typeName").val(typeName);
    // 得到要修改的记录的类型ID （第一个td，下标是0）
    var typeId = tr.children().eq(0).text();
    // 将类型ID设置到模态框中的隐藏域中
    $("#typeId").val(typeId);

    // 清空提示信息
    $("#msg").html("");

    // 打开模态框
    $("#myModal").modal("show");
}
```

**8.3.2.4. 添加/修改类型**

```js
/**
 * 添加类型 或 修改类型
     模态框的"保存"按钮，绑定点击事件
     【添加类型 或 修改类型】
 */
$("#btn_submit").click(function (){
    //  1. 获取参数（文本框：类型名称；隐藏域：类型ID）
    var typeName = $("#typeName").val();
    // 如果是修改操作，则获取类型ID
    var typeId = $("#typeId").val();

    // 2. 判断参数是否为空（类型名称）
    if (isEmpty(typeName)) {
        // 如果为空，提示信息，并return
        $("#msg").html("类型名称不能为空！");
        return;
    }

    // 3. 发送ajax请求后台，执行添加或修改功能，返回ResultInfo对象
    $.ajax({
        type:"post",
        url:"type",
        data:{
            actionName:"addOrUpdate",
            typeName:typeName,
            typeId:typeId
        },
        success:function (result){
            // 判断是否更新成功
            if (result.code == 1) {
                // 如果code=1，表示成功，执行DOM操作
                // 1. 关闭模态框
                $("#myModal").modal("hide");
                // 2. 判断类型ID是否为空
                if (isEmpty(typeId)) { // 如果为空，则表示执行添加的DOM操作

          // 添加类型的Dom操作
                    addDom(typeName, result.result); // 后台返回的主键

                } else { // 如果不为空，则表示执行修改的DOM操作

          // 修改类型的Dom操作
                    updatedDom(typeName, typeId);

                }
            } else {
                // 如果code=0，表示失败，提示用户失败
                $("#msg").html(result.msg);
            }
        }
    });

});
```

**8.3.2.5. 添加的DOM操作**

```html
/**
 * 添加类型的DOM操作
        1. 添加tr记录
        2. 添加左侧类型分组导航栏的列表项
 * @param typeName
 * @param typeId
 */
function addDom(typeName, typeId) {
    /* 1. 添加tr记录 */
    // 1.1. 拼接tr标签
    var tr = '<tr id="tr_'+typeId+'"><td>'+typeId+'</td><td>'+typeName+'</td>';
    tr += '<td><button class="btn btn-primary" type="button" onclick="openUpdateDialog('+typeId+')">修改</button>&nbsp;';
    tr += '<button class="btn btn-danger del" type="button" onclick="deleteType('+typeId+')">删除</button></td></tr>';

    // 1.2. 通过id属性值，获取表格对象
    var myTable = $("#myTable");

    // 1.3. 判断表格对象是否存在 （长度是否大于0）
    if (myTable.length > 0) { // 如果length大于0，表示表格存在
        // 1.4. 将tr标签追加到表格对象中
        myTable.append(tr);
    } else { // 表示表格不存在
        // 拼接table标签及tr标签
        myTable = '<table id="myTable" class="table table-hover table-striped">';
        myTable += '<tbody> <tr> <th>编号</th><th>类型</th> <th>操作</th> </tr>';
        myTable += tr + '</tbody></table>';
        // 追加到div中
        $("#myDiv").html(myTable);
    }

    /* 2. 添加左侧类型分组导航栏的列表项  */
    // 2.1. 拼接li元素
    var li = '<li id="li_'+typeId+'"><a href=""><span id="sp_'+typeId+'">'+typeName+'</span><span class="badge">0</span></a></li>';
    // 2.3 设置ul标签的id属性值，将li元素追加到ul中
    $("#typeUl").append(li);

}
```

**8.3.2.6. 修改的DOM操作**

```js
/**
 * 修改的DOM操作
     1. 修改指定tr记录
     2. 修改左侧类型分组导航栏的列表项
        给左侧类型名称设置span标签，并指定id属性值，修改span元素的文本值
 * @param typeName
 * @param typeId
 */
function updatedDom(typeName, typeId) {
    /* 1. 修改指定tr记录 */
    // 1.1. 通过id选择器，得到tr对象
    var tr = $("#tr_" + typeId);
    // 1.2. 修改tr指定单元格的文本值
    tr.children().eq(1).text(typeName);

    /* 2. 修改左侧类型分组导航栏的列表项 */
    // 修改span元素的文本值
    $("#sp_"+typeId).html(typeName);
}
```

#### 8.3.3. 后端实现

**8.3.3.1. NoteTypeServlet**

```java
@WebServlet("/type")
public class NoteTypeServlet extends HttpServlet {

    private NoteTypeService typeService = new NoteTypeService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航的高亮值
        request.setAttribute("menu_page","type");

        // 得到用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为
        if ("list".equals(actionName)) {

            // 查询类型列表
            typeList(request, response);

        } else if ("delete".equals(actionName)) {

            // 删除类型
            deleteType(request, response);

        }  else if("addOrUpdate".equals(actionName)) {

            // 添加或修改类型
            addOrUpdate(request, response);

        }
    }

    /**
     * 添加或修改类型
     * @param request
     * @param response
     */
    private void addOrUpdate(HttpServletRequestrequest, HttpServletResponse response) {
        // 1. 接收参数 （类型名称、类型ID）
        String typeName = request.getParameter("typeName");
        String typeId = request.getParameter("typeId");
        // 2. 获取Session作用域中的user对象，得到用户ID
        User user = (User)request.getSession().getAttribute("user");
        // 3. 调用Service层的更新方法，返回ResultInfo对象
        ResultInfo<Integer> resultInfo = typeService.addOrUpdate(typeName, user.getUserId(), typeId);
        // 4. 将ResultInfo转换成JSON格式的字符串，响应给ajax的回调函数
        JsonUtil.toJson(response, resultInfo);
    }

}
```

**8.3.3.2. NoteTypeService**

```java
/**
 * 添加或修改类型
 * @param typeName
 * @param userId
 * @param typeId
 * @return
 */
public ResultInfo<Integer> addOrUpdate(String typeName, Integer userId, String typeId) {
    ResultInfo<Integer> resultInfo = new ResultInfo<>();
    // 1. 判断参数是否为空 （类型名称）
    if (StrUtil.isBlank(typeName)) {
        resultInfo.setCode(0);
        resultInfo.setMsg("类型名称不能为空！");
        return resultInfo;
    }

    //  2. 调用Dao层，查询当前登录用户下，类型名称是否唯一，返回0或1 （1=可用；0=不可用）
    Integer code = typeDao.checkTypeName(typeName, userId, typeId);
    // 如果不可用，code=0，msg=xxx，返回ResultInfo对象
    if (code == 0) {
        resultInfo.setCode(0);
        resultInfo.setMsg("类型名称已存在，请重新输入！");
        return resultInfo;
    }

    // 3. 判断类型ID是否为空
    // 返回的结果
    Integer key = null; // 主键或受影响的行数
    if (StrUtil.isBlank(typeId)) {
        // 如果为空，调用Dao层的添加方法，返回主键 （前台页面需要显示添加成功之后的类型ID）
        key = typeDao.addType(typeName, userId);
    } else {
        // 如果不为空，调用Dao层的修改方法，返回受影响的行数
        key = typeDao.updateType(typeName, typeId);
    }

    //  4. 判断 主键/受影响的行数 是否大于0
    if (key > 0) {
        resultInfo.setCode(1);
        resultInfo.setResult(key);
    } else {
        resultInfo.setCode(0);
        resultInfo.setMsg("更新失败！");
    }
    return resultInfo;
}
```

**8.3.3.3. NoteTypeDao**

```java
/**
 * 通过类型ID删除指定的类型记录，返回受影响的行数
 * @param typeId
 * @return
 */
public int deleteTypeById(String typeId) {
    // 定义SQL语句
    String sql = "delete from tb_note_type wheretypeId = ?";
    // 设置参数集合
    List<Object> params = new ArrayList<>();
    params.add(typeId);
    // 调用BaseDao
    int row = BaseDao.executeUpdate(sql, params);
    return row;
}

/**
 * 修改类型，返回受影响的行数
 * @param typeName
 * @param typeId
 * @return
 */
public Integer updateType(String typeName, String typeId) {
    // 定义SQL语句
    String sql = "update tb_note_type settypeName = ? where typeId = ?";
    // 设置参数
    List<Object> params = new ArrayList<>();
    params.add(typeName);
    params.add(typeId);
    // 调用BaseDao的更新方法
    int row = BaseDao.executeUpdate(sql, params);
    return row;
}
```

## 9. 云记模块

```text
云记模块
    通过用户行为来区分 actionName
        进入发布云记页面         view
        添加或修改云记           addOrUpdate
        查询云记详情            detail
        删除云记                delete
        分页查询云记列表         list
```

### 9.1. 进入发布云记页面

![云R记项目截图 30](/java/cloudnote/cloudnote-30.webp)

#### 9.1.1. 思路分析

```text
前台：
    设置头部导航栏的"发布云记"超链接的href属性
        href="note?actionName=view"

后台：
    1. 从Session对象中获取用户对象
    2. 通过用户ID查询对应的类型列表
    3. 将类型列表设置到request请求域中
    4. 设置首页动态包含的页面值
    5. 请求转发跳转到index.jsp
```

#### 9.1.2. 前端实现

修改 index.jsp 页面中对应的导航菜单的请求地址

```html
<li <c:if test="${menu_page=='note'}">class="active"</c:if>><a href="note?actionName=view"><i class="glyphicon glyphicon-pencil"></i>&nbsp;发表云记</a></li>
```

在 webapp 目录下，新建 note/view.jsp 页面，将类型管理页面的内容拷贝到 JSP 页面中

```html
<%@ page contentType="text/html;charset=UTF-8" language="java" isELIgnored="false" %>
<%@taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>

<div class="col-md-9">
    <div class="data_list">
        <div class="data_list_title">
            <span class="glyphicon glyphicon-cloud-upload"></span>&nbsp; 发布云记
        </div>
        <div class="container-fluid">
            <div class="container-fluid">
                <div class="row" style="padding-top: 20px;">
                    <div class="col-md-12">
                        <%-- 判断类型列表是否为空，如果为空，提示用户先添加类型 --%>
                        <c:if test="${emptytypeList}">
                            <h2>暂未查询到云记类型！</h2>
                            <h4><a href="type?actionName=list">添加类型</a> </h4>
                        </c:if>
                        <c:if test="${!emptytypeList}">
                            <form class="form-horizontal" method="post" action="note">
                                <div class="form-group">
                                    <label for="typeId" class="col-sm-2 control-label">
                                      类别:
                                    </label>
                                    <div class="col-sm-8">
                                        <select id="typeId" class="form-control" name="typeId">
 <option value="">请选择云记类别...</option>
 <c:forEach var="item" items="${typeList}">
<option value="${item.typeId}">
${item.typeName}
 </option>
 </c:forEach>
 </select>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label for="title" class="col-sm-2 control-label">
                                      标题:
                                    </label>
                                    <div class="col-sm-8">
                                        <input class="form-control" name="title" id="title"
placeholder="云记标题" value="">
                                    </div>
                                </div>

                                <div class="form-group">
                                    <label for="title" class="col-sm-2 control-label">
                                      内容:
                                    </label>
                                    <div class="col-sm-8">
                                        <%-- 准备容器，加载富文本编辑器 --%>
 <textarea id="content" name="content"></textarea>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <div class="col-sm-offset-4 col-sm-4">
                                        <input type="submit" class="btn btn-primary"
onclick="return checkForm()"  value="保存">&nbsp;
                                        <span id="msg" style="font-size: 12px;color: red">
                                        </span>
                                    </div>
                                </div>
                            </form>
                        </c:if>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
```

判断云记类型是否存在；不存在，显示提示信息；存在则显示添加云记的表单元素

![云R记项目截图 31](/java/cloudnote/cloudnote-31.webp)

加载类型列表下拉框

![云R记项目截图 32](/java/cloudnote/cloudnote-32.webp)

#### 9.1.3. 后端实现

```java
@WebServlet("/note")
public class NoteServlet extends HttpServlet {

    private NoteService noteService = new NoteService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航栏的高亮值
        request.setAttribute("menu_page","note");

        // 得到用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为
        if ("view".equals(actionName)) {

            // 进入发布云记页面
            noteView(request, response);

        }
    }

    /**
     * 进入发布云记页面
     * @param request
     * @param response
     */
    private void noteView(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 1. 从Session对象中获取用户对象
        User user = (User)request.getSession().getAttribute("user");
        // 2. 通过用户ID查询对应的类型列表
        List<NoteType> typeList = new NoteTypeService().findTypeList(user.getUserId());
        // 3. 将类型列表设置到request请求域中
        request.setAttribute("typeList", typeList);

        // 4. 设置首页动态包含的页面值
 request.setAttribute("changePage","note/view.jsp");
        // 5. 请求转发跳转到index.jsp
 request.getRequestDispatcher("index.jsp").forward(request, response);

    }

}
```

#### 9.1.4. 加载富文本编辑器

1. 下载富文本编辑器的压缩包（UTF-8），解压压缩包

2. 将解压后的目录中对应的utf8-jsp文件夹，拷贝到项目中的statics目录下

3. 修改utf8-jsp文件夹的名称，设置为ueditor

    ![云R记项目截图 33](/java/cloudnote/cloudnote-33.webp)

4. 在 pom.xml 中添加依赖（在WEB-INF目录下，新建lib目录，将json与ueditor的jar包拷贝进去）

    ![云R记项目截图 34](/java/cloudnote/cloudnote-34.webp)

5. 修改配置文件

    a. ueditor目录下的 ueditor.config.js 文件

    设置编辑器资源文件的根路径（相当于网站根路径的相对路径）

    原来的内容：

    ![云R记项目截图 35](/java/cloudnote/cloudnote-35.webp)

    修改后的内容：

    ![云R记项目截图 36](/java/cloudnote/cloudnote-36.webp)

    b. ueditor目录下jsp目录中的 config.json 文件

    设置图片的访问前缀和保存路径

    原来的内容：

    ![云R记项目截图 37](/java/cloudnote/cloudnote-37.webp)

    修改后的内容：

    ![云R记项目截图 38](/java/cloudnote/cloudnote-38.webp)

6. 使用富文本编辑器

    a. 在 index.jsp 页面中，引入相关的JS文件（先引入配置文件，再引入源码文件）

```html
<!-- 配置文件 -->
<script type="text/javascript" src="statics/ueditor/ueditor.config.js"></script>
<!-- 编辑器源码文件 -->
<script type="text/javascript" src="statics/ueditor/ueditor.all.js"></script>
```

![云R记项目截图 39](/java/cloudnote/cloudnote-39.webp)

b. 准备容器（准备一个元素，设置id属性值）

```html
<!-- 加载富文本编辑器的容器 -->
<textarea id="content" name="content"></textarea>
```

![云R记项目截图 40](/java/cloudnote/cloudnote-40.webp)

c. 加载富文本编辑器

```html
<script type="text/javascript">
  $(function (){
    // 加载富文本编辑器 UE.getEditor('容器Id');
    var ue = UE.getEditor('content');
  });
</script>
```

![云R记项目截图 41](/java/cloudnote/cloudnote-41.webp)

d. 自定义工具栏

![云R记项目截图 42](/java/cloudnote/cloudnote-42.webp)

### 9.2. 发布云记

#### 9.2.1. 思路分析

```text
前台：
    表单提交
        设置表单的提交方式和提交地址
        在隐藏域中设置用户行为actionName
        设置表单元素的id与name属性值
    表单校验
        1. 获取表单元素的值
            获取下拉框选中的选项  .val()
            获取文本框的值       .val()
            获取富文本编辑器的内容
                ue.getContent() 获取富文本编辑器的内容（包含html标签）
                ue.getContentTxt() 获取富文本编辑器的纯文本内容（不包含html标签）
        2. 参数的非空判断
            如果为空，提示用户，并return fasle
        3. 如果参数不为空，则return true，提交表单

后台：
    Web层：
        1. 接收参数 （类型ID、标题、内容）
        2. 调用Service层方法，返回resultInfo对象
        3. 判断resultInfo的code值
            如果code=1，表示成功
                重定向跳转到首页 index
            如果code=0，表示失败
                将resultInfo对象设置到request作用域
                请求转发跳转到note?actionName=view

    Service层：
        1. 设置回显对象 Note对象
        2. 参数的非空判断
            如果为空，code=0，msg=xxx，result=note对象，返回resultInfo对象
        2. 调用Dao层，添加云记记录，返回受影响的行数
        3. 判断受影响的行数
            如果大于0，code=1
            如果不大于0，code=0，msg=xxx，result=note对象
        4. 返回resultInfo对象

    Dao层：
添加云记，返回受影响的行数
```

#### 9.2.2. 前端实现

![云R记项目截图 43](/java/cloudnote/cloudnote-43.webp)

```js
var ue;
$(function (){
    // 加载富文本编辑器 UE.getEditor('容器Id');
    ue = UE.getEditor('content');
});

/**
 * 表单校验
 * @returns {boolean}
 */
function checkForm() {
    /*  1. 获取表单元素的值 */
    // 获取下拉框选中的选项  .val()
    var typeId = $("#typeId").val();
    // 获取文本框的值       .val()
    var title = $("#title").val();
    //  获取富文本编辑器的内容 ue.getContent()
    var content = ue.getContent();

    /* 2. 参数的非空判断 */
    if (isEmpty(typeId)) {
      $("#msg").html("请选择云记类型！");
      return false;
    }
    if (isEmpty(title)) {
        $("#msg").html("云记标题不能为空！");
        return false;
    }
    if (isEmpty(content)) {
        $("#msg").html("云记内容不能为空！");
        return false;
    }
    return true;
}
```

#### 9.2.3. 后端实现

**9.2.3.1. NoteServlet**

```java
@WebServlet("/note")
public class NoteServlet extends HttpServlet {

    private NoteService noteService = new NoteService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航栏的高亮值
        request.setAttribute("menu_page","note");

        // 得到用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为
        if ("view".equals(actionName)) {

            // 进入发布云记页面
            noteView(request, response);

        } else if("addOrUpdate".equals(actionName)) {

            // 添加或修改云记
            addOrUpdate(request, response);

        }
    }

    /**
     * 添加或修改操作
     * @param request
     * @param response
     */
    private void addOrUpdate(HttpServletRequestrequest, HttpServletResponse response) throws IOException, ServletException {
        // 1. 接收参数 （类型ID、标题、内容）
        String typeId = request.getParameter("typeId");
        String title = request.getParameter("title");
        String content = request.getParameter("content");

        // 2. 调用Service层方法，返回resultInfo对
        ResultInfo<Note> resultInfo = noteService.addOrUpdate(typeId, title, content);

        // 3. 判断resultInfo的code值
        if (resultInfo.getCode() == 1) {
            // 重定向跳转到首页 index
            response.sendRedirect("index");
        } else {
            // 将resultInfo对象设置到request作用域
            request.setAttribute("resultInfo", resultInfo);
            // 请求转发跳转到note?actionName=view
            String url = "note?actionName=view";
 request.getRequestDispatcher(url).forward(request, response);
        }
    }

}
```

**9.2.3.2. NoteService**

```java
/**
 * 添加或修改云记
 * @param typeId
 * @param title
 * @param content
 * @return
 */
public ResultInfo<Note> addOrUpdate(String typeId, String title, String content) {
    ResultInfo<Note> resultInfo = new ResultInfo<>();

    // 1. 参数的非空判断
    if (StrUtil.isBlank(typeId)) {
        resultInfo.setCode(0);
        resultInfo.setMsg("请选择云记类型！");
        return  resultInfo;
    }
    if (StrUtil.isBlank(title)) {
        resultInfo.setCode(0);
        resultInfo.setMsg("云记标题不能为空！");
        return  resultInfo;
    }
    if (StrUtil.isBlank(content)) {
        resultInfo.setCode(0);
        resultInfo.setMsg("云记内容不能为空！");
        return  resultInfo;
    }

    // 2. 设置回显对象 Note对象
    Note note = new Note();
    note.setTitle(title);
    note.setContent(content);
    note.setTypeId(Integer.parseInt(typeId));

    resultInfo.setResult(note);

    // 3. 调用Dao层，添加云记记录，返回受影响的行数
    int row = noteDao.addOrUpdate(note);

    // 4. 判断受影响的行数
    if (row > 0) {
        resultInfo.setCode(1);
    } else {
        resultInfo.setCode(0);
        resultInfo.setResult(note);
        resultInfo.setMsg("更新失败！");
    }
    return resultInfo;
}
```

**9.2.3.3. NoteDao**

```sql
/**
 * 添加或修改云记，返回受影响的行数
 * @param note
 * @return
 */
public int addOrUpdate(Note note) {
    // 定义SQL语句
    String sql = "insert into tb_note (typeId, title, content, pubTime) values (?,?,?,now())";

    // 设置参数
    List<Object> params = new ArrayList<>();
    params.add(note.getTypeId());
    params.add(note.getTitle());
    params.add(note.getContent());

    // 调用BaseDao的更新方法
    int row = BaseDao.executeUpdate(sql, params);
    return row;
}
```

### 9.3. 分页查询云记列表

![云R记项目截图 44](/java/cloudnote/cloudnote-44.webp)

#### 9.3.1. Page分页工具类

```java
/**
 * 分页工具类
 */
@Getter
@Setter
public class Page<T> {

    private Integer pageNum; // 当前页  （前台传递的参数；如果前台未传递，则默认第一页）
    private Integer pageSize; // 每页显示的数量（前台传递或后台设定）
    private long totalCount; // 总记录数 （后台数据库中查询得到；count()函数）

    private Integer totalPages; // 总页数 （总记录数/每页显示的数量；将参数转换为浮点型，执行除法操作，向上取整）
    private Integer prePage; // 上一页  （当前页-1；如果当前页-1小于1，则上一页为1）
    private Integer nextPage; // 下一页  （当前页+1；如果当前页+1大于总页数，则下一页为总页数的值）

    private Integer startNavPage; // 导航开始页（当前页-5；如果当前页-5小于1，则导航开始页为1，此时导航结束页为导航开始数+9；如果导航开始数+9大于总页数，则导航结束页为总页数）
    private Integer endNavPage; // 导航结束页 （当前页+4；如果当前页+4大于总页数，则导航结束页为总页数，此时导航开始页为导航结束页-9；如果导航结束页-9小于1，则导航开始页为1）

    private List<T> dataList; // 当前页的数据集合（查询数据库中指定页的数据列表）

    /**
     * 带参构造
     *      通过指定参数，得到其他分页参数的值
     * @param pageNum
     * @param pageSize
     * @param totalCount
     */
    public Page(Integer pageNum, Integer pageSize, long totalCount) {
        this.pageNum = pageNum;
        this.pageSize = pageSize;
        this.totalCount = totalCount;

        // 总页数 （总记录数/每页显示的数量；将参数转换为浮点型，执行除法操作，向上取整）
        this.totalPages =(int)Math.ceil(totalCount/(pageSize * 1.0));

        // 上一页  （当前页-1；如果当前页-1小于1，则上一页为1）
        this.prePage = pageNum - 1 < 1 ? 1 : pageNum - 1;

        // 下一页  （当前页+1；如果当前页+1大于总页数，则下一页为总页数的值）
        this.nextPage = pageNum + 1 > totalPages? totalPages : pageNum + 1;

        this.startNavPage = pageNum - 5; // 导航开始页  （当前页-5）
        this.endNavPage = pageNum + 4; // 导航结束页 （当前页+4）

        // 导航开始页 （当前页-5；如果当前页-5小于1，则导航开始页为1，此时导航结束页为导航开始数+9；如果导航开始数+9大于总页数，则导航结束页为总页数）
        if (this.startNavPage < 1) {
            // 如果当前页-5小于1，则导航开始页为1
            this.startNavPage = 1;
            // 此时导航结束页为导航开始数+9；如果导航开始数+9大于总页数，则导航结束页为总页数
            this.endNavPage = this.startNavPage+ 9 > totalPages ? totalPages : this.startNavPage + 9;
        }
        // 导航结束页 （当前页+4；如果当前页+4大于总页数，则导航结束页为总页数，此时导航开始页为导航结束页-9；如果导航结束页-9小于1，则导航开始页为1）
        if (this.endNavPage > totalPages) {
            // 如果当前页+4大于总页数，则导航结束页为总页数
            this.endNavPage = totalPages;
            // 此时导航开始页为导航结束页-9；如果导航结束页-9小于1，则导航开始页为1
            this.startNavPage = this.endNavPage- 9 < 1 ? 1 : this.endNavPage - 9;

        }

    }
}
```

#### 9.3.2. 思路分析

```text
Web层：
    1. 接收参数 （当前页、每页显示的数量）
    2. 获取Session作用域中的user对象
    3. 调用Service层查询方法，返回Page对象
    4. 将page对象设置到request作用域中
    5. 设置首页动态包含的页面值
    6. 请求转发跳转到index.jsp

Service层：
    1. 参数的非空校验
        如果分页参数为空，则设置默认值
    2. 查询当前登录用户的云记数量，返回总记录数 （long类型）
    3. 判断总记录数是否大于0
    4. 如果总记录数大于0，调用Page类的带参构造，得到其他分页参数的值，返回Page对象
    5. 查询当前登录用户下当前页的数据列表，返回note集合
    6. 将note集合设置到page对象中
    7. 返回Page对象

Dao层：
    查询当前登录用户的云记数量，返回总记录数
    查询当前登录用户下当前页的数据列表，返回note集合
```

#### 9.3.3. 后端实现

**9.3.3.1. IndexServlet**

```java
@WebServlet("/index")
public class IndexServlet extends HttpServlet {

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航高亮
        request.setAttribute("menu_page","index");

        // 分页查询云记列表
        noteList(request, response, );

        // 设置首页动态包含的页面
 request.setAttribute("changePage","note/list.jsp");
        // 请求转发到index.jsp
 request.getRequestDispatcher("index.jsp").forward(request, response);
    }

    /**
     * 分页查询云记列表
     * @param request
     * @param response
     * @param title 标题
     */
    private void noteList(HttpServletRequestrequest, HttpServletResponse response) {
        // 1. 接收参数 （当前页、每页显示的数量）
        String pageNum = request.getParameter("pageNum");
        String pageSize = request.getParameter("pageSize");

        // 2. 获取Session作用域中的user对象
        User user = (User)request.getSession().getAttribute("user");

        // 3. 调用Service层查询方法，返回Page对象
        Page<Note> page = new NoteService().findNoteListByPage(pageNum, pageSize, user.getUserId());

        // 4. 将page对象设置到request作用域中
        request.setAttribute("page", page);
    }

}
```

**9.3.3.2. NoteService**

```java
/**
 * 分页查询云记列表
 * @param pageNumStr
 * @param pageSizeStr
 * @param userId
 * @return
 */
public Page<Note> findNoteListByPage(String pageNumStr, String pageSizeStr, Integer userId) {
    // 设置分页参数的默认值
    Integer pageNum = 1; // 默认当前页是第一页
    Integer pageSize = 10; // 默认每页显示5条数据
    // 1. 参数的非空校验 （如果参数不为空，则设置参数）
    if (!StrUtil.isBlank(pageNumStr)) {
        // 设置当前页
        pageNum = Integer.parseInt(pageNumStr);
    }
    if (!StrUtil.isBlank(pageSizeStr)) {
        // 设置每页显示的数量
        pageSize = Integer.parseInt(pageSizeStr);
    }

    // 2. 查询当前登录用户的云记数量，返回总记录数（long类型）
    long count = noteDao.findNoteCount(userId);

    // 3. 判断总记录数是否大于0
    if (count < 1) {
        return null;
    }

    // 4. 如果总记录数大于0，调用Page类的带参构造，得到其他分页参数的值，返回Page对象
    Page<Note> page = new Page<>(pageNum, pageSize, count);

    // 得到数据库中分页查询的开始下标
    Integer index = (pageNum -1) * pageSize;

    // 5. 查询当前登录用户下当前页的数据列表，返回note集合
    List<Note> noteList = noteDao.findNoteListByPage(userId, index, pageSize);

    // 6. 将note集合设置到page对象中
    page.setDataList(noteList);

    // 7. 返回Page对象
    return page;
}
```

**9.3.3.3. NoteDao**

```java
/**
 * 查询当前登录用户的云记数量，返回总记录数
 * @param userId
 * @return
 */
public long findNoteCount(Integer userId, String title, String date, String typeId) {
    // 定义SQL语句
    String sql = "SELECT count(1) FROM tb_note nINNER JOIN " +
            " tb_note_type t on n.typeId = t.typeId " +
            " WHERE userId = ? ";

    // 设置参数
    List<Object> params = new ArrayList<>();
    params.add(userId);

    // 调用BaseDao的查询方法
    long count = (long)BaseDao.findSingleValue(sql, params);

    return count;
}

/**
 * 分页查询当前登录用户下当前页的数据列表，返回note集合
 * @param userId
 * @param index
 * @param pageSize
 * @return
 */
public List<Note> findNoteListByPage(Integer userId, Integer index, Integer pageSize,
                                     String title, String date, String typeId) {
    // 定义SQL语句
    String sql = "SELECT noteId,title,pubTimeFROM tb_note n INNER JOIN " +
            " tb_note_type t on n.typeId = t.typeId WHERE userId = ? " +
                " order by pubTime desc limit?,? ";

    // 设置参数
    List<Object> params = new ArrayList<>();
    params.add(userId);
    params.add(index);
    params.add(pageSize);

    // 调用BaseDao的查询方法
    List<Note> noteList = BaseDao.queryRows(sql, params, Note.class);

    return noteList;
}
```

#### 9.3.4. 前端实现

修改 index.jsp 页面中对应的导航菜单的请求地址

```html
<li <c:if test="${menu_page=='index'}">class="active"</c:if> ><a href="index"><i class="glyphiconglyphicon-cloud"></i>&nbsp;主&nbsp;&nbsp;页</a></li>
```

在 webapp 目录下，新建 note/list.jsp 页面，将云记列表页面的内容拷贝到 JSP 页面中

```html
<%@ page contentType="text/html;charset=UTF-8" language="java" isELIgnored="false" %>
<%@taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>

<div class="col-md-9">
    <div class="data_list">
        <div class="data_list_title">
            <span class="glyphicon glyphiconglyphicon-th-list"></span>&nbsp;
            云记列表
        </div>

        <%-- 判断云记列表是否存在 --%>
        <c:if test="${empty page}">
            <h2>暂未查询到云记记录！</h2>
        </c:if>
        <c:if test="${!empty page}">
            <%-- 遍历获取云记列表 --%>
            <div class="note_datas">
                <ul>
                    <c:forEach items="${page.dataList}" var="item">
                        <li>
                            『<fmt:formatDate value="${item.pubTime}" pattern="yyyy-MM-dd"/> 』
                            &nbsp;&nbsp;
                            <a href="">${item.title}</a>
                        </li>
                    </c:forEach>
                </ul>
            </div>
            <%-- 设置分页导航 --%>
            <nav style="text-align: center">
                <ul class="pagination  center">
                    <%-- 如果当前不是第一页，则显示上一页的按钮 --%>
                    <c:if test="${page.pageNum > 1}">
                        <li>
                            <a href="index?pageNum=${page.prePage}"><span>«</span> </a>
                        </li>
                    </c:if>
                    <%-- 导航页数 --%>
                    <c:forEach begin="${page.startNavPage}" end="${page.endNavPage}" var="p">
                        <li <c:if test="${page.pageNum == p}">class="active"</c:if> >
                            <a href="index?pageNum=${p}">${p}</a>
                        </li>
                    </c:forEach>
                    <%-- 如果当前不是最后一页，则显示下一页的按钮 --%>
                    <c:if test="${page.pageNum < page.totalPages}">
                        <li>
                            <a href="index?&pageNum=${page.nextPage}">
                                <span>»</span>
                            </a>
                        </li>
                    </c:if>
                </ul>
            </nav>
        </c:if>
    </div>
</div>
```

### 9.4. 查询云记详情

![云R记项目截图 45](/java/cloudnote/cloudnote-45.webp)

#### 9.4.1. 思路分析

```text
Web层：
    1. 接收参数 （noteId）
    2. 调用Service层的查询方法，返回Note对象
    3. 将Note对象设置到request请求域中
    4. 设置首页动态包含的页面值
    5. 请求转发跳转到index.jsp

Service层：
    1. 参数的非空判断
    2. 调用Dao层的查询，通过noteId查询note对象
    3. 返回note对象

Dao层：
    通过noteId查询note对象
```

#### 9.4.2. 后端实现

**9.4.2.1. NoteServlet**

```java
@WebServlet("/note")
public class NoteServlet extends HttpServlet {

    private NoteService noteService = new NoteService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航栏的高亮值
        request.setAttribute("menu_page","note");

        // 得到用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为
        if ("view".equals(actionName)) {

            // 进入发布云记页面
            noteView(request, response);

        } else if("addOrUpdate".equals(actionName)) {

            // 添加或修改云记
            addOrUpdate(request, response);

        } else if ("detail".equals(actionName)) {

            // 查询云记详情
            noteDetail(request, response);

        }
    }

        /**
     * 查询云记详情
     * @param request
     * @param response
     */
    private void noteDetail(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {
        // 1. 接收参数 （noteId）
        String noteId = request.getParameter("noteId");
        // 2. 调用Service层的查询方法，返回Note对象
        Note note = noteService.findNoteById(noteId);
        // 3. 将Note对象设置到request请求域中
        request.setAttribute("note", note);
        // 4. 设置首页动态包含的页面值
 request.setAttribute("changePage","note/detail.jsp");
        // 5. 请求转发跳转到index.jsp
 request.getRequestDispatcher("index.jsp").forward(request, response);
    }
}
```

**9.4.2.2. NoteService**

```java
/**
 * 查询云记详情
 * @param noteId
 * @return
 */
public Note findNoteById(String noteId) {
    // 1. 参数的非空判断
    if (StrUtil.isBlank(noteId)) {
        return  null;
    }
    // 2. 调用Dao层的查询，通过noteId查询note对象
    Note note = noteDao.findNoteById(noteId);
    // 3. 返回note对象
    return note;
}
```

**9.4.2.3. NoteDao**

```java
/**
 * 通过id查询云记对象
 * @param noteId
 * @return
 */
public Note findNoteById(String noteId) {
    // 定义SQL
    String sql = "selectnoteId,title,content,pubTime,typeName,n.typeIdfrom tb_note n " +
            " inner join tb_note_type t onn.typeId=t.typeId where noteId = ?";

    // 设置参数
    List<Object> params = new ArrayList<>();
    params.add(noteId);

    // 调用BaseDao的查询方法
    Note note = (Note) BaseDao.queryRow(sql, params, Note.class);

    return note;
}
```

#### 9.4.3. 前端实现

![云R记项目截图 46](/java/cloudnote/cloudnote-46.webp)

![云R记项目截图 47](/java/cloudnote/cloudnote-47.webp)

在 webapp 目录下，新建 note/detail.jsp 页面，将云记详情页面的内容拷贝到 JSP 页面中

```html
<%@ page contentType="text/html;charset=UTF-8" language="java" isELIgnored="false" %>
<%@taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>

<div class="col-md-9">
    <div class="data_list">
        <div class="data_list_title">
            <span class="glyphicon glyphicon-eye-open"></span>&nbsp;查看云记
        </div>
        <div>
            <div class="note_title"><h2>${note.title}</h2></div>
            <div class="note_info">
              发布时间：『<fmt:formatDate value="${note.pubTime}" pattern="yyyy-MM-ddHH:mm"/> 』
                &nbsp;&nbsp;云记类别：${note.typeName}
            </div>
            <div class="note_content">
                <p>${note.content}</p>
            </div>
            <div class="note_btn">
                <button class="btn btn-primary" type="button" onclick="updateNote(${note.noteId})">修改</button>
                <button class="btn btn-danger" type="button" onclick="deleteNote(${note.noteId})">删除</button>
            </div>
        </div>
    </div>
</div>
```

### 9.5. 删除云记

![云R记项目截图 48](/java/cloudnote/cloudnote-48.webp)

#### 9.5.1. 思路分析

```text
前台：
    "删除"按钮绑定点击事件
        1. 弹出提示框询问用户是否确认删除
        2. 如果确认删除，则发送ajax请求
            如果删除失败，提示用户
            如果删除成功，跳转到首页

后台：
    Web层：
        1. 接收参数 （noteId）
        2. 调用Service层删除方法，返回状态码 （1=成功，0=失败）
        3. 通过流将结果响应给ajax的回调函数 （输出字符串）

    Service层：
        1. 判断参数
        2. 调用Dao层的更新方法，返回受影响的行数
        3. 判断受影响的行数是否大于0
            如果大于0，返回1；否则返回0
```

#### 9.5.2. 前端实现

```js
function deleteNote(noteId) {
    // 弹出提示框询问用户是否确认删除
    swal({
        title: "",  // 标题
        text: "<h3>您确认要删除该记录吗？</h3>", //内容
        type: "warning", // 图标  errorsuccess    info  warning
        showCancelButton: true,  // 是否显示取消按钮
        confirmButtonColor: "orange", // 确认按钮的颜色
        confirmButtonText: "确定", // 确认按钮的文本
        cancelButtonText: "取消" // 取消按钮的文本
    }).then(function(){
        // 如果用户确认删除，则发送ajax请求
        $.ajax({
            type:"post",
            url:"note",
            data:{
                actionName:"delete",
                noteId:noteId
            },
            success:function (code) {
                // 判断是否删除成功
                if (code == 1) {
                    // 跳转到首页
                    window.location.href ="index";
                } else {
                    // 提示失败
                    swal("","<h3>删除失败！</h3>","error");
                }
            }
        });

    });
}
```

#### 9.5.3. 后端实现

**9.5.3.1. NoteServlet**

![云R记项目截图 49](/java/cloudnote/cloudnote-49.webp)

![云R记项目截图 50](/java/cloudnote/cloudnote-50.webp)

**9.5.3.2. NoteService**

![云R记项目截图 51](/java/cloudnote/cloudnote-51.webp)

**9.5.3.3. NoteDao**

![云R记项目截图 52](/java/cloudnote/cloudnote-52.webp)

### 9.6. 修改云记

![云R记项目截图 53](/java/cloudnote/cloudnote-53.webp)

#### 9.6.1. 后端实现

**9.6.1.1. NoteServlet**

![云R记项目截图 54](/java/cloudnote/cloudnote-54.webp)

**9.6.1.2. NoteService**

![云R记项目截图 55](/java/cloudnote/cloudnote-55.webp)

**9.6.1.3. NoteDao**

![云R记项目截图 56](/java/cloudnote/cloudnote-56.webp)

#### 9.6.2. 前端实现

进入修改云记页面，加载云记信息

![云R记项目截图 57](/java/cloudnote/cloudnote-57.webp)

修改云记页面加载云记信息，设置回显数据

![云R记项目截图 58](/java/cloudnote/cloudnote-58.webp)

![云R记项目截图 59](/java/cloudnote/cloudnote-59.webp)

![云R记项目截图 60](/java/cloudnote/cloudnote-60.webp)

![云R记项目截图 61](/java/cloudnote/cloudnote-61.webp)

## 10. 主页模块

![云R记项目截图 62](/java/cloudnote/cloudnote-62.webp)

### 10.1. 显示用户信息

![云R记项目截图 63](/java/cloudnote/cloudnote-63.webp)

### 10.2. 云记日期/类型分组

#### 10.2.1. 前端实现

![云R记项目截图 64](/java/cloudnote/cloudnote-64.webp)

![云R记项目截图 65](/java/cloudnote/cloudnote-65.webp)

#### 10.2.2. 后端实现

**10.2.2.1. IndexServlet**

![云R记项目截图 66](/java/cloudnote/cloudnote-66.webp)

**10.2.2.2. NoteService**

![云R记项目截图 67](/java/cloudnote/cloudnote-67.webp)

**10.2.2.3. NoteDao**

![云R记项目截图 68](/java/cloudnote/cloudnote-68.webp)

![云R记项目截图 69](/java/cloudnote/cloudnote-69.webp)

### 10.3. 多条件查询云记列表

#### 10.3.1. 前端实现

![云R记项目截图 70](/java/cloudnote/cloudnote-70.webp)

![云R记项目截图 71](/java/cloudnote/cloudnote-71.webp)

![云R记项目截图 72](/java/cloudnote/cloudnote-72.webp)

![云R记项目截图 73](/java/cloudnote/cloudnote-73.webp)

#### 10.3.2. 后端实现

**10.3.2.1. IndexServlet**

![云R记项目截图 74](/java/cloudnote/cloudnote-74.webp)

![云R记项目截图 75](/java/cloudnote/cloudnote-75.webp)

**10.3.2.2. NoteService**

![云R记项目截图 76](/java/cloudnote/cloudnote-76.webp)

**10.3.2.3. NoteDao**

![云R记项目截图 77](/java/cloudnote/cloudnote-77.webp)

![云R记项目截图 78](/java/cloudnote/cloudnote-78.webp)

## 11. 数据报表

![云R记项目截图 79](/java/cloudnote/cloudnote-79.webp)

![云R记项目截图 80](/java/cloudnote/cloudnote-80.webp)

### 11.1. 前端实现

```js
/**
 * 通过月份查询对应的云记数量
 */
$.ajax({
    type:"get",
    url:"report",
    data:{
        actionName:"month"
    },
    success:function (result) {
        console.log(result);
        if (result.code == 1) {
            // 得到月份 （得到X轴的数据）
            var monthArray = result.result.monthArray;
            // 得到月份对应的云记数量 （得到Y轴的数据）
            var dataArray = result.result.dataArray;
            // 加载柱状图
            loadMonthChart(monthArray, dataArray);
        }
    }
});

/**
 * 加载柱状图
 */
function loadMonthChart(monthArray, dataArray) {
    // 基于准备好的dom，初始化echarts实例
    var myChart = echarts.init(document.getElementById('monthChart'));

    // 指定图表的配置项和数据
    // X轴显示名称
    var dataAxis = monthArray;
    // Y轴的数据
    var data = dataArray;
    var yMax = 30;
    var dataShadow = [];

    for (var i = 0; i < data.length; i++) {
        dataShadow.push(yMax);
    }

    var option = {
        // 标题
        title: {
            text: '按月统计', // 主标题
            subtext: '通过月份查询对应的云记数量',// 副标题
            left:'center' // 标题对齐方式，center表示居中
        },
        // 提示框
        tooltip:{},
        /*legend:{
            data:['月份'],
        },*/
        // X轴
        xAxis: {
            data: dataAxis,
            axisTick: {
                show: false
            },
            axisLine: {
                show: false
            }
        },
        // Y轴
        yAxis: {
            axisLine: {
                show: false
            },
            axisTick: {
                show: false
            },
            axisLabel: {
                textStyle: {
                    color: '#999'
                }
            }
        },
        dataZoom: [
            {
                type: 'inside'
            }
        ],
        // 系列
        series: [
            { // For shadow
                type: 'bar', // 柱状图
                data: data, // Y轴的数据
                itemStyle: {
                    color: 'rgba(0,0,0,0.05)'
                },
                barGap: '-100%',
                barCategoryGap: '40%',
                data: dataShadow,
                animation: false
            },
            {
                type: 'bar',
                data: data, // Y轴的数据
                // name:'月份',
                itemStyle: {
                    color: new echarts.graphic.LinearGradient(
                        0, 0, 0, 1,
                        [
                            {offset: 0, color:'#83bff6'},
                            {offset: 0.5, color: '#188df0'},
                            {offset: 1, color:'#188df0'}
                        ]
                    )
                },
                emphasis: {
                    itemStyle: {
                        color: new echarts.graphic.LinearGradient(
                            0, 0, 0, 1,
                            [
                                {offset: 0, color: '#2378f7'},
                                {offset: 0.7, color: '#2378f7'},
                                {offset: 1, color: '#83bff6'}
                            ]
                        )
                    }
                }

            }
        ]
    };

    // 使用刚指定的配置项和数据显示图表。
    myChart.setOption(option);
}

/**
 * 通过用户发布的坐标查询
 */
$.ajax({
    type:"get",
    url:"report",
    data:{
        actionName:"location"
    },
    success:function (result){
        console.log(result);
        if (result.code == 1) {
            // 加载百度地图
            loadBaiduMap(result.result)
        }
    }
});

/**
 * 加载百度地图
 */
function loadBaiduMap(markers) {
    // 加载地图实例
    var map = new BMapGL.Map("baiduMap");
    // 设置地图的中心点
    var point = new BMapGL.Point(116.404, 39.915);
    // 地图初始化，BMapGL.Map.centerAndZoom()方法要求设置中心点坐标和地图级别
    map.centerAndZoom(point, 10);
    // 开启鼠标滚轮缩放
    map.enableScrollWheelZoom(true);
    // 添加比例尺控件
    var zoomCtrl = new BMapGL.ZoomControl();
    map.addControl(zoomCtrl);

    // 判断是否有点标记
    if (markers != null && markers.length > 0) { // 集合中第一个坐标时用户当前所在位置，其他的事云记记录中的对应的经纬度
        // 将用户所在的位置设置为中心点
        map.centerAndZoom(new BMapGL.Point(markers[0].lon, markers[0].lat), 10);
        // 循环在地图上添加点标记
        for (var i = 1; i < markers.length;i++) {
            // 创建点标记
            var marker = new BMapGL.Marker(new BMapGL.Point(markers[i].lon, markers[i].lat));
            // 在地图上添加点标记
            map.addOverlay(marker);
        }
    }
}
```

### 11.2. 后端实现

#### 11.2.1. ReportServlet

```java
@WebServlet("/report")
public class ReportServlet extends HttpServlet {

    private NoteService noteService = new NoteService();

    @Override
    protected void service(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页导航栏的高亮值
        request.setAttribute("menu_page","report");

        // 得到用户行为
        String actionName = request.getParameter("actionName");

        // 判断用户行为
        if ("info".equals(actionName)) {

            // 进入报表页面
            reportInfo(request, response);

        } else if ("month".equals(actionName)) {

            // 通过月份查询对应的云记数量
            queryNoteCountByMonth(request, response);

        } else if("location".equals(actionName)) {

            // 查询用户发布云记时的坐标
            queryNoteLonAndLat(request, response);

        }

    }

    /**
     * 查询用户发布云记时的坐标
     * @param request
     * @param response
     */
    private void queryNoteLonAndLat(HttpServletRequest request, HttpServletResponse response) {
        // 从Session作用域中获取用户对象
        User user = (User)request.getSession().getAttribute("user");
        // 调用Service层的查询方法，返回ResultInfo对象
        ResultInfo<List<Note>> resultInfo = noteService.queryNoteLonAndLat(user.getUserId());
        // 将ResultInfo对象转换成JSON格式的字符串，响应给AJAX的回调函数
        JsonUtil.toJson(response, resultInfo);
    }

    /**
     * 通过月份查询对应的云记数量
     * @param request
     * @param response
     */
    private void queryNoteCountByMonth(HttpServletRequestrequest, HttpServletResponse response) {
        // 从Session作用域中获取用户对象
        User user = (User)request.getSession().getAttribute("user");
        // 调用Service层的查询方法，返回ResultInfo对象
        ResultInfo<Map<String, Object>> resultInfo = noteService.queryNoteCountByMonth(user.getUserId());
        // 将ResultInfo对象转换成JSON格式的字符串，响应给ajax的回调函数
        JsonUtil.toJson(response, resultInfo);
    }

    /**
     * 进入报表页面
     * @param request
     * @param response
     */
    private void reportInfo(HttpServletRequestrequest, HttpServletResponse response) throws ServletException, IOException {

        // 设置首页动态包含的页面值
 request.setAttribute("changePage","report/info.jsp");
        // 请求转发跳转到index.jsp
 request.getRequestDispatcher("index.jsp").forward(request, response);

    }
}
```

#### 11.2.2. NoteService

```java
/**
 * 通过月份查询对应的云记数量
 * @param userId
 * @return
 */
public ResultInfo<Map<String, Object>> queryNoteCountByMonth(Integer userId) {
    ResultInfo<Map<String, Object>> resultInfo = new ResultInfo<>();

    // 通过月份分类查询云记数量
    List<NoteVo> noteVos = noteDao.findNoteCountByDate(userId);

    // 判断集合是否存在
    if (noteVos != null && noteVos.size() > 0) {
        // 得到月份
        List<String> monthList = new ArrayList<>();
        // 得到云记集合
        List<Integer> noteCountList = new ArrayList<>();

        // 遍历月份分组集合
        for (NoteVo noteVo: noteVos) {
 monthList.add(noteVo.getGroupName());
 noteCountList.add((int)noteVo.getNoteCount());
        }

        // 准备Map对象，封装对应的月份与云记数量
        Map<String, Object> map = new HashMap<>();
        map.put("monthArray", monthList);
        map.put("dataArray", noteCountList);

        // 将map对象设置到ResultInfo对象中
        resultInfo.setCode(1);
        resultInfo.setResult(map);
    }
    return resultInfo;
}

/**
 * 查询用户发布云记时的坐标
 * @param userId
 * @return
 */
public ResultInfo<List<Note>> queryNoteLonAndLat(Integer userId) {
    ResultInfo<List<Note>> resultInfo = new ResultInfo<>();

    // 通过用户ID查询云记列表
    List<Note> noteList = noteDao.queryNoteList(userId);

    // 判断是否为空
    if (noteList != null && noteList.size() > 0) {
        resultInfo.setCode(1);
        resultInfo.setResult(noteList);
    }

    return resultInfo;
}
```

#### 11.2.3. NoteDao

```java
/**
 * 通过日期分组查询当前登录用户下的云记数量
 * @param userId
 * @return
 */
public List<NoteVo> findNoteCountByDate(Integer userId) {
    // 定义SQL语句
    String sql = "SELECT count(1)noteCount,DATE_FORMAT(pubTime,'%Y年%m月')groupName FROM tb_note n " +
            " INNER JOIN tb_note_type t ONn.typeId = t.typeId WHERE userId = ? " +
            " GROUP BY DATE_FORMAT(pubTime,'%Y年%m月')" +
            " ORDER BY DATE_FORMAT(pubTime,'%Y年%m月') DESC ";
    // 设置参数
    List<Object> params = new ArrayList<>();
    params.add(userId);
    // 调用BaseDao的查询方法
    List<NoteVo> list = BaseDao.queryRows(sql, params, NoteVo.class);
    return list;
}

/**
 * 通过用户ID查询云记列表
 * @param userId
 * @return
 */
public List<Note> queryNoteList(Integer userId) {
    // 定义SQL语句
    String sql = "select lon, lat from  tb_noten inner join tb_note_type t on n.typeId = t.typeId where userId = ?";

    // 设置参数
    List<Object> params = new ArrayList<>();
    params.add(userId);

    // 调用BaseDao
    List<Note> list = BaseDao.queryRows(sql, params, Note.class);

    return list;
}
```
