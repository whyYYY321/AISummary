
# 用户模块构建思路

> 来源：云笔记项目 `01-用户模块.txt`
> 技术栈：Servlet + JSP + JS + MySQL

---

## 一、模块概述

通过 `actionName` 参数区分用户行为，在 `UserServlet.service()` 中统一路由分发。

| actionName   | 功能      |
| ------------ | ------- |
| `login`      | 用户登录    |
| `userCenter` | 进入个人中心  |
| `userHead`   | 加载头像    |
| `checkNick`  | 验证昵称唯一性 |
| `updateUser` | 修改用户信息  |
| `logout`     | 用户退出    |

```java
String actionName = request.getParameter("actionName");
if ("login".equals(actionName)) {
    // 用户登录
} else if ("userCenter".equals(actionName)) {
    // 进入个人中心
}
```

---

## 二、三层架构设计

### Web 层（控制层）
- 接收请求参数
- 调用 Service 层方法
- 处理响应（请求转发 / 重定向 / AJAX 输出）

### Service 层（业务逻辑层）
- 参数非空校验
- 业务逻辑判断
- 封装 `ResultInfo` 返回给 Web 层

### Dao 层（数据访问层）
- 定义 SQL
- 设置参数
- 调用 `BaseDao` 通用方法（查询 / 更新）

---

## 三、核心功能详解

### 1. 用户登录

**前端流程**：
1. 表单 `action="user" method="post" id="loginForm"`
2. 隐藏域 `name="actionName" value="login"`
3. `config.js` 绑定 `checkLogin()` 函数
4. 表单校验（引入 `util.js`）：
   - 获取姓名、密码值
   - 判空 → 设置 span 提示信息 → return
   - 非空 → 提交表单

**后端整体思路（原始写法）**：
1. 获取参数（姓名、密码）
2. 参数非空校验 → 空则设置 `ResultInfo` → 请求转发回登录页
3. 通过用户名查询用户对象
4. 用户对象为空 → 同上处理
5. 密码加密后比对 → 不正确同上处理
6. 密码正确 → 存 session → 处理"记住密码"cookie → 重定向到 index

**分层写法**：

| 层级          | 职责                                                                                      |
| ----------- | --------------------------------------------------------------------------------------- |
| **Web**     | 获取参数 → 调用 Service → 判断结果：失败则 `request.setAttribute` + 转发；成功则存 session + 处理 cookie + 重定向 |
| **Service** | 判空 → 查询用户 → 判用户非空 → 密码比对 → 封装 `ResultInfo` 返回                                           |
| **Dao**     | `select * from tb_user where userName = ?`                                              |

> 记住密码：`rem=1` 时将用户名与密码存入 cookie，设置失效时间；否则清空原有 cookie。

---

### 2. 用户退出

```java
// 销毁 session
session.invalidate();
// 重定向到登录页
response.sendRedirect("login.jsp");
```

---

### 3. 进入个人中心

**前台**：
- 设置 `actionName="userCenter"`
- 异步请求或表单提交

**后台**：
1. 设置首页动态包含的页面值（`<jsp:include>` 或自定义变量）
2. 请求转发到 `index.jsp`

---

### 4. 加载头像

**前台**：
```html
<img src="user?actionName=userHead&imageName=${user.head}" />
```

**后台**：
1. 获取图片名称参数
2. 获取图片存放路径 `request.getServletContext().getRealPath("/")`
3. 构建 `File` 对象 → 截取后缀名
4. 根据后缀设置响应类型（MIME）
5. `FileUtils.copyFile()` 将图片输出给浏览器

---

### 5. 验证昵称唯一性

**前台（blur 失焦事件）**：
1. 获取昵称值 → 判空 → 提示并禁用按钮
2. EL 表达式从 session 获取原昵称 → 若未修改则 `return`
3. 若已修改 → 发送 AJAX 请求验证
   - 不可用 → 提示 + 禁用按钮
   - 可用 → 清空提示 + 启用按钮

**focus 聚焦事件**：
1. 清空提示信息
2. 按钮可用

**后台**：

| 层级          | 职责                                                           |
| ----------- | ------------------------------------------------------------ |
| **Web**     | 获取昵称参数 → 从 session 获得 userId → 调用 Service → 字符输出流响应给 AJAX 回调 |
| **Service** | 判空返回 `"0"` → 调用 Dao 查询 → 存在返回 `"0"`，不存在返回 `"1"`              |
| **Dao**     | `select * from tb_user where nick = ? and userId != ?`       |

---

### 6. 修改用户信息（含文件上传）

**前台**：
```html
<form enctype="multipart/form-data" method="post">
    <!-- 昵称、心情、头像文件域 -->
    <input type="hidden" name="actionName" value="updateUser" />
</form>
```

**后台（Servlet 需加 `@MultipartConfig` 注解）**：

| 层级          | 职责                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Web**     | 调用 Service（传 request）→ 将 `ResultInfo` 存 request → 转发到个人中心                                                                               |
| **Service** | 获取昵称/心情参数 → 判空 → 从 session 获取原用户对象 → 文件上传处理（`request.getPart()` → 获取文件名 → 存到 `WEB-INF/upload/`）→ 更新用户头像字段 → 调用 Dao 更新 → 返回 `ResultInfo` |
| **Dao**     | `update tb_user set nick = ?, mood = ?, head = ? where userId = ?`                                                                      |

---

## 四、关键设计要点

1. **`ResultInfo` 封装类**：统一响应结构（状态码 + 提示信息 + 返回对象），贯穿三层使用
2. **密码加密**：数据库中存储加密后的密码，比对时先将前台密码加密再比较
3. **记住密码**：通过 cookie 实现，`rem=1` 时写入
4. **文件上传**：必须添加 `@MultipartConfig`；获取 Part 对象需指定文件域的 name
5. **AJAX 异步校验**：昵称唯一性验证采用 AJAX 方式，提升用户体验
6. **JS 中使用 EL**：若要在 JS 中获取域对象，JS 必须写在 JSP 页面中（无法在独立 `.js` 文件中使用 EL）

---

## 五、数据流向图

```mermaid
flowchart TD
    A[浏览器] -->|HTTP 请求| B[UserServlet]
    B -->|actionName 路由| C{判断行为}
    C -->|login| D[登录处理]
    C -->|userCenter| E[个人中心]
    C -->|userHead| F[加载头像]
    C -->|checkNick| G[验证昵称]
    C -->|updateUser| H[修改信息]
    C -->|logout| I[退出]
    D & E & G & H --> J[Service 层]
    J --> K[Dao 层]
    K --> L[(MySQL)]
    J --> M[ResultInfo]
    M -->|响应| A
```
