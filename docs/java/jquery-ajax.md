
# JQuery & Ajax - 2026-07-08

> 关联：[JavaEE 学习路径](/java/) · [HTML 知识总结](/java/html) · [CSS 知识总结](/java/css) · [JavaScript 基础语法](/java/js-basic) · [JS 事件与 BOM/DOM](/java/js-dom)

> 基于 day04-JQuery&Ajax 代码文件 | 包含大纲、易错点、知识点辨析

---

## 1. JQuery 入门

> 来源：`Jquery/01-Jquery的使用.html` `Jquery/02-Dom对象 与 Jquery包装集对象.html`

### 1.1 引入 JQuery

在页面中使用 JQuery 只需引入核心 js 文件，**未引入则报错 `$ is not defined`**：

```html
<script src="js/jquery-3.4.1.js" type="text/javascript" charset="utf-8"></script>
```

Jquery 优点：
（1）提供了强大的功能函数 （2）解决浏览器兼容性问题 （3）实现丰富的 UI 和插件 （4）纠正错误的脚本知识
### 1.2 DOM 对象 vs JQuery 对象

| 对比项  | DOM 对象                                 | JQuery 对象              |
| ---- | -------------------------------------- | ---------------------- |
| 获取方式 | `document.getElementById("id")` 等原生 js | `$("#id")` 等 JQuery 方法 |
| 返回内容 | 单个元素 / HTMLCollection                  | JQuery 包装集（类数组对象）      |
| 不存在时 | 返回 `null` / 空 HTMLCollection           | 返回空 JQuery 对象（**不报错**） |

**互转：**

```javascript
// DOM → JQuery：用 $() 包装
var divDom = document.getElementById("mydiv");
var divJquery = $(divDom);

// JQuery → DOM：通过下标获取
var divJquery = $("#mydiv");
var divDom = divJquery[0];        // 方式1
var divDom2 = divJquery.get(0);   // 方式2
```

---

### 1.3 `$()` 可以获取的对象

| 对象类型             | 示例                                  | 说明                             |
| ---------------- | ----------------------------------- | ------------------------------ |
| **DOM 元素（选择器）**  | `$("#id")` `$(".class")` `$("div")` | 核心用法，匹配页面元素                    |
| **DOM → JQuery** | `$(domElement)`                     | 把原生 DOM 包装为 JQuery 对象          |
| **新元素**          | `$("<p>文本</p>")`                    | 创建新元素，尚未插入页面                   |
| **this**         | `$(this)`                           | 在事件回调或 each 中将当前 DOM 转为 JQuery |
| **document**     | `$(document)`                       | 绑定 ready 等文档事件                 |
| **window**       | `$(window)`                         | 绑定 resize/scroll 等窗口事件         |
| **函数（简写）**       | `$(function(){})`                   | 等价于 `$(document).ready(fn)`    |

```javascript
$(domElement);                     // DOM → JQuery
$("<li>新项</li>");                // 创建新元素
$(this).css("color", "red");      // this 转 JQuery
$(window).resize(function() { }); // window 事件
$(function() { });                // 页面加载
```

> **不能获取的：** BOM 对象（`location`、`history`、`navigator`、`screen`）以及 JS 普通变量、函数。

## 2. JQuery 选择器

> 来源：`Jquery/03-基础选择器.html` `Jquery/04-层次选择器.html` `Jquery/05-表单选择器.html`

### 2.1 基础选择器

| 选择器    | 语法        | 示例                   | 说明                     |
| ------ | --------- | -------------------- | ---------------------- |
| id 选择器 | `#id`     | `$("#mydiv")`        | 选指定 id 元素（多个同 id 取第一个） |
| 类选择器   | `.class`  | `$(".blue")`         | 选指定 class 的所有元素        |
| 元素选择器  | `标签名`     | `$("span")`          | 选指定标签的所有元素             |
| 通用选择器  | `*`       | `$("*")`             | 选页面中所有元素               |
| 组合选择器  | `选择器,选择器` | `$("#id,div,.blue")` | 合集，多个选择器的并集            |

### 2.2 层次选择器

| 选择器   | 语法          | 示例                   | 说明                    |
| ----- | ----------- | -------------------- | --------------------- |
| 后代选择器 | `父 子`（空格）   | `$("#parent div")`   | 父元素下**所有后代**指定元素（含子孙） |
| 子代选择器 | `父 > 子`     | `$("#parent > div")` | 父元素下**第一代**指定元素（仅子级）  |
| 相邻选择器 | `元素 + 指定元素` | `$("#child + div")`  | 紧邻的下**一个**指定元素        |
| 同辈选择器 | `元素 ~ 指定元素` | `$(".gray ~ img")`   | 元素之后**所有**同辈指定元素      |

### 2.3 表单选择器

| 选择器         | 语法               | 说明                                   |
| ----------- | ---------------- | ------------------------------------ |
| `:input`    | `$(":input")`    | 匹配所有 input、textarea、select、button 元素 |
| `:text`     | `$(":text")`     | 文本框                                  |
| `:password` | `$(":password")` | 密码框                                  |
| `:radio`    | `$(":radio")`    | 单选框                                  |
| `:checkbox` | `$(":checkbox")` | 复选框                                  |
| `:submit`   | `$(":submit")`   | 提交按钮                                 |
| `:image`    | `$(":image")`    | 图片按钮                                 |
| `:reset`    | `$(":reset")`    | 重置按钮                                 |
| `:file`     | `$(":file")`     | 文件域                                  |
| `:button`   | `$(":button")`   | 普通按钮                                 |

> **注意区分：** `$(":input")` 包含 textarea/select/button，而 `$("input")` 仅匹配 `<input>` 标签。

---

## 3. 操作元素属性

> 来源：`Jquery/06-操作元素的属性.html`

### 3.1 属性的三种分类

| 属性类型           | 示例                        | attr()              | prop()              |
| -------------- | ------------------------- | ------------------- | ------------------- |
| **固有属性**       | id、name、class、style       | ✅ 可用                | ✅ 可用                |
| **Boolean 属性** | checked、selected、disabled | 返回具体值 / `undefined` | 返回 `true` / `false` |
| **自定义属性**      | 用户自定义                     | ✅ 可用                | ❌ 不可用               |

### 3.2 attr() 与 prop() 对比

```html
<input type="checkbox" name="ch" checked="checked" id="aa" abc="aabbcc"/> aa
<input type="checkbox" name="ch" id="bb" /> bb
```

```javascript
// 固有属性：两者都可用
$("#aa").attr("name");  // "ch"
$("#aa").prop("name");  // "ch"

// Boolean 属性（已设置）
$("#aa").attr("checked");  // "checked"
$("#aa").prop("checked");  // true

// Boolean 属性（未设置）
$("#bb").attr("checked");  // undefined
$("#bb").prop("checked");  // false

// 自定义属性
$("#aa").attr("abc");   // "aabbcc"
$("#aa").prop("abc");   // undefined
```

### 3.3 属性操作方法

| 方法                                        | 说明    |
| ----------------------------------------- | ----- |
| `attr("属性名")` / `prop("属性名")`             | 获取属性值 |
| `attr("属性名","属性值")` / `prop("属性名","属性值")` | 设置属性  |
| `removeAttr("属性名")`                       | 移除属性  |

> **总结：** Boolean 类型属性（checked / selected / disabled）用 `prop()`，其他用 `attr()`。

---

## 4. 操作元素样式

> 来源：`Jquery/07-操作元素的样式.html`

| 方法                           | 说明       | 特点                    |
| ---------------------------- | -------- | --------------------- |
| `attr("class")`              | 获取样式名    |                       |
| `attr("class","样式名")`        | 设置样式     | **会覆盖**原有样式           |
| `addClass("样式名")`            | 添加样式     | **保留**原有样式，相同样式以后定义为准 |
| `css("样式名","值")`             | 设置单个行内样式 | 添加行内 style            |
| `css({"样式名":"值","样式名":"值"})` | 设置多个行内样式 | 对象写法，属性名可加引号          |
| `removeClass("样式名")`         | 移除样式     |                       |

```javascript
// 获取样式名
var cla = $("#conBlue").attr("class");  // "blue larger"

// 覆盖设置（原有样式丢失）
$("#conBlue").attr("class", "green");

// 追加样式（保留原有）
$("#conBlue").addClass("larger");
$("#conBlue").addClass("pink");

// 行内样式
$("#conRed").css("font-size", "40px");
$("#conRed").css({"font-family":"楷体", "color":"green"});

// 移除样式
$("#remove").removeClass("larger");
```

---

## 5. 操作元素内容

> 来源：`Jquery/08-操作元素的内容.html`

| 方法           | 适用元素  | 说明                     |
| ------------ | ----- | ---------------------- |
| `html()`     | 非表单元素 | 获取内容（**含** HTML 标签）    |
| `html("内容")` | 非表单元素 | 设置内容（**识别** HTML 标签）   |
| `text()`     | 非表单元素 | 获取纯文本（**不含** HTML 标签）  |
| `text("内容")` | 非表单元素 | 设置纯文本（**不识别** HTML 标签） |
| `val()`      | 表单元素  | 获取元素值                  |
| `val("值")`   | 表单元素  | 设置元素值                  |

```javascript
// html()：会解析 HTML 标签
$("#html").html("<h2>上海</h2>");   // 显示为二级标题
$("#html").html();                   // "<h2>上海</h2>"

// text()：纯文本，不解析标签
$("#text2").text("<h2>北京</h2>");   // 显示为纯文本 "<h2>北京</h2>"
$("#text2").text();                  // "北京"（不含标签）

// val()：专用于表单元素
$("#op").val();                      // "oop"
$("#op").val("今天天气不错");
```

> **表单元素：** text、password、radio、checkbox、hidden、textarea、select  
> **非表单元素：** div、span、h1~h6、table、tr、td、li、p 等

---

## 6. 创建和添加元素

> 来源：`Jquery/09-创建元素和添加元素.html`

### 6.1 创建元素

```javascript
var p = "<p>这是一个p标签</p>";
console.log($(p));  // JQuery 对象
```

### 6.2 添加子元素

| 方法                      | 说明                 |
| ----------------------- | ------------------ |
| `父元素.prepend(子元素)`      | 父元素内部**最前面**追加     |
| `$(子元素).prependTo(父元素)` | 子元素追加到父元素内部**最前面** |
| `父元素.append(子元素)`       | 父元素内部**最后面**追加     |
| `$(子元素).appendTo(父元素)`  | 子元素追加到父元素内部**最后面** |

```javascript
var span = "<span>小奶狗</span>";
$(".green").prepend(span);         // prepend 前追加
var span2 = "<span>小狼狗</span>";
$(span2).prependTo($(".green"));   // prependTo 前追加

$(".green").append("<span>小奶猫</span>");    // append 后追加
```

### 6.3 添加同级元素

| 方法                | 说明             |
| ----------------- | -------------- |
| `指定元素.before(内容)` | 指定元素**前面**添加同级 |
| `指定元素.after(内容)`  | 指定元素**后面**添加同级 |

```javascript
$(".blue").before("<span class='pink'>女神</span>");
$(".blue").after("<span class='gray'>歌手</span>");
```

> **关键注意：** 如果添加的是**已存在**的元素，该元素会被**剪切**到指定位置；只有新创建元素才是真正"添加"。

---

## 7. 删除元素

> 来源：`Jquery/10-删除元素.html`

| 方法              | 效果                           |
| --------------- | ---------------------------- |
| `指定元素.remove()` | **彻底删除**元素及其子元素（标签 + 内容一起消失） |
| `指定元素.empty()`  | **清空内容**，保留标签本身              |

```javascript
$(".green").remove();  // 标签和内容都删了
$(".blue").empty();    // 标签还在，里面内容清空
```

---

## 8. 遍历元素

> 来源：`Jquery/11-遍历元素.html`

```javascript
$("选择器").each(function(index, element) {
    // index: 序列号，从 0 开始
    // element: 当前 DOM 元素对象
    // this: 也指向当前 DOM 元素
    // $(this): 当前元素的 JQuery 对象
});
```

```javascript
$(".green").each(function(index, element) {
    console.log(index);       // 索引  0, 1, 2, 3
    console.log(element);     // DOM 对象   $(element).text() 元素内容
    console.log(this);        // 同上，等价于 DOM 对象
    console.log($(this));     // JQuery 对象
});
```

---

## 9. JQuery 事件

> 来源：`Jquery/12-ready加载事件.html` `Jquery/13-绑定事件.html`

### 9.1 ready 加载事件

页面 DOM 结构加载完毕后执行，类似原生 JS 的 `load` 事件，**可写多个**。

```javascript
// 标准写法
$(document).ready(function() {
    console.log($("#p1"));
});

// 简写（推荐）
$(function() {
    console.log("ready加载事件...");
});
```

### 9.2 绑定事件

**单事件绑定：**

```javascript
// bind 方式
$("#test").bind("click", function() {
    console.log("世上无难事，只怕有心人");
});

// 直接绑定（推荐）
$("#btntest").click(function() {
    $(this).prop("disabled", true);  // 禁用按钮
});
```

**多事件绑定 — 四种方式：**

```javascript
// 方式1：多事件共用一个函数
$("#btn1").bind("click mouseout", function() {
    console.log("按钮1...");
});

// 方式2：链式绑定不同函数
$("#btn2").bind("click", function() {
    console.log("按钮2被点击了...");
}).bind("mouseout", function() {
    console.log("按钮2移开了...");
});

// 方式3：对象写法绑定不同函数
$("#btn3").bind({
    "click": function() { console.log("按钮3被点击了..."); },
    "mouseout": function() { console.log("按钮3移开了..."); }
});

// 方式4：直接绑定链式
$("#btn4").click(function() {
    console.log("按钮4被点击了...");
}).mouseout(function() {
    console.log("按钮4移开了...");
});
```

### 9.3 事件绑定步骤

```
1. 确定绑定哪些元素 → 获取元素
2. 绑定什么事件 → bind 第一个参数：事件类型
3. 触发后执行什么操作 → bind 第二个参数：回调函数
```

---

## 10. JQuery Ajax

> 来源：`JqueryAjax/01-$.ajax.html` `JqueryAjax/02-$.get和$.post.html` `JqueryAjax/03-$.getJSON.html`

### 10.1 Ajax 的作用

Ajax(Asynchronous JavaScript And XML)的核心作用是**在不刷新整个页面的情况下，与服务器进行异步数据交互**。

| 作用        | 说明                                       |
| --------- | ---------------------------------------- |
| **异步请求**  | 发送 HTTP 请求时不阻塞页面，用户可继续操作（默认 sync: true） |
| **局部刷新**  | 只更新页面的一部分，而非重新加载整个页面，体验更流畅               |
| **无刷新提交** | 表单数据可悄悄提交到后端，无需跳转                        |
| **动态加载**  | 根据用户操作（点击、输入等）实时从服务器获取数据并渲染              |

**对比传统方式：**

|      | 传统表单提交 | Ajax    |
| ---- | ------ | ------- |
| 页面刷新 | 整个页面刷新 | 无需刷新    |
| 用户体验 | 白屏等待   | 无感知交互   |
| 网络开销 | 全页面数据  | 仅传输必要数据 |

### 10.2 JSON 数据格式

JSON（JavaScript Object Notation）是**轻量级数据交换格式**，Ajax 前后端通信的标准载体。

| 要点         | 说明                                              |
| ---------- | ----------------------------------------------- |
| **用途**     | 跨语言数据传输，替代 XML                                  |
| **语法**     | `{}` 对象、`[]` 数组，键必须用双引号                         |
| **值类型**    | 字符串/数字/布尔/数组/对象/null                            |
| **格式限制**   | 无注释、无尾逗号、字符串必须双引号                               |
| **Ajax 中** | `dataType:"json"` -> 返回后自动解析为 JS 对象，直接 `.属性` 访问 |

```json
[
  { "userId": 1, "userName": "zhangsan", "userAge": 18 }
]
```

```javascript
$.ajax({
    dataType: "json",   // 关键：指定返回格式
    success: function(data) {
        console.log(data[0].userName);  // 自动解析，直接访问
    }
});
```

### 10.3 `$.ajax()` — 底层完整方法
```javascript
$.ajax({
    type: "get",              // 请求方式 GET/POST
    url: "js/data.txt",       // 请求地址
    async: true,              // 是否异步，默认 true
    data: {                   // 发送到服务器的数据（JSON 对象）
        uname: "zhangsan"     // 无参数时可不设置
    },
    dataType: "json",         // 预期返回数据类型
    contentType: "",          // 请求头设置
    success: function(data) { // 请求成功回调
        // data 是返回的数据
    },
    error: function() {       // 请求失败回调

    }
});
```

**`dataType` 参数的作用：**

| dataType 设置 | 返回的 data | 说明 |
|-------------|-----------|------|
| 不设置 | 字符串 | 需手动 `JSON.parse(data)` 转换 |
| `"json"` | JSON 对象 | 自动封装成 JSON 对象，可直接使用 |

**完整示例：Ajax 获取数据并渲染到页面**

```javascript
$("#btn").click(function() {
    $.ajax({
        type: "get",
        url: "js/data.txt",
        dataType: "json",
        success: function(data) {
            var ul = $("<ul></ul>");
            for (var i = 0; i < data.length; i++) {
                var user = data[i];
                var li = "<li>" + user.userName + "</li>";
                ul.append(li);
            }
            $("body").append(ul);
        }
    });
});
```

### 10.4 `$.get()` 和 `$.post()` — 快捷方法
本质是 $.ajax({...})里的 type 值：get、post

```javascript
// GET 请求
$.get("请求地址", {请求参数}, function(data) {
    console.log(data);
});

// POST 请求
$.post("请求地址", {请求参数}, function(data) {
    console.log(data);
});
```

 GET vs POST 请求对比

|          | GET                | POST          |
| -------- | ------------------ | ------------- |
| **数据位置** | URL 后面（`?key=val`） | 请求体中，不可见      |
| **数据量**  | 受 URL 长度限制（约 2KB）  | 理论上无限制        |
| **安全性**  | 参数暴露在地址栏           | 相对安全，不显示在 URL |
| **缓存**   | 会被浏览器缓存            | 不会被缓存         |
| **书签**   | 可收藏（参数在 URL 中）     | 不可收藏          |
| **语义**   | 获取数据（查询）           | 提交数据（增删改）     |
| **幂等性**  | 多次请求结果一致           | 多次请求可能不同      |

**一句话：** GET 是去拿东西（快，暴露，可缓存），POST 是去送东西（安全，量大，不可缓存）。

### 10.5 `$.getJSON()` — JSON 专用
专门用来发送 **GET 请求**，并且**自动解析返回的 JSON 数据**
```javascript
$.getJSON("js/data.json", {}, function(d) {
    console.log(d);  // d 已经是 JSON 对象
});

//等价于
$.ajax({ type: "GET", dataType: "json" });
```

> **注意：** `$.getJSON()` 要求返回的数据必须是合法 JSON 格式，否则无法获取到数据。

---

## 11. 知识体系总览

```mermaid
graph TD
    A["JQuery 核心"] --> A1["DOM ↔ JQuery 对象互转"]
    A --> A2["选择器"]
    A --> A3["属性操作 attr/prop"]
    A --> A4["样式操作 addClass/css"]
    A --> A5["内容操作 html/text/val"]
    A --> A6["增删元素 prepend/append/remove/empty"]
    A --> A7["遍历 each"]
    A --> A8["事件 ready/bind"]
    A --> B["JQuery Ajax"]
    B --> B1["$.ajax 完整配置"]
    B --> B2["$.get / $.post 快捷"]
    B --> B3["$.getJSON JSON专用"]

    style A fill:#e8f5e9,stroke:#43a047
    style B fill:#e3f2fd,stroke:#1e88e5
```

---

## 12. 易错知识点汇总

### 12.1 JQuery 未引入

| 易错点 | 正确 | 错误 |
|--------|------|------|
| 使用 `$` 前未引入 JQuery | 先 `<script src="js/jquery-3.4.1.js">` | 直接使用 `$` → 报错 `$ is not defined` ❌ |

### 12.2 attr vs prop

| 易错点 | 正确 | 错误 |
|--------|------|------|
| Boolean 属性用 attr | `$("#cb").prop("checked")` 返回 `true/false` | `$("#cb").attr("checked")` 返回 `checked/undefined` ❌ |
| 自定义属性用 prop | `$("#el").attr("abc")` 可获取 | `$("#el").prop("abc")` 返回 `undefined` ❌ |

### 12.3 添加已存在元素

| 易错点 | 正确理解 |
|--------|---------|
| 以为 append 是"复制" | append 已存在元素是**剪切**操作，原位置消失 |

### 12.4 html vs text

| 易错点 | 正确 | 错误 |
|--------|------|------|
| 设置用户输入的文本 | `$("#div").text(userInput)` 防 XSS | `$("#div").html(userInput)` 如含 `<script>` 会执行 ❌ |

### 12.5 $.getJSON 数据格式

| 易错点 | 正确 | 错误 |
|--------|------|------|
| getJSON 返回非 JSON | 返回数据必须满足 JSON 格式 | 返回普通文本会导致获取不到数据 ❌ |

---

## 13. 知识点辨析

### 13.1 attr() vs prop()

| | attr() | prop() |
|------|------|------|
| 适用范围 | 固有属性 + 自定义属性 | 固有属性 + Boolean 属性 |
| Boolean 属性返回值 | 具体值 / `undefined` | `true` / `false` |
| 推荐使用场景 | 自定义属性、获取初始值 | checked、selected、disabled |

### 13.2 html() vs text()

| | html() | text() |
|------|------|------|
| 识别 HTML 标签 | ✅ 会解析 | ❌ 当纯文本 |
| 获取内容 | 含 HTML 标签 | 纯文本 |
| 安全风险 | 可能 XSS 注入 | 安全 |

### 13.3 remove() vs empty()

| | remove() | empty() |
|------|------|------|
| 标签本身 | 删除 | **保留** |
| 内容 | 删除 | 清空 |
| 子元素 | 删除 | 清空 |

### 13.4 prepend vs append vs before vs after

| 方法 | 位置 |
|------|------|
| `prepend()` | 目标元素**内部最前面** |
| `append()` | 目标元素**内部最后面** |
| `before()` | 目标元素**同级前面** |
| `after()` | 目标元素**同级后面** |

### 13.5 $.ajax vs $.get vs $.getJSON

| | $.ajax | $.get / $.post | $.getJSON |
|------|------|------|------|
| 功能完整度 | 最完整（全部配置） | 快捷封装 | JSON 专用 |
| 参数设置 | 对象形式 | 位置参数 | 位置参数 |
| 错误处理 | ✅ 有 error 回调 | ❌ 无 | ❌ 无 |
| 数据解析 | 可配 dataType | 需手动 | 自动 JSON |

---
### 13.6 事件处理程序 vs 事件绑定

**原生 JS 事件处理程序（day03）：**

| 方式 | 写法 | 特点 |
|------|------|------|
| HTML 事件处理程序 | `onclick="fn()"` | 耦合 HTML，不推荐 |
| DOM 0 级 | `元素.onclick = function(){}` | 同事件多绑时**后者覆盖前者** |
| DOM 2 级 | `元素.addEventListener("click", fn, false)` | 可绑定**多个**、支持 `removeEventListener` 移除 |

```javascript
// DOM 0 级：后者覆盖
btn.onclick = fn1;
btn.onclick = fn2;  // fn1 被覆盖

// DOM 2 级：全保留
btn.addEventListener("click", fn1);
btn.addEventListener("click", fn2);  // 两个都在
btn.removeEventListener("click", fn1); // 可移除
```

**JQuery 事件绑定（day04）：**

| 方式 | 写法 | 特点 |
|------|------|------|
| bind 单事件 | `$("#btn").bind("click", fn)` | 标准绑定 |
| 直接绑定 | `$("#btn").click(fn)` | **推荐**，简洁 |
| bind 多事件共函数 | `.bind("click mouseout", fn)` | 多个事件空格隔开 |
| 直接绑定链式 | `.click(fn).mouseout(fn)` | 链式调用 |

```javascript
$("#btn").click(function() {
    $(this).prop("disabled", true);
});
```

---

> 📁 来源文件目录：`day04-JQuery&Ajax`
