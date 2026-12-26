

# FreeMarker 知识总结 - 2026-07-17 ★★

> 来源：10-FreeMarker.pdf

## 1. FreeMarker 概述 ★

FreeMarker 是一款基于 Java 的 **模板引擎**，基于 MVC 模式将视图从业务逻辑中抽离出来。

| 概念   | 说明                                            |
| ---- | --------------------------------------------- |
| 本质   | Java 类库，基于模板 + 数据生成输出文本                       |
| 输出类型 | HTML 网页、电子邮件、配置文件、源代码等                        |
| 设计目标 | MVC 模式下的视图层，取代 JSP 的视图展示                      |
| 工作模式 | 页面(html/css/js) + 占位符(${...}) + 动态数据 = 渲染最终页面 |

**工作原理**：Java 程序准备要显示的数据 → FreeMarker 加载模板 → 数据替换占位符 → 生成 HTML 输出

> 中文手册：http://freemarker.foofun.cn/
> 英文手册：https://freemarker.apache.org/

## 2. FreeMarker 环境搭建 ★

### 2.1 Maven 依赖
1.freemarker依赖    2.servlet依赖
```xml
<dependency>
    <groupId>org.freemarker</groupId>
    <artifactId>freemarker</artifactId>
    <version>2.3.23</version>
</dependency>
<dependency>
    <groupId>javax.servlet</groupId>
    <artifactId>javax.servlet-api</artifactId>
    <version>4.0.1</version>
    <scope>provided</scope>
</dependency>
```

### 2.2 web.xml 配置 FreemarkerServlet

```xml
<!-- FreeMarker Servlet 配置 -->
<servlet>
    <servlet-name>freemarker</servlet-name>
    <servlet-class>freemarker.ext.servlet.FreemarkerServlet</servlet-class>
    <init-param>
        <param-name>TemplatePath</param-name>
        <param-value>/</param-value>
    </init-param>
    <init-param>
        <param-name>default_encoding</param-name>
        <param-value>UTF-8</param-value>
    </init-param>
</servlet>
<!-- 处理所有以 .ftl 结尾的文件 -->
<servlet-mapping>
    <servlet-name>freemarker</servlet-name>
    <url-pattern>*.ftl</url-pattern>
</servlet-mapping>
```

### 2.3 模板文件 (.ftl)

```ftl
<#-- FreeMarker 注释，浏览器不可见 -->
<!-- HTML 注释，浏览器可见 -->
<h2>${msg}</h2>
```

### 2.4 Servlet 制造数据模型

```java
@WebServlet("fm01")
public class FMServlet01 extends HttpServlet {
    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        req.setAttribute("msg", "Hello FreeMarker!");
        req.getRequestDispatcher("f01.ftl").forward(req, resp);
    }
}
```

### 2.5 完整流程

1.引入 FreeMarker 依赖 
→ 2.访问 Servlet 制造数据 
→ 3.请求转发到 .ftl
→ 4.FreemarkerServlet 处理模板 
→ 5.数据替换占位符 
→ 6.生成 HTML 
→ 7.浏览器解析

## 3. FreeMarker 数据类型

### 3.1 布尔类型

FreeMarker 中布尔类型**不能直接输出**，必须先转为字符串。

```ftl
<#-- 三种转换方式 -->
${flag?c}                       <#-- 输出 true/false -->
${flag?string}                  <#-- 输出 true/false -->
${flag?string("yes","no")}      <#-- 自定义文本 -->
${flag?then("yes","no")}        <#-- 推荐替代 string 的用法 -->
```

### 3.2 日期类型

日期类型**不能直接输出**，需先格式化。

```ftl
${createDate?date}                          <#-- 年月日 -->
${createDate?time}                          <#-- 时分秒 -->
${createDate?datetime}                      <#-- 年月日时分秒 -->
${createDate?string("yyyy年MM月dd日 HH:mm:ss")}  <#-- 自定义格式 -->
```

### 3.3 数值类型

```ftl
${age}                                      <#-- 直接输出 -->
${salary?c}                                 <#-- 转普通字符串 -->
${salary?string.currency}                   <#-- 货币格式 -->
${avg?string.percent}                       <#-- 百分比格式（自动四舍五入）-->
${avg?string["0.##"]}                       <#-- 保留指定小数位 -->
```

### 3.4 字符串类型

```ftl
${msg?substring(1,4)}                       <#-- 截取[左闭右开) -->
${msg?cap_first}                            <#-- 首字母大写 -->
${msg?uncap_first}                          <#-- 首字母小写 -->
${msg?lower_case}                           <#-- 转小写 -->
${msg?upper_case}                           <#-- 转大写 -->
${msg?length}                               <#-- 长度 -->
${msg?starts_with("H")?string}              <#-- 是否以..开头 -->
${msg?ends_with("h")?string}                <#-- 是否以..结尾 -->
${msg?index_of("e")}                        <#-- 索引位置 -->
${msg?trim}                                 <#-- 去前后空格 -->
${msg?replace("o","a")}                     <#-- 替换 -->
```

### 3.5 Sequence 类型（数组/List/Set）

```ftl
<#-- 遍历 -->
<#list stars as ele>
    ${ele} -- 索引：${ele?index} <br>
</#list>

<#-- 内置函数 -->
${stars?size}                               <#-- 长度 -->
${stars?first}                              <#-- 第一个元素 -->
${stars?last}                               <#-- 最后一个元素 -->
${stars?reverse}                            <#-- 倒序 -->
${stars?sort}                               <#-- 升序 -->
${stars?sort?reverse}                       <#-- 降序 -->
${userList?sort_by("age")}                  <#-- 按字段排序(需 get 方法) -->
```

### 3.6 Hash 类型（Map）

```ftl
<#-- key 遍历 -->
<#list cityMap?keys as key>
    ${key} -- ${cityMap[key]} <br>
</#list>

<#-- value 遍历 (无法拿到key)-->
<#list cityMap?values as value>
    ${value} |
</#list>
```

## 4. FreeMarker 常用指令 ★★★

### 4.1 assign 自定义变量指令

```ftl
<#assign str="hello">
<#assign num=1 names=["zhangsan","lisi","wangwu"]>
${num} -- ${names?join(",")}
```

### 4.2 if / elseif / else 逻辑判断指令

```ftl
<#assign score=72>
<#if score lt 60>
    不及格！
<#elseif score == 60>
    正好及格！
<#elseif score gt 60 && score lt 80>
    良好！
<#else>
    优秀！
</#if>

<#if b??>
    数据存在
<#else>
    数据不存在
</#if>
```

### 4.3 list 遍历指令

```ftl
<#-- 基本遍历 -->
<#list users as user>
    ${user}
</#list>

<#-- 空数据时显示默认 -->
<#list users3 as user>
    ${user}
<#else>
    当前没有数据！
</#list>
```

### 4.4 macro 自定义指令（宏）

```ftl
<#-- 定义无参数宏 -->
<#macro address>
    © 1999–2015 The FreeMarker Project. All rights reserved.
</#macro>
<@address></@address>

<#-- 定义有参数宏 -->
<#macro queryUserByName uname>
    通过用户名查询用户信息 - ${uname}
</#macro>
<@queryUserByName uname="admin"></@queryUserByName>

<#-- 宏内嵌指令 -->
<#macro cfb>
    <#list 1..9 as i>
        <#list 1..i as j>
            ${j}*${i}=${j*i}&nbsp;
        </#list>
        <br>
    </#list>
</#macro>
```

### 4.5 nested 占位指令

```ftl
<#macro testNested>
    <h3>欢迎页面</h3>
    <#nested>       <#-- 占位，插入标签中间的内容 -->
</#macro>
<@testNested>
    这是被嵌套的内容
</@testNested>
```

### 4.6 include 包含指令

```ftl
<#-- 引入其他模板文件 -->
<#include "copyright.ftl">
```

## 5. FreeMarker 运算符

### 5.1 算术运算符

```ftl
${a1 + a2}  <#-- 加法 -->
${a1 - a2}  <#-- 减法 -->
${a1 * a2}  <#-- 乘法 -->
${a1 / a2}  <#-- 除法 -->
${a1 % a2}  <#-- 取模 -->
${"hello" + "," + "freemarker"}  <#-- 字符串拼接 -->
```

### 5.2 逻辑运算符

```ftl
<#if a && b>...</#if>   <#-- 与 -->
<#if a || b>...</#if>   <#-- 或 -->
<#if !a>...</#if>       <#-- 非 -->
```

### 5.3 比较运算符

| 运算符 | 别名 | 说明 |
|--------|------|------|
| > | gt | 大于（推荐 gt） |
| < | lt | 小于（推荐 lt） |
| >= | gte | 大于等于（推荐 gte） |
| <= | lte | 小于等于（推荐 lte） |
| == | - | 等于 |
| != | - | 不等于 |

```ftl
<#if score gt 60 && score lt 80>
    良好！
</#if>
```

### 5.4 空值运算符

```ftl
${name!}                <#-- 为空则默认空字符串 -->
${name!"默认值"}         <#-- 为空则指定默认值 -->
${(name??)?string}      <#-- 判断是否存在，返回布尔 -->
```

## 6. 页面静态化 ★★

### 6.1 概念

将动态数据渲染为静态 HTML 文件，避免每次请求都访问数据库。

**适用场景**：
- 商品详情页（变化频率低）
- 新闻页面（发布后基本不变）
- 高频访问但数据变化少的页面

### 6.2 非 Web 环境使用（FreeMarker 与容器无关）

```java
public class Test {
    public static void main(String[] args) throws Exception {
        // 1. 创建配置对象
        Configuration configuration = new Configuration();
        // 2. 设置模板路径
        configuration.setDirectoryForTemplateLoading(
            new File("resources"));
        // 3. 设置编码
        configuration.setDefaultEncoding("UTF-8");
        // 4. 加载模板
        Template template = configuration.getTemplate("f.ftl");
        // 5. 准备数据
        Map<String,Object> map = new HashMap<>();
        map.put("title", "新闻标题");
        map.put("source", "人民日报");
        map.put("pubTime", new Date());
        map.put("content", "新闻内容...");
        // 6. 输出到 HTML 文件
        FileWriter writer = new FileWriter(new File("output.html"));
        template.process(map, writer);
        writer.close();
    }
}
```

### 6.3 静态化流程

```
Configuration(配置) → setDirectoryForTemplateLoading(模板路径)
→ setDefaultEncoding(编码) → getTemplate(加载模板)
→ 准备数据模型(Map) → template.process(数据, Writer) → 生成 HTML 文件
```

## 7. 易错/薄弱点 ★★

| 易错点 | 正确写法/用法 | 错误写法/用法 | 原因分析 |
|--------|-------------|-------------|---------|
| 布尔类型直接输出 | `${flag?c}` 或 `${flag?string}` | `${flag}` | FreeMarker 中布尔类型不能直接输出，必须通过内置函数转字符串 |
| 日期类型直接输出 | `${date?date}` 或 `${date?string("yyyy-MM-dd")}` | `${date}` | 日期类型也不能直接输出，必须格式化 |
| 空变量直接输出 | `${name!}` 或 `${name!"默认值"}` | `${name}` | 变量为 null 或不存在的变量直接输出会报错，必须用 `!` 指定默认值 |
| 序列直接输出 | `<#list arr as item>${item}</#list>` | `${arr}` | 数组/List 不能直接 `${arr}` 输出，必须通过 list 指令遍历 |
| 比较运算符混淆 | `gt` 表示 `>`，`lt` 表示 `<` | 直接用 `>` `<` | 在 FTL 中推荐使用 `gt`/`lt` 等别名，避免 `>` 与标签冲突 |
| 空值判断用 `??` | `${(name??)?string}` | `if(name??)` 直接输出 | `??` 返回布尔类型，不能直接输出，需加 `?string` 转换 |
| list 遍历空序列报错 | 先 `#if list??` 再遍历，或用 `<#else>` | 直接遍历可能为空的序列 | 如果序列不存在直接遍历会报错，应判空或使用 else 分支 |
| FreemarkerServlet 配置遗漏 | web.xml 中配置 `*.ftl` 映射 | 未配置直接访问 .ftl | 不配置则浏览器显示模板源码，不会解析占位符 |

## 8. 知识点辨析

### 8.1 FreeMarker vs JSP

| 维度    | FreeMarker                 | JSP                          |
| ----- | -------------------------- | ---------------------------- |
| 本质    | 模板引擎（纯视图）                  | Servlet 扩展（可写 Java 代码）       |
| 与容器关系 | 与 Servlet 容器无关，非 Web 环境也可用 | 依赖 Servlet 容器                |
| 语法    | `${}` 插值、`<#指令>`           | `<%= %>` 脚本、`<c:forEach>` 标签 |
| 设计原则  | 强制 MVC，视图层不能写 Java 代码      | 视图层可嵌入 Java 代码（易破坏 MVC）      |
| 学习曲线  | 较平缓，指令少而精                  | 较陡，JSTL + EL + 脚本混用          |
| 适用场景  | 前后端分离前的纯模板渲染               | 传统 Java Web 项目               |

### 8.2 `${...}` 插值 vs `<#assign>` 变量

| 维度   | `${...}` 插值             | `<#assign>` 指令    |
| ---- | ----------------------- | ----------------- |
| 定义   | 直接输出变量值的表达式             | 在模板中创建或替换变量的指令    |
| 来源   | 数据模型（Servlet/Map 传入）    | 模板内部自定义           |
| 使用场景 | 输出数据显示在页面               | 定义中间变量、辅助计算       |
| 示例   | `${msg}`、`${user.name}` | `<#assign num=1>` |

### 8.3 `macro` vs `include`

| 维度   | macro（自定义指令）            | include（包含指令）             |
| ---- | ----------------------- | ------------------------- |
| 定义   | 在当前模板中定义可复用片段           | 引入外部独立的模板文件               |
| 参数   | 支持传参，灵活复用               | 不支持传参，直接合并                |
| 适用场景 | 页面内多次使用的片段（如版权信息）       | 跨页面公共部分（如头部、尾部）           |
| 示例   | `<@address></@address>` | `<#include "header.ftl">` |

### 8.4 `!` 空值处理 vs `??` 空值判断

| 维度 | `!` 运算符 | `??` 运算符 |
|------|-----------|------------|
| 作用 | 设置默认值 | 判断变量是否存在 |
| 返回值 | 变量值或默认值 | boolean 类型 |
| 输出方式 | `${name!}` 直接输出 | `${(name??)?string}` 需转字符串 |
| 示例 | `${name!"未知"}` | `if name??` 做条件判断 |

## 9. 内置函数速查

| 类别  | 内置函数                    | 说明                       |
| --- | ----------------------- | ------------------------ |
| 字符串 | `?substring(start,end)` | 截取字符串                    |
| 字符串 | `?cap_first`            | 首字母大写                    |
| 字符串 | `?uncap_first`          | 首字母小写                    |
| 字符串 | `?length`               | 字符串长度                    |
| 字符串 | `?trim`                 | 去除前后空格                   |
| 字符串 | `?replace(old,new)`     | 替换                       |
| 字符串 | `?starts_with("x")`     | 是否以某字符开头                 |
| 字符串 | `?ends_with("x")`       | 是否以某字符结尾                 |
| 序列  | `?size`                 | 序列长度                     |
| 序列  | `?first`                | 第一个元素                    |
| 序列  | `?last`                 | 最后一个元素                   |
| 序列  | `?reverse`              | 倒序                       |
| 序列  | `?sort`                 | 升序排序                     |
| 序列  | `?sort_by("field")`     | 按字段排序                    |
| 数值  | `?c`                    | 转普通字符串                   |
| 数值  | `?string.currency`      | 货币格式                     |
| 数值  | `?string.percent`       | 百分比格式                    |
| 布尔  | `?c`                    | true/false               |
| 布尔  | `?then(a,b)`            | a 为 true 输出，b 为 false 输出 |
| 日期  | `?date`                 | 年月日                      |
| 日期  | `?time`                 | 时分秒                      |
| 日期  | `?datetime`             | 年月日时分秒                   |

