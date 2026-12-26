# HTML 知识总结 - 2026-07-04

> 关联：[JavaEE 学习路径](/java/) · [CSS 知识总结](/java/css) · [JavaScript 基础语法](/java/js-basic) · [JS 事件与 BOM/DOM](/java/js-dom)

---

## 1. HTML 概述与基础语法

> 来源：`01-html.html` `02-基础语法.html`

### 1.1 什么是 HTML

- **HTML**（HyperText Markup Language）：超文本**标记语言**
- 不是编程语言，用**标签**来描述网页结构

### 1.2 标签分类

| 类型 | 无属性写法 | 有属性写法 | 示例 |
|------|-----------|-----------|------|
| **单标签** | `<标签名 />` | `<标签名 属性名="属性值" />` | `<br/>`、`<hr/>`、`<meta charset="utf-8" />` |
| **双标签** | `<标签名></标签名>` | `<标签名 属性名="属性值"></标签名>` | `<p></p>`、`<a href="..."></a>` |

> **规则**：双标签成对出现，有始有终。属性间以**空格**隔开。

### 1.3 HTML5 版本声明

```html
<!DOCTYPE html>  <!-- 必须写在文档第一行 -->
```

---

## 2. HTML 文档结构

```html
<!DOCTYPE html>          <!-- ① 版本声明 -->
<html>                   <!-- ② 根标签 -->
  <head>                 <!-- ③ 头部元信息 -->
    <meta charset="utf-8" />
    <title>页面标题</title>        <!-- 标签页标题 & 收藏默认名 -->
    <link rel="stylesheet" href="xxx.css" />
    <script src="xxx.js"></script>
  </head>
  <body>                 <!-- ④ 身体：浏览器可见内容 -->
    Hello World
  </body>
</html>
```

| 结构 | 作用 |
|------|------|
| `<!DOCTYPE html>` | HTML5 声明，第一行 |
| `<html>` | 根元素 |
| `<head>` | 头部：编码、标题、CSS/JS 引入 |
| `<meta charset="utf-8">` | 字符编码 |
| `<title>` | 标签页标题 + 收藏默认名 |
| `<body>` | 页面可见内容 |

---

## 3. 标题与水平线

> 来源：`03-标题和水平线.html`

### 3.1 标题 `<h1>` ~ `<h6>`

- 字号从 `<h1>` 到 `<h6>` 依次减小
- `<h1>` 最重要，会被搜索引擎抓取
- ⚠️ **不建议页面有多个 `<h1>`**，可能进入搜索引擎黑名单
- 超出 `<h6>`（如 `<h999>`）浏览器按普通文本渲染

```html
<h1>一级标题</h1>
<h2>二级标题</h2>
<h3>三级标题</h3>
<h4>四级标题</h4>
<h5>五级标题</h5>
<h6>六级标题</h6>
```

### 3.2 水平线 `<hr>`（单标签）

| 属性 | 说明 | 取值 |
|------|------|------|
| `width` | 宽度 | 百分比 `50%` / 像素 `500px` |
| `align` | 对齐 | `left` / `right` / `center`（默认） |
| `size` | 粗细 | 数值（像素） |

```html
<hr width="50%" align="left" size="5" />
```

### 3.3 `<body>` 标签属性（过时，建议用 CSS）

| 属性 | 说明 | 取值 |
|------|------|------|
| `bgcolor` | 背景颜色 | 颜色名 / rgb / 16进制 |
| `text` | 字体颜色 | 同上 |

---

## 4. 段落与换行

> 来源：`04-段落和换行.html`

### 4.1 `<p>` 段落标签（块级元素，双标签）

- 自动在前后创建空白，独占一行
- `align` 属性：`left`（默认）/ `right` / `center` / `justify`

```html
<p align="center">居中对齐的段落</p>
```

### 4.2 `<br>` / `<br/>` 换行标签（单标签）

- 仅换行，**无额外间距**
- 与 `<p>` 区别：`<p>` 有段落间距，`<br>` 只有换行

---

## 5. 列表

> 来源：`05-列表.html`

### 5.1 无序列表 `<ul>` + `<li>`

```html
<ul type="disc">     <!-- disc(实心圆·默认) | circle(空心圆) | square(实心方块) -->
  <li>项目一</li>
  <li>项目二</li>
</ul>
```

### 5.2 有序列表 `<ol>` + `<li>`

```html
<ol type="A">        <!-- 1(数字·默认) | a | A | i | I -->
  <li>步骤一</li>
  <li>步骤二</li>
</ol>
```

### 5.3 自定义列表 `<dl>` + `<dt>` + `<dd>`

```html
<dl>
  <dt>术语</dt>
  <dd>术语的解释说明</dd>
</dl>
```

---

## 6. 格式化标签

> 来源：`07-格式化标签.html`

| 标签 | 效果 | 语义 |
|------|------|------|
| `<b>` / `<strong>` | **加粗** | strong 有"强调"语义，SEO 更友好 |
| `<i>` / `<em>` | *斜体* | em 有"强调"语义 |
| `<small>` | 小号字 | 附属细则 |
| `<sub>` | 下标 | H₂O |
| `<sup>` | 上标 | X² |
| `<pre>` | 预格式化 | **保留空格和换行**，等宽字体 |

---

## 7. 字符实体

> 来源：`17-字符实体.html`

HTML 中特殊字符需用**字符实体**代替：

| 字符  | 实体       | 说明                         |
| --- | -------- | -------------------------- |
| `<` | `&lt;`   | 小于号 (less than)            |
| `>` | `&gt;`   | 大于号 (greater than)         |
| 空格  | `&nbsp;` | 非换行空格 (non-breaking space) |
| ©   | `&copy;` | 版权符号                       |

```html
&lt;h2&gt;你&nbsp;&nbsp;&nbsp;好&lt;/h2&gt;
&copy; 版权声明
```

> ⚠️ HTML 默认把多个连续空格合并为一个，多个空格必须用 `&nbsp;`。

---

## 8. div 与 span（容器与布局）

> 来源：`06-div和span.html`

### 8.1 `<div>` — 块级元素

- 独占一行，宽度默认 100%
- 最常用容器，配合 CSS 布局
- 可包含块级 + 行内元素

### 8.2 `<span>` — 行内元素

- 不换行，宽度由内容决定
- 常配合 CSS 做文本局部样式
- 只能包含行内元素或文本

### 8.3 对比

| 维度 | 块级 (block) | 行内 (inline) |
|------|-------------|---------------|
| 代表 | `<div>` `<p>` `<hn>` `<ul>` `<table>` `<form>` | `<span>` `<a>` `<img>` `<b>` `<i>` `<input>` |
| 换行 | 独占一行 | 不换行 |
| 宽高 | 可设置 | 不可设置 |
| 包含 | 可含块级+行内 | 只能含行内 |

---

## 9. 超链接 a 标签

> 来源：`08-超链接a标签.html`

```html
<a href="目标地址" target="打开方式">链接文字/图片</a>
```

| 属性 | 说明 | 取值 |
|------|------|------|
| `href` | 目标地址 | URL / 相对路径 / `#id` / `javascript:void(0)` |
| `target` | 打开方式 | `_self`（当前页·默认）/ `_blank`（新标签页） |

```html
<!-- 外部链接 -->
<a href="http://www.baidu.com" target="_blank">百度</a>

<!-- 页面间跳转 -->
<a href="01-html.html">跳转到 01 页面</a>

<!-- 空链接（不跳转） -->
<a href="javascript:void(0)">空链接</a>
```

---

## 10. a 标签实现锚点

> 来源：`09-a标签实现锚点.html`

页面内跳转，常用于目录导航回到顶部等功能。

```html
<!-- ① 定义锚点（目标位置） -->
<a name="top"></a>
<!-- 或用 id -->
<div id="top"></div>

<!-- ② 跳转到锚点 -->
<a href="#top">回到顶部</a>
```

---

## 11. 图片标签

> 来源：`10-图片.html`

```html
<img src="图片路径" alt="替代文本" title="悬停提示" />
```

| 属性 | 说明 |
|------|------|
| `src` | 图片路径（相对/绝对） |
| `alt` | 图片加载失败时的替代文字 |
| `title` | 鼠标悬停时的提示文字 |
| `width` / `height` | 宽高（像素或百分比） |

### 路径规则

| 路径类型 | 示例 | 说明 |
|----------|------|------|
| 相对路径 | `img/logo.png` | 相对于当前 HTML 文件 |
| 相对路径 | `../img/logo.png` | `..` 表示上一级目录 |
| 绝对路径 | `http://xxx.com/img.png` | 网络图片 |

---

## 12. 表格

> 来源：`11-表格.html`

### 12.1 基本结构

```html
<table border="1" width="500" align="center" cellspacing="0" cellpadding="10">
  <tr>             <!-- 行 -->
    <th>表头1</th>  <!-- 表头单元格（加粗居中） -->
    <th>表头2</th>
  </tr>
  <tr>
    <td>数据1</td>  <!-- 普通单元格 -->
    <td>数据2</td>
  </tr>
</table>
```

| 属性 | 说明 |
|------|------|
| `border` | 边框宽度 |
| `width` / `height` | 表格宽高 |
| `align` | 表格对齐 |
| `cellspacing` | 单元格间距 |
| `cellpadding` | 单元格内边距 |

### 12.2 跨列与跨行

```html
<td colspan="2">跨 2 列</td>   <!-- 跨列：水平合并 -->
<td rowspan="2">跨 2 行</td>   <!-- 跨行：垂直合并 -->
```

---

## 13. 表单

> 来源：`12-表单.html`

```html
<form action="提交地址" method="提交方式" enctype="编码类型">
  <!-- 表单控件 input标签-->
</form>
```

| 属性        | 说明     | 取值                                                                   |
| --------- | ------ | -------------------------------------------------------------------- |
| `action`  | 数据提交地址 | URL                                                                  |
| `method`  | 提交方式   | `get` / `post`                                                       |
| `enctype` | 编码类型   | `application/x-www-form-urlencoded`（默认）/ `multipart/form-data`（上传文件） |
| target    | 打开窗口方式 | `_blank  _self`                                                      |

> ⚠️ **提交数据必须设置 `name` 属性**，否则服务器收不到。

---

## 14. input 标签

> 来源：`13-input标签.html`

```html
<input type="类型" name="名称" value="值" />
```

### 14.1 type 取值一览

| type | 说明 | 关键点 |
|------|------|--------|
| `text` | 文本框 | 默认类型 |
| `password` | 密码框 | 输入内容被遮挡 |
| `radio` | 单选框 | ⚠️ 同组必须 `name` 相同 |
| `checkbox` | 复选框 | ⚠️ 同组必须 `name` 相同 |
| `file` | 文件域 | 表单需设 `enctype="multipart/form-data"`，method 为 post |
| `hidden` | 隐藏域 | 用户不可见但会提交 |
| `button` | 普通按钮 | 无默认行为 |
| `submit` | 提交按钮 | 触发表单提交 |
| `reset` | 重置按钮 | 清空表单 |
| `date` | 日期框 | HTML5 新增 |

### 14.2 常用属性

| 属性 | 说明 |
|------|------|
| `value` | 元素的值 |
| `name` | ⚠️ 没有 name **无法提交数据** |
| `readonly="readonly"` | 只读 |
| `maxlength` | 最大输入长度 |
| `disabled="disabled"` | 禁用 |

---

## 15. textarea 与 label 标签

> 来源：`14-textarea标签.html`

### 15.1 textarea（多行文本）

```html
<textarea cols="30" rows="10">默认内容</textarea>
```

| 属性 | 说明 |
|------|------|
| `cols` | 可见宽度（列数） |
| `rows` | 可见行数 |

### 15.2 label 标签

```html
<label for="uname">姓名</label>：
<input type="text" name="uname" id="uname" />
```

- 当 `for` 属性值 = 目标元素的 `id` 值时，**点击 label 自动聚焦到目标元素**

---

## 16. button 标签

> 来源：`15-button标签.html`

同样需要放在form表单内才生效
### 16.1 input 按钮

```html
<input type="button" value="普通按钮" />
<input type="submit" value="提交按钮" />
<input type="reset" value="重置按钮" />
```

### 16.2 button 标签（双标签）

```html
<button type="button">普通按钮</button>
<button type="submit">提交按钮</button>   <!-- 默认 type 就是 submit！ -->
<button type="reset">重置按钮</button>
```

### 16.3 input 按钮 vs button 标签

| 维度 | `<input type="button">` | `<button>` |
|------|------------------------|-------------|
| 标签类型 | 单标签 | 双标签 |
| 内容 | 只能通过 `value` 设文字 | 标签间可放文本/图片/HTML |
| 默认 type | 不适用 | **submit**（提交按钮）⚠️ |

> ⚠️ `<button>` 的默认 type 是 `submit`！如果不写 type，在表单中点击会触发提交。

---

## 17. 下拉框 select

> 来源：`16-下拉框.html`

```html
<select name="city">
  <option value="sh">上海</option>
  <option value="bj" selected>北京</option>   <!-- 默认选中 -->
  <option value="sz" disabled>深圳</option>    <!-- 禁用项 -->
</select>
```

### 17.1 select 属性

| 属性 | 说明 |
|------|------|
| `multiple="multiple"` | 多选 |
| `size` | 可见选项数 |
| `disabled="disabled"` | 禁用整个下拉框 |
| `name` | ⚠️ 必须设置才能提交 |

### 17.2 option 属性

| 属性 | 说明 |
|------|------|
| `selected="selected"` | 默认选中项 |
| `disabled="disabled"` | 禁用某个选项 |
| `value` | 提交给服务器的值；**不设 value 则提交标签内文本** |

---

## 18. 易错知识点汇总

### 18.1 标签书写

| 易错点 | 正确 | 错误 |
|--------|------|------|
| DOCTYPE 写法 | `<!DOCTYPE html>` | `<doctype html>` ❌ |
| 双标签必须闭合 | `<p>内容</p>` | `<p>内容` ❌ |
| 属性空格分隔 | `<hr width="50%" size="5" />` | `<hr width="50%"size="5" />` ❌ |
| 属性值加引号 | `name="uname"` | `name=uname` ❌ |

### 18.2 表单提交

| 易错点 | 说明 |
|--------|------|
| **忘记 name** | 没有 `name` 属性的表单项不会被提交到服务器 |
| 单选框/复选框不同组 | 同组 radio 必须 `name` 相同，同组 checkbox 必须 `name` 相同 |
| 文件上传 | 必须 `enctype="multipart/form-data"` + `method="post"` |
| button 默认 type | `<button>` 默认 type 是 `submit`，表单中不写 type 会意外提交 |

### 18.3 其他

| 易错点 | 说明 |
|--------|------|
| 多个空格 | HTML 默认合并连续空格为一个，需用 `&nbsp;` |
| h1 滥用 | 页面中多个 `<h1>` 可能被搜索引擎拉黑 |
| a 标签空链接 | 用 `javascript:void(0)` 而非 `#`，`#` 会让页面回到顶部 |
| img alt 属性 | 必须写，SEO 和无障碍访问都依赖它 |
| select value | 设了 `value` 提交 value 值，没设则提交标签内文本 |

---

## 19. 知识点辨析

### 19.1 `<b>` vs `<strong>`

| | `<b>` | `<strong>` |
|------|------|----------|
| 效果 | 加粗 | 加粗 |
| 语义 | 无语义，纯样式 | **强调**，有语义，SEO 友好 |

> 同理：`<i>`（纯样式斜体）vs `<em>`（强调斜体）

### 19.2 `<p>` vs `<br>`

| | `<p>` | `<br>` |
|------|------|------|
| 类型 | 块级，双标签 | 单标签 |
| 效果 | 段落间距 + 换行 | 仅换行 |

### 19.3 块级 vs 行内元素

| | 块级 (block) | 行内 (inline) |
|------|-------------|---------------|
| 是否换行 | 是，独占一行 | 否 |
| 宽度 | 默认 100% | 由内容决定 |
| 可设宽高 | 是 | 否 |
| 代表 | div p hn ul ol table form | span a img b i input label button |

### 19.4 `<input type="button">` vs `<button>`

| | input button | button |
|------|-------------|--------|
| 标签类型 | 单标签 | 双标签 |
| 内容 | 仅 `value` 文字 | 可放文本和标签 |
| 默认行为 | 普通按钮 | **自动提交**（type 默认 submit）|

### 19.5 GET vs POST（表单提交）

| | GET | POST |
|------|-----|------|
| 数据位置 | URL 后面（查询字符串） | 请求体中 |
| 可见性 | 地址栏可见 | 不可见 |
| 安全性 | 低 | 较高 |
| 数据量 | 受 URL 长度限制（约 2KB） | 无大小限制 |
| 适用场景 | 搜索、查询 | 登录、上传、新增数据 |

### 19.6 radio vs checkbox

| | radio 单选框 | checkbox 复选框 |
|------|-------------|----------------|
| 选择数 | 同组只能选一个 | 同组可选多个 |
| 共同点 | 都必须通过 `name` 属性分组 | 同左 |

### 19.7 select vs input（下拉框 vs 输入框）

| | select | input |
|------|--------|-------|
| 用途 | 从预设选项中选择 | 用户自由输入 |
| value 规则 | 设 value → 提交 value；没设 → 提交标签内文本 | 提交 `value` 属性值 |

## 20. 标签换行行为总结

> 块级元素 vs 行内元素 完整对照

### 20.1 会换行的标签（块级元素 block）

| 分类 | 标签列表 |
|------|----------|
| 文档结构 | `<html>` `<head>` `<body>` |
| 文本排版 | `<h1>`~`<h6>` `<p>` `<hr>` `<pre>` |
| 列表类 | `<ul>` `<ol>` `<li>` `<dl>` `<dt>` `<dd>` |
| 表格类 | `<table>` `<tr>` `<th>` `<td>` |
| 容器与表单 | `<div>` `<form>` `<select>` |

### 20.2 不会自动换行的标签（行内元素 inline）

| 分类 | 标签列表 |
|------|----------|
| 文本格式化 | `<b>` `<strong>` `<i>` `<em>` `<small>` `<sub>` `<sup>` `<span>` |
| 超链接与媒体 | `<a>` `<img>` |
| 表单控件 | `<input>` `<textarea>` `<button>` `<label>` `<option>` |

### 20.3 速查表

| 是否换行 | 标签列表 |
|----------|----------|
| ✅ **会换行** | `html head body h1~h6 p hr pre ul ol li dl dt dd table tr th td div form select` |
| ❌ **不会换行** | `b strong i em small sub sup span a img input textarea button label option` |

### 20.4 补充规则

| 规则 | 说明 |
|------|------|
| 包裹关系 | 块级可包含块级 + 行内；行内只能含行内或文本 |
| img 特例 | 行内元素但可设置宽高 |
| button 陷阱 | 默认 type = submit |
| br 换行 | 单标签，手动强制换行 |

```html
<!-- ✅ 正确 -->
<div><h1>标题</h1><span>内联</span></div>

<!-- ❌ 错误：a 内不能放 div -->
<a href="#"><div>块级在行内里</div></a>
```

### 20.5 手动换行 vs 自动换行

| 方式 | 标签 | 效果 |
|------|------|------|
| **自动换行** | 块级元素 | 标签自带换行 |
| **手动换行** | `<br>` | 仅换行，无间距 |
| **手动段落** | `<p>` | 换行 + 段落间距 |

---

## 21. 标签常用属性汇总

> 按标签类型整理最常用属性，便于快速查阅

### 21.1 文档结构类

| 标签 | 属性 | 说明 | 取值示例 |
|------|------|------|----------|
| `<html>` | `lang` | 页面语言 | `"zh-CN"` `"en"` |
| `<head>` | — | 无常用属性 | — |
| `<meta>` | `charset` | 字符编码 | `"utf-8"` |
| | `name` / `content` | 元信息名称与内容 | 自定义 |
| `<title>` | — | 纯文本，无属性 | — |
| `<link>` | `rel` | 关系 | `"stylesheet"` |
| | `href` | 资源路径 | CSS 文件路径 |
| `<script>` | `src` | JS 文件路径 | JS 文件路径 |
| | `type` | 脚本类型 | `"text/javascript"` |

### 21.2 文本排版类

| 标签 | 属性 | 说明 | 取值示例 |
|------|------|------|----------|
| `<h1>`~`<h6>` | `align` ⚠️ | 对齐（已过时） | `left` `center` `right` |
| `<p>` | `align` ⚠️ | 对齐（已过时） | `left` `center` `right` `justify` |
| `<hr>` | `width` | 宽度 | `50%` `500px` |
| | `align` | 对齐 | `left` `right` `center` |
| | `size` | 粗细 | 数值 |
| `<br>` | — | 单标签，无属性 | — |
| `<pre>` | — | 预格式化文本 | — |

### 21.3 列表类

| 标签 | 属性 | 说明 | 取值示例 |
|------|------|------|----------|
| `<ul>` | `type` | 项目符号 | `disc` `circle` `square` |
| `<ol>` | `type` | 编号类型 | `1` `a` `A` `i` `I` |
| | `start` | 起始序号 | 数值 |
| `<li>` | `value` | 序号值 | 数值 |
| `<dl>` / `<dt>` / `<dd>` | — | 无常用属性 | — |

### 21.4 格式化标签

> `<b>` `<strong>` `<i>` `<em>` `<small>` `<sub>` `<sup>` 均无常用属性，功能由标签本身决定。

### 21.5 容器类

| 标签 | 属性 | 说明 |
|------|------|------|
| `<div>` | — | 块级容器，布局通过 CSS 实现 |
| `<span>` | — | 行内容器，样式通过 CSS 实现 |

### 21.6 超链接与媒体

| 标签 | 属性 | 说明 | 取值示例 |
|------|------|------|----------|
| `<a>` | `href` | 目标地址 | URL / `#id` / `javascript:void(0)` |
| | `target` | 打开方式 | `_self` / `_blank` |
| | `name` | 锚点名称（已过时，推荐 id） | 自定义 |
| `<img>` | `src` | **必填** 图片路径 | 相对 / 绝对路径 |
| | `alt` | **必填** 替代文本 | 描述文字 |
| | `title` | 悬停提示 | 提示文字 |
| | `width` / `height` | 宽高 | 像素或百分比 |

### 21.7 表格类

| 标签 | 属性 | 说明 | 取值示例 |
|------|------|------|----------|
| `<table>` | `border` | 边框宽度 | 数值（像素） |
| | `width` / `height` | 宽高 | 像素或百分比 |
| | `align` ⚠️ | 表格对齐（已过时） | `left` `center` `right` |
| | `cellspacing` | 单元格间距 | 数值 |
| | `cellpadding` | 单元格内边距 | 数值 |
| `<tr>` | `align` | 行内内容对齐 | `left` `center` `right` |
| `<th>` / `<td>` | `colspan` | 跨列（水平合并） | 数值 |
| | `rowspan` | 跨行（垂直合并） | 数值 |
| | `width` | 单元格宽度 | 数值 |

### 21.8 表单类

| 标签 | 属性 | 说明 | 取值示例 |
|------|------|------|----------|
| `<form>` | `action` | 提交地址 | URL |
| | `method` | 提交方式 | `get` / `post` |
| | `enctype` | 编码类型 | `multipart/form-data`（上传文件时必设） |
| `<input>` | `type` | 控件类型 | `text` `password` `radio` `checkbox` `file` `hidden` `button` `submit` `reset` `date` |
| | `name` | **⚠️ 必填** 表单提交名 | 自定义 |
| | `value` | 控件值 | 自定义 |
| | `readonly` | 只读 | `readonly` |
| | `maxlength` | 最大输入长度 | 数值 |
| | `disabled` | 禁用 | `disabled` |
| | `placeholder` | 占位提示文本 | 提示文字 |
| `<textarea>` | `cols` | 可见宽度（列数） | 数值 |
| | `rows` | 可见行数 | 数值 |
| | `name` | 表单提交名 | 自定义 |
| | `disabled` | 禁用 | `disabled` |
| `<button>` | `type` | 按钮类型 | `button` / `submit`（**默认**） / `reset` |
| | `disabled` | 禁用 | `disabled` |
| `<select>` | `name` | **⚠️ 必填** 表单提交名 | 自定义 |
| | `multiple` | 多选 | `multiple` |
| | `size` | 可见选项数 | 数值 |
| | `disabled` | 禁用整个下拉框 | `disabled` |
| `<option>` | `value` | 提交值（**不设则提交标签内文本**） | 自定义 |
| | `selected` | 默认选中 | `selected` |
| | `disabled` | 禁用某个选项 | `disabled` |
| `<label>` | `for` | 关联元素的 id | 目标元素的 id 值 |

---

> 📁 来源文件目录：`html/` 下 01~17 号 HTML 文件
