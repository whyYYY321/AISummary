
# JSP知识总结 - 2026-07-14 ★★★

> 来源：`day08-JSP` 课堂代码 + `08-JSP.pdf` 课件

---

## 重点内容速览 ★★

| 优先级 | 模块 | 必须掌握 |
|--------|------|---------|
| ★★★ | **JSP九大内置对象** | 名称、类型、各自作用，尤其 pageContext/request/session/application |
| ★★★ | **四大域对象** | pageContext < request < session < application 范围区别 |
| ★★★ | **EL表达式** | 域数据存取、运算符、empty、隐式对象 |
| ★★★ | **MVC分层思想** | 表示层/业务层/数据层分离、登录案例实战 |
| ★★ | **JSP包含机制** | `@include`(静态) vs `<jsp:include>`(动态) 区别 |
| ★★ | **page指令** | contentType、errorPage/isErrorPage、import、buffer |
| ★★ | **JSTL核心标签** | c:if、c:choose、c:forEach、c:forTokens、fmt:formatDate |

---

## 1. JSP 概述与生命周期 ★

> 来源：testjsp01.jsp、index.jsp

### 1.1 为什么需要 JSP

| 对比 | HTML | Servlet | JSP |
|------|------|---------|-----|
| 类型 | 静态页面 | 动态资源（控制器） | 动态资源（显示模板） |
| 动态数据 | ❌ 不能 | ✅ 可以（用 `resp.getWriter().print()`） | ✅ 可以（嵌入 Java 代码） |
| 页面排版 | ✅ 简单 | ❌ 繁琐（Java代码拼 HTML 标签） | ✅ 直观（直接写 HTML） |
| 定位 | 纯展示 | 后台逻辑控制 | 数据展示 + 页面模板 |

> **核心结论**：Servlet 适合做控制器（后台逻辑），JSP 适合做显示模板（页面画图）。两者分工，实现前后台解耦。

### 1.2 JSP 本质与运行流程

| 属性 | 说明 |
|------|------|
| 全称 | Java Server Pages |
| 本质 | JSP 本质上是 **Servlet** |
| 后缀 | `.jsp` |
| 翻译 | JSP → Servlet `.java` → 编译 `.class` → 执行 |

JSP 运行流程（5 步）：
1. 浏览器发起请求访问 JSP
2. Tomcat 接收请求 → 调用 `JspServlet`（JSP 引擎）
3. JSP 引擎将 JSP 文件转换成 `.java`（Servlet 源码）
4. 编译 `.java` → `.class`，加载到内存执行
5. 结果数据响应给浏览器

> 首次访问较慢（翻译+编译），后续访问若未修改则直接执行已有 `.class`。

```jsp
<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<html>
  <body>
    hello jsp...${flag}
  </body>
</html>
```

---

## 2. JSP 中包含的 5 种内容类型

> 来源：08-JSP.pdf 1.3

| 序号 | 类型 | 说明 |
|------|------|------|
| 1 | HTML 代码 | 页面结构和内容 |
| 2 | 注释 | HTML/JSP/Java/JS 多种注释 |
| 3 | Scriptlet | `<% %>` `<%! %>` `<%= %>` 三种脚本元素 |
| 4 | 动作标签 | `<jsp:include>` `<jsp:forward>` 等运行时标签 |
| 5 | 指令标签 | `<%@ page %>` `<%@ include %>` `<%@ taglib %>` |

---

## 3. JSP 注释 ★

> 来源：testjsp02.jsp

| 注释类型      | 语法             | 特点                             |
| --------- | -------------- | ------------------------------ |
| HTML 注释   | `<!-- 注释 -->`  | 输出到浏览器源码中可见                    |
| JSP 注释    | `<%-- 注释 --%>` | **不会**输出到浏览器，完全隐藏              |
| Java 单行注释 | `//`           | 在脚本段 `<% %>` 或 `<%! %>` 中使用    |
| Java 多行注释 | `/* */`        | 同上                             |
| JS/CSS 注释 | `//` / `/* */` | 在 `<script>` 或 `<style>` 标签中使用 |

```jsp
<!-- HTML注释：浏览器可见 -->
<%-- JSP注释：浏览器不可见，推荐敏感逻辑使用 --%>
```

> **推荐**：JSP 页面中敏感逻辑注释务必使用 `<%-- --%>`，避免暴露给客户端。

---

## 4. JSP 脚本元素 ★★

> 来源：testjsp03.jsp

| 元素      | 语法               | 说明                       | 翻译后位置                       |
| ------- | ---------------- | ------------------------ | --------------------------- |
| **脚本段** | `<% java代码 %>`   | 编写任意 Java 代码             | `_jspService()` 方法内部 → 局部变量 |
| **声明**  | `<%! 成员变量/方法 %>` | 声明成员变量和方法                | Servlet 类体中 → 成员变量          |
| **表达式** | `<%= 表达式 %>`     | 输出表达式的值，等价 `out.print()` | `_jspService()` 方法内部        |

```jsp
<%
    // 脚本段：a 是局部变量
    int a = 10;
%>
<%!
    // 声明：b 是成员变量
    int b = 20;
    public void eat(){
        System.out.println("eat....");
    }
%>
局部变量<%=a %>  成员变量<%=b %>
```

> **注意**：Servlet 是单例的，多线程共享成员变量 → 声明 `<%! %>` 极少使用。

---

## 5. JSP 动作标签 ★

> 来源：08-JSP.pdf 1.3.3

动作标签是**运行时**动态执行的指令（区别于编译时处理的指令标签）。

| 动作标签 | 作用 | 状态 |
|---------|------|------|
| `<jsp:include page="xx"/>` | 动态引入一个 JSP 页面 | ✅ 常用 |
| `<jsp:forward page="xx"/>` | 请求转发到下一个页面 | ✅ 常用 |
| `<jsp:param name="x" value="y"/>` | 传递参数，配合 include/forward 使用 | ✅ 常用 |
| `<jsp:useBean>` | 使用 JavaBean | ⚠ 过时 |
| `<jsp:setProperty>` | 设置 JavaBean 属性值 | ⚠ 过时 |
| `<jsp:getProperty>` | 获取 JavaBean 属性值 | ⚠ 过时 |
| `<jsp:plugin>` | 下载 JavaBean/Applet 到客户端 | ⚠ 过时 |

```jsp
<%-- jsp:include 动态包含 --%>
<jsp:include page="header.jsp"></jsp:include>

<%-- jsp:forward 请求转发 --%>
<jsp:forward page="index.jsp"></jsp:forward>
```

> 重点掌握 `jsp:include` 和 `jsp:forward`，其余了解即可。

---

## 6. JSP 指令标签

> 来源：08-JSP.pdf 1.3.4

指令标签是 JSP 页面上的特殊标签，用来设置**整个 JSP 页面**相关的属性。语法：`<%@ directive attribute="value" %>`

JSP 中**三种指令标签**：

| 指令 | 描述 |
|------|------|
| `<%@ page %>` | 定义网页依赖属性（编码、导包、错误页等） |
| `<%@ include %>` | 静态包含其他文件 |
| `<%@ taglib %>` | 引入标签库（如 JSTL） |

### 6.1 page 指令 ★★

> 来源：testjsp04.jsp、testjsp05.jsp、testpage_more.jsp、error.jsp

#### 6.1.1 核心属性

| 属性 | 说明 | 常用值 |
|------|------|--------|
| `contentType` | 浏览器解析 JSP 的 MIME 类型和编码 | `text/html;charset=UTF-8` |
| `language` | 脚本语言 | `java` |
| `pageEncoding` | JSP 页面本身的编码 | `utf-8` |
| `import` | 导包，可重复、逗号分隔 | `java.util.*` |
| `errorPage` | 发生错误时跳转的错误页面 | `error.jsp` |
| `isErrorPage` | 当前页面是否是错误页面（才能用 `exception` 对象） | `true` / 默认 `false` |

```jsp
<%@ page contentType="text/html;charset=UTF-8" language="java"
         pageEncoding="utf-8" import="java.util.*"
         errorPage="error.jsp" %>
```

```jsp
<%-- error.jsp 必须设置 isErrorPage="true" --%>
<%@ page contentType="text/html;charset=UTF-8" language="java" isErrorPage="true" %>
<%
    String message = exception.getMessage();
%>
当前页面错误是：<%=message%>
```

#### 6.1.2 更多属性

> 来源：testpage_more.jsp

| 属性 | 默认值 | 说明 |
|------|--------|------|
| `buffer` | `8kb` | out 对象缓冲区大小，可设 `none` |
| `autoFlush` | `true` | 缓冲区满时是否自动刷新 |
| `isThreadSafe` | `true` | 是否线程安全，一般不设 `false` |
| `session` | `true` | 是否启用 session |
| `isELIgnored` | `false` | 是否忽略 EL 表达式 |
| `info` | 空 | 页面描述，通过 `getServletInfo()` 获取 |

### 6.2 include 指令（静态包含）vs 动作标签 include（动态包含） ★★

> 来源：myjd.jsp、myjd2.jsp、header.jsp、foot.jsp

|          | `<%@include file="xxx"%>` | `<jsp:include page="xxx"/>` |
| -------- | ------------------------- | --------------------------- |
| **类型**   | 指令标签（编译时）                 | 动作标签（运行时）                   |
| **包含时机** | **翻译阶段**                  | **请求处理阶段**                  |
| **翻译结果** | 合并为一个 Servlet             | 生成两个独立 Servlet              |
| **变量冲突** | 不能有同名变量                   | 可以有同名变量                     |
| **适用场景** | 不变公共部分（页头/页脚代码）           | 频繁变化的动态内容                   |

```jsp
<%-- 静态包含：@include 指令 --%>
<%@include file="header.jsp"%>
<div>页面主体内容</div>
<%@include file="foot.jsp"%>
```

```jsp
<%-- 动态包含：jsp:include 动作 --%>
<jsp:include page="header.jsp"></jsp:include>
<div>京东页面实际代码逻辑</div>
<jsp:include page="foot.jsp"></jsp:include>
```

### 6.3 taglib 指令 ★★

> 来源：testjstl01.jsp

引入第三方标签库（如 JSTL），语法：

```jsp
<%@taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>
<%@taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt"%>
```

| 属性       | 说明              |
| -------- | --------------- |
| `prefix` | 标签前缀，后续使用时的命名空间 |
| `uri`    | 标签库的唯一标识 URI    |

---

## 7. JSP 九大内置对象 ★★★

> 来源：testbuiltin_objects.jsp、testpagecontext.jsp、testreq.jsp、testseesion.jsp、testappliaction.jsp、error.jsp

| 序号 | 内置对象 | 类型 | 作用 | 域范围 |
|------|---------|------|------|--------|
| 1 | **pageContext** | `PageContext` | 当前页面上下文，可获取其他 8 个对象 | Page |
| 2 | **request** | `HttpServletRequest` | 一次请求的有效数据 | Request |
| 3 | **session** | `HttpSession` | 一次会话的有效数据 | Session |
| 4 | **application** | `ServletContext` | 整个项目共享的数据 | Application |
| 5 | **response** | `HttpServletResponse` | 响应对象，设置响应头/重定向 | — |
| 6 | **out** | `JspWriter` | 输出流，向浏览器输出内容 | — |
| 7 | **config** | `ServletConfig` | Servlet 配置对象 | — |
| 8 | **page** | `Object` (this) | 当前 Servlet 实例 | — |
| 9 | **exception** | `Throwable` | 异常对象（仅 `isErrorPage=true` 时可用） | — |

### 7.1 pageContext ★★★

```jsp
<%
    pageContext.setAttribute("page","hello");
%>
<%=pageContext.getAttribute("page")%>
```

> pageContext 可以访问其他 8 个隐式对象，也可以向其他域存取值。

### 7.2 request + Servlet 交互

```java
// Servlet01.java
req.setAttribute("reqmsg","hirequest");
req.getRequestDispatcher("testreq.jsp").forward(req,resp);
```

```jsp
<%-- testreq.jsp --%>
<%=request.getAttribute("reqmsg")%>
```

### 7.3 session + Servlet 交互

```java
// Servlet02.java
req.getSession().setAttribute("sessionmsg","testsession");
```

```jsp
<%-- testseesion.jsp --%>
<%=session.getAttribute("sessionmsg")%>
```

### 7.4 application + Servlet 交互

```java
// Servlet03.java
req.getServletContext().setAttribute("appmsg","testapp");
```

```jsp
<%-- testappliaction.jsp --%>
<%=application.getAttribute("appmsg")%>
```

---

## 8. 四大域对象作用范围 ★★★

> 来源：testdomain_scope.jsp + DomainScopeServlet.java

| 域对象 | 作用范围 | 转发 | 重定向 | 存活周期 |
|--------|---------|:--:|:--:|---------|
| **pageContext** | 当前页面 | ❌ | ❌ | 当前页面 |
| **request** | 一次请求 | ✅ | ❌ | 请求结束 |
| **session** | 一次会话 | ✅ | ✅ | 会话结束/超时 |
| **application** | 整个项目 | ✅ | ✅ | 服务器停止 |

> **核心记忆**：`pageContext < request < session < application`（范围由小到大）。

---

## 9. EL 表达式 ★★★

> 来源：testel01.jsp、testel02.jsp、testel03.jsp

### 9.1 基本语法

```jsp
<%-- 传统方式：数据未取出时显示 null --%>
<%=pageContext.getAttribute("uname")%>

<%-- EL方式：数据未取出时显示空白，更优雅 --%>
${uname}
```

### 9.2 域数据查找顺序

```jsp
<%-- 不指定域：pageScope → requestScope → sessionScope → applicationScope --%>
${uname}

<%-- 指定域 --%>
${sessionScope.uname}
```

| EL 隐式对象            | 对应域           |
| ------------------ | ------------- |
| `pageScope`        | pageContext 域 |
| `requestScope`     | request 域     |
| `sessionScope`     | session 域     |
| `applicationScope` | application 域 |

### 9.3 获取集合/对象数据

```jsp
${list.size()}      <%-- List 长度 --%>
${list[1]}          <%-- List 指定索引 --%>
${map.b}            <%-- Map 通过 key 取值 --%>
${map["b"]}         <%-- Map 方括号取值 --%>
${user.pwd}         <%-- 对象属性（调用 getPwd()） --%>
```

### 9.4 EL 运算符

```jsp
${1 + 1}           <%-- 2 --%>
${1 + "1"}         <%-- 自动类型转换: 2 --%>
${"1" + "1"}       <%-- 2 --%>
${1 == 1}          <%-- true --%>
${1 eq 2}          <%-- false, eq 等价于 == --%>
```

> `"1aaa" + "1"` 会报 `NumberFormatException`。

### 9.5 empty 运算符

| 数据情况       | `empty` 结果 |
| ---------- | :--------: |
| 存在字符串对象    |  `false`   |
| 空字符串 `""`  |   `true`   |
| `null`     |   `true`   |
| 不存在的对象     |   `true`   |
| 集合元素为 0    |   `true`   |
| 集合元素 > 0   |  `false`   |
| 集合为 `null` |   `true`   |
| 普通对象只要创建了  |  `false`   |

---

## 10. JSTL 标签库 ★★

> 来源：testjstl01.jsp、testjstl02.jsp、testjstl03.jsp、testjstll04.jsp

### 10.1 导入标签库

```jsp
<%@taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core"%>
<%@taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt"%>
```

### 10.2 条件动作(判断)

```jsp
<%-- c:if 单条件 --%>
<c:if test="${score >= 60}">合格！</c:if>

<%-- var/scope：将 test 结果存入域 --%>
<c:if test="${score >= 60}" var="flag" scope="request">
    <jsp:forward page="index.jsp"></jsp:forward>
</c:if>

<%-- c:choose(switch) 多分支 --%>
<c:choose>
    <c:when test="${score >= 90}">A级别</c:when>
    <c:when test="${score >= 80}">B级别</c:when>
    <c:when test="${score >= 70}">C级别</c:when>
    <c:when test="${score >= 60}">D级别</c:when>
    <c:otherwise>E级别</c:otherwise>
</c:choose>
```

### 10.3 迭代(循环遍历)

```jsp
<c:forEach var="i" begin="0" end="10" step="2">${i}</c:forEach>

<c:forEach items="${str}" var="i">${i}---></c:forEach>

<c:forTokens items="${str2}" delims="#" var="i">${i}---></c:forTokens>

<c:forEach items="${list}" var="i">${i}---></c:forEach>

<c:forEach items="${map}" var="i">${i.key}=${i.value}</c:forEach>
```

### 10.4 格式化动作标签（fmt）

```jsp
<fmt:formatNumber value="10" type="number" var="num"/>${num}
<fmt:formatNumber value="10" type="percent"/>      <%-- 1,000% --%>
<fmt:formatNumber value="10" type="currency"/>      <%-- ¥10.00 --%>
<fmt:setLocale value="en_US"/>
<fmt:formatNumber value="10" type="currency"/>      <%-- $10.00 --%>
<fmt:formatDate value="${date}" pattern="yyyy-MM-dd"/>
<fmt:formatDate value="${date}" pattern="yyyy年MM月dd日"/>
<fmt:parseNumber value="100%" type="percent"/>       <%-- 1 --%>
<fmt:parseDate value="2020-01-06" type="date"/>
```

| fmt 标签             | 作用                                   |
| ------------------ | ------------------------------------ |
| `fmt:formatNumber` | 数字 → 格式化字符串（number/percent/currency） |
| `fmt:formatDate`   | 日期 → 指定 pattern 字符串                  |
| `fmt:parseNumber`  | 字符串 → 数字                             |
| `fmt:parseDate`    | 字符串 → 日期                             |
| `fmt:setLocale`    | 设置本地化                                |

---

## 11. MVC 分层思想 ★★★

> 来源：08-JSP.pdf 1.7

### 11.1 为什么需要分层

直接在一个 Servlet 中写 JDBC 代码操作数据库的弊端：
- 代码耦合度高，难以维护
- 职责不清晰，调试困难
- 无法复用

### 11.2 MVC 三层架构

```
┌──────────────┐
│  表示层 (View) │  ← JSP（页面展示、用户交互）
├──────────────┤
│  控制层 (Controller) │  ← Servlet（接收请求、调用业务、跳转响应）
├──────────────┤
│  业务层 (Service)   │  ← 业务逻辑处理
├──────────────┤
│  数据访问层 (DAO)   │  ← JDBC 操作数据库（CRUD）
└──────────────┘
```

| 分层                   | 职责                | 对应包                                      |
| -------------------- | ----------------- | ---------------------------------------- |
| **表示层** (View)       | 页面展示，收集数据，显示结果    | `*.jsp`                                  |
| **控制层** (Controller) | 接收请求，调用业务层，控制页面跳转 | `com.xxx.controller` / `com.xxx.servlet` |
| **业务层** (Service)    | 业务逻辑处理，调用 DAO     | `com.xxx.service`                        |
| **数据访问层** (DAO)      | 操作数据库（增删改查）       | `com.xxx.dao`                            |
| **实体类** (POJO)       | 数据封装传递            | `com.xxx.pojo`                           |
顺序总逻辑：Pojo → Dao（接口，实现类） → Service（接口，实现类 → Servlet → JSP 页面 → 配置文件
### 11.3 MVC 优势

| 优势    | 说明                                |
| ----- | --------------------------------- |
| 耦合性低  | 修改某一层不影响其他层                       |
| 重用性高  | 同一 DAO/Service 可被多个 Controller 调用 |
| 职责明确  | 开发效率提高，便于团队协作                     |
| 可维护性高 | 利于工程化管理                           |

### 11.4 登录案例实战

#### 11.4.1 项目结构
1. Model 模型层（数据相关）
负责**数据封装、数据库操作、业务逻辑**，分为三块：
**pojo（实体类 User）**
    封装用户数据，对应数据库 user 表，属性：id、username、password。
**DAO 数据访问层（UserDao + UserDaoImpl）**
    只做数据库 CRUD，只操作 MySQL，不处理业务。
    方法：根据用户名密码查询用户 `selectUser(String name,String pwd)`
**Service 业务层（UserService + UserServiceImpl）**
    封装业务规则，调用 Dao。
    登录业务：接收账号密码 → 调用 Dao 查询 → 判断用户是否存在、密码是否匹配。
 2. View 视图层（页面 .jsp）
对应项目里的 `index.jsp`、`login.jsp`
- `login.jsp`：登录表单页面，输入账号密码，提交表单给 Servlet
- `index.jsp`：登录成功后的首页，展示用户信息
    作用：展示页面、接收用户输入、展示后端返回结果，**不写业务、不操作数据库**。

3. Controller 控制层（LoginServlet）
`com.msb.controller.LoginServlet`
三层的中转站，**只负责调度，不碰数据库、不写页面**：
接收 login.jsp 表单提交的 username、password
调用 UserService 执行业务登录校验
根据 Service 返回结果做跳转：
    - 登录成功：转发 / 重定向到 index.jsp
    - 登录失败：跳回 login.jsp，带回错误提示

```
com.msb.controller  → LoginServlet.java    (控制层)
com.msb.service     → UserService.java      (业务接口)
com.msb.service.impl → UserServiceImpl.java (业务实现)
com.msb.dao         → UserDao.java          (数据访问层)
com.msb.pojo        → User.java             (实体类)
```

#### 11.4.2 登录流程

```
login.jsp → LoginServlet → UserService → UserDao → DB
                ↓
         成功→重定向→index.jsp
         失败→转发→login.jsp(提示错误)
```

#### 11.4.3 控制层 Servlet

```java
@WebServlet("/loginServlet")
public class LoginServlet extends HttpServlet {
    UserService userService = new UserServiceImpl();
    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        String uname = req.getParameter("uname");
        String pwd = req.getParameter("pwd");
        User user = userService.selectUserInfo(uname, pwd);
        if (user != null) {
            req.getSession().setAttribute("user", user);
            resp.sendRedirect(req.getContextPath() + "/index.jsp");
        } else {
            req.setAttribute("failmsg", "登录失败");
            req.getRequestDispatcher("/login.jsp").forward(req, resp);
        }
    }
}
```

#### 11.4.4 域数据选择原则

| 场景 | 使用域 | 传递方式 |
|------|--------|---------|
| 登录失败提示信息（仅一次显示） | `request` | 转发 |
| 登录成功用户信息（多次请求需要） | `session` | 重定向 |

### 11.5 用户非法访问拦截 ★★

**问题**：未登录情况下直接访问 `index.jsp` → 属于非法访问。

**解决**：使用过滤器（Filter）拦截。

```java
@WebFilter("/*")
public class LoginFilter implements Filter {
    @Override
    public void doFilter(ServletRequest req, ServletResponse resp,
            FilterChain chain) throws IOException, ServletException {
        HttpServletRequest request = (HttpServletRequest) req;
        HttpServletResponse response = (HttpServletResponse) resp;
        String uri = request.getRequestURI();

        // 1. 放行登录页面
        if (uri.contains("/login.jsp")) { chain.doFilter(req, resp); return; }
        // 2. 放行静态资源（css/js/images）
        if (uri.contains("/images")) { chain.doFilter(req, resp); return; }
        // 3. 放行登录操作（LoginServlet）
        if (uri.contains("/loginServlet")) { chain.doFilter(req, resp); return; }
        // 4. 已登录状态放行
        User user = (User) request.getSession().getAttribute("user");
        if (user != null) { chain.doFilter(req, resp); return; }

        // 其余一律拦截到登录页
        response.sendRedirect("login.jsp");
    }
}
```

需要放行的 4 类资源：
1. **指定页面**：登录页面、注册页面等
2. **静态资源**：css、js、image 等
3. **指定操作**：登录操作、注册操作等 Servlet
4. **登录状态**：session 中存在用户信息则放行

---

## 12. 易错/薄弱点 ★★

| 易错点                           | 正确                                                         | 错误                    | 原因分析                                               |
| ----------------------------- | ---------------------------------------------------------- | --------------------- | -------------------------------------------------- |
| 声明 `<%! %>` vs 脚本 `<% %>`     | `<%! %>` 是成员变量，`<% %>` 是局部变量                               | 混淆作用域和线程安全            | JSP 转译后 `<%! %>` 在类体，`<% %>` 在 `_jspService()` 方法中 |
| `@include` vs `<jsp:include>` | 静态在翻译时合并，动态在请求时分别执行                                        | 以为只是写法不同              | 静态合并为单个 Servlet，动态生成多个独立 Servlet                   |
| `errorPage` vs `isErrorPage`  | `errorPage` 指定错误页，`isErrorPage` 声明当前是错误页                   | 在普通页使用 `exception`    | 只有 `isErrorPage="true"` 才能访问 `exception`           |
| EL 域查找顺序                      | pageScope → requestScope → sessionScope → applicationScope | 误以为随机                 | EL 从小到大遍历，找到即停                                     |
| EL `empty` 判断                 | 空串/`null`/空集合/不存在 → `true`                                 | 以为只有 `null` 才为 `true` | empty 涵盖多种空值情况                                     |
| 登录成功用重定向                      | 重定向到 `index.jsp`                                           | 用转发                   | 重定向避免刷新重复提交；session 存用户信息不受影响                      |

---

## 13. 知识点辨析 ★★

### 13.1 `@include` vs `<jsp:include>`

| | `<%@include file="xx"%>` | `<jsp:include page="xx"/>` |
|-------|---------------------------|----------------------------|
| 类型 | 指令标签（编译时） | 动作标签（运行时） |
| 生成 Servlet | 1 个 | 2 个独立 |
| 变量冲突 | 不能同名 | 可以同名 |
| 适用场景 | 不变的公共部分 | 动态内容 |

### 13.2 `${EL}` vs `<%= 表达式 %>`

| | `${ }` EL | `<%= %>` JSP |
|-------|:---:|:---:|
| 数据不存在 | 显示空白 | 显示 `null` |
| 简洁度 | 简洁 | 繁琐 |
| 域查找 | 自动四域遍历 | 手动指定域 |

### 13.3 转发 vs 重定向（域数据视角）

| | 转发 (forward) | 重定向 (redirect) |
|-------|:---:|:---:|
| request 域 | ✅ | ❌ |
| session 域 | ✅ | ✅ |
| 请求次数 | 1 次 | 2 次 |
| 地址栏 | 不变 | 变为目标地址 |

### 13.4 四大域范围

| 域 | 可见范围 | EL 对象 | 存活周期 |
|----|---------|--------|---------|
| pageContext | 当前页 | `pageScope` | 页面结束 |
| request | 一次请求 | `requestScope` | 请求结束 |
| session | 一次会话 | `sessionScope` | 会话结束/超时 |
| application | 整个项目 | `applicationScope` | 服务器停止 |

### 13.5 `c:forEach` vs `c:forTokens`

| | `c:forEach` | `c:forTokens` |
|-------|-----------|-------------|
| 遍历对象 | 数组、List、Map、逗号分隔字符串 | **任意**分隔符的字符串 |
| 分隔符控制 | 默认逗号 | `delims` 属性自定义 |
| Map 支持 | ✅ `i.key` / `i.value` | ❌ |

---

> 📎 **知识链接**：[JavaEE 学习路径](/java/) | [Servlet 入门](/java/servlet-basic) | [Servlet 进阶](/java/servlet-advanced) | [JQuery & Ajax](/java/jquery-ajax)
