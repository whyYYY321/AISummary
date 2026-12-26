
# cloud-note（云记）项目知识复盘总结 - 2026-07-24 ★★★

> 一个基于 Servlet + JSP + JDBC + MySQL 的云笔记 Web 应用，包含用户管理、笔记类型管理、笔记 CRUD、富文本编辑、数据报表等功能。

---

## 一、项目总览 ★

### 技术栈

| 技术          | 用途        | 版本/备注                       |              |
| ----------- | --------- | --------------------------- | ------------ |
| Maven       | 项目构建与依赖管理 | war 包                       |              |
| Servlet 4.0 | Web 请求处理  | @WebServlet 注解              |              |
| JSP + JSTL  | 视图层       | 动态包含页面                      |              |
| MySQL 8.0   | 数据库       | mysql-connector-java 8.0.19 |              |
| JDBC        | 数据库访问     | 手写 BaseDao 封装               |              |
| Fastjson    | JSON 转换   | 1.2.62                      |              |
| Hutool      | 工具类库      | 5.4.7（判空、加密等）               |              |
| Lombok      | 简化 POJO   | @Getter/@Setter             |              |
| Bootstrap 3 | 前端 UI     | 响应式布局                       |              |
| jQuery      | JS 简化操作   | 事件绑定、AJAX、DOM               |              |
| SweetAlert  | 美化弹窗      | 确认删除等                       |              |
| UEditor     | 富文本编辑器    | 百度编辑器                       |              |
| ECharts     | 数据可视化     | 柱状图                         |              |
| 百度地图 API    | 地理定位展示    | WebGL 版                     | \n\n### 数据库表 |

数据库
---
#### tb_user（用户表）— 存储用户账号与个人信息

| #   | 字段     | 类型      | 约束                 | 说明                        |
| --- | ------ | ------- | ------------------ | ------------------------- |
| 1   | userId | int     | PK, AUTO_INCREMENT | 用户ID，主键自增                 |
| 2   | uname  | varchar | NOT NULL, UNIQUE   | 用户名（登录用）                  |
| 3   | upwd   | varchar | NOT NULL           | 密码（可 MD5 加密存储）            |
| 4   | nick   | varchar | NOT NULL           | 昵称（展示用，需唯一性校验）            |
| 5   | head   | varchar | DEFAULT NULL       | 头像文件名（存于 WEB-INF/upload/） |
| 6   | mood   | varchar | DEFAULT NULL       | 心情签名                      |

---

#### tb_note_type（云记类型表）— 用户自定义笔记分类

| #   | 字段       | 类型      | 约束                              | 说明            |
| --- | -------- | ------- | ------------------------------- | ------------- |
| 1   | typeId   | int     | PK, AUTO_INCREMENT              | 类型ID，主键自增     |
| 2   | typeName | varchar | NOT NULL                        | 类型名称（同一用户下唯一） |
| 3   | userId   | int     | FK to tb_user(userId), NOT NULL | 所属用户ID        |

> 外键关系：一个用户（tb_user）拥有多个类型（tb_note_type），userId 引用 tb_user.userId。
> 业务约束：同一用户下类型名称不可重复；含有子笔记的类型不可删除。

---

#### tb_note（云记表）— 核心业务表，存储笔记内容

| # | 字段 | 类型 | 约束 | 说明 |
|---|------|------|------|------|
| 1 | noteId | int | PK, AUTO_INCREMENT | 云记ID，主键自增 |
| 2 | title | varchar(255) | NOT NULL | 标题 |
| 3 | content | text | NOT NULL | 内容（UEditor 富文本 HTML） |
| 4 | typeId | int | FK to tb_note_type(typeId), NOT NULL | 所属类型ID |
| 5 | pubTime | datetime | DEFAULT CURRENT_TIMESTAMP | 发布时间 |
| 6 | lon | float(10,6) | DEFAULT NULL | 经度（发布时定位） |
| 7 | lat | float(10,6) | DEFAULT NULL | 纬度（发布时定位） |

> 外键关系：一个类型（tb_note_type）包含多条云记（tb_note），typeId 引用 tb_note_type.typeId。
> 经纬度默认值（北京）：lon=116.404, lat=39.915，用于百度地图打点展示。

---

#### 核心 SQL（建表语句参考）

```sql
CREATE TABLE tb_user (
    userId   INT          PRIMARY KEY AUTO_INCREMENT,
    uname    VARCHAR(50)  NOT NULL UNIQUE,
    upwd     VARCHAR(100) NOT NULL,
    nick     VARCHAR(50)  NOT NULL,
    head     VARCHAR(200) DEFAULT NULL,
    mood     VARCHAR(200) DEFAULT NULL
);

CREATE TABLE tb_note_type (
    typeId   INT         PRIMARY KEY AUTO_INCREMENT,
    typeName VARCHAR(50) NOT NULL,
    userId   INT         NOT NULL,
    FOREIGN KEY (userId) REFERENCES tb_user(userId)
);

CREATE TABLE tb_note (
    noteId   INT          PRIMARY KEY AUTO_INCREMENT,
    title    VARCHAR(255) NOT NULL,
    content  TEXT         NOT NULL,
    typeId   INT          NOT NULL,
    pubTime  DATETIME     DEFAULT CURRENT_TIMESTAMP,
    lon      FLOAT(10,6)  DEFAULT NULL,
    lat      FLOAT(10,6)  DEFAULT NULL,
    FOREIGN KEY (typeId) REFERENCES tb_note_type(typeId)
);
```
---

## 二、三层架构设计 ★★★

### 架构总览

```
┌──────────────────────────────────────────────────┐
│  Web 层（Servlet）                                │
│  职责：接收参数、调用 Service、处理响应、管理 Session/Cookie │
│  类：UserServlet, NoteServlet, NoteTypeServlet, IndexServlet, ReportServlet │
├──────────────────────────────────────────────────┤
│  Service 层（业务逻辑层）                            │
│  职责：参数校验、业务逻辑、事务控制（本项目中未显式事务）        │
│  类：UserService, NoteService, NoteTypeService      │
├──────────────────────────────────────────────────┤
│  Dao 层（数据访问层）                                │
│  职责：SQL 定义、参数设置、调用 BaseDao                 │
│  类：UserDao, NoteDao, NoteTypeDao                 │
├──────────────────────────────────────────────────┤
│  DB 层（底层工具）                                    │
│  职责：数据库连接、资源释放                             │
│  类：DBUtil, BaseDao                                │
└──────────────────────────────────────────────────┘
```

### 核心原则
- **Web 层不处理业务逻辑**，只做参数接收、Session/Cookie、请求转发/重定向
- **Service 层不直接操作数据库**，做校验、判断、组装 ResultInfo
- **Dao 层只做数据访问**，定义 SQL、设置参数、调用 BaseDao

---

## 三、BaseDao 通用数据访问层 ★★★

### executeUpdate - 增删改
```java
PreparedStatement ps = conn.prepareStatement(sql);
for (int i = 0; i < params.size(); i++) {
    ps.setObject(i + 1, params.get(i));
}
int row = ps.executeUpdate();
```

### findSingleValue - 查询单值（如 count(*)）
```java
rs = ps.executeQuery();
if (rs.next()) {
    obj = rs.getObject(1);
}
```

### queryRows - 查询集合（核心：反射自动映射）
```java
ResultSetMetaData rsmd = rs.getMetaData();
int fieldNum = rsmd.getColumnCount();
while (rs.next()) {
    Object obj = cls.newInstance();
    for (int i = 1; i <= fieldNum; i++) {
        String columnName = rsmd.getColumnLabel(i);           // 数据库列名
        Field field = cls.getDeclaredField(columnName);       // 反射获取字段
        String setMethodName = "set" + columnName.substring(0,1).toUpperCase() + columnName.substring(1);
        Method setMethod = cls.getMethod(setMethodName, field.getType());
        Object value = rs.getObject(columnName);
        setMethod.invoke(obj, value);
    }
    list.add(obj);
}
```

> **核心思想**：通过 ResultSetMetaData 获取查询的列名，利用反射拼接 Setter 方法名，自动将查询结果映射到 JavaBean。字段名必须与数据库列名一致。

---

## 四、Servlet 路由设计 ★★

### 统一行为分发模式
```java
@WebServlet("/user")
public class UserServlet extends HttpServlet {
    protected void service(HttpServletRequest req, HttpServletResponse resp) {
        // 1. 设置导航高亮
        req.setAttribute("menu_page", "user");
        // 2. 获取用户行为
        String actionName = req.getParameter("actionName");
        // 3. 根据行为分发
        if ("login".equals(actionName)) {
            userLogin(req, resp);
        } else if ("logout".equals(actionName)) {
            userLogout(req, resp);
        }
    }
}
```

- 每个模块一个 Servlet（/user、/note、/type、/index、/report）
- 通过 ctionName 参数分发到不同方法
- 设置 menu_page 控制导航栏高亮

---

## 五、Filter 过滤器 ★★

### 1. EncodingFilter（编码过滤器）
```java
@WebFilter("/*")
// Post 请求：request.setCharacterEncoding("UTF-8")
// Get 请求：Tomcat7 以下需 new String(value.getBytes("ISO-8859-1"),"UTF-8")
//         Tomcat8+ 不乱码，不需处理
// 内部类 MyWapper 继承 HttpServletRequestWrapper 重写 getParameter()
```

### 2. LoginFilter（登录过滤器）
```java
// 放行规则（按顺序）：
//   1. 指定页面：/login.jsp
//   2. 静态资源：/statics/*
//   3. 指定行为：actionName=login
//   4. 已登录：session 中存在 user 对象
//   5. 免登录：从 Cookie 获取用户名密码自动登录
//   6. 以上都不满足 → 重定向到 login.jsp
```

### 3. StaticResourceCacheFilter（静态资源缓存过滤器）
```java
@WebFilter("/statics/*")
// 设置 Cache-Control: public, max-age=604800, immutable
// 设置 Expires 头，减少静态资源的重复请求
```

---

## 六、ResultInfo 统一响应封装 ★★

```java
public class ResultInfo<T> {
    private Integer code; // 1=成功，0=失败
    private String msg;   // 提示信息
    private T result;     // 返回的对象（数据回显用）
}
```

贯穿 Web → Service → JSP/AJAX 三层使用。

---

## 七、核心功能实现 ★★★

### 1. 用户登录
```
用户输入 → 前端校验 → Web 层获取参数 → Service 层校验+查询+密码比对 → 
成功：存 Session + 处理记住密码 Cookie + 重定向到首页
失败：request 存 ResultInfo + 请求转发回登录页
```

### 2. 记住密码 & 免登录
- **记住密码**：登录时 
em=1 → 创建 Cookie("user", "userName-userPwd") 有效期 7 天
- **免登录**：LoginFilter 中从 Cookie 解析用户名密码 → 调用 UserService.userLogin() → 成功后存 Session → 放行
- **退出**：销毁 Session + 删除 Cookie + 重定向到登录页

### 3. 文件上传（修改用户信息）
```java
@MultipartConfig  // Servlet 必须加此注解
Part part = request.getPart("img");
String header = part.getHeader("content-disposition");
// 解析 filename
part.write(filePath + "/" + fileName);
```

### 4. AJAX 异步校验昵称唯一性
```
nick 文本框 blur → 判空 → 判断是否修改 → 发送 AJAX → 
Service 查询 select * from tb_user where nick=? and userId!=? 
→ 存在返回 0，不存在返回 1 → 回调函数处理提示信息与按钮状态
```

### 5. 分页查询云记列表

**Page 工具类设计：**
| 属性 | 计算方式 |
|------|---------|
| pageNum | 当前页（默认第一页） |
| pageSize | 每页数量（默认 5） |
| totalCount | 总记录数（SQL count） |
| totalPages | ceil(totalCount / pageSize) |
| prePage | max(1, pageNum - 1) |
| nextPage | min(totalPages, pageNum + 1) |
| startNavPage | 导航开始页（当前页-5，不低于 1） |
| endNavPage | 导航结束页（当前页+4，不超过总页数） |
| dataList | 当前页数据列表 |

**分页 SQL：**
```sql
SELECT ... FROM tb_note ... WHERE userId = ? 
ORDER BY pubTime DESC LIMIT ?, ?
```

### 6. 条件查询（标题/日期/类型）
```java
// 关键：动态拼接 SQL
String sql = "select ... where userId = ? ";
if (title不为空) sql += " and title like concat('%',?,'%') ";
if (date不为空)  sql += " and date_format(pubTime,'%Y年%m月') = ? ";
if (typeId不为空) sql += " and n.typeId = ? ";
sql += " order by pubTime desc limit ?,?";
```

### 7. 数据报表（ECharts + 百度地图）
- **按月统计**：查询各月笔记数量 → ECharts 柱状图展示
- **用户地理分布**：查询笔记经纬度 → 百度地图打点展示

---

## 八、前端技术要点 ★★

### 动态页面包含
```jsp
<%-- index.jsp 中动态包含不同页面 --%>
<c:if test="">
    <jsp:include page="" />
</c:if>

<%-- 设置包含页面 --%>
request.setAttribute("changePage", "note/list.jsp");
request.getRequestDispatcher("index.jsp").forward(request, response);
```

### UEditor 富文本编辑器集成
```jsp
<!-- 1. 引入配置文件 + 源码文件 -->
<script src="statics/ueditor/ueditor.config.js"></script>
<script src="statics/ueditor/ueditor.all.js"></script>

<!-- 2. 容器 -->
<textarea id="content" name="content"></textarea>

<!-- 3. 加载 -->
<script>var ue = UE.getEditor('content');</script>

<!-- 4. 获取内容 -->
ue.getContent()      // 含 HTML 标签
ue.getContentTxt()   // 纯文本
```

### 前端 DOM 操作的关键模式
- 添加类型成功后，使用 jQuery 操作 DOM 追加表格行和导航列表项
- 修改类型成功后，使用 $("#tr_类型ID td:eq(1)").text(...) 修改指定单元格
- 删除成功后移除对应的 tr 元素

---

## 九、数据分组统计（SQL 重点）★★★

### 按日期分组统计
```sql
SELECT count(1) noteCount, DATE_FORMAT(pubTime,'%Y年%m月') groupName
FROM tb_note n INNER JOIN tb_note_type t ON n.typeId = t.typeId
WHERE userId = ?
GROUP BY DATE_FORMAT(pubTime,'%Y年%m月')
ORDER BY DATE_FORMAT(pubTime,'%Y年%m月') DESC
```

### 按类型分组统计
```sql
SELECT count(noteId) noteCount, t.typeId, typeName groupName
FROM tb_note n RIGHT JOIN tb_note_type t ON n.typeId = t.typeId
WHERE userId = ?
GROUP BY t.typeId
ORDER BY COUNT(noteId) DESC
```
> 注意此处用 RIGHT JOIN，确保没有笔记的类型也能显示（数量为 0）

---

## 十、核心易错/辨析点 ★★

| 易错点 | 说明 |
|-------|------|
| **POST-REDIRECT-GET 模式** | 登录成功用 sendRedirect（重定向）避免表单重复提交；失败用 orward（转发）保留错误信息 |
| **@MultipartConfig 注解** | 文件上传的 Servlet 必须添加此注解，否则 getPart() 报错 |
| **ResultInfo.result 数据回显** | 登录失败时通过 
esultInfo.setResult(user) 将用户名密码带回去，JSP 中 ${resultInfo.result.uname} 回显 |
| **过滤器放行顺序** | 先放行不需要登录的资源，再检查 Session，最后尝试 Cookie 免登录 |
| **LIKE 查询防注入** | 使用 concat('%',?,'%') 预编译方式，不要直接字符串拼接 |
| **Limit 位置** | LIMIT ?,? 必须写在 SQL 语句的最后 |
| **JS 中使用 EL** | 如果要在 JS 中获取 Session/Request 域数据，JS 必须写在 JSP 页面内（.js 文件无法识别 EL） |
| **Cookie 存密码安全** | 此项目为练习，Cookie 中直接存了明文密码；生产环境应使用 Token 或 HttpOnly Cookie |
| **Date 类型处理** | JDBC 中 
s.getObject(columnName) 对 Date 类型需要特殊处理，确保 JavaBean 中字段类型匹配 |
| **反射映射要求** | BaseDao 的 queryRows 要求 JavaBean 字段名与数据库列名 **完全一致** |

---

## 十一、分层职责辨析 ★

### Web 层 vs Service 层 vs Dao 层

| 场景 | 谁来做 | 理由 |
|------|--------|------|
| 参数非空校验 | Service 层 | 属于业务逻辑，Web 层不应处理 |
| Session 存取用户 | Web 层 | 属于 Web 容器管理，Service 层不依赖 HttpServletRequest |
| Cookie 操作 | Web 层 | 同上，属于 HTTP 协议层 |
| 密码加密比对 | Service 层 | 属于业务逻辑 |
| 数据回显封装 | Service 层 | 将回显对象设到 ResultInfo.result |
| SQL 拼接 | Dao 层 | 数据访问层定义查询语句 |
| 请求转发/重定向 | Web 层 | 属于 Web 层控制页面跳转 |
| 设置导航高亮 | Web 层 | 
equest.setAttribute("menu_page", ...) |
| 动态页面包含 | Web 层 | 
equest.setAttribute("changePage", ...) |

---

## 十二、数据流与页面跳转图

```mermaid
flowchart TD
    subgraph 登录流程
        A[login.jsp] -->|POST| B[UserServlet.login]
        B -->|调用| C[UserService.userLogin]
        C -->|调用| D[UserDao.queryByName]
        D -->|SQL| E[(MySQL)]
        C -->|返回 ResultInfo| B
        B -->|失败 forward| A
        B -->|成功 redirect| F[IndexServlet]
    end

    subgraph 笔记列表
        F -->|分页查询| G[NoteService.findNoteListByPage]
        G -->|调用| H[NoteDao]
        H -->|SQL+分页+条件| E
        G -->|返回 Page| F
        F -->|forward| I[index.jsp → note/list.jsp]
    end

    subgraph 笔记 CRUD
        I -->|发布| J[NoteServlet.view → addOrUpdate]
        I -->|详情| K[NoteServlet.detail]
        I -->|删除 AJAX| L[NoteServlet.delete → 返回状态码]
    end

    subgraph 类型管理
        M[NoteTypeServlet] -->|CRUD| N[NoteTypeService]
        N -->|调用| O[NoteTypeDao]
        O -->|SQL| E
        M -->|AJAX JSON| P[前端 DOM 更新]
    end

    subgraph 数据报表
        Q[ReportServlet] -->|按月统计| R[ReportService]
        Q -->|地理分布| S[NoteDao 查经纬度]
        R -->|JSON| T[ECharts 柱状图 + 百度地图]
    end

    subgraph 过滤器链
        U[EncodingFilter] --> V[LoginFilter]
        V --> W[StaticResourceCacheFilter → /statics/*]
        V -->|放行| X[目标 Servlet]
    end
```

---

## 十三、项目亮点总结

1. **BaseDao 反射映射**：通过 ResultSetMetaData + 反射自动将查询结果映射到 JavaBean，减少重复代码
2. **Page 分页工具类**：封装了分页所有参数计算（当前页、总页数、导航开始/结束页等），通用性强
3. **三层架构清晰**：严格遵循 Web-Service-Dao 分层，职责分明
4. **actionName 路由模式**：每个模块一个 Servlet，通过 actionName 参数分发，结构简洁
5. **动态页面包含**：index.jsp 根据 changePage 动态包含不同内容，实现单页应用效果
6. **条件查询 + 分页**：动态拼接 SQL 实现标题/日期/类型三种查询方式，并兼容分页
7. **记住密码 + 免登录**：Cookie 记住密码 + Filter 自动登录，提升用户体验
8. **数据可视化**：集成 ECharts 和百度地图，直观展示数据统计和地理分布

---

## 知识图谱连接

- 父级：[JavaEE 学习路径](/java/)
- 前置依赖：[Servlet 入门](/java/servlet-basic)、[Servlet 进阶](/java/servlet-advanced)、[JSP](/java/jsp)、[JQuery & Ajax](/java/jquery-ajax)
- 平行知识：[云日记 · 用户模块构建思路](/java/cloud-note-user)

