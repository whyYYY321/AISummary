
# JavaScript 事件&BOM&DOM&表单 - 2026-07-07

> 关联：[JavaEE 学习路径](/java/) · [HTML 知识总结](/java/html) · [CSS 知识总结](/java/css) · [JavaScript 基础语法](/java/js-basic)

> 基于 day03-JavaScript之事件&BOM&DOM操作 代码文件 | 包含大纲、易错点、知识点辨析

---

## 1. JS 事件

> 来源：`JS事件/01-事件.html` `JS事件/02-事件处理程序.html` `JS事件/03-常用事件.html`

### 1.1 事件概述与事件流

- **事件（Event）**：用户与网页交互时触发的动作（点击、按键、加载等）
- **事件流**：接收事件的顺序，分为两种模式
- **事件冒泡**（从内到外）：事件由最具体的元素接收，逐级向上传播到 `document`
- **事件捕获**（从外到内）：事件由 `document` 接收，逐级向下传播到具体元素

```html
<body onload="loadWindows()">
</body>
<script>
function loadWindows(){
    console.log("加载...");
}
</script>
```

### 1.2 常用事件

| 事件属性 | 说明 | 触发时机 |
|----------|------|----------|
| `onload` | 加载事件 | 页面或图像加载完毕后立即触发 |
| `onblur` | 失去焦点 | 元素失去焦点时 |
| `onfocus` | 获得焦点 | 元素获得焦点时 |
| `onclick` | 鼠标点击 | 鼠标点击某个对象时 |
| `onchange` | 内容改变 | 用户改变域的内容时 |
| `onmouseover` | 鼠标悬停 | 鼠标移动到某个元素上时 |
| `onmouseout` | 鼠标离开 | 鼠标从某个元素上离开时 |
| `onkeyup` | 按键松开 | 某个键盘的键被松开时 |
| `onkeydown` | 按键按下 | 某个键盘的键被按下时 |

```html
姓名：<input type="text" id="uname" >
<button type="button" onclick="clickBtn()">按钮</button>
<hr >
城市：<select id="city">
    <option>请选择城市</option>
    <option>上海</option>
    <option>北京</option>
</select>
<hr >
<div id="div1">这是一个div</div>
```
```javascript
// onload：页面加载完毕
window.onload = function(){ console.log("页面加载完毕..."); }

var uname = document.getElementById("uname");
// onblur / onfocus：焦点事件
uname.onblur = function(){ console.log("文本框失去焦点..."); }
uname.onfocus = function(){ console.log("文本框获得焦点..."); }

// onclick：鼠标点击
function clickBtn(){ console.log("按钮被点击了..."); }

// onchange：下拉框值改变
document.getElementById("city").onchange = function(){ console.log("下拉框的值改变了..."); }

var div1 = document.getElementById("div1");
// onmouseover / onmouseout：鼠标悬停
div1.onmouseover = function(){ console.log("鼠标悬停..."); }
div1.onmouseout = function(){ console.log("鼠标移开..."); }

// onkeydown / onkeyup：键盘事件
uname.onkeydown = function(){ console.log("按键按下..."); }
uname.onkeyup = function(){ console.log("按键弹起..."); }
```

### 1.3 事件处理程序的三种方式

| 方式 | 说明 | 特点 |
|------|------|------|
| **HTML 事件处理程序** | 在 HTML 标签中直接写 `onclick="fn()"` | 与 HTML 耦合，不推荐 |
| **DOM 0 级事件处理程序** | `元素.onclick = function(){}` | 同一事件只能绑定一个函数（后者覆盖前者） |
| **DOM 2 级事件处理程序** | `元素.addEventListener('event', fn, false)` | 同一事件可绑定多个函数，支持冒泡/捕获控制 |

```html
<!-- HTML事件处理程序 -->
<button onclick="alert('Hello')">按钮</button>

<!-- DOM 0 级 -->
<script>
btn.onclick = function(){ console.log("DOM 0级"); }
// 再次赋值会覆盖上面的
btn.onclick = function(){ console.log("覆盖了"); }
</script>

<!-- DOM 2 级 -->
<script>
btn2.addEventListener('click', function(){ console.log("第一个"); });
btn2.addEventListener('click', fn);   // 不会覆盖
btn2.removeEventListener("click", fn); // 移除事件
</script>
```

---

## 2. BOM 对象

> 来源：`JS Bom对象/01~06`

### 2.1 系统对话框

| 方法                            | 说明                  | 返回值              |
| ----------------------------- | ------------------- | ---------------- |
| `window.alert(msg)`           | 显示带消息和 OK 按钮的警告框    | 无                |
| `window.prompt(msg, default)` | 显示可提示用户输入的对话框       | 用户输入的字符串         |
| `window.confirm(msg)`         | 显示带消息和 OK/取消 按钮的确认框 | `true` 或 `false` |

```html
<button onclick="testAlert()">消息框</button>
<button onclick="testPrompt()">输入框</button>
<button onclick="testConfirm()">确认框</button>
```
```javascript
// 1. 消息框
function testAlert(){ window.alert("Hello"); }

// 2. 输入框：返回用户输入的值
function testPrompt(){
    var uname = window.prompt("请输入用户名：","");
    console.log(uname);
}

// 3. 确认框：返回 true / false
function testConfirm(){
    var flag = confirm("您确认要删除该记录吗？");
    if(flag) { alert("删除成功！"); }
    else     { alert("没事别瞎点..."); }
}
```

### 2.2 窗口操作

| 方法 | 说明 |
|------|------|
| `window.open(url, target)` | 打开新窗口/导航到指定 URL |
| `window.close()` | 关闭当前窗口 |

```javascript
// 打开空白窗口
window.open();
// 打开指定页面（相对路径）
window.open("01-系统对话框.html");
// 打开外部地址
window.open("http://www.baidu.com");
// 指定打开方式（_self 在当前窗口打开）
window.open("http://www.baidu.com", "_self");

// 关闭当前窗口
window.close();
```

### 2.3 时间函数

| 方法                    | 说明                      |
| --------------------- | ----------------------- |
| `setTimeout(fn, ms)`  | 在指定毫秒数后执行函数，返回唯一标识 id   |
| `clearTimeout(id)`    | 通过 id 清除 `setTimeout`   |
| `setInterval(fn, ms)` | 每隔指定毫秒数重复执行函数，返回唯一标识 id |
| `clearInterval(id)`   | 通过 id 清除 `setInterval`  |

```javascript
// setTimeout：延迟执行一次
var id = setTimeout(function(){
    console.log("3秒后执行");
}, 3000);
clearTimeout(id); // 取消

// setInterval：周期执行
var id2 = setInterval(function(){
    console.log("每秒执行");
}, 1000);
clearInterval(id2); // 停止
```

### 2.4 History 对象

| 属性/方法 | 说明 |
|-----------|------|
| `history.length` | 返回浏览器历史列表中的 URL 数量 |
| `history.back()` | 加载前一个 URL（后退） |
| `history.forward()` | 加载下一个 URL（前进） |
| `history.go(n)` | `go(-1)` 后退一页，`go(1)` 前进一页 |

```javascript
// 查看历史记录数量
console.log(window.history.length);

// 后退
window.history.back();
// 前进
window.history.forward();
// 跳转到历史中的相对位置
window.history.go(-1);  // 后退一页
window.history.go(2);   // 前进两页
```

### 2.5 Location 对象

| 属性/方法 | 说明 |
|-----------|------|
| `location.href` | 获取或设置完整的 URL（可跳转） |
| `location.reload()` | 重新加载当前文档（刷新） |
| `location.replace(url)` | 用新文档替换当前文档（**不能后退**） |

```javascript
// 获取当前 URL
var url = window.location.href;
console.log(url);

// 设置 URL → 页面跳转（可后退）
window.location.href = "http://www.baidu.com";

// 替换当前文档（不能后退！）
window.location.replace("01-系统对话框.html");

// 刷新页面
window.location.reload();
```

---

## 3. DOM 操作

> 来源：`JS Dom对象/01~06`

### 3.1 DOM 节点类型

| 节点类型 | 说明          | 示例                         |
| ---- | ----------- | -------------------------- |
| 文档节点 | 整个文档        | `document`                 |
| 元素节点 | 所有 HTML 元素  | `<a>`、`<div>`、`<p>`        |
| 属性节点 | HTML 元素内的属性 | `id`、`href`、`name`、`class` |
| 文本节点 | 元素内的文本      | `hello`                    |
| 注释节点 | HTML 中的注释   | `<!-- 注释 -->`              |

```html
<!-- 对应关系 -->
<div id="div1">          <!-- 元素节点 + 属性节点(id) -->
    <a href="index.html">index</a>  <!-- 元素节点 + 属性节点(href) + 文本节点("index") -->
</div>
```

### 3.2 获取节点

只有根据id获取的是对象，因为id唯一。
根据标签名、样式名、name属性获取的为对象数组，需要遍历。

| 方法                              | 说明                    | 注意                |
| ------------------------------- | --------------------- | ----------------- |
| `getElementById(id)`            | 根据 id 获取 DOM 对象       | id 重复时取第一个        |
| `getElementsByTagName(tag)`     | 根据标签名获取 DOM 对象数组      | 返回 HTMLCollection |
| `getElementsByClassName(class)` | 根据样式名获取 DOM 对象数组      | 返回 HTMLCollection |
| `getElementsByName(name)`       | 根据 name 属性获取 DOM 对象数组 | 常用于表单元素           |

> ⚠️ 操作 DOM 必须在节点初始化完毕后执行，方法：(1) 把 `<script>` 移到 `</body>` 末尾 (2) 使用 `window.onload`

```html
<p id="p1" class="para">这是一个段落<span>文本</span></p>
<p id="p1" class="para">这又是一个段落</p>
<input type="text" name="txt" />
<input type="checkbox" name="hobby" value="游泳" />游泳
<input type="checkbox" name="hobby" value="篮球" />篮球
<input type="checkbox" name="hobby" value="足球" />足球
```
```javascript
// 按 id 获取（id 重复时取第一个）
var p = document.getElementById("p1");

// 按 name 获取（常用于表单）
var hobbys = document.getElementsByName("hobby");

// 按标签名获取
var inputs = document.getElementsByTagName("input");
for(var i = 0; i < inputs.length; i++){
    console.log(inputs[i].type);     // input 的类型
    console.log(inputs[i].value);    // input 的值
    if(inputs[i].type == "checkbox"){
        console.log(inputs[i].checked); // 是否选中
    }
}

// 按 class 获取
var clas = document.getElementsByClassName("para");
console.log(clas.length);
```

### 3.3 创建与插入节点

| 方法                              | 说明                    |
| ------------------------------- | --------------------- |
| `document.createElement(tag)`   | 创建新的元素节点              |
| `document.createTextNode(text)` | 创建文本节点                |
| `element.innerHTML = 'str'`     | 读写元素的 HTML 内容（也可创建节点） |
| `document.write(str)`           | 将字符串写入文档              |
| `parent.appendChild(child)`     | 添加子节点（作为最后一个子节点）      |
| `parent.insertBefore(new, ref)` | 在参考节点之前插入新节点          |
appendChild、insertBefore只能传入节点，不能传入字符串
```javascript
// 创建节点的三种方式
// 方式1：container中添加p节点，p节点添加文本节点，文本节点添加内容    
//       createElement + createTextNode + appendChild
var p = document.createElement("p");
p.appendChild(document.createTextNode("文本"));
div.appendChild(p);

// 方式2：container中添加p节点,p节点直接添加内容    createElement + innerHTML
var p = document.createElement("p");
p.innerHTML = "文本";
div.appendChild(p);

// 方式3：直接container中添加内容    innerHTML 直接拼接    
div.innerHTML += "<p>文本</p>";
```

### 3.4 间接查找节点

| 属性                                           | 说明                |
| -------------------------------------------- | ----------------- |
| `childNodes`                                 | 返回所有子节点数组（含文本节点）  |
| `children`                                   | 返回所有子元素数组（仅元素）    |
| `firstChild` / `firstElementChild`           | 第一个子节点 / 第一个子元素   |
| `lastChild` / `lastElementChild`             | 最后一个子节点 / 最后一个子元素 |
| `nextSibling` / `nextElementSibling`         | 下一个兄弟节点 / 下一个兄弟元素 |
| `previousSibling` / `previousElementSibling` | 上一个兄弟节点 / 上一个兄弟元素 |
| `parentNode` / `parentElement`               | 父节点 / 父元素         |
>不带 `Element`：什么节点都收（文字、注释、标签全算）
  带 `Element`：只认 HTML 标签，自动过滤空白和注释

```html
<ul>
    <li id="red">红色</li><li>绿色</li>
</ul>
```
```javascript
var ul = document.getElementsByTagName("ul")[0];

// 子节点（含文本节点） vs 子元素（仅元素）
console.log(ul.childNodes);   // [text, li#red, text, li, text]
console.log(ul.children);     // [li#red, li]

// 首尾
console.log(ul.firstChild);           // 文本节点（换行）
console.log(ul.firstElementChild);    // <li>红色</li>
console.log(ul.lastChild);            // 文本节点（换行）
console.log(ul.lastElementChild);     // <li>绿色</li>

// 兄弟
var red = document.getElementById("red");
console.log(red.nextSibling);              // 文本节点
console.log(red.nextElementSibling);       // <li>绿色</li>
console.log(red.previousSibling);          // 文本节点
console.log(red.previousElementSibling);   // null

// 父节点
console.log(ul.parentNode);     // <body>...</body>
console.log(ul.parentElement);  // <body>...</body>
```

### 3.5 删除节点

```javascript
// 删除指定元素
var span = document.getElementById("target");    //删除对象
var parent = span.parentElement;    //删除对象的父元素
parent.removeChild(span);    //父元素调用方法删除对象
```

---

## 4. JS 表单

> 来源：`JS表单/01~07`

### 4.1 获取表单
常用：`document.getElementById(id)`

| 方式                            | 示例                                 |
| ----------------------------- | ---------------------------------- |
| `document.表单名称`               | `document.form1`                   |
| `document.getElementById(id)` | `document.getElementById("form1")` |
| `document.forms[表单名称]`        | `document.forms['form1']`          |
| `document.forms[索引]`          | `document.forms[0]`（从 0 开始）        |

### 4.2 获取表单元素

| 方式 | 通用语法 |
|------|----------|
| 通过 id | `document.getElementById("id属性值").value` |
| 通过 `form.元素name` | `表单对象.name属性值.value` |
| 通过 `getElementsByName` | `document.getElementsByName("name属性值")[索引].value` |
| 通过 `getElementsByTagName` | `document.getElementsByTagName("标签名")[索引].value` |

> ⚠️ `getElementsByName` 和 `getElementsByTagName` 返回的是数组（HTMLCollection），需要用 `[索引]` 取具体元素，索引从 0 开始。
> ⚠️`form.元素name` 最简洁，需要先拿到表单对象。

### 4.3 获取单选/多选按钮

```javascript
// 单选按钮 (radio)
var radios = document.getElementsByName("rad");
for (var i = 0; i < radios.length; i++) {
    if (radios[i].checked) {
        console.log(radios[i].value); // 被选中的值
    }
}

// 多选按钮 (checkbox) — 同理遍历 checked
var checkboxs = document.getElementsByName("hobby");
for (var i = 0; i < checkboxs.length; i++) {
    if (checkboxs[i].checked) {
        str += checkboxs[i].value + ",";
    }
}
str = str.subString(0,str.length - 1);
console.log(str);
```

| 选中状态 | 未选中状态 |
|----------|------------|
| `checked='checked'` / `checked` / `checked=true` | 不设 checked 属性或 `checked=false` |

### 4.4 获取下拉选项

| 步骤       | 属性/方法                                |
| -------- | ------------------------------------ |
| 获取下拉框对象  | `getElementById(...)`                |
| 获取所有选项   | `下拉框.options`                        |
| 获取选中项索引  | `下拉框.selectedIndex`                  |
| 获取选中项的值  | `options[index].value` 或 `下拉框.value` |
| 获取选中项的文本 | `options[index].text`                |
| 设置选中项    | `options[index].selected = true`     |

> ⚠️ 若 `<option>` 没有 `value` 属性，则取 option 标签内的文本作为值；有 `value` 则取 `value` 的值

```html
<select id="ufrom" name="ufrom">
    <option value="">请选择</option>
    <option value="beijing" selected="selected">北京</option>
    <option value="shanghai">上海</option>
    <option>深圳</option>   <!-- 没有 value，取值时取文本 "深圳" -->
</select>
```
```javascript
document.getElementById("sub").onclick = function(){
    // 1. 获取下拉框对象
    var ufrom = document.getElementById("ufrom");

    // 2. 获取所有选项
    var opts = ufrom.options;              // HTMLOptionsCollection
    console.log(opts);

    // 3. 获取被选中项的索引
    var index = ufrom.selectedIndex;       // 1

    // 4. 获取被选中项的值（优先取 value 值，无 value 取文本）
    var val = opts[index].value;           // "beijing"
    // 或直接用下拉框.value
    var v2 = ufrom.value;                  // "beijing"

    // 5. 获取被选中项的文本
    var txt = opts[index].text;            // "北京"

    // 6. 设置选中项
    opts[2].selected = true;               // 选中 "上海"    可用于设置初始默认值
};
```

### 4.5 提交表单的三种方式

| 方式 | 实现 | 关键点 |
|------|------|--------|
| 普通 button + onclick | `表单.submit()` | 校验失败直接 `return` |
| submit 按钮 + `onclick="return fn()"` | `return true/false` | 必须返回布尔值 |
| submit 按钮 + 表单 `onsubmit="return fn()"` | `return true/false` | 必须返回布尔值 |

```javascript
// 方式1：普通按钮
function submitForm() {
    if (uname == null || uname.value.trim() == "") return;  // 校验失败，不提交
    document.getElementById("myform").submit();
}

// 方式2/3：submit按钮 | 表单onsubmit
function submitForm2() {
    if (uname == null || uname.value.trim() == "") return false;
    return true;  // 校验通过，允许提交
}
```

### 4.6 表单校验综合示例

```html
<form id='myform' name="myform">
 姓名:<input type="text" id="uname" name="uname" /><br />
 密码:<input type="password" id="upwd" name="upwd" /><br />
 年龄:<input type="radio" name="uage" value="0" checked />小屁孩
      <input type="radio" name="uage" value="1" />你懂得 <br />
 爱好:<input type="checkbox" name="ufav" value="篮球"/>篮球
      <input type="checkbox" name="ufav" value="爬床"/>爬床
      <input type="checkbox" name="ufav" value="代码"/>代码<br />
 来自:<select id="ufrom" name="ufrom">
          <option value="-1" selected>请选择</option>
          <option value="0">北京</option>
          <option value="1">上海</option>
      </select><br />
      <div id="validate" style="color: red;"></div>
      <button type="button" onclick="checkForm();">提交</button>
      <button type="reset" onclick="resetForm();">重置</button>
</form>
```

```javascript
// 快捷函数
function $(id) { return document.getElementById(id); }

// 判断字符串是否为空
function isEmpty(str) {
    if (str == null || str.trim() == "") return true;
    return false;
}

// 重置表单
function resetForm() { $("myform").reset(); }

/**
 * 校验规则：
 *  1. 用户名：不能为空、长度 6-12
 *  2. 密码：不能为空、长度 6-12、不能包含用户名
 *  3. 年龄：必须选 "你懂得"
 *  4. 爱好：至少选一项
 *  5. 来自：必须选择一项
 */
function checkForm() {
    var uname = $("uname").value;
    if (isEmpty(uname)) { $("validate").innerHTML = '用户名不能为空！'; return; }
    if (uname.length < 6 || uname.length > 12) { $("validate").innerHTML = '用户名长度在6-12位之间！'; return; }

    var upwd = $("upwd").value;
    if (isEmpty(upwd)) { $("validate").innerHTML = '密码不能为空！'; return; }
    if (upwd.length < 6 || upwd.length > 12) { $("validate").innerHTML = '密码长度在6-12位之间！'; return; }
    if (upwd.indexOf(uname) >= 0) { $("validate").innerHTML = '密码不能包含用户名！'; return; }

    // 年龄：第二个单选框是否选中
    if (!document.getElementsByName("uage")[1].checked) { $("validate").innerHTML = '年龄必须选择你懂得！'; return; }

    // 爱好：遍历多选框
    var ufavs = document.getElementsByName("ufav");
    var favs = '';
    for (var i = 0; i < ufavs.length; i++) {
        if (ufavs[i].checked) favs += ufavs[i].value + ",";
    }
    if (isEmpty(favs)) { $("validate").innerHTML = '必须选择一项爱好！'; return; }

    // 下拉框
    if ($("ufrom").value == -1) { $("validate").innerHTML = '请选择你的城市！'; return; }

    // 全部通过
    $("validate").innerHTML = '';
    $("myform").action = "http://www.baidu.com";
    $("myform").submit();
}
```

---

## 5. 易错知识点汇总

### 5.1 DOM 操作时机

| 易错点 | 正确 | 错误 |
|--------|------|------|
| 在 DOM 加载前操作元素 | 把 `<script>` 放 `</body>` 前或 `window.onload` | `<head>` 中直接操作 DOM 元素 ❌ |

### 5.2 事件绑定覆盖

| 易错点 | 正确 | 错误 |
|--------|------|------|
| DOM 0级事件多次绑定 | 用 `addEventListener` 绑定多个 | `btn.onclick = fn1; btn.onclick = fn2;` — fn1 被覆盖 ❌ |

### 5.3 其他常见问题

| 易错点 | 说明 |
|--------|------|
| `childNodes` vs `children` | `childNodes` 含文本节点（换行也算），`children` 仅元素节点 |
| `firstChild` vs `firstElementChild` | `firstChild` 可能返回文本节点，`firstElementChild` 返回第一个元素 |
| `location.replace()` 无法后退 | `replace()` 替换历史记录，用户无法回退到原页面 |
| `select.selectedIndex` | 使用 `selectedIndex` 而非 `selectedindex`（注意大小写） |
| `innerHTML` 会覆盖原有内容 | 追加内容时用 `innerHTML += str` 而非 `innerHTML = str` |
| `trim()` 只去首尾空格 | 字符串中间的连续空格不会被去除 |
| `href="javascript:void(0)"` | 伪协议写法，阻止 `<a>` 标签的默认跳转行为 |

---

## 6. 知识点辨析

### 6.1 setTimeout vs setInterval

| | setTimeout | setInterval |
|------|------|------|
| 执行次数 | 延迟后执行**一次** | 每隔指定时间**重复执行** |
| 清除方式 | `clearTimeout(id)` | `clearInterval(id)` |
| 使用场景 | 延迟跳转、延迟提示 | 轮播图、倒计时、实时刷新 |

### 6.2 事件冒泡 vs 事件捕获

| | 事件冒泡 | 事件捕获 |
|------|------|------|
| 传播方向 | 从内到外（具体→文档） | 从外到内（文档→具体） |
| addEventListener 参数3 | `false`（默认） | `true` |

### 6.3 location.href vs location.replace

| | location.href | location.replace |
|------|------|------|
| 跳转方式 | 跳转到新页面 | 替换当前页面 |
| 能否后退 | 可以后退 | **不能后退**（历史记录被替换） |

### 6.4 DOM 0 级 vs DOM 2 级事件

| | DOM 0 级 | DOM 2 级 |
|------|------|------|
| 绑定方式 | `元素.onclick = fn` | `元素.addEventListener('click', fn, false)` |
| 同事件多函数 | 后者覆盖前者 | 可绑定多个，不覆盖 |
| 移除事件 | 赋值为 `null` | `removeEventListener(...)` |
| 冒泡/捕获控制 | 不支持 | 支持（参数3） |

---

> 📁 来源文件目录：`day03-JavaScript之事件&BOM&DOM操作`
