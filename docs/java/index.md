# Java 后端

本模块收录 JavaEE 阶段全部课堂笔记与项目实战：从 HTML / CSS / JavaScript 前端基础，到 Servlet、JSP、FreeMarker 等 JavaWeb 核心技术，再到 Spring、SpringMVC、SpringBoot 与 Linux 部署、Redis 缓存，最后以「云日记」项目收尾。

## 笔记目录

### 前端基础

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| HTML 知识总结 | HTML 概述与基础语法、常用标签、表格与表单、语义化标签 | [开始阅读](./html.md) |
| CSS 知识总结 | 选择器、盒模型、浮动与定位、字体与文本、背景与列表、CSS3 新特性 | [开始阅读](./css.md) |
| JavaScript 基础语法 | 变量与数据类型、运算符与流程控制、函数与作用域、数组与对象、JSON、内置对象 | [开始阅读](./js-basic.md) |
| JS 事件 + BOM + DOM + 表单 | 事件模型与绑定、BOM 常用对象、DOM 增删改查、表单校验与正则 | [开始阅读](./js-dom.md) |
| JQuery & Ajax | JQuery 选择器、DOM 操作、事件与动画、Ajax 请求与 JSON 交互 | [开始阅读](./jquery-ajax.md) |
| Bootstrap & LayUI | Bootstrap 栅格系统与组件、LayUI 模块化、表单与数据表格 | [开始阅读](./bootstrap-layui.md) |

### JavaWeb 核心

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| Servlet 入门 | JavaEE 概述、HTTP 协议、Servlet 生命周期、HttpServletRequest / Response、请求转发与重定向 | [开始阅读](./servlet-basic.md) |
| Servlet 进阶 | Cookie、Session、ServletContext、三大域对象、文件上传下载、过滤器、监听器 | [开始阅读](./servlet-advanced.md) |
| JSP | JSP 原理与语法、内置对象、EL 表达式、JSTL、MVC 与分层 | [开始阅读](./jsp.md) |
| FreeMarker | 模板引擎、数据类型、常用指令、运算符、页面静态化 | [开始阅读](./freemarker.md) |

### Spring 生态

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| Spring IoC & DI | IoC / DI 概念、Bean 实例化与属性注入、Scope、生命周期、IoC 注解、整合 MyBatis 登录案例 | [开始阅读](./spring-ioc-di.md) |
| Spring AOP | 代理模式（静态 / JDK / CGLib）、AOP 概念、Schema-based、AspectJ、注解实现 | [开始阅读](./spring-aop.md) |
| Spring JDBC 与事务 | JdbcTemplate CRUD / 批量操作、声明式事务 `@Transactional`、Propagation、事务管理器 | [开始阅读](./spring-jdbc-tx.md) |
| SpringMVC ★★★ | 环境搭建、参数绑定、RESTful、`@ResponseBody`、文件上传下载、拦截器、异常处理、SSM 整合 | [开始阅读](./springmvc.md) |
| SpringBoot ★★★ | 启动器与自动配置、配置文件、整合 MyBatis / MyBatis-Plus、Druid、事务、校验、打包部署 | [开始阅读](./springboot.md) |

### 部署与缓存

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| Linux 常用指令 ★★★ | 目录操作、vim、用户与权限、进程与服务、防火墙、网络与远程连接、压缩解压、Java 应用部署 | [开始阅读](./linux.md) |
| Redis 缓存 ★★★ | 五种数据类型、key 失效时间、Jedis、持久化、主从复制与哨兵、SpringDataRedis、缓存穿透 / 击穿 / 雪崩 | [开始阅读](./redis.md) |

### 项目实战 · 云日记（cloud-note）

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| 用户模块构建思路 | `actionName` 路由分发、登录 / 个人中心 / 头像 / 昵称校验 / 修改信息 / 退出 | [开始阅读](./cloud-note-user.md) |
| 项目复盘总结 ★★★ | Servlet + JSP + JDBC + MySQL 云笔记应用：用户、笔记类型、笔记 CRUD、富文本、数据报表与项目亮点 | [开始阅读](./cloud-note-review.md) |
| 云R记课件（PDF 转换版） | 165 页课件全文整理：学习内容、需求分析、数据库设计、环境搭建、用户 / 类型 / 云记 / 主页 / 数据报表模块，含 80 张项目截图与完整代码 | [开始阅读](./cloud-note-pdf.md) |

## 学习路径

1. **前端基础**：HTML → CSS → JavaScript 基础 → 事件 / BOM / DOM / 表单 → JQuery & Ajax → Bootstrap & LayUI，先把页面与交互跑通。
2. **JavaWeb 核心**：Servlet 入门打底（生命周期、请求响应、转发重定向），再学 Cookie / Session / 过滤器 / 监听器，接着 JSP 与 FreeMarker。
3. **Spring 生态**：IoC & DI → AOP → JDBC 与事务 → SpringMVC → SpringBoot，按「容器 → 切面 → 持久层 → Web 层 → 自动配置」顺序推进。
4. **部署与缓存**：Linux 常用指令与 jar 部署，再用 Redis 做缓存层，结合 SpringDataRedis 实操。
5. **项目实战**：对照「云日记」的用户模块构建思路与项目复盘，把 Servlet + JSP + JDBC 串成完整项目。
