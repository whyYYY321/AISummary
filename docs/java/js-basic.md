# JavaScript 基础语法知识总结 - 2026-07-06

> 关联：[JavaEE 学习路径](/java/) · [HTML 知识总结](/java/html) · [CSS 知识总结](/java/css) · [JS 事件与 BOM/DOM](/java/js-dom)

---

## 1. JS 概述与基本用法

> 来源：`01-基本用法.html` `02-语句和注释.html`

### 1.1 JS 的三种引入方式

| 方式 | 写法 | 说明 |
|------|------|------|
| 行内 JS | `onclick="alert('Hello')"` | 写在 HTML 标签的事件属性上 |
| 内部 JS | `<script> ... </script>` | 写在 HTML 页面的 script 标签中 |
| 外部 JS | `<script src="路径"></script>` | 创建 `.js` 文件通过 src 引入 |

> ⚠️ 如果 script 标签设置了 `src` 属性，标签内的代码无效

### 1.2 放置位置

1. 放在 `head` 标签中
2. 放在 `body` 中
3. 放在 `body` 标签后（**推荐**）

> JS 代码从上往下依次执行，最好等到 HTML 元素执行完毕后再执行 JS 代码

### 1.3 语句与注释

- **语句**：以行为单位，从上往下执行，以分号结尾
- **注释**：
  - 单行：`// 注释内容`
  - 多行：`/* 注释内容 */`

### 1.4 标识符规则

| 规则 | 说明 |
|------|------|
| 组成 | Unicode 字母、`_`、`$`、数字、中文 |
| 禁止 | 不能以数字开头 |
| 禁止 | 不能是关键字和保留字 |
| 区分 | 严格区分大小写 |
| 规范 | 见名知意、驼峰命名 |

---

## 2. 变量与数据类型

> 来源：`03-变量.html` `04-数据类型.html`

### 2.1 变量声明

- 使用 `var` 声明（弱类型，不需指定类型）
- 声明方式：
  - 声明并赋值：`var str = "Hello"`
  - 先声明再赋值：`var str; str = "Hello"`
  - 同时声明多个：`var a=1, b=2, c=10`

### 2.2 变量注意点

| 注意点 | 示例 | 结果 |
|--------|------|------|
| 未赋值 | `var a;` | `undefined` |
| 未声明直接使用 | `console.log(b)` | 报错 `b is not defined` |
| 重复声明 | `var str;` 后 `var str;` | 无效，不报错 |
| 重复声明并赋值 | `var str = "新值"` | 覆盖原值 |
| 动态类型 | `var x = 1; x = true;` | 可任意更改类型 |

### 2.3 变量提升

```javascript
console.log(uname);  // undefined（不会报错）
var uname = "zhangsan";

// 实际执行顺序
var uname;
console.log(uname);
uname = "zhangsan";
```

> ⚠️ 只有用 `var` 声明的变量才会被提升

### 2.4 六种数据类型

| 类型          | 示例                         | 说明               |
| ----------- | -------------------------- | ---------------- |
| `number`    | `1`, `3.14`                | 整数和小数，以 64 位浮点存储 |
| `string`    | `"Hello"`, `'World'`       | 用 `''` 或 `""` 引用 |
| `boolean`   | `true`, `false`            | 布尔值              |
| `undefined` | `var a;`                   | 已声明未赋值           |
| `null`      | `var a = null`             | 空值               |
| `object`    | `{}`, `[]`, `function(){}` | 引用类型             |

### 2.5 undefined 出现的三种情况

1. 声明变量但未赋值
2. 函数有形参但未提供实参
3. 函数没有返回值

### 2.6 null 特性

- `typeof null` 返回 `"object"`
- `null == undefined` 返回 `true`
- `null` 表示空值，`undefined` 表示值不存在

---

## 3. 类型转换与运算符

> 来源：`05-类型转换.html` `06-全等和相等.html`

### 3.1 函数转换

| 函数             | 说明             | 示例                                         | 结果      |
| -------------- | -------------- | ------------------------------------------ | ------- |
| `parseInt()`   | 解析整数，从开头解析到非数字 | `parseInt("123abc")` /`parseInt(a)`        | `123`   |
| `parseFloat()` | 解析浮点，可识别第一个小数点 | `parseInt(a)`/<br>`parseFloat("12.34.56")` | `12.34` |
| 失败返回           | 首个字符不是数字       | `parseInt("abc")`                          | `NaN`   |

### 3.2 显式转换

| 方法 | 说明 | 示例 |
|------|------|------|
| `toString()` | 数字转字符串（null/undefined 不可用） | `(10).toString()` → `"10"` |
| `toFixed(n)` | 保留 n 位小数（四舍五入） | `(1.46).toFixed(1)` → `"1.5"` |
| `Number()` | 整体转数字 | `Number("5.5")` → `5.5` |
| `String()` | 任意值转字符串（含 null/undefined） | `String(null)` → `"null"` |
| `值 + ""` | 快速转字符串 | `true + ""` → `"true"` |

### 3.3 相等与全等

```javascript
var a = 1;     // 数值型
var b = '1';   // 字符串

console.log(a == b);   // true  （只比较值，会做类型转换）
console.log(a === b);  // false （同时比较值和类型）
```

| 运算符 | 名称 | 规则 |
|--------|------|------|
| `==` | 相等 | 比较值，类型不同时自动转换 |
| `===` | 全等 | 比较值和类型，两者都相同才为 true |

---

## 4. 数组

> 来源：`07-数组.html` `08-数组方法.html`

### 4.1 数组定义

```javascript
// 1. 隐式创建
var arr = [1, 'a', true];

// 2. 直接实例化
var arr2 = new Array(1, 2, 3);

// 3. 创建并指定长度
var arr3 = new Array(5);
```

### 4.2 数组特点

- 长度可变（通过 `length` 属性获取和设置）
- 元素类型任意
- 索引从 0 开始，可以越界（越界返回 `undefined`）
- 支持自定义属性（非正整数索引视为属性，不影响长度）

### 4.3 三种遍历方式对比

| 方式         | 语法                                 | 是否遍历数组属性 | 是否遍历 undefined |
| ---------- | ---------------------------------- | :------: | :------------: |
| `for` 循环   | `for(var i=0; i<arr.length; i++)`  |    ❌     |       ✅        |
| `for...in` | `for(var idx in arr)`              |    ✅     |       ❌        |
| `forEach`  | `arr.forEach(function(el, idx){})` |    ❌     |       ❌        |
1. 想要遍历**数组值**：优先 `for` / `forEach` / `for of`
2. 想要遍历**对象属性**：用 `for in` / `Object.keys`
3. `for of`（没提到）：遍历数组值，跳过空位，不遍历自定义属性，开发最常用。

### 4.4 数组常用方法

※※※：push()    reverse()    indexOf()    join()

| 方法                  | 作用                 | 原数组是否改变 |
| ------------------- | ------------------ | :-----: |
| `push()`            | 尾部添加元素             |    ✅    |
| `unshift()`         | 头部添加元素             |    ✅    |
| `pop()`             | 删除最后一项             |    ✅    |
| `shift()`           | 删除第一项              |    ✅    |
| `reverse()`         | 数组翻转               |    ✅    |
| `join(sep)`         | 数组转字符串             |    ❌    |
| `indexOf()`         | 查找元素索引（找不到返回 -1）   |    ❌    |
| `slice(m, n)`       | 截取 [m, n) 子数组      |    ❌    |
| `splice(m, n, ...)` | 从 m 开始删 n 个，可插入新元素 |    ✅    |
| `concat()`          | 合并数组               |    ❌    |

```javascript
var arr = [1, 2, 'a', 3, 'b'];
arr.push('c');           // [1,2,'a',3,'b','c']
arr.unshift(0);          // [0,1,2,'a',3,'b','c']
arr.pop();               // 删除 'c'
arr.shift();             // 删除 0
arr.reverse();           // 翻转
arr.join('-');           // "b-3-a-2-1"
arr.indexOf('a');        // 2
arr.slice(2, 5);         // ['a',3,'b']
arr.splice(1, 2, 'x');   // 从索引1删2个，插入'x'
```

> **📌 join() 应用场景**：`join()` 是数组转字符串的利器，利用不同分隔符可实现各种格式化输出。

| 场景       | 写法                                     | 结果                       |
| -------- | -------------------------------------- | ------------------------ |
| 路径拼接     | `['users','07','report'].join('/')`    | `"users/07/report"`      |
| URL 参数   | `['page=1','limit=20'].join('&')`      | `"page=1&limit=20"`      |
| CSS 类名   | `['btn','btn-primary'].join(' ')`      | `"btn btn-primary"`      |
| 列表转 HTML | `['<li>A</li>','<li>B</li>'].join('')` | `"<li>A</li><li>B</li>"` |
| 日期格式化    | `[2026,7,6].join('-')`                 | `"2026-7-6"`             |
| 重复字符     | `new Array(5).fill('★').join('')`      | `"★★★★★"`                |
| SQL 子句   | `[101,102,103].join(',')`              | `"101,102,103"`          |

> ⚠️ 注意：`[1, null, 3].join(',')` → `"1,,3"`（null/undefined 转为空串）；空数组 `[].join('-')` → `""`

---

## 5. 函数

> 来源：`09-函数.html`

### 5.1 函数定义的三种方式

| 方式            | 语法                                            | 特点         |
| ------------- | --------------------------------------------- | ---------- |
| 函数声明语句        | `function fn() {}`                            | 函数提升       |
| 函数定义表达式       | `var fn = function() {}`                      | 变量提升，赋值不提升 |
| Function 构造函数 | `var fn = new Function('a','b','return a+b')` | 不常用        |

### 5.2 函数参数

- **不支持重载**：同名函数会覆盖
- **实参省略**：对应形参为 `undefined`
- **默认值**：`a = a || "默认值"`
- **值传递**：基本类型传递副本，不影响原变量
- **引用传递**：对象类型传递地址，操作同一对象

```javascript
// 值传递
var n = 10;
function fn(num) { num = 20; }
fn(n);
console.log(n);  // 10（不受影响）

// 引用传递
var obj = { uname: "zhangsan" };
function fn2(o) { o.uname = "lisi"; }
fn2(obj);
console.log(obj.uname);  // "lisi"（被修改）
```

### 5.3 函数作用域

- **JS 只有函数作用域**，没有块级作用域（ES6 之前）
- **就近原则**：局部变量优先于全局变量
- **不加 var 成全局**：函数内未用 `var` 声明的变量自动变为全局变量

```javascript
var bb = 10;  // 全局变量
function abc() {
  var bb = 200;  // 局部变量，与全局无关
  c = 12;        // 没有 var，成为全局变量
}
abc();
console.log(bb);  // 10
console.log(c);   // 12
```

---

## 6. 内置对象

> 来源：`10-内置对象.html`

### 6.1 String 方法

| 方法 | 说明 | 示例 |
|------|------|------|
| `charAt(idx)` | 返回指定位置字符 | `"hello".charAt(1)` → `"e"` |
| `indexOf(chr)` | 返回子串位置（找不到返回 -1） | `"hello".indexOf("l")` → `2` |
| `substr(m, n)` | 从 m 开始取 n 个字符 | `"hello".substr(1, 3)` → `"ell"` |
| `substring(m, n)` | 从 m 到 n（不含 n） | `"hello".substring(1, 3)` → `"el"` |
| `toLowerCase()` | 转小写 | `"Hello".toLowerCase()` → `"hello"` |
| `toUpperCase()` | 转大写 | `"Hello".toUpperCase()` → `"HELLO"` |
| `length`（属性） | 返回字符串长度 | `"hello".length` → `5` |

### 6.2 Math 方法

| 方法 | 说明 |
|------|------|
| `Math.random()` | 返回 [0, 1) 随机数 |
| `Math.ceil(x)` | 向上取整 |
| `Math.floor(x)` | 向下取整 |

### 6.3 Date 方法

```javascript
var date = new Date();
var year  = date.getFullYear();  // 年
var month = date.getMonth();     // 月（0~11，0 表示 1 月）
var day   = date.getDate();      // 日
var hour  = date.getHours();     // 时
var min   = date.getMinutes();   // 分
var sec   = date.getSeconds();   // 秒

date.toLocaleString();  // 转换成本地时间字符串
```

---

## 7. 对象与 JSON

> 来源：`11-对象.html` `12-对象的序列化和反序列化.html`

### 7.1 对象的三种创建方式

| 方式 | 语法 | 说明 |
|------|------|------|
| 字面量 | `var obj = { key: value }` | 最常用 |
| new Object | `var obj = new Object()` | 空对象，后续赋值 |
| Object.create | `var obj = Object.create(proto)` | 以指定对象为原型创建 |

```javascript
// 字面量方式（对象的值可以是任意类型）
var obj = {
  uname: "zhangsan",          // 字符串
  uage: 18,                   // 数值
  islike: true,               // 布尔值
  sayHello: function() {},    // 函数
  cats: ['大毛', '喵喵'],     // 数组
  dog: { name: "张二狗" }     // 对象
};

// 赋值规则
obj.键 = 值;  // 键存在 → 修改；键不存在 → 添加

//通过new Object创建
var 对象名 = new Object(); // 创建一个空的对象 
var obj = new Object(); 
obj.name = 'zs'; 
obj.age = 18; 
console.log(obj);
```

### 7.2 序列化与反序列化

```javascript
// 序列化：对象 → JSON 字符串
var str = JSON.stringify(obj);

// 反序列化：JSON 字符串 → 对象
var obj2 = JSON.parse(str);
```

### 7.3 this 指向

```javascript
// 普通函数调用 → this 指向 window
function test() {
  this.x = 1;  // 相当于定义全局变量 x
}

// 对象方法调用 → this 指向该对象
var o = {
  name: '张三',
  sayHello: function() {
    console.log(this.name);  // "张三"
  }
};
```

---

## 8. 易错知识点汇总

### 8.1 变量相关

| 易错点 | 正确 | 错误 ❌ |
|--------|------|--------|
| 变量提升导致 undefined | 理解 `var` 声明提升机制 | 认为变量未声明也可用 |
| 函数内未加 var | 在函数内始终用 `var` 声明 | `c = 12` 意外创建全局变量 |
| 变量重复声明 | 变量已存在，重新赋值 | 误以为会报错 |

### 8.2 类型相关

| 易错点 | 说明 |
|--------|------|
| `typeof null` 返回 `"object"` | `null` 是原始类型，但 typeof 返回 object，是 JS 的历史遗留 bug |
| `parseInt("123abc")` 不报错 | 解析到非数字字符自动停止，返回 `123` |
| `null` 不能调 `toString()` | `null.toString()` 会报错，要用 `String(null)` |

### 8.3 数组相关

| 易错点     | 说明                                                  |
| ------- | --------------------------------------------------- |
| 数组自定义属性 | 非整数索引被视为属性，不影响 `length`                             |
| 遍历方式差异  | `for` 遍历 undefined，`for...in` 遍历属性，`forEach` 两者都不遍历 |
| 与java对比 | js：var i = 0        java：int i = 0                  |

### 8.4 函数相关

| 易错点 | 说明 |
|--------|------|
| JS 没有函数重载 | 同名函数会覆盖前面的定义 |
| 实参省略 | 形参值为 `undefined`，不是报错 |

---

## 9. 知识点辨析

### 9.1 `==`（相等）vs `===`（全等）

| | `==` | `===` |
|------|------|----------|
| 比较内容 | 只比较值 | 比较值和类型 |
| 类型转换 | 会自动转换类型再比较 | 不转换，类型不同直接 false |
| 示例 | `1 == "1"` → `true` | `1 === "1"` → `false` |

### 9.2 `undefined` vs `null`

|        | `undefined`           | `null`        |
| ------ | --------------------- | ------------- |
| 含义     | 值不存在（未赋值）             | 空值（主动设置）      |
| 出现场景   | 变量未赋值 / 函数无返回值 / 实参未传 | 开发者主动赋值的空对象引用 |
| typeof | `"undefined"`         | `"object"`    |
| 相等性    | `null == undefined`   | `true`（值相等）   |
| 相等性    | `null === undefined`  | `false`（类型不同） |

### 9.3 值传递 vs 引用传递

| | 值传递 | 引用传递 |
|------|------|----------|
| 适用类型 | 基本类型（number, string, boolean） | 引用类型（object, array, function） |
| 传递内容 | 值的副本 | 内存地址 |
| 函数内修改 | 不影响原变量 | 影响原对象 |

### 9.4 三种数组遍历方式

| | `for` 循环 | `for...in` | `forEach` |
|------|:---:|:---:|:---:|
| 遍历属性 | ❌ | ✅ | ❌ |
| 遍历 undefined 元素 | ✅ | ❌ | ❌ |
| 可中断（break） | ✅ | ✅ | ❌ |
| 获取索引 | 自定义下标变量 | `index` 字符串 | 回调第二个参数 |

### 9.5 三种函数定义方式

| | 函数声明 | 函数表达式 | Function 构造 |
|------|------|----------|----------|
| 写法 | `function fn(){}` | `var fn = function(){}` | `new Function('a','return a')` |
| 函数名提升 | ✅ 提升 | ❌ 不提升 | ❌ 不提升 |
| 使用场景 | 全局函数 | 回调、匿名函数 | 动态生成函数 |

### 9.6 三种对象创建方式

| | 字面量 `{}` | `new Object()` | `Object.create()` |
|------|------|----------|----------|
| 写法 | `var o = {k: v}` | `var o = new Object()` | `var o = Object.create(p)` |
| 简洁性 | ✅ 最简洁 | ❌ 较啰嗦 | ❌ 较啰嗦 |
| 指定原型 | ❌ 默认 Object.prototype | ❌ 默认 Object.prototype | ✅ 可指定原型或 null |

---

> 📁 来源文件目录：`JS基础语法`

