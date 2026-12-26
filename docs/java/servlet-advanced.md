 
# Servlet进阶知识总结 - 2026-07-13

> 来源：`07-Servlet进阶.pdf` + `day07-Servlet进阶` 课堂代码

---

## 重点内容速览 ⭐

| 优先级 | 模块 | 必须掌握 |
|--------|------|---------|
| ★★★ | **Cookie** | setMaxAge 三种取值含义、中文编码、setPath |
| ★★★ | **Session** | 域对象存取、invalidate、生命周期管理 |
| ★★★ | **三大域对象** | Request/Session/Application 范围区别和选用原则 |
| ★★☆ | **文件上传下载** | @MultipartConfig、Content-Disposition下载响应头 |
| ★★★ | **过滤器 Filter** | chain.doFilter() 必须调用、过滤器链执行顺序、EncodeFilter编码实战 |
| ★★☆ | **监听器 Listener** | HttpSessionListener、在线人数统计案例 |

---

## 1. Cookie

> 来源：`ServletDemo02\src\com\msb\testcookie\`

### 1.1 Cookie引入背景

| 属性  | 说明                               |
| --- | -------------------------------- |
| 问题  | HTTP协议是无状态的，请求结束后数据销毁，下次请求需重新传递  |
| 解决  | 服务器将常用数据以Cookie形式让浏览器保存，后续请求自动携带 |
| 本质  | 浏览器端的数据存储技术，服务器创建，浏览器保存，每次请求携带   |
| 限制  | 每个Cookie不超过4KB，不适合大量/重要数据存储      |
|     |                                  |

### 1.2 Cookie源码特点

```java
public class Cookie implements Cloneable, Serializable {
    private final String name;   // name被final修饰，一旦赋值就不能改变
    private String value;
    // 没有空构造器，只有一个有参构造器
    public Cookie(String name, String value) {
        validation.validate(name); // 对name进行校验
        this.name = name;
        this.value = value;
    }
}
```

> 注意：Cookie的name是`final`，创建后不可修改。**键值对形式储存**

### 1.3 核心API

| 操作         | 方法                                      | 说明                      |
| ---------- | --------------------------------------- | ----------------------- |
| 创建Cookie   | `new Cookie(String name, String value)` | 键值对形式                   |
| 响应给浏览器     | `resp.addCookie(Cookie c)`              | 通过HTTP响应头`Set-Cookie`发送 |
| 获取Cookie数组 | `req.getCookies()`                      | 返回`Cookie[]`，可能为`null`  |
| 获取Cookie名称 | `cookie.getName()`                      |                         |
| 获取Cookie值  | `cookie.getValue()`                     |                         |

### 1.4 Cookie 生命周期 - setMaxAge 【重点】 ⭐

> 来源：`TestCookie03.java`

::: tip 重点
这是Cookie最重要的知识点：三种取值含义完全不同！
:::

| setMaxAge 取值 | 含义            | 详细说明                             |
| ------------ | ------------- | -------------------------------- |
| **负数（如 -1）** | 默认值，会话级Cookie | 只在浏览器内存中存活，关闭浏览器窗口即消失            |
| **0**        | 立即删除          | 无论在内存中还是硬盘上都会删除该Cookie           |
| **正数（如 30）** | 存活**秒**数      | 浏览器将Cookie保存到硬盘，关闭浏览器甚至重启电脑后仍然存活 |

```java
Cookie c1 = new Cookie("uname1", "feifei");
c1.setMaxAge(-1);   // 会话级，浏览器关闭失效（默认行为）

Cookie c2 = new Cookie("uname2", "lulu");
c2.setMaxAge(0);     // 立即删除

Cookie c3 = new Cookie("uname3", "xiaoming");
c3.setMaxAge(30);    // 存活30秒，保存到硬盘

// 典型场景：记住密码3天免登录
cookie.setMaxAge(3 * 24 * 60 * 60);
```

### 1.5 Cookie 同名覆盖

> 来源：`TestCookie04.java`

Cookie的name相同会覆盖旧值：

```java
Cookie c1 = new Cookie("name", "lili");
resp.addCookie(c1);
Cookie c2 = new Cookie("name", "feifei"); // 覆盖上面
resp.addCookie(c2);
```

### 1.6 Cookie 中文编码 【重点】 ⭐

> 来源：`TestCookie05.java`、`TestCookie06.java`

::: tip 重点
Cookie的name和value不能直接存中文，必须URL编解码！
:::

建议不使用中文

| 方向    | 方法                                |
| ----- | --------------------------------- |
| 存（编码） | `URLEncoder.encode(str, "UTF-8")` |
| 取（解码） | `URLDecoder.decode(str, "UTF-8")` |

```java
// 存入时编码
String name = "姓名";
String value = "丽丽";
name = URLEncoder.encode(name, "UTF-8");
value = URLEncoder.encode(value, "UTF-8");
Cookie c = new Cookie(name, value);
resp.addCookie(c);

// 读取时解码
Cookie[] cookies = req.getCookies();
for (Cookie cookie : cookies) {
    System.out.println(URLDecoder.decode(cookie.getName(), "UTF-8"));
    System.out.println(URLDecoder.decode(cookie.getValue(), "UTF-8"));
}
```

### 1.7 Cookie 路径 - setPath

> 来源：`TestCookie07.java`

设置Cookie的有效访问路径，只有匹配的路径请求才会携带该Cookie：

| 情景           | 代码                                      | 说明                                 |
| ------------ | --------------------------------------- | ---------------------------------- |
| 情景一：整个服务器    | `cookie.setPath("/")`                   | 当前服务器下任意项目都可获取                     |
| 情景二：当前项目（默认） | `cookie.setPath("/servletdemo02")`      | 不设置path时默认当前项目(servletdemo02)路径    |
| 情景三：指定项目     | `cookie.setPath("/s02")`                | 只能在s02项目下获取，当前项目也拿不到               |
| 情景四：指定目录     | `cookie.setPath("/servletdemo02/tc06")` | 只有匹配的具体路径(/servletdemo02/tc06)才能获取 |

```java
Cookie c = new Cookie("testcookie", "testvalue");
c.setPath("/servletdemo02/tc06");  // 只有访问该路径时才携带此Cookie
// c.setPath("/");                   // 整个服务器都携带
resp.addCookie(c);
```

---

## 2. Session

> 来源：`ServletDemo02\src\com\msb\testsession\`

一次会话（一个用户的多次请求）期间共享数据。

| 属性 | 说明 |
|------|------|
| 本质 | 服务器端保存数据的会话技术 |
| 生命周期 | 用户首次请求创建，超时/主动销毁/浏览器关闭后失效 |
| 追踪方式 | 浏览器Cookie中`JSESSIONID`关联服务端Session对象 |

### 2.1 核心API

> 来源：`TestSession01.java`

```java
// 获取Session（没有则新建）
HttpSession session = req.getSession();
// 获取唯一标识 JSESSIONID
String id = session.getId();
// 判断是否新创建的Session
boolean isNew = session.isNew();
```
### 2.1.1 JSESSIONID — Session的身份证 ⭐

::: tip 重点
JSESSIONID 是连接浏览器Cookie和服务端Session的唯一桥梁
:::

| 属性        | 说明                                                       |
| --------- | -------------------------------------------------------- |
| 本质        | 一个特殊Cookie，name固定为 `JSESSIONID`，value是 `session.getId()` |
| 创建时机      | 首次调用 `req.getSession()` 时，Tomcat自动创建并写入响应Cookie          |
| 作用        | 浏览器每次请求携带它，服务器据此找到对应的Session对象                           |
| 生命周期      | 默认会话级Cookie（`setMaxAge(-1)`），浏览器关闭即消失                    |
| 禁用Cookie时 | 可通过 **URL重写** 将JSESSIONID拼在URL中继续传递                      |

```
浏览器                                    服务器
   |--- 请求(无Cookie) ------------------>|
   |<-- 响应(Set-Cookie: JSESSIONID=ABC) --|  创建Session
   |--- 请求(Cookie: JSESSIONID=ABC) ----->|  定位同一Session
   |--- 请求(Cookie: JSESSIONID=ABC) ----->|  定位同一Session
   |   关闭浏览器，JSESSIONID丢失            |
   |--- 请求(无Cookie) ------------------>|  创建新Session
```

```java
// 验证JSESSIONID
HttpSession session = req.getSession();
System.out.println(session.getId());  
// 输出如: ABC123DEF456，即JSESSIONID Cookie的value
```

### 2.2 Session域存取数据 【重点】 ⭐

> 来源：`TestSession02.java`、`TestSession03.java`

| 操作  | 方法                                  | 说明           |
| --- | ----------------------------------- | ------------ |
| 存入  | `session.setAttribute(name, value)` |              |
| 取出  | `session.getAttribute(name)`        | 返回Object，需强转 |
| 移除  | `session.removeAttribute(name)`     | 移除指定name的数据  |

```java
// 存入
HttpSession session = req.getSession();
session.setAttribute("uname1", "lili");
session.setAttribute("uname2", "feifei");
// 移除
session.removeAttribute("uname2");
//  请求转发
req.getRequestDispatcher("/ss02").forward(req, resp);
// 取出（另一个Servlet中，通过转发获取同一Session）
String uname1 = (String) session.getAttribute("uname1");
```

### 2.3 Session生命周期管理

> 来源：`TestSession04.java`

| 方法/方式 | 说明 |
|------|------|
| `session.invalidate()` | 立即使Session失效（注销） |
| `session.setMaxInactiveInterval(30)` | 设置最大不活动时间（秒） |
| `session.getMaxInactiveInterval()` | 获取最大不活动时间，默认1800秒（30分钟） |
| 默认时间到期 | Tomcat默认30分钟不活动则过期 |
| 关闭浏览器 | 相当于失效（JSESSIONID Cookie在浏览器关闭时消失） |
| 关闭服务器 | Session销毁 |

> **Tomcat配置位置：** `conf/web.xml` 中 `<session-config><session-timeout>30</session-timeout></session-config>`，单位分钟。

```java
HttpSession session = req.getSession();
session.invalidate();  // 立即失效
// session.setMaxInactiveInterval(30);  // 设置30秒不活动则过期
```

---

## 3. ServletContext（Application域）

> 来源：`ServletDemo02\src\com\msb\testservletcontext\`

| 属性 | 说明 |
|------|------|
| 唯一性 | 每个Web应用有且仅有一个ServletContext对象 |
| 创建时机 | WEB容器启动时为每个WEB应用创建 |
| 两大作用 | ① 作为域对象共享数据 ② 保存应用程序相关信息 |

### 3.1 获取方式

> 来源：`TestServletContext01.java`

| 方式                | 代码                                       | 推荐度      |
| ----------------- | ---------------------------------------- | -------- |
| 通过request获取       | `req.getServletContext()`                | ★★★★★ 推荐 |
| 通过session获取       | `req.getSession().getServletContext()`   |          |
| 通过ServletConfig获取 | `getServletConfig().getServletContext()` |          |
| 直接继承方法            | `this.getServletContext()`               |          |

### 3.2 常用方法

```java
ServletContext sc = req.getServletContext();
// 获取项目存放真实路径
String realPath = sc.getRealPath("/");
// 获取服务器版本信息
String serverInfo = sc.getServerInfo();
// 存取共享数据
sc.setAttribute("uname", "lulu");              // 存入
String uname = (String) sc.getAttribute("uname"); // 取出   可以在项目的其它位置取出
sc.removeAttribute("uname");                    // 移除
```

---

## 4. Servlet 三大域对象 【重点】 ⭐

> 来源：`07-Servlet进阶.pdf` 第6章

### 4.1 域对象概述

::: tip 重点
域对象是Servlet最核心的概念之一，类似Map但带作用范围限制。
:::

| 通用API                      | 说明                |
| -------------------------- | ----------------- |
| `setAttribute(key, value)` | 添加/修改数据，无则添加，有则修改 |
| `getAttribute(key)`        | 获取数据              |
| `removeAttribute(key)`     | 移除数据              |

### 4.2 三大域对比

::: tip 重点
选择原则：能用小范围绝不用大范围！Request > Session > Application
:::

| 域对象  | Request域             | Session域         | Application域     |
| ---- | -------------------- | ---------------- | ---------------- |
| 对应类型 | `HttpServletRequest` | `HttpSession`    | `ServletContext` |
| 有效范围 | 一次请求内（含转发）           | 一次会话内，跨多个请求      | 整个Web应用，跨请求跨会话   |
| 创建时机 | 每次请求都重新创建            | 首次`getSession()` | 服务器启动            |
| 销毁时机 | 响应结束                 | 超时/手动销毁/浏览器关闭    | 服务器关闭            |
| 典型场景 | 单次请求的业务数据            | 用户登录信息、用户状态      | 在线人数、全局配置        |

---

## 5. 文件上传下载

> 来源：`ServletDemo03\`

### 5.1 文件上传 【重点】 ⭐

> 来源：`UploadServlet.java`、`upload.html`

::: tip 重点
三个必须：method=POST、enctype=multipart/form-data、@MultipartConfig
:::

**前台页面要求：**
- 表单请求方式必须为 `method="post"`
- 表单类型必须为 `enctype="multipart/form-data"`（默认是 `application/x-www-form-urlencoded`，不支持文件上传）
- 文件域必须设置name属性

```html
<form method="post" action="uploadServlet" enctype="multipart/form-data">
    文件名：<input type="text" name="filename"><br>
    文件：<input type="file" name="uploadfile"><br>
    <input type="submit" value="点击上传">
</form>
```

**后台Servlet：**

```java
@WebServlet("/uploadServlet")
@MultipartConfig   // 必须：标识为支持文件上传的Servlet
public class UploadServlet extends HttpServlet {
    protected void service(HttpServletRequest req, HttpServletResponse resp) 
            throws ServletException, IOException {
        req.setCharacterEncoding("utf-8");
        // 获取普通表单项（文本框）
        String filename = req.getParameter("filename");
        // 获取文件对应的Part对象
        Part uploadfile = req.getPart("uploadfile");
        // 获取上传文件的原始文件名
        String submittedFileName = uploadfile.getSubmittedFileName();
        // 将文件保存到指定位置
        uploadfile.write(req.getServletContext().getRealPath("/") + "/" + submittedFileName);
        // 或保存到本地磁盘：uploadfile.write("D:/" + submittedFileName);
    }
}
```

| 要点 | 说明 |
|------|------|
| `@MultipartConfig` | **必须添加**，否则无法解析multipart请求 |
| `req.getPart(name)` | 获取文件域对应的`Part`对象 |
| `part.getSubmittedFileName()` | 获取用户上传文件的原始文件名 |
| `part.write(path)` | 将上传文件写入磁盘 |

### 5.2 文件下载

> 来源：`DownloadServlet.java`、`download.html`、`download2.html`

#### 方式一：超链接下载

```html
<!-- 浏览器不识别的资源（如.zip/.rar）会自动下载 -->
<a href="download/test2023.rar">下载压缩包</a>

<!-- 浏览器识别的资源（如.txt）默认显示，加download属性触发下载 -->
<a href="download/hello2023.txt" download>下载文本</a>

<!-- download属性可指定下载后的文件名 -->
<a href="download/hello2023.txt" download="myfile.txt">下载</a>
```

| 规则              | 说明                     |
| --------------- | ---------------------- |
| 浏览器不识别 → 自动下载   | 如 `.rar`、`.zip`        |
| 浏览器识别 → 默认打开    | 如 `.txt`、`.png`、`.jpg` |
| 加 `download` 属性 | 强制浏览器下载（部分浏览器不支持）      |

#### 方式二：Servlet代码下载 【重点】 ⭐

```java
protected void service(HttpServletRequest req, HttpServletResponse resp) 
        throws ServletException, IOException {
    req.setCharacterEncoding("UTF-8");
    String filename = req.getParameter("filename");
    String realPath = req.getServletContext().getRealPath("/download/");
    File file = new File(realPath + filename);
    
    if (file.exists()) {
        // 设置为二进制流，触发浏览器下载
        resp.setContentType("application/octet-stream");
        // 设置下载响应头，指定文件名
        resp.setHeader("Content-Disposition", "attachment;filename=" + filename);
        // 边读边写
        FileInputStream fis = new FileInputStream(file);
        ServletOutputStream os = resp.getOutputStream();
        int n = fis.read();
        while (n != -1) {
            os.write(n);
            n = fis.read();
        }
    } else {
        resp.getWriter().write("文件不存在，下载失败！");
    }
}
```

::: tip 重点
下载三要素：`Content-Type: application/octet-stream` + `Content-Disposition: attachment` + 边读边写
:::

| 要点 | 说明 |
|------|------|
| `Content-Type: application/octet-stream` | 告诉浏览器以二进制流形式处理 |
| `Content-Disposition: attachment;filename=xxx` | 触发下载对话框，指定文件名 |
| 边读边写 | `FileInputStream` 读取 → `ServletOutputStream` 写入 |

---

## 6. 过滤器（Filter） 【重点】 ⭐

> 来源：`ServletDemo04\src\com\msb\filter\`

### 6.1 核心概念

| 项目 | 说明 |
|------|------|
| 作用 | 在请求到达Servlet**前**或响应返回客户端**前**进行预处理/后处理 |
| 接口 | `javax.servlet.Filter` |
| 注解 | `@WebFilter("urlPattern")` |
| 生命周期 | 服务器启动初始化 → 每次匹配请求执行doFilter → 服务器关闭销毁 |
| FilterChain | 最重要的对象，调用`doFilter()`表示放行，不调用则请求被拦截 |

### 6.2 AFilter / BFilter - 过滤器链

> 来源：`AFilter.java`、`BFilter.java`

```java
@WebFilter("/servlet01")  // 拦截匹配路径的请求
public class AFilter implements Filter {
    public void init(FilterConfig config) { }
    
    public void doFilter(ServletRequest req, ServletResponse resp, FilterChain chain) 
            throws IOException, ServletException {
        // 1. 预处理（放行前）：对请求做处理
        System.out.println("A过滤器进行请求的预处理");
        // 2. 放行：必须调用，否则请求卡住
        chain.doFilter(req, resp);
        // 3. 后处理（放行后）：对响应做处理
        System.out.println("A过滤器进行响应的后处理");
    }
    
    public void destroy() { }
}
```

| 关键点 | 说明 |
|------|------|
| `chain.doFilter(req, resp)` | **必须调用**，否则请求不会到达目标资源 |
| 放行前代码 | 对请求做预处理 |
| 放行后代码 | 对响应做后处理 |

### 6.3 过滤器链执行顺序 【重点】 ⭐

::: tip 重点
请求时"先配置先执行"，响应时"相反顺序"→ 形成嵌套模式
:::

| 阶段 | 执行顺序 |
|------|------|
| 请求时 | **先配置先执行**（按类名字母顺序：AFilter → BFilter） |
| 响应时 | **以相反的顺序执行**（BFilter doFilter后的代码 → AFilter doFilter后的代码） |

> 执行图示：`A预处理 → B预处理 → [Servlet业务] → B后处理 → A后处理`（嵌套模式）

### 6.4 EncodeFilter - 经典应用：统一编码 【重点】 ⭐

> 来源：`EncodeFilter.java`

::: tip 重点
用`@WebFilter("/*")`拦截所有请求，统一设置编码，一劳永逸！
:::

```java
@WebFilter("/*")  // 拦截所有请求
public class EncodeFilter implements Filter {
    public void doFilter(ServletRequest req, ServletResponse resp, FilterChain chain) 
            throws IOException, ServletException {
        // 统一设置编码，避免每个Servlet都写一次
        req.setCharacterEncoding("UTF-8");
        resp.setCharacterEncoding("UTF-8");
        resp.setContentType("text/html;charset=UTF-8");
        chain.doFilter(req, resp);
    }
}
```

| 应用场景 | 示例 |
|------|------|
| 统一编码 | `@WebFilter("/*")` 拦截所有请求设置编码 |
| 权限校验 | 校验用户是否登录，未登录则不放行 |
| 日志记录 | 记录请求的URL、耗时等 |

---

## 7. 监听器（Listener）

> 来源：`ServletDemo04\src\com\msb\listener\`

### 7.1 监听器概述

| 属性  | 说明                              |
| --- | ------------------------------- |
| 作用  | 监听三大域对象的创建、销毁及数据变更              |
| 特点  | ① 方法由Tomcat根据监听结果调用 ② 逻辑代码由我们编写 |
| 注册  | `@WebListener`                  |

### 7.2 三类八个监听器

| 类别              | 监听器接口                             | 监听内容                   |
| --------------- | --------------------------------- | ---------------------- |
| **Request**     | `ServletRequestListener`          | Request对象创建和销毁         |
|                 | `ServletRequestAttributeListener` | Request域数据添加/替换/删除     |
| **Session**     | `HttpSessionListener` ⭐           | Session对象创建和销毁         |
|                 | `HttpSessionAttributeListener`    | Session域数据添加/修改/删除     |
|                 | `HttpSessionBindingListener`      | Session绑定和解绑定          |
|                 | `HttpSessionActivationListener`   | Session钝化和活化           |
| **Application** | `ServletContextListener`          | Application对象创建和销毁     |
|                 | `ServletContextAttributeListener` | Application域数据添加/修改/删除 |

> 注：监听器使用频率已不高，重点掌握 `HttpSessionListener` 即可。

### 7.3 SessionListener - 基础监听

> 来源：`SessionListener.java`

```java
@WebListener  // 注册为监听器
public class SessionListener implements HttpSessionListener {
    public void sessionCreated(HttpSessionEvent se) {
        System.out.println("监听到session对象创建");
    }
    public void sessionDestroyed(HttpSessionEvent se) {
        System.out.println("监听到session对象销毁");
    }
}
```

### 7.4 OnlineListener - 统计在线人数 【重点案例】 ⭐

> 来源：`OnlineListener.java`

::: tip 重点
经典面试/考试案例：利用HttpSessionListener + Application域实现在线人数统计
:::

逻辑：新用户创建Session → 在线人数+1；Session销毁 → 在线人数-1。人数变量存在Application域中，所有用户共享。

```java
@WebListener
public class OnlineListener implements HttpSessionListener {
    private int onlineNum = 0;
    
    public void sessionCreated(HttpSessionEvent se) {
        onlineNum++;
        // 存入Application域供所有页面读取（不可存Session域，不同用户不共享）
        se.getSession().getServletContext().setAttribute("onlinenum", onlineNum);
    }
    
    public void sessionDestroyed(HttpSessionEvent se) {
        onlineNum--;
        se.getSession().getServletContext().setAttribute("onlinenum", onlineNum);
    }
}
```

页面读取在线人数 + 退出（`Servlet06.java`）：

```java
protected void service(HttpServletRequest req, HttpServletResponse resp) 
        throws ServletException, IOException {
    // 退出操作：URL带参数 ?key=logout 则销毁session
    String key = req.getParameter("key");
    if (key != null && "logout".equals(key)) {
        req.getSession().invalidate();
        return;
    }
    // 创建session并获取在线人数
    HttpSession session = req.getSession();
    int num = (int) req.getServletContext().getAttribute("onlinenum");
    resp.getWriter().write("<h2>在线人数：" + num + "</h2><a href=''servlet06?key=logout''>退出</a>");
}
```

| 要点             | 说明                                       |
| -------------- | ---------------------------------------- |
| 人数变量           | 存Application域，不能存Session域（不同用户Session隔离） |
| `@WebListener` | 标识为监听器，服务器自动注册                           |
| 退出机制           | URL参数触发`session.invalidate()`，销毁后监听器自动-1 |

---

## 8. 易错/薄弱点 【重点复习】 ⭐

::: tip 重点
以下11个易错点是考试和实践中最高频出错的，务必逐一掌握！
:::

| 易错点                       | 正确写法/用法                                         | 错误写法/用法                                  | 原因分析                         |
| ------------------------- | ----------------------------------------------- | ---------------------------------------- | ---------------------------- |
| Cookie存中文                 | `URLEncoder.encode(value, "UTF-8")`             | 直接`new Cookie("姓名", "张三")`               | Cookie值不支持中文，会抛异常            |
| Cookie取中文                 | `URLDecoder.decode(cookie.getValue(), "UTF-8")` | 直接`cookie.getValue()`                    | 不解码则显示乱码                     |
| setMaxAge(0)含义            | 立即删除Cookie                                      | 误以为永久保存                                  | 0代表删除，正数才代表存活秒数              |
| setMaxAge为负               | 会话级，浏览器关闭即消失                                    | 以为会存到硬盘                                  | 默认值-1，只存浏览器内存                |
| 过滤器不调用`chain.doFilter()`  | 必须调用`chain.doFilter(req, resp)`                 | 忘了调用直接返回                                 | 请求会被阻塞，永远到不了Servlet          |
| 文件上传忘记`@MultipartConfig`  | 类上加`@MultipartConfig`注解                         | 不加注解直接用`req.getPart()`                   | 报错：请求不是multipart类型           |
| 上传表单未设enctype             | `enctype="multipart/form-data"`                 | 默认表单类型                                   | 默认不支持文件上传                    |
| `session.getAttribute`未强转 | `(String) session.getAttribute("key")`          | `String s = session.getAttribute("key")` | `getAttribute`返回Object，编译不匹配 |
| Session默认过期时间             | 1800秒（30分钟）                                     | 以为永久有效                                   | Tomcat `conf/web.xml` 中配置    |
| Cookie的name               | `final`不可变                                      | 试图修改已创建Cookie的name                       | Cookie源码中name被final修饰        |
| 在线人数存储域                   | 存Application域                                   | 存Session域                                | Session域用户间隔离，看不到别人          |

---

## 9. 知识点辨析

### 9.1 Cookie vs Session 【重点辨析】 ⭐

| | Cookie | Session |
|-------|-------|-------|
| 存储位置 | 客户端（浏览器） | 服务器端 |
| 安全性 | 低，明文可被篡改 | 高，数据存在服务端 |
| 容量限制 | 4KB左右 | 无限制（取决于服务器） |
| 跨请求 | 持久化Cookie可跨会话 | 同一会话内有效 |
| 依赖关系 | 独立 | 依赖Cookie传递JSESSIONID |
| 禁用Cookie时 | 完全不可用 | 可通过URL重写继续使用 |
| 典型场景 | 记住用户名、浏览历史 | 登录状态、购物车 |

### 9.2 Session域 vs Application域 【重点辨析】 ⭐

|      | Session域               | Application域（ServletContext） |
| ---- | ---------------------- | ---------------------------- |
| 作用范围 | 一个用户会话                 | 整个Web应用，所有用户                 |
| 数据隔离 | 不同用户数据隔离               | 数据全局共享                       |
| 生命周期 | 会话创建→超时/销毁             | 服务器启动→关闭                     |
| 销毁方式 | `session.invalidate()` | 无法编程销毁，随服务器关闭                |
| 典型场景 | 用户登录信息                 | 在线人数、全局配置                    |

### 9.3 Filter vs Listener

|      | Filter（过滤器）              | Listener（监听器）           |
| ---- | ------------------------ | ----------------------- |
| 触发时机 | 请求到达时                    | 监听对象创建/销毁/属性变化时         |
| 核心方法 | `doFilter()`             | `sessionCreated()`等事件回调 |
| 能否拦截 | 能，`chain.doFilter()`控制放行 | 不能拦截，只能响应事件             |
| 典型场景 | 编码设置、权限校验                | 在线统计、资源初始化/销毁           |
| 注册方式 | `@WebFilter(urlPattern)` | `@WebListener`          |

### 9.4 请求转发 vs 重定向

|          | `req.getRequestDispatcher().forward()` | `resp.sendRedirect()` |
| -------- | -------------------------------------- | --------------------- |
| 请求次数     | 1次                                     | 2次                    |
| 地址栏      | 不变                                     | 变为目标URL               |
| Request域 | 共享                                     | 不共享（新请求）              |
| 能否跳外部    | 不能（同应用内）                               | 能（任意URL）              |

### 9.5 文件上传 vs 普通表单

|         | 普通表单                                    | 文件上传表单                               |
| ------- | --------------------------------------- | ------------------------------------ |
| enctype | `application/x-www-form-urlencoded`（默认） | **必须**`multipart/form-data`          |
| method  | GET或POST                                | **必须**POST                           |
| 后台获取    | `req.getParameter()`                    | `req.getPart()`（需`@MultipartConfig`） |

