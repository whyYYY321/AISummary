# Servlet入门知识总结 - 2026-07-11

## 1. JavaEE 与 Web 基础
> 来源：`01-Servlet入门.md`

| 属性 | 说明 | 取值 |
|------|------|------|
| JavaEE | Java企业版，企业级Web开发平台 | Sun → Oracle 维护 |
| 技术规范数 | 共包含13个技术规范 | JDBC、JNDI、EJB、RMI、**Servlet**、JSP、XML、JMS、Java IDL、JPA、JTA、JavaMail、JAF |

### 1.1 浏览器与服务器交互模型

```mermaid
sequenceDiagram
    participant 客户端 as 浏览器 (客户端)
    participant 服务器 as 服务器 (高性能计算机)
    客户端->>服务器: 请求 (遵循HTTP协议)
    服务器-->>客户端: 响应 (遵循HTTP协议)
```

**核心概念**：
- **请求**：客户端发送数据给服务端的过程
- **响应**：服务端返回数据给客户端的过程
- **HTTP协议**：客户端请求和响应的标准协议

## 2. HTTP 协议

| 属性 | 说明 |
|------|------|
| 全称 | Hypertext Transfer Protocol（超文本传输协议） |
| 请求协议 | 客户端发送给服务器的内容格式 |
| 响应协议 | 服务器发送给客户端的内容格式 |

### 2.1 HTTP 协议四大特点

| 特点      | 说明                                   |
| ------- | ------------------------------------ |
| 支持C/S模式 | 一次请求：①建立连接 ②请求遵循HTTP ③响应遵循HTTP ④关闭连接 |
| 简单快速    | 只需传递请求方法和路径（GET/POST），程序规模小，通信速度快    |
| 灵活      | 允许传输任意类型数据，用 `Content-Type` 标记类型     |
| 无连接     | 每次连接只处理一个请求，处理后断开（HTTP1.1后支持可持续连接）   |

### 2.2 请求格式与响应格式
> **重点**：F12 开发者工具可查看请求/响应详情

**请求格式**：
- 请求行：请求方式 + URL + 协议版本
- 请求头：Key-Value 格式的多行信息
- 请求体：POST 方式传递的参数

**响应格式**：
- 响应行：协议版本 + 状态码 + 状态描述
- 响应头：Key-Value 格式的多行信息
- 响应体：返回给客户端的内容

## 3. Servlet 入门

### 3.1 创建 Servlet 的三种方式

| 方式       | 基类/接口                    | 特点                                                              | 示例                                  |
| -------- | ------------------------ | --------------------------------------------------------------- | ----------------------------------- |
| 方式一      | `implements Servlet`     | 需实现全部5个方法（init/service/destroy/getServletConfig/getServletInfo） | `Servlet03`                         |
| 方式二      | `extends GenericServlet` | 抽象类，只需实现 `service()` 方法                                         | `Servlet02`                         |
| **方式三**★ | `extends HttpServlet`    | **最常用**，提供 `doGet/doPost` 方法，处理HTTP请求                           | `Servlet01`、`Servlet04`、`Servlet05` |

### 3.2 Servlet 生命周期 ★
> **重点**：五个阶段，单实例多线程

| 阶段    | 方法          | 调用时机          | 次数  |
| ----- | ----------- | ------------- | --- |
| ① 实例化 | 构造器         | 第一次访问Servlet时 | 1次  |
| ② 初始化 | `init()`    | 实例化后立即调用      | 1次  |
| ③ 服务  | `service()` | 每次请求时调用       | N次  |
| ④ 销毁  | `destroy()` | 服务器正常关闭时      | 1次  |
| ⑤ 回收  | GC          | 对象销毁后         | —   |

### 3.3 Servlet 配置的两种方式

| 方式        | 用法                                            | 适用场景        |
| --------- | --------------------------------------------- | ----------- |
| **注解配置**★ | `@WebServlet("/url-pattern")`                 | 开发常用，简洁     |
| XML配置     | `web.xml` 中 `<servlet>` + `<servlet-mapping>` | 早期项目/需要统一管理 |

**注解配置示例**：
```java
@WebServlet("/s01")
public class Servlet01 extends HttpServlet { ... }
```

**XML配置示例**：
```xml
<servlet>
    <servlet-name>a</servlet-name>
    <servlet-class>com.msb.testservlet.Servlet04</servlet-class>
</servlet>
<servlet-mapping>
    <servlet-name>a</servlet-name>
    <url-pattern>/s04</url-pattern>
</servlet-mapping>
```

### 3.4 doGet 和 doPost
> **重点**：`HttpServlet` 重写 `doGet/doPost` 而非 `service`  不推荐重写doGet、doPost

```java
@Override
protected void doGet(HttpServletRequest req, HttpServletResponse resp) {
    System.out.println("get...");
}
@Override
protected void doPost(HttpServletRequest req, HttpServletResponse resp) {
    this.doGet(req, resp);  // POST请求统一交给GET处理
}
```

## 4. HttpServletRequest（请求对象）★

| 方法                              | 返回值          | 说明                 |
| ------------------------------- | ------------ | ------------------ |
| `getRequestURL()`               | StringBuffer | 完整URL路径（含协议+IP+端口） |
| `getRequestURI()`               | String       | 请求的资源部分（项目名+资源路径）  |
| `getQueryString()`              | String       | 请求参数串              |
| `getMethod()`                   | String       | 请求方式（GET/POST）     |
| `getProtocol()`                 | String       | 请求协议和版本            |
| `getContextPath()`              | String       | 项目站点名（虚拟目录）        |
| `getParameter("key")`           | String       | 获取单个请求参数值          |
| `getParameterValues("key")`     | String[]     | 获取多值参数（如复选框）       |
| `setCharacterEncoding("UTF-8")` | void         | 设置请求编码（解决POST中文乱码） |
| `setAttribute("key", obj)`      | void         | 向request域中存数据      |
| `getAttribute("key")`           | Object       | 从request域中取数据      |

### 4.1 请求乱码解决
```java
req.setCharacterEncoding("UTF-8"); // POST方式
```
GET方式乱码需在 Tomcat 的 `server.xml` 中配置 `URIEncoding="UTF-8"`。

## 5. HttpServletResponse（响应对象）★

### 5.1 响应数据到浏览器

| 方法                          | 说明         |
| --------------------------- | ---------- |
| `getWriter().write()`       | 字符输出流      |
| `getWriter().print()`       | 字符输出流（不换行） |
| `getWriter().println()`     | 字符输出流（换行）  |
| `getOutputStream().write()` | 字节输出流      |

### 5.2 响应乱码解决
```java
resp.setCharacterEncoding("UTF-8");           // 设置传输编码
resp.setHeader("Content-Type", "text/html;charset=UTF-8"); // 告诉浏览器解码格式
```

### 5.3 设置响应头

| 方法 | 行为 | 示例 |
|------|------|------|
| `setHeader("key","val")` | **覆盖**同名头 | `setHeader("a","lili"); setHeader("a","feifei");` → 最终值 `feifei` |
| `addHeader("key","val")` | **追加**同名头 | `addHeader("c","xiaoming"); addHeader("c","xiaowang");` → 两个值都存在 |

## 6. 请求转发（Forward）★

```java
// 域对象数据共享 + 转发
req.setAttribute("age", "18");
req.getRequestDispatcher("/sr04").forward(req, resp);
```

> **重点**：转发代码后面的语句**仍会执行**（只代表响应提交到了其他servlet）

## 7. 重定向（Redirect）★

```java
resp.sendRedirect(req.getContextPath() + "/red2");  // 根路径写法（推荐）
```

> **重点**：重定向代码后面的语句**仍会执行**

## 8. 请求转发 vs 重定向（8大区别）★★★

| 维度         | 请求转发                                                | 重定向                            |
| ---------- | --------------------------------------------------- | ------------------------------ |
| **语法**     | `req.getRequestDispatcher("url").forward(req,resp)` | `resp.sendRedirect("url")`     |
| **请求次数**   | 1次请求                                                | 2次请求（不同请求）                     |
| **地址栏**    | 不变                                                  | 改变                             |
| **参数携带**   | 可以携带request参数                                       | **不能**携带request参数（但可手动拼接URL参数） |
| **执行效率**   | 高（服务器内部跳转）                                          | 相对较低                           |
| **跳转范围**   | 仅服务器内部                                              | 服务器内部 + **外部资源**               |
| **表单重复提交** | **会**造成（刷新即重复提交）                                    | 不会                             |
| **路径写法**   | 绝对路径不支持；根路径到项目根                                     | 绝对路径支持；根路径到**服务器根**            |

### 8.1 使用场景选择

| 场景 | 选择 |
|------|------|
| 需要共享request数据 | 转发 |
| 跳转到外部资源 | 重定向 |
| 避免表单重复提交 | 重定向 |

---

## 9. 知识点辨析 ★★★

### 9.1 `getParameter` vs `getAttribute`

| 对比维度 | `getParameter` | `getAttribute` |
|---------|---------------|----------------|
| **数据来源** | 客户端提交的表单/URL参数 | 服务器端 `setAttribute` 存入 |
| **返回类型** | `String` | `Object`（需要强转） |
| **作用域** | 单个请求的原始参数 | request 域对象（生命周期同一次请求） |
| **典型场景** | 获取用户输入的表单数据 | 转发时在不同 Servlet 间传递数据 |

### 9.2 `setHeader` vs `addHeader`

| 对比维度 | `setHeader(key, val)` | `addHeader(key, val)` |
|---------|----------------------|----------------------|
| **行为** | 覆盖：同名 Key 只保留**最后一次**的值 | 追加：同名 Key **多条都保留** |
| **结果** | `setHeader("a","X"); setHeader("a","Y")` → `a: Y` | `addHeader("c","X"); addHeader("c","Y")` → `c: X` 和 `c: Y` |

### 9.3 `doGet/doPost` vs `service`

| 对比维度 | `doGet/doPost` | `service` |
|---------|---------------|-----------|
| **适用范围** | 仅 `HttpServlet` 子类 | 所有 Servlet 实现 |
| **请求分发** | 框架自动按 GET/POST 分发 | 需要手动判断请求方式 |
| **推荐程度** | ★★★ 推荐（继承 HttpServlet 时使用） | 继承 GenericServlet 时使用 |

> **易错**：继承了 `HttpServlet` 却重写 `service()`，会破坏框架自带的 GET/POST 分发逻辑。

### 9.4 `getWriter()` vs `getOutputStream()`

| 对比维度 | `getWriter()` | `getOutputStream()` |
|---------|--------------|---------------------|
| **类型** | 字符流（PrintWriter） | 字节流（ServletOutputStream） |
| **数据** | 文本/HTML/JSON | 二进制（图片、文件下载） |
| **互斥** | ⚠️ **二者互斥，一次响应中只能用一个！** | ⚠️ 冲突会抛 `IllegalStateException` |

### 9.5 注解配置 vs XML配置

| 对比维度 | `@WebServlet` 注解 | `web.xml` 配置 |
|---------|-------------------|---------------|
| **简洁度** | 极简，一行搞定 | 繁琐，需要 `<servlet>` + `<servlet-mapping>` |
| **维护性** | 分散在各 Servlet 类中 | 集中在一处，便于全局查看 |
| **优先级** | 高（Servlet 3.0+） | 低 |
| **适用场景** | 日常开发 | 老项目维护 / 需要统一管理路径 |

### 9.6 GET 乱码 vs POST 乱码

| 对比维度 | POST 乱码 | GET 乱码 |
|---------|----------|---------|
| **解决方案** | `req.setCharacterEncoding("UTF-8")` | 修改 Tomcat `server.xml`：`<Connector URIEncoding="UTF-8">` |
| **解决位置** | Java 代码中 | 服务器配置文件中 |
| **根本原因** | 请求体编码问题 | URL 编码问题 |

---

## 10. 易错知识点 ★★★

### 10.1 转发/重定向后代码仍会执行

```java
req.getRequestDispatcher("/sr04").forward(req, resp);
System.out.println("---这行代码依然会执行！---");  // ⚠️ 不是 return！

resp.sendRedirect("/red2");
System.out.println("---这行也会执行！---"); // ⚠️
```
> `forward` / `sendRedirect` 不是 `return`，方法内后面的代码照常执行。如需阻止，请手动 `return`。

### 10.2 编码设置必须在读取参数之前

```java
// ❌ 错误：先读参数后设编码，编码无效
String name = req.getParameter("uname");
req.setCharacterEncoding("UTF-8");

// ✅ 正确：先设编码再读参数
req.setCharacterEncoding("UTF-8");
String name = req.getParameter("uname");
```

### 10.3 Servlet 线程安全问题

> Servlet 是**单实例多线程**的，多个请求共享同一个 Servlet 实例。

```java
// ❌ 危险：成员变量被多线程共享，会相互覆盖
public class Servlet01 extends HttpServlet {
    private String uname;  // 成员变量 → 线程不安全！
    protected void service(...) {
        uname = req.getParameter("uname");
        System.out.println(uname); // 可能输出别人的 uname
    }
}

// ✅ 正确：使用局部变量
protected void service(...) {
    String uname = req.getParameter("uname"); // 局部变量 → 线程安全
}
```

### 10.4 `@WebServlet` 路径必须以 `/` 开头

```java
@WebServlet("/s01")      // ✅ 正确
@WebServlet("s01")       // ❌ 缺少 / 可能部署失败
@WebServlet("/msb/s03")  // ✅ 多层路径也可以
```

### 10.5 转发/重定向的路径陷阱

| 写法 | 转发含义 | 重定向含义 |
|------|---------|-----------|
| `/xxx` | 项目根目录下查找 → `/项目名/xxx` | 服务器根目录下查找 → `http://localhost:8080/xxx` |
| 不带 `/` | 相对当前 Servlet 的 URL | 相对当前 Servlet 的 URL |

```java
// 重定向推荐写法（避免路径问题）：
resp.sendRedirect(req.getContextPath() + "/red2");
```

### 10.6 响应流不能混用

```java
// ❌ 错误：getWriter 和 getOutputStream 不能同时使用
resp.getWriter().write("hello");
resp.getOutputStream().write("world".getBytes()); // 抛异常！

// ✅ 一次请求只用其中一种
```

### 10.7 表单 action 路径 vs Servlet @WebServlet 路径

```html
<!-- JSP 中 action 路径不带 /，是相对路径 -->
<form action="sr03" method="post">  <!-- 相对当前JSP路径 -->
```

```java
@WebServlet("/sr03")  // 必须以 / 开头，绝对匹配
```

> JSP 中的 `action` 和 `@WebServlet` 中的路径要对应，注意相对路径 vs 绝对路径的区别。

---

## 易错 / 薄弱点

> 暂未记录错题
