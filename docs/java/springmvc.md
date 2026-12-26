
# SpringMVC 知识总结 - 2026-07-29 ★★★

## Wiki-Link 连接表
| 源文件 | 关联 |
|--------|------|
| [JavaEE 学习路径](/java/) | MOC 枢纽页 |
| [Spring IoC & DI](/java/spring-ioc-di) | 前置：IoC/DI 容器 |
| [Spring AOP](/java/spring-aop) | 前置：AOP |
| [Spring JDBC 与事务](/java/spring-jdbc-tx) | 前置：JDBC/事务 |

---

## 1. SpringMVC 环境搭建 ★

> 来源：SMDemo01/web.xml、SMDemo01/springmvc.xml

### 1.1 SpringMVC 概述

SpringMVC 是 Spring 框架的 Web 模块，基于 MVC 设计模式，核心是 **DispatcherServlet**（前端控制器）。

| 组件 | 作用 |
|------|------|
| DispatcherServlet | 前端控制器，统一接收请求并分发 |
| HandlerMapping | 处理器映射器，根据 URL 找到对应的 Controller |
| HandlerAdapter | 处理器适配器，调用 Controller 方法 |
| ViewResolver | 视图解析器，解析逻辑视图名到物理视图 |

### 1.2 web.xml 配置 DispatcherServlet

```xml
<servlet>
    <servlet-name>springmvc</servlet-name>
    <servlet-class>org.springframework.web.servlet.DispatcherServlet</servlet-class>
    <init-param>
        <!-- 参数名必须叫 contextConfigLocation，大小写不能错 -->
        <param-name>contextConfigLocation</param-name>
        <param-value>classpath:springmvc.xml</param-value>
    </init-param>
    <!-- Tomcat启动立即加载：>1 表示启动时就实例化 -->
    <load-on-startup>1</load-on-startup>
</servlet>
<servlet-mapping>
    <servlet-name>springmvc</servlet-name>
    <!-- / 表示除 .jsp 外所有 URI 都走 DispatcherServlet，不要写成 /* -->
    <url-pattern>/</url-pattern>
</servlet-mapping>
```

> 注意事项：`/` 拦截除 `.jsp` 外的所有请求；`/*` 会拦截所有（包括 `.jsp`），会导致死循环。

### 1.3 springmvc.xml 核心配置

```xml
<!-- 扫描控制类（只扫描 Controller 包） -->
<context:component-scan base-package="com.msb.controller"></context:component-scan>
<!-- 让 SpringMVC 注解生效（@RequestMapping 等） -->
<mvc:annotation-driven></mvc:annotation-driven>
```

---

## 2. RequestMapping 注解 ★★

> 来源：SMDemo01/MyController.java、MyController3.java

### 2.1 基本使用

| 位置 | 作用 | 示例 |
|------|------|------|
| 类上 | 为所有方法添加统一前缀 | `@RequestMapping("/mc")` |
| 方法上 | 映射具体请求路径 | `@RequestMapping("/test1")` |

### 2.2 value/path 属性

```java
// 等价写法，value 和 path 互为别名
@RequestMapping(value = "/mc1")
@RequestMapping(path = "/mc1")
// 多路径映射
@RequestMapping(path = {"/mc1", "/mc01"})
```

### 2.3 method 属性 - 限制请求方式

```java
// 限制只接受 POST 和 DELETE
@RequestMapping(value = "/mc2", method = {RequestMethod.POST, RequestMethod.DELETE})
// 等价快捷注解
@PostMapping("/mc3")       // 等价 @RequestMapping(method = RequestMethod.POST)
@GetMapping("/mc3")        // 等价 @RequestMapping(method = RequestMethod.GET)
@DeleteMapping("/user/{id}")
@PutMapping("/user/{id}")
```

### 2.4 params 属性 - 限制请求参数

```java
// 必须携带 name 参数才匹配
@RequestMapping(value = "/mc4", params = {"name"})
```

### 2.5 headers 属性 - 限制请求头

```java
// 必须包含 Accept-Language 请求头
@RequestMapping(value = "/mc5", headers = {"Accept-Language"})
```

### 2.6 produces 属性 - 设置响应类型

```java
// 设置响应 Content-Type 为 text/html;charset=utf-8
@RequestMapping(value = "/demo14", produces = "text/html;charset=utf-8")
```

### 2.7 Ant 风格通配符

| 通配符 | 含义 | 示例 |
|--------|------|------|
| `?` | 匹配单个字符 | `/user/?` |
| `*` | 匹配当前层级任意字符 | `/user/*` |
| `**` | 匹配任意层级 | `@RequestMapping("/**")` |

---

## 3. 静态资源放行 ★

> 来源：SMDemo01/springmvc.xml

由于 `url-pattern` 配置为 `/`，静态资源（CSS/JS/图片）也会被 DispatcherServlet 拦截，需要配置放行：

```xml
<!-- mapping：URI 中 ** 的值去 location 目录找对应资源 -->
<mvc:resources mapping="/js/**" location="js/"></mvc:resources>
<mvc:resources mapping="/images/**" location="images/"></mvc:resources>
<mvc:resources mapping="/css/**" location="/WEB-INF/css/"></mvc:resources>
```

> 注意事项：`mapping` 中的 `**` 是通配符，表示任意层路径。例如 URI `/js/jquery.js`，`**` = `jquery.js`，去 `location` 目录找 `jquery.js`。

---

## 4. 控制单元方法参数 - 紧耦方式 ★

> 来源：SMDemo01/MyController4.java

```java
@PostMapping("/testform")
public String testform(HttpServletRequest req) {
    String uname = req.getParameter("uname");
    String pwd = req.getParameter("pwd");
    String sex = req.getParameter("sex");
    String[] hobby = req.getParameterValues("hobby");
    System.out.println(uname + "---" + pwd + "---" + sex + "---" + Arrays.toString(hobby));
    return "/first.jsp";
}
```

| 特点 | 说明 |
|------|------|
| 紧耦 | 方法参数直接依赖 Servlet API（HttpServletRequest） |
| 优点 | 灵活，可以直接操作原生 request/response |
| 缺点 | 参数需要手动获取和类型转换，代码冗余 |

---

## 5. 控制单元方法参数 - 解耦方式 ★★

> 来源：SMDemo01/MyController5.java、MyController6.java

### 5.1 @RequestParam 注解

```java
@PostMapping("/testform2")
public String testform2(
    @RequestParam("uname") String name,      // 参数名映射（前端 uname -> name）
    @RequestParam(defaultValue = "12") Integer age,  // 默认值
    String sex,                               // 参数名相同可省略 @RequestParam
    @RequestParam("hobby") List hobby         // 多值自动转 List
) { ... }

@GetMapping("/testform3")
public String testform3(@RequestParam(required = true) String name) { ... }
```

| 属性 | 说明 |
|------|------|
| value/name | 指定请求参数名，与形参名不一致时使用 |
| defaultValue | 参数为空时的默认值 |
| required | 是否必须（默认 true），false 表示可选 |

### 5.2 自动封装 POJO

```java
@PostMapping("/testform3")
public String testform3(User user) {
    // 自动将 name="uname" -> user.setUname(...)
    // 自动将 name="age" -> user.setAge(...)
    System.out.println(user);
    return "/first.jsp";
}
```

> 注意事项：SpringMVC 自动调用 setter 注入，要求前端 name 与 POJO 属性名一致。
>
> **绑定机制**：SpringMVC 先调用空构造器创建对象，再按参数名调用对应的 setter 方法。判定依据是 **setter 方法名**（属性名），而非字段名。例如 `setUname()` -> 属性名 `uname` -> 匹配前端参数 `uname`，即使字段名为 `uname1`。

### 5.3 级联属性绑定（嵌套 POJO） ★

```java
// User 中包含 Clazz 类型的属性 c
public class User {
    private Clazz c;  // 嵌套对象
    // getter/setter...
}
```

前端通过 `.` 语法绑定嵌套属性：

```
c.cname=软件工程&c.cid=101
```

SpringMVC 自动递归调用 `user.getC().setCname("软件工程")`，无需额外配置。

### 5.4 @DateTimeFormat 日期注解 ★

```java
@RequestMapping("/demo01")
public String demo01(@DateTimeFormat(pattern = "yyyy-MM-dd") Date date) {
    System.out.println(date);
    return "/first.jsp";
}
```

### 5.5 @JsonFormat 注解（JSON 序列化日期格式） ★

> 来源：SMDemo01/Student.java、SSMDemo02/User.java

```java
public class Student {
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date date;
    // ...
}
```

| 注解 | 作用方向 | 场景 |
|------|---------|------|
| `@DateTimeFormat` | 前端 -> 后端（请求参数解析） | 接收表单/URL 日期参数 |
| `@JsonFormat` | 后端 -> 前端（JSON 序列化） | JSON 响应中的日期格式化 |

> 注意事项：两个注解常一起使用：`@DateTimeFormat` 解析入参日期，`@JsonFormat` 格式化出参日期。可放在字段上也可放在方法参数上。

### 5.6 @RequestHeader 注解

```java
@RequestMapping("/demo03")
public String demo03(@RequestHeader("Accept-Encoding") String a) {
    System.out.println(a); // 获取 Accept-Encoding 请求头
    return "/first.jsp";
}
```

---

## 6. RESTful 风格与 @PathVariable ★

> 来源：SMDemo02/MyController2.java

```java
// 通过 id 查询用户 - GET
@GetMapping("/user/{id}")
public String test01(@PathVariable Integer id) { ... }

// 通过 id 删除用户 - DELETE
@DeleteMapping("/user/{id}")
public String test02(@PathVariable Integer id) { ... }
```

| 请求方式 | 对应操作 | 注解 |
|----------|---------|------|
| GET | 查询 | `@GetMapping` |
| POST | 新增 | `@PostMapping` |
| PUT/PATCH | 更新 | `@PutMapping` |
| DELETE | 删除 | `@DeleteMapping` |

### 6.1 RESTful 设计原则 ★

REST（Representational State Transfer）是一种软件架构风格，核心原则：

| 原则 | 说明 |
|------|------|
| 资源导向 | URL 表示资源（名词），不表示动作（动词） |
| HTTP 方法表示操作 | GET=查询、POST=新增、PUT=更新、DELETE=删除 |
| 无状态 | 每次请求包含所有需要的信息，服务器不保存客户端状态 |

传统 vs RESTful 对比：

```
# 传统方式（动词 + 参数）
/login?method=addUser
/login?method=deleteUser&id=1
/login?method=updateUser&id=1
/login?method=findUser&id=1

# RESTful 方式（HTTP 方法 + 资源路径）
POST   /user          -> 新增用户
DELETE /user/1        -> 删除 id=1 的用户
PUT    /user/1        -> 更新 id=1 的用户
GET    /user/1        -> 查询 id=1 的用户
GET    /user          -> 查询所有用户
```

### 6.2 RESTful 完整 CRUD 示例 ★

```java
@RestController
@RequestMapping("/user")
public class UserController {

    // 查询所有用户 - GET /user
    @GetMapping
    public List<User> list() { ... }

    // 查询单个用户 - GET /user/{id}
    @GetMapping("/{id}")
    public User getById(@PathVariable Integer id) { ... }

    // 新增用户 - POST /user
    @PostMapping
    public String add(@RequestBody User user) { ... }

    // 更新用户 - PUT /user/{id}
    @PutMapping("/{id}")
    public String update(@PathVariable Integer id, @RequestBody User user) { ... }

    // 删除用户 - DELETE /user/{id}
    @DeleteMapping("/{id}")
    public String delete(@PathVariable Integer id) { ... }
}
```

> 注意事项：`@PutMapping` 和 `@DeleteMapping` 在 HTML 表单中不被支持，需通过 Ajax 或 HiddenHttpMethodFilter 模拟。

---

## 7. 请求转发与重定向 ★★

> 来源：SMDemo01/MyController7.java

### 7.1 返回值 String 方式

```java
// 请求转发（默认） - 地址栏不变
@RequestMapping("/demo04")
public String demo04() { return "/first.jsp"; }

// 重定向 - 地址栏变为目标 URL
@RequestMapping("/demo05")
public String demo05() { return "redirect:/first.jsp"; }
```

### 7.2 返回值 View 方式

```java
// 请求转发
@RequestMapping("/demo06")
public View demo06() {
    return new InternalResourceView("/first.jsp");
}

// 重定向
@RequestMapping("/demo07")
public View demo07(HttpServletRequest req) {
    return new RedirectView(req.getContextPath() + "/first.jsp");
}
```

### 7.3 返回值 ModelAndView 方式

```java
// 请求转发
@RequestMapping("/demo08")
public ModelAndView demo08() {
    ModelAndView mv = new ModelAndView();
    mv.setViewName("forward:/first.jsp");
    // 或 mv.setView(new InternalResourceView("/first.jsp"));
    return mv;
}

// 重定向
@RequestMapping("/demo09")
public ModelAndView demo09(HttpServletRequest req) {
    ModelAndView mv = new ModelAndView();
    mv.setViewName("redirect:/first.jsp");
    return mv;
}
```

### 7.4 视图解析器（View Resolver）

> 来源：SMDemo02/springmvc.xml

```xml
<bean id="viewResolver" class="org.springframework.web.servlet.view.InternalResourceViewResolver">
    <property name="prefix" value="/WEB-INF/jsp/"></property>
    <property name="suffix" value=".jsp"></property>
</bean>
```

配置后：`return "hi01"` 自动拼接为 `/WEB-INF/jsp/hi01.jsp`，可简写视图名。

### 7.5 WEB-INF 下文件访问机制 ★

> 来源：SMDemo02/WEB-INF/jsp/hi01.jsp、hi02.jsp、hi03.jsp

WEB-INF 是 Java Web 的安全目录，**浏览器无法直接访问**。以下三种访问方式对比：

```html
<!-- hi01.jsp 中的链接 -->
<!-- 方式1：直接访问 WEB-INF（失败！404） -->
<a href="/WEB-INF/jsp/hi02.jsp">跳转到hi02.jsp</a>

<!-- 方式2：通过 Controller 转发（成功） -->
<a href="test02">跳转到hi02.jsp</a>
```

| 访问方式 | URL 示例 | 结果 |
|---------|---------|------|
| 浏览器直接输入 | `/WEB-INF/jsp/hi02.jsp` | 404（Servlet 规范禁止直接访问 WEB-INF） |
| Controller 转发 | Controller 返回 `"hi02"` + ViewResolver | 成功（服务器内部转发，不暴露真实路径） |
| `forward:` 前缀 | `return "forward:/WEB-INF/jsp/hi02.jsp"` | 成功（显式转发到 WEB-INF 路径） |

> 核心原理：WEB-INF 目录受 Servlet 容器保护，只能通过服务端转发（forward）访问。这是 MVC 架构的安全实践——将 JSP 视图隐藏在 WEB-INF 下，强制所有请求必须经过 Controller。

---

## 8. 设置作用域 ★

> 来源：SMDemo01/MyController8.java

### 8.1 使用原生 API 设置

```java
@RequestMapping("/demo10")
public String demo10(HttpServletRequest req, HttpSession session) {
    req.setAttribute("reqmsg", "req");              // request 作用域
    session.setAttribute("sesmsg", "ses");           // session 作用域
    ServletContext sc = req.getServletContext();
    sc.setAttribute("appmsg", "app");                // application 作用域
    return "/first.jsp";
}
```

### 8.2 使用解耦 Map/Model 设置（仅 request 作用域）

```java
// Map 方式
@RequestMapping("/demo11")
public String demo11(Map map) {
    map.put("reqmsg", "req");
    return "/first.jsp";
}

// Model 方式
@RequestMapping("/demo12")
public String demo12(Model m) {
    m.addAttribute("reqmsg", "req");
    return "/first.jsp";
}

// Model + Map 批量添加
@RequestMapping("/demo13")
public String demo13(Model m) {
    Map map = new HashMap();
    map.put("reqmsg", "req");
    m.addAllAttributes(map);
    return "/first.jsp";
}
```

> 注意事项：Map/Model 只能设置 request 作用域。Session 作用域仍需使用 HttpSession。

---

## 9. @ResponseBody 与 @RestController ★★

> 来源：SMDemo01/MyController9.java

### 9.1 @ResponseBody 返回字符串

```java
// 直接将字符串写入响应体（不走视图解析器）
@RequestMapping(value = "/demo14", produces = "text/html;charset=utf-8")
@ResponseBody
public String demo14() {
    return "hi 马士兵";
}
```

### 9.2 @ResponseBody 返回 JSON 对象

```java
// 返回 Student 对象，自动转为 JSON（依赖 Jackson）
@RequestMapping("/demo15")
@ResponseBody
public Student demo15() {
    Student s = new Student();
    s.setId(1001);
    s.setName("丽丽");
    return s;
}
```

### 9.3 @RestController

```java
@RestController  // = @Controller + @ResponseBody（类上所有方法都生效）
public class MyController9 { ... }
```

> 注意事项：`@RestController` 后，所有方法返回字符串即作为响应体，不会走视图解析器。此时 `return "/index.jsp"` 会返回字符串 `"/index.jsp"`，而不是转发到 index.jsp。

---

## 10. @RequestBody 注解 ★

> 来源：SMDemo01/MyController10.java

```java
@Controller
public class MyController10 {
    @RequestMapping("/demo17")
    @ResponseBody
    public String demo17(@RequestBody MyUser user) {
        System.out.println(user);  // 解析 JSON 请求体 -> MyUser 对象
        return "ok";
    }
}
```

> 注意事项：`@RequestBody` 接收 JSON 格式请求体，自动转为 Java 对象（依赖 Jackson）。前端需设置 `contentType: "application/json"`。

---

## 11. 文件上传 ★

> 来源：SMDemo02/MyController3.java、SSMDemo02/MyController.java

### 11.1 配置 multipart-config

在 `web.xml` 的 `<servlet>` 内添加：

```xml
<multipart-config>
    <max-file-size>2097152</max-file-size>       <!-- 单文件最大 2MB -->
    <max-request-size>4194304</max-request-size> <!-- 总请求最大 4MB -->
    <file-size-threshold>0</file-size-threshold>
</multipart-config>
```

### 11.2 配置 MultipartResolver

```xml
<bean id="multipartResolver" class="org.springframework.web.multipart.support.StandardServletMultipartResolver"></bean>
```

### 11.3 Controller 文件上传

```java
@RequestMapping("/upload3")
@ResponseBody
public Map upload3(MultipartFile photo, HttpServletRequest req) throws IOException {
    String realPath = req.getServletContext().getRealPath("/images");
    File dir = new File(realPath);
    if (!dir.exists()) { dir.mkdirs(); }

    String originalFilename = photo.getOriginalFilename();
    String suffix = originalFilename.substring(originalFilename.lastIndexOf("."));
    // UUID 生成唯一文件名
    String filename = UUID.randomUUID() + suffix;

    photo.transferTo(new File(dir, filename));  // 保存文件

    Map map = new HashMap();
    map.put("msg", 1);
    map.put("filename", filename);
    return map;
}
```

### 11.4 前端 Ajax + FormData

```javascript
var file = $("#filebtn")[0].files[0];
var formData = new FormData();
formData.append("photo", file);
$.ajax({
    url: "upload3",
    type: "post",
    data: formData,
    processData: false,    // 不处理数据
    contentType: false,    // 不设置 Content-Type（等价 enctype="multipart/form-data"）
    success: function(result) { ... }
});
```

---

## 12. 文件下载 ★

> 来源：SSMDemo02/MyController.java

```java
@RequestMapping("/download")
public void download(HttpServletRequest req, HttpServletResponse resp,
                     String filename, String filetype) throws IOException {
    resp.setHeader("Content-Disposition", "attachment;filename" + filename);
    resp.setContentType(filetype);

    String realPath = req.getServletContext().getRealPath("/images");
    InputStream is = new FileInputStream(realPath + "/" + filename);
    ServletOutputStream os = resp.getOutputStream();

    int n = is.read();
    while (n != -1) {
        os.write(n);
        n = is.read();
    }
    os.close();
    is.close();
}
```

---

## 13. 拦截器（Interceptor） ★

> 来源：SMDemo03/MyInterceptor.java、springmvc.xml

### 13.1 实现 HandlerInterceptor

```java
public class MyInterceptor implements HandlerInterceptor {
    // 进入控制单元前执行（返回 true 放行，false 拦截）
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response,
                             Object handler) throws Exception {
        System.out.println("preHandle");
        // 可做登录检查、权限校验、页面维护跳转等
        return true;
    }

    // 控制单元执行后、视图渲染前执行（可对 Model 数据做过滤/修改）
    @Override
    public void postHandle(HttpServletRequest request, HttpServletResponse response,
                           Object handler, ModelAndView modelAndView) throws Exception {
        System.out.println("postHandle");
        // 敏感词过滤示例：
        Map<String, Object> map = modelAndView.getModel();
        String s = (String) map.get("msg");
        if (s.contains("TMD")) {
            map.put("msg", s.replaceAll("TMD", "***"));
        }
    }

    // 视图渲染后执行（资源清理、日志记录）
    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                                Object handler, Exception ex) throws Exception {
        System.out.println("afterCompletion");
    }
}
```

### 13.2 XML 配置拦截器

```xml
<!-- 拦截指定路径 -->
<mvc:interceptors>
    <mvc:interceptor>
        <mvc:mapping path="/test3"/>
        <bean class="com.msb.interceptor.MyInterceptor3"></bean>
    </mvc:interceptor>
    <mvc:interceptor>
        <mvc:mapping path="/test3"/>
        <bean class="com.msb.interceptor.MyInterceptor4"></bean>
    </mvc:interceptor>
</mvc:interceptors>

<!-- 全局拦截器 -->
<mvc:interceptors>
    <bean class="com.msb.interceptor.MyInterceptor"></bean>
</mvc:interceptors>
```

### 13.3 执行顺序

```
preHandle1 -> preHandle2 -> Controller -> postHandle2 -> postHandle1 -> View -> afterCompletion2 -> afterCompletion1
```

多个拦截器时：preHandle 按配置顺序执行，postHandle 和 afterCompletion 逆序执行。

### 13.4 WebRequestInterceptor（备选拦截器接口） ★

> 来源：SMDemo03/MyInterceptor2.java

```java
public class MyInterceptor2 implements WebRequestInterceptor {
    @Override
    public void preHandle(WebRequest request) throws Exception { }

    @Override
    public void postHandle(WebRequest request, ModelMap model) throws Exception { }

    @Override
    public void afterCompletion(WebRequest request, Exception ex) throws Exception { }
}
```

| 维度 | HandlerInterceptor | WebRequestInterceptor |
|------|-------------------|----------------------|
| 参数类型 | HttpServletRequest/Response | WebRequest（Spring 封装） |
| preHandle 返回值 | boolean（决定放行/拦截） | void（无拦截能力） |
| 依赖 | 强依赖 Servlet API | 不依赖 Servlet API |
| 适用场景 | 需要进行拦截判断（登录检查等） | 仅做数据处理、日志记录等 |

---

## 14. 异常处理 ★

> 来源：SMDemo03/ExceptionController.java、springmvc.xml

### 14.1 XML 配置 SimpleMappingExceptionResolver

```xml
<bean class="org.springframework.web.servlet.handler.SimpleMappingExceptionResolver">
    <property name="exceptionMappings">
        <props>
            <prop key="java.lang.ArithmeticException">/error.jsp</prop>
            <prop key="java.lang.NullPointerException">/error2.jsp</prop>
        </props>
    </property>
</bean>
```

### 14.2 @ControllerAdvice + @ExceptionHandler（全局）

```java
@ControllerAdvice
public class ExceptionController {
    @ExceptionHandler(value = {ArithmeticException.class, NullPointerException.class})
    public String myexception() {
        return "redirect:/error.jsp";
    }
}
```

### 14.3 web.xml 配置 error-page ★

> 来源：SMDemo03/web.xml

```xml
<!-- 根据 HTTP 状态码跳转错误页面 -->
<error-page>
    <error-code>500</error-code>
    <location>/error.jsp</location>
</error-page>
<error-page>
    <error-code>404</error-code>
    <location>/index.jsp</location>
</error-page>
```

> 注意事项：这是 Servlet 级别的全局错误处理，优先级低于 SpringMVC 的 `@ExceptionHandler`。当 SpringMVC 没有捕获的异常最终会走到 web.xml 的 error-page。
---

### 14.4 国际化（i18n）支持 ★

> 来源：SMDemo03/springmvc.xml、suiyi_zh_CN.properties、suiyi_en_US.properties、login.jsp

SpringMVC 通过 `ResourceBundleMessageSource` 和 `AcceptHeaderLocaleResolver` 实现国际化。

**Step 1：创建国际化资源文件**

```properties
# suiyi_zh_CN.properties（中文）
msb.username=用户名
msb.password=密码
msb.submit=注册

# suiyi_en_US.properties（英文）
msb.username=username
msb.password=password
msb.submit=login
```

资源文件命名规则：`basename_语言_国家.properties`，如 `suiyi_zh_CN.properties`。

**Step 2：springmvc.xml 配置**

```xml
<!-- 加载国际化资源文件，basename 对应文件名前缀 -->
<bean id="messageSource" class="org.springframework.context.support.ResourceBundleMessageSource">
    <property name="basename" value="suiyi"></property>
</bean>

<!-- 语言解析器：根据浏览器 Accept-Language 请求头自动切换 -->
<bean id="localeResolver" class="org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver"></bean>
```

| 组件                            | 作用                             |
| ----------------------------- | ------------------------------ |
| `ResourceBundleMessageSource` | 加载 properties 资源文件             |
| `AcceptHeaderLocaleResolver`  | 根据请求头 `Accept-Language` 自动选择语言 |
| `SessionLocaleResolver`       | 根据 Session 中的语言设置（需要手动切换时使用）   |
| `CookieLocaleResolver`        | 根据 Cookie 存储的语言偏好              |

**Step 3：JSP 页面使用 Spring 标签**

```jsp
<%@ taglib prefix="spring" uri="http://www.springframework.org/tags" %>
<form>
    <spring:message code="msb.username"></spring:message><input type="text"/>
    <spring:message code="msb.password"></spring:message><input type="password"/>
    <input type="submit" value="<spring:message code="msb.submit"></spring:message>"/>
</form>
```

`<spring:message code="msb.username"/>` 会根据当前 Locale 自动从对应资源文件取值：
- 中文浏览器：显示「用户名」「密码」「注册」
- 英文浏览器：显示「username」「password」「login」

> 注意事项：`messageSource` 的 bean id 必须叫 `messageSource`（框架固定名称）。`localeResolver` 的 bean id 也必须叫 `localeResolver`。

---

## 15. SSM 架构整合 ★★★

> 来源：SSMDemo、SSMDemo02

### 15.1 SSM 三层架构

| 层次           | 技术        | 注解                              | 作用                   |
| ------------ | --------- | ------------------------------- | -------------------- |
| Controller 层 | SpringMVC | `@Controller`、`@RequestMapping` | 接收请求、调用 Service、返回响应 |
| Service 层    | Spring    | `@Service`、`@Autowired`         | 业务逻辑处理               |
| Mapper 层     | MyBatis   | 接口 + XML/注解                     | 数据库操作                |
| POJO 层       | Java Bean | -                               | 数据模型                 |

### 15.2 两个容器的分工 ★★★

| 容器           | 配置文件                   | 扫描范围             | 加载方式                  |
| ------------ | ---------------------- | ---------------- | --------------------- |
| SpringMVC 容器 | springmvc.xml          | Controller 包     | DispatcherServlet     |
| Spring 容器    | applicationContext.xml | Service/Mapper 包 | ContextLoaderListener |

> 核心原则：Controller 只在 SpringMVC 容器扫描，Service/Mapper 只在 Spring 容器扫描。**两个容器不能交叉扫描！**

### 15.3 web.xml 双容器配置 ★★★

```xml
<!-- SpringMVC DispatcherServlet -->
<servlet>
    <servlet-name>springmvc</servlet-name>
    <servlet-class>org.springframework.web.servlet.DispatcherServlet</servlet-class>
    <init-param>
        <param-name>contextConfigLocation</param-name>
        <param-value>classpath:springmvc.xml</param-value>
    </init-param>
    <load-on-startup>1</load-on-startup>
</servlet>
<servlet-mapping>
    <servlet-name>springmvc</servlet-name>
    <url-pattern>/</url-pattern>
</servlet-mapping>

<!-- Spring 容器 - ContextLoaderListener -->
<listener>
    <listener-class>org.springframework.web.context.ContextLoaderListener</listener-class>
</listener>
<context-param>
    <param-name>contextConfigLocation</param-name>
    <param-value>classpath:applicationContext.xml</param-value>
</context-param>
```

### 15.4 applicationContext.xml - Spring 配置 ★★★

```xml
<!-- 【1】数据源配置 -->
<bean id="dataSource" class="org.springframework.jdbc.datasource.DriverManagerDataSource">
    <property name="driverClassName" value="com.mysql.cj.jdbc.Driver"/>
    <property name="url" value="jdbc:mysql://localhost:3306/msbsys?..."/>
    <property name="username" value="root"/>
    <property name="password" value="root"/>
</bean>

<!-- 【2】SqlSessionFactory -->
<bean id="factory" class="org.mybatis.spring.SqlSessionFactoryBean">
    <property name="dataSource" ref="dataSource"/>
    <property name="typeAliasesPackage" value="com.msb.pojo"/>
</bean>

<!-- 【3】Mapper 扫描（接口绑定） -->
<bean class="org.mybatis.spring.mapper.MapperScannerConfigurer">
    <property name="sqlSessionFactoryBeanName" value="factory"/>
    <property name="basePackage" value="com.msb.mapper"/>
</bean>

<!-- 【4】扫描 Service 包 -->
<context:component-scan base-package="com.msb.service"/>
```

### 15.5 springmvc.xml - SpringMVC 配置 ★★★

```xml
<!-- 只扫描 Controller -->
<context:component-scan base-package="com.msb.controller"/>
<mvc:annotation-driven/>
<mvc:resources mapping="/js/**" location="/js/"/>
<mvc:resources mapping="/images/**" location="/images/"/>
```

### 15.6 Controller 调用 Service

```java
@Controller
public class BookController {
    @Autowired
    private BookService bookService;

    @RequestMapping("/findAllBooks")
    @ResponseBody
    public List<Book> findAllBooks() {
        return bookService.findAll();
    }
}
```

### 15.7 完整数据流

```
请求 -> DispatcherServlet(SpringMVC容器) -> Controller -> @Autowired Service
  -> Service(Spring容器) -> @Autowired Mapper -> MyBatis -> 数据库
  -> 返回数据 -> Controller -> @ResponseBody JSON -> 前端
```

---

## 16. 易错/薄弱点 ★★

| 易错点 | 正确写法/用法 | 错误写法/用法 | 原因分析 |
|--------|-------------|-------------|---------|
| url-pattern | `<url-pattern>/</url-pattern>` | `/*` | `/*` 会拦截 `.jsp`，DispatcherServlet 调用 JSP 又被拦截，形成死循环 |
| contextConfigLocation 参数名 | `contextConfigLocation` | 拼写/大小写错误 | 这是 DispatcherServlet 框架内固定的 init-param 名称，大小写必须完全一致 |
| 双容器扫描范围 | Controller 只在 springmvc.xml 扫描，Service 只在 applicationContext.xml 扫描 | 两个配置文件都扫描 Controller 和 Service | 会导致 Bean 重复创建，事务代理失效 |
| @RestController 返回视图 | 用 `@Controller` | 用 `@RestController` + `return "/index.jsp"` | `@RestController` 所有方法自动加 `@ResponseBody`，`"/index.jsp"` 会被当作字符串返回，不会转发 |
| @RequestBody 前端 Content-Type | `contentType: "application/json"` | 不设置或用默认 form-urlencoded | `@RequestBody` 只解析 JSON，form-urlencoded 无法解析会报 415 |
| @RequestParam required | `required = false` 可不传 | 默认 `required = true`，不传报 400 | required 默认为 true，必传参数缺失会报错 |
| 日期参数绑定 | `@DateTimeFormat(pattern = "yyyy-MM-dd")` | 不加注解或格式错误 | SpringMVC 无法自动将字符串转为 Date，必须指定格式 |
| 文件上传未配置 | web.xml 加 `<multipart-config>` + springmvc.xml 配 `StandardServletMultipartResolver` | 只配一个或不配置 | 两者缺一不可，否则 MultipartFile 为 null |
| @DateTimeFormat 放参数 vs 字段 | 方法参数或 POJO 字段均可 | 只知参数用法不知字段用法 | `@DateTimeFormat` 可标注在方法参数上或 POJO 字段上，两者等价 |
| @DateTimeFormat vs @JsonFormat | 入参解析用 @DateTimeFormat，JSON出参用 @JsonFormat | 互换使用 | 前者管前端->后端（请求），后者管后端->前端（响应 JSON） |
| POJO 绑定依据 | 按 setter 方法名（属性名）匹配 | 误以为按字段名匹配 | 例如 setUname() 对应属性名 uname，即使字段是 uname1 |
| WebRequestInterceptor | preHandle 无返回值，不能拦截 | 误当 HandlerInterceptor 用 | WebRequestInterceptor 仅做数据处理，不做拦截判断 |
| Filter vs Interceptor | Filter 是 Servlet 规范（web.xml），Interceptor 是 SpringMVC 特有（springmvc.xml） | 混淆两者配置方式 | Filter 在 web.xml 配，Interceptor 在 springmvc.xml 配 |
| WEB-INF 直接访问 | 必须通过 Controller 转发 | 浏览器直接输入 `/WEB-INF/xxx.jsp` | Servlet 规范禁止直接访问 WEB-INF，返回 404 |
| 国际化 bean id | `messageSource` / `localeResolver` | 自定义 bean id | 框架按固定名称查找，写错会导致国际化失效 |
| RESTful 设计 | URL 用名词表示资源，HTTP 方法表示操作 | URL 包含动词（如 `/deleteUser?id=1`） | RESTful 强调资源导向，动词由 HTTP 方法承载 |
| RESTful PUT/DELETE | 前端通过 Ajax 或 HiddenHttpMethodFilter | HTML 表单直接 method="PUT" | HTML 表单只支持 GET/POST，PUT/DELETE 需额外处理 |

---

## 17. 知识点辨析

### 17.1 @Controller vs @RestController

| 维度 | @Controller | @RestController |
|------|------------|----------------|
| 组成 | 单独使用 | = @Controller + @ResponseBody |
| 返回值 | String -> 视图名（转发到 JSP） | String -> 响应体字符串 |
| 适用场景 | 前后端不分离（JSP/模板） | 前后端分离（返回 JSON） |
| 视图解析 | 走 ViewResolver | 不走 ViewResolver |

### 17.2 forward vs redirect

| 维度 | forward（请求转发） | redirect（重定向） |
|------|-------------------|-------------------|
| 地址栏 | 不变 | 变为目标 URL |
| 请求次数 | 1 次 | 2 次 |
| request 作用域 | 保留 | 丢失（新的 request） |
| 语法 | `"forward:/path"` 或默认 | `"redirect:/path"` |
| 跨域 | 不能 | 能 |

### 17.3 @RequestParam vs @PathVariable

| 维度 | @RequestParam | @PathVariable |
|------|--------------|---------------|
| 获取位置 | URL 查询参数 `?key=value` | URL 路径 `/user/{id}` |
| 是否必传 | required 默认 true | 路径变量通常必传 |
| 多值支持 | 支持（数组/List） | 不支持 |
| 默认值 | 支持 defaultValue | 不支持 |
| 风格 | 传统 `?id=1` | RESTful `/user/1` |

### 17.4 InternalResourceView vs RedirectView

| 维度 | InternalResourceView | RedirectView |
|------|---------------------|--------------|
| 行为 | 请求转发 | 重定向 |
| 浏览器行为 | 地址不变 | 地址改变 |
| 适用场景 | 同一应用内跳转 | 跨域跳转、避免重复提交 |

### 17.5 HandlerInterceptor vs WebRequestInterceptor

| 维度 | HandlerInterceptor | WebRequestInterceptor |
|------|-------------------|----------------------|
| 所属包 | `org.springframework.web.servlet` | `org.springframework.web.context.request` |
| preHandle 返回值 | `boolean`（可拦截） | `void`（不可拦截） |
| 参数 | HttpServletRequest/Response | WebRequest（Spring 封装） |
| Servlet 耦合 | 强耦合 | 无耦合 |
| 使用频率 | 常用 | 较少 |

### 17.6 传统 URL vs RESTful URL

| 维度 | 传统风格 | RESTful 风格 |
|------|---------|-------------|
| URL 结构 | `/user?method=delete&id=1` | `DELETE /user/1` |
| 操作表达 | URL 参数中体现（method=xxx） | HTTP 方法体现（GET/POST/PUT/DELETE） |
| 资源定位 | 一个 URL 处理多种操作 | 同一资源不同操作对应不同 HTTP 方法 |
| 语义清晰度 | 依赖参数名约定 | HTTP 标准方法，语义明确 |

### 17.7 Map vs Model

| 维度 | Map | Model |
|------|-----|-------|
| 类型 | `java.util.Map` | `org.springframework.ui.Model` |
| 设置属性 | `map.put("key", value)` | `m.addAttribute("key", value)` |
| 实际对象 | Spring 封装的 BindingAwareModelMap | 同上 |
| 底层实现 | 完全相同，两者操作的是同一个 BindingAwareModelMap 对象 |

---

> 来源：SMDemo01-SMDemo03、SSMDemo、SSMDemo02 项目代码
