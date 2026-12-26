
# Bootstrap & LayUI - 2026-07-10

> 关联：[JavaEE 学习路径](/java/) · [HTML 知识总结](/java/html) · [CSS 知识总结](/java/css) · [JQuery & Ajax](/java/jquery-ajax)

> 基于 day05-Bootstrap&LayUI 代码文件 | 两大前端 UI 框架学习

---

## 1. Bootstrap 概述与入门

> 来源：`BootStrap/01-BootStrap的页面模板.html` `BootStrap/bootstrap/`

### 1.1 Bootstrap 简介
- **Bootstrap** 是 Twitter 开源的前端 UI 框架，基于 HTML、CSS、JavaScript
- 提供一系列 CSS 样式和 JS 插件，快速构建响应式页面
- 核心：栅格系统、预定义样式、组件、JavaScript 插件

### 1.2 标准 HTML 模板
```html
<!DOCTYPE html>
<html lang="en">
  <head>
     <meta charset="utf-8">
     <!-- IE 兼容模式：使用最新的渲染模式 -->
     <meta http-equiv="X-UA-Compatible" content="IE=edge">
     <!-- 响应式视口设置 -->
     <meta name="viewport" content="width=device-width, initial-scale=1">
     <title>Bootstrap的HTML标准模板</title>
     <!-- 载入 Bootstrap 核心 CSS -->
     <link href="bootstrap/css/bootstrap.min.css" rel="stylesheet">
  </head>
  <body>
    <h1>Hello, world!</h1>
    <!-- Bootstrap JS 依赖 jQuery，必须先引入 jQuery -->
    <script src="js/jquery-3.4.1.js"></script>
    <!-- 引入 Bootstrap 核心 JS -->
    <script src="bootstrap/js/bootstrap.min.js"></script>
  </body>
</html>
```

| meta 属性 | 说明 |
|-----------|------|
| `X-UA-Compatible` | 设置 IE 使用最新渲染模式 |
| `viewport` | `width=device-width` 视区宽度 = 设备宽度；`initial-scale=1` 初始缩放比 = 1 |

> ⚠️ **注意事项**：Bootstrap 的 JS 插件依赖于 jQuery，必须在 Bootstrap JS 之前引入 jQuery；否则插件无法正常工作。

---

## 2. 布局容器

> 来源：`BootStrap/02-布局容器.html`

| 类名 | 说明 | 行为 |
|------|------|------|
| `.container` | 固定宽度容器 | 响应式，不同屏幕宽度下自动调整固定宽度（两侧留白） |
| `.container-fluid` | 100% 宽度容器 | 占据全部视口宽度 |

```html
<div class="container">固定宽度，响应式布局</div>
<div class="container-fluid">100%宽度，铺满全屏</div>
```

---

## 3. 栅格网格系统

> 来源：`BootStrap/03-栅格网格系统.html`

### 3.1 基本结构
- 容器 → 行（`.row`）→ 列（`.col-*-*`）
- 每一行被均分为 **12 列**
- 列总和不能超过 12，超过部分自动换行

### 3.2 屏幕尺寸分类
| 类名前缀 | 屏幕尺寸 | 阈值 |
|---------|---------|------|
| `col-xs-*` | 超小屏（手机） | < 768px |
| `col-sm-*` | 小屏（平板） | ≥ 768px |
| `col-md-*` | 中屏（桌面） | ≥ 992px |
| `col-lg-*` | 大屏（大桌面） | ≥ 1200px |

### 3.3 列操作
列组合    列偏移    列排序    列嵌套    响应式组合
```html
<!-- 列组合 -->
<div class="row">
  <div class="col-md-4">4</div>
  <div class="col-md-8">8</div>
</div>

<!-- 列偏移：col-md-offset-* 向右移动指定列数 -->
<div class="col-md-1 col-md-offset-1">1</div>

<!-- 列排序：push 往后推，pull 往前拉 -->
<div class="col-md-1 col-md-push-3">1往后推3列</div>
<div class="col-md-1 col-md-pull-2">1往前拉2列</div>

<!-- 列嵌套：列内再放 .row 继续分列 -->
<div class="col-md-6">
  <div class="row">
    <div class="col-md-6">嵌套列</div>
  </div>
</div>

<!-- 响应式组合 -->
<div class="col-md-3 col-sm-6">3</div>
```

> ⚠️ **注意事项**：列偏移和列宽之和不能超过 12，否则会断行换行。

---

## 4. 常用 CSS 样式

> 来源：`BootStrap/04-常用样式.html` `BootStrap/05-常用样式.html`

### 4.1 标题与文本
| 样式类 | 说明 |
|--------|------|
| `.h1` ~ `.h6` | 为非标题元素设置标题样式 |
| `<small>` / `.small` | 副标题 |
| `.lead` | 突出强调段落（增大字号、加粗） |

### 4.2 文本颜色强调
| 类名 | 颜色 | 语义 |
|------|------|------|
| `.text-muted` | 浅灰 #999 | 提示 |
| `.text-primary` | 蓝 #428bca | 主要 |
| `.text-success` | 浅绿 #3c763d | 成功 |
| `.text-info` | 浅蓝 #31708f | 通知信息 |
| `.text-warning` | 黄 #8a6d3b | 警告 |
| `.text-danger` | 褐 #a94442 | 危险 |

### 4.3 文本对齐
| 类名 | 效果 |
|------|------|
| `.text-left` | 左对齐 |
| `.text-center` | 居中对齐 |
| `.text-right` | 右对齐 |
| `.text-justify` | 两端对齐 |

### 4.4 列表样式
| 类名 | 说明 |
|------|------|
| `.list-unstyled` | 去点列表 |
| `.list-inline` | 内联列表（水平排列） |
| `.dl-horizontal` | 水平定义列表 |

### 4.5 代码样式
| 标签                             | 说明                 |
| ------------------------------ | ------------------ |
| `<code>`                       | 单行内联代码             |
| `<pre>`                        | 多行块代码              |
| `<pre class="pre-scrollable">` | 可滚动代码块（最大高度 340px） |
| `<kbd>`                        | 用户输入/快捷键           |

### 4.6 表格样式
| 类名                                                               | 说明     |
| ---------------------------------------------------------------- | ------ |
| `.table`                                                         | 基础表格样式 |
| `.table-bordered`                                                | 添加边框   |
| `.table-striped`                                                 | 隔行变色   |
| `.table-hover`                                                   | 悬停高亮   |
| `.table-condensed`                                               | 紧凑表格   |
| 行颜色：`class="active"` / `success` / `warning` / `danger` / `info` | 行背景色   |

---

## 5. 表单控件

> 来源：`BootStrap/06-表单控件.html`

### 5.1 表单元素样式
| 元素 | 样式类 | 说明 |
|------|--------|------|
| 文本框 | `.form-control` | 通用表单样式 |
| 下拉框 | `.form-control` | 配合 `multiple` 多选 |
| 文本域 | `.form-control` | 多行文本 |
| 复选框/单选框 | `.checkbox` / `.radio` | 垂直显示 |
| 复选框/单选框 | `.checkbox-inline` / `.radio-inline` | 水平显示 |

### 5.2 控件大小
| 类名 | 尺寸 |
|------|------|
| `.input-lg` | 大尺寸 |
| 默认 | 正常尺寸 |
| `.input-sm` | 小尺寸 |

### 5.3 按钮
| 类名 | 说明 |
|------|------|
| `.btn` | 基础按钮样式 |
| `.btn-default` / `.btn-primary` / `.btn-success` | 默认/主要/成功 |
| `.btn-info` / `.btn-warning` / `.btn-danger` | 信息/警告/危险 |
| `.btn-link` | 链接按钮 |
| `.btn-lg` / `.btn-sm` / `.btn-xs` | 大/小/迷你按钮 |
| `.disabled` 或 `disabled="disabled"` | 禁用状态 |

> 按钮支持多标签使用，`<a>`、`<span>`、`<div>` 添加 `.btn` 类名即可呈现按钮效果。

---

## 6. 表单布局

> 来源：`BootStrap/07-表单布局.html`

| 布局类型 | 类名 | 说明 |
|---------|------|------|
| 水平表单 | `.form-horizontal` | 标签和控件水平排列，结合栅格布局 |
| 内联表单 | `.form-inline` | 表单元素同行显示 |

```html
<!-- 水平表单 -->
<form class="form-horizontal">
  <div class="form-group">
    <label class="control-label col-md-2">姓名</label>
    <div class="col-md-8">
      <input type="text" class="form-control" />
    </div>
  </div>
</form>

<!-- 内联表单 -->
<form class="form-inline">
  <div class="form-group">
    <label>姓名</label>
    <input type="text" class="form-control" />
  </div>
</form>
```

---

## 7. 组件与插件

> 来源：`BootStrap/08-缩略图.html` `BootStrap/09-面板.html` `BootStrap/10-导航.html` `BootStrap/11-下拉菜单.html` `BootStrap/12-模态框.html`

### 7.1 缩略图 (`.thumbnail`)
- 用于图片、视频、文本的网格展示
- 常与栅格系统结合使用
- 缩略图内可包含标题、描述、按钮

### 7.2 面板 (`.panel`)
| 类名                                                    | 说明    |
| ----------------------------------------------------- | ----- |
| `.panel`                                              | 基础面板  |
| `.panel-default` / `.panel-warning` / `.panel-info` 等 | 主题色面板 |
| `.panel-heading`                                      | 面板头部  |
| `.panel-body`                                         | 面板主体  |

### 7.3 导航
| 类名                | 说明            |
| ----------------- | ------------- |
| `.nav .nav-tabs`  | 标签式导航         |
| `.nav .nav-pills` | 胶囊式导航         |
| `.breadcrumb`     | 面包屑导航         |
| `.pagination`     | 分页导航          |
| `.pager`          | 翻页导航（上一页/下一页） |

### 7.4 下拉菜单
```html
<div class="dropdown">
  <button class="btn btn-default dropdown-toggle" data-toggle="dropdown">
    喜欢的频道 <span class="caret"></span>
  </button>
  <ul class="dropdown-menu">
    <li class="dropdown-header"> -- 标题 --</li>
    <li><a href="#">选项</a></li>
    <li class="divider"></li>  <!-- 分割线 -->
    <li class="active">激活项</li>
    <li class="disabled">禁用项</li>
  </ul>
</div>
```
- `.dropup` 向上弹起
- `.dropdown-menu-right` 右对齐

### 7.5 模态框 (Modal)
```html
<!-- data 属性触发 -->
<button data-toggle="modal" data-target="#myModal">打开模态框</button>

<!-- JavaScript 触发 -->
$("#myModal").modal("show");   // 打开
$("#myModal").modal("hide");   // 关闭
```

| 结构               | 说明                               |
| ---------------- | -------------------------------- |
| `.modal`         | 模态框容器                            |
| `.modal-dialog`  | 对话框                              |
| `.modal-content` | 内容区                              |
| `.modal-header`  | 头部（含关闭按钮 `data-dismiss="modal"`） |
| `.modal-body`    | 主体                               |
| `.modal-footer`  | 底部                               |
| `.fade`          | 过渡动画                             |

---

## 8. LayUI 概述与入门

> 来源：`LayUI/01-layui的使用.html` `LayUI/layui-v2.5.6/`

### 8.1 LayUI 简介
- **LayUI** 是一套经典模块化前端 UI 框架
- 采用自身模块规范编写，遵循原生 HTML/CSS/JS 开发方式
- 核心：模块化加载、丰富的 UI 组件、开箱即用

### 8.2 引入方式
```html
<!-- LayUI 核心 CSS -->
<link rel="stylesheet" href="layui/css/layui.css" />
<!-- LayUI 核心 JS（模块化引入，非传统 script src） -->
<script src="layui/layui.js"></script>

<!-- 模块化使用 -->
<script>
layui.use(['layer', 'form'], function(){
  var layer = layui.layer
      ,form = layui.form;
  layer.msg('Hello World');
});
</script>
```

> ⚠️ **注意事项**：LayUI 采用模块化加载，使用 `layui.use()` 加载指定模块后，通过 `layui.模块名` 获取模块对象。

---

## 9. LayUI 布局与栅格

> 来源：`LayUI/02-布局容器.html` `LayUI/03-栅格系统.html`

### 9.1 布局容器
| 类名                 | 说明           |
| ------------------ | ------------ |
| `.layui-container` | 固定宽度，两侧留白    |
| `.layui-fluid`     | 100% 宽度，占据全屏 |

### 9.2 栅格系统
| 规则                      | 说明                     |
| ----------------------- | ---------------------- |
| `.layui-row`            | 定义行                    |
| `.layui-col-md*`        | 定义列（`*`为列数，共 12 列）     |
| 响应式前缀                   | `xs`、`sm`、`md`、`lg` 四种 |
| `.layui-col-space*`     | 列边距（`*`为 1~30 px 值）    |
| `.layui-col-md-offset*` | 列偏移（向右移动指定列数）          |

```html
<div class="layui-container">
  <div class="layui-row">
    <div class="layui-col-md5">5/12</div>
    <div class="layui-col-md7">7/12</div>
  </div>
  <!-- 列边距 -->
  <div class="layui-row layui-col-space20">
    <div class="layui-col-md4"><div style="background:hotpink">4</div></div>
    <div class="layui-col-md4"><div style="background:indianred">4</div></div>
    <div class="layui-col-md4"><div style="background:powderblue">4</div></div>
  </div>
  <!-- 列偏移 -->
  <div class="layui-col-md4 layui-col-md-offset4">向右偏移4列</div>
  <!-- 列嵌套：列内可无限嵌套 -->
  <div class="layui-col-md6">
    <div class="layui-row">
      <div class="layui-col-md3">内部列</div>
      <div class="layui-col-md5">内部列</div>
    </div>
  </div>
</div>
```

---

## 10. LayUI 按钮与导航

> 来源：`LayUI/04-按钮.html` `LayUI/05-导航.html`

### 10.1 按钮
| 类名                                                  | 说明       |
| --------------------------------------------------- | -------- |
| `.layui-btn`                                        | 基础按钮     |
| `.layui-btn-primary`                                | 原始按钮（白底） |
| `.layui-btn-normal`                                 | 百搭按钮     |
| `.layui-btn-warm`                                   | 暖色按钮     |
| `.layui-btn-danger`                                 | 警告按钮     |
| `.layui-btn-disabled`                               | 禁用按钮     |
| `.layui-btn-lg` / `.layui-btn-sm` / `.layui-btn-xs` | 大/小/迷你尺寸 |
| `.layui-btn-radius`                                 | 圆角按钮     |
| `<i class="layui-icon">&#xe608;</i>`                | 图标按钮     |

### 10.2 导航
| 类名                                           | 说明                                  |
| -------------------------------------------- | ----------------------------------- |
| `.layui-nav`                                 | 水平导航                                |
| `.layui-nav .layui-nav-tree`                 | 垂直导航                                |
| `.layui-nav .layui-nav-tree .layui-nav-side` | 侧边导航                                |
| `.layui-nav-item`                            | 导航子项                                |
| `.layui-this`                                | 当前选中项                               |
| `.layui-nav-child`                           | 二级菜单                                |
| 主题色：`.layui-bg-molv` / `-cyan` / `-blue`     | 设置导航背景色                             |
| `.layui-breadcrumb`                          | 面包屑导航，通过 `lay-separator="-"` 自定义分隔符 |

> 导航依赖 `element` 模块，需在 `layui.use('element')` 中初始化。

---

## 11. LayUI 选项卡与表格

> 来源：`LayUI/06-选项卡.html` `LayUI/07-表格.html`

### 11.1 选项卡
| 类名                      | 风格       |
| ----------------------- | -------- |
| `.layui-tab`            | 默认风格     |
| `.layui-tab-brief`      | 简洁风格     |
| `.layui-tab-card`       | 卡片风格     |
| `lay-allowClose="true"` | 允许删除 Tab |

```html
<div class="layui-tab">
  <ul class="layui-tab-title">
    <li class="layui-this">网站设置</li>
    <li>用户管理</li>
  </ul>
  <div class="layui-tab-content">
    <div class="layui-tab-item layui-show">内容1</div>
  </div>
</div>
```
> 选项卡也依赖 `element` 模块。

### 11.2 表格
| 属性                                | 说明        |
| --------------------------------- | --------- |
| `.layui-table`                    | 基础表格样式    |
| `lay-even`                        | 隔行换色      |
| `lay-skin="line"` / `row` / `nob` | 行/列/无边框风格 |
| `lay-size="sm"` / `lg`            | 小/大尺寸     |

---

## 12. LayUI 表单

> 来源：`LayUI/08-表单.html`

### 12.1 表单基础
- 外层容器设置 `class="layui-form"` 标识表单元素块
- `layui-form-pane` 设定方框风格
- `lay-verify` 验证类型（`required` 必填）
- `lay-ignore` 跳过美化渲染，保留系统风格

### 12.2 表单元素
| 元素                    | 说明      |
| --------------------- | ------- |
| `.layui-input`        | 文本框通用样式 |
| `.layui-input-block`  | 占据全部宽度  |
| `.layui-input-inline` | 占据部分宽度  |
| `.layui-form-label`   | 标签样式    |
| `.layui-form-item`    | 行区块结构   |
| `.layui-textarea`     | 文本域样式   |

### 12.3 下拉选择框
- `selected` 默认选项，`disabled` 禁用
- `optgroup` 标签分组
- `lay-search` 开启搜索匹配

### 12.4 复选框
- `title` 属性自定义文本
- `lay-skin="primary"` 原始风格
- `checked` 默认选中

### 12.5 开关
- 设置 `lay-skin="switch"` 将复选框变成开关风格
- `lay-text="打开\|关闭"` 自定义开关文本

### 12.6 单选框
- `title` 文本，`checked` 默认选中，`disabled` 禁用

```html
<form class="layui-form layui-form-pane">
  <div class="layui-form-item">
    <label class="layui-form-label">标题</label>
    <div class="layui-input-inline">
      <input type="text" required lay-verify="required" class="layui-input" />
    </div>
  </div>
</form>
```

> 表单模块需加载：`layui.use('form', function(){ var form = layui.form; })`

---

## 13. LayUI 弹出层 (layer)

> 来源：`LayUI/09-弹出层.html`

### 13.1 使用方式
两种方式：
1. **独立组件**：加载 jQuery + layer.js + layer.css
2. **LayUI 模块化**：`layui.use('layer', function(){ var layer = layui.layer; })`

### 13.2 layer 类型
| type | 类型       | 说明          |
| ---- | -------- | ----------- |
| 0    | 信息框      | 默认，纯文本或HTML |
| 1    | 页面层      | 自定义 HTML 内容 |
| 2    | iframe 层 | 嵌入 URL 页面   |
| 4    | tips 层   | 吸附元素提示      |

### 13.3 常用方法
```javascript
layer.msg('提示信息');                      // 简单提示
layer.alert('警告信息', {icon: 2});          // 警告框
layer.msg('加载中...', function(){ });       // 带回调
layer.load(2);                              // 加载动画
layer.confirm('确认吗？', function(index){   // 确认框
  layer.close(index);
});
layer.open({ type: 1, content: '<div>Hello</div>' });  // 自定义弹出层
```

---

## 14. LayUI 日期时间选择器

> 来源：`LayUI/10-日期与时间选择.html`

### 14.1 基本用法
```javascript
layui.use('laydate', function(){
  var laydate = layui.laydate;
  laydate.render({ elem: '#id' });
});
```

### 14.2 选择器类型
| type 值     | 说明        |
| ---------- | --------- |
| `year`     | 年选择器      |
| `month`    | 年月选择器     |
| `date`（默认） | 年月日选择器    |
| `time`     | 时分秒选择器    |
| `datetime` | 年月日时分秒选择器 |

### 14.3 自定义配置
```javascript
laydate.render({
  elem: '#id',
  format: 'yyyy/MM月dd日',   // 自定义日期格式
  value: '2018-08-18',       // 初始值
  value: new Date(1534766888000)  // 时间戳
});
```

---

## 15. LayUI 分页 (laypage)

> 来源：`LayUI/11-分页.html`

```javascript
laypage.render({
  elem: 'page',         // 容器 ID，不需加 #
  count: 100,           // 总数据量（一般从服务器获取）
  limit: 5,             // 每页显示条数
  limits: [5, 10, 20],  // 每页条数选择项
  groups: 10,           // 连续显示的页码数
  layout: ['prev', 'page', 'next', 'limit', 'count'],  // 自定义排版
  jump: function(obj, first){
    // obj.curr 当前页, obj.limit 每页条数
    if(!first){ /* 非首次执行，请求数据 */ }
  }
});
```

---

## 16. LayUI 数据表格 (table)

> 来源：`LayUI/12-数据表格.html` `LayUI/13-数据表格.html`

### 16.1 三种渲染方式
| 方式         | 说明                                                      |
| ---------- | ------------------------------------------------------- |
| **方法渲染**   | `table.render({ elem:'#id', url:'...', cols:[[...]] })` |
| **自动渲染**   | 在 `<table>` 标签设置 `lay-data` 属性                          |
| **转换静态表格** | `table.init('filter', { height: 315 })`                 |

### 16.2 表头列配置
| 属性 | 说明 |
|------|------|
| `field` | 字段名 |
| `title` | 列标题 |
| `sort: true` | 允许排序 |
| `width` | 列宽 |
| `hide: true` | 隐藏列 |
| `edit: 'text'` | 单元格可编辑 |
| `type: "numbers"` | 序号列 |
| `type: "checkbox"` | 复选框列 |
| `toolbar: "#barDemo"` | 工具按钮列 |

### 16.3 表格工具栏
```javascript
// 表格工具栏
table.render({
  toolbar: '#toolbarDemo',  // 表格工具栏模板
  page: true,               // 开启分页
});

// 头工具栏事件
table.on('toolbar(test)', function(obj){
  var checkStatus = table.checkStatus(obj.config.id);
  switch(obj.event){
    case 'getCheckData': /* 获取选中行数据 */ break;
    case 'del': /* 删除 */ break;
  }
});

// 行工具事件
table.on('tool(test)', function(obj){
  if(obj.event == 'del'){ obj.del(); }
  if(obj.event == 'edit'){ obj.update({ username: value }); }
});

// 单元格编辑事件（需设置 edit:'text'）
table.on('edit(test)', function(obj){
  // obj.value 新值, obj.data 行数据, obj.field 字段名
});

// 数据表格重载（条件搜索）
table.reload('demo', {
  where: { id: searchVal },
  page: { curr: 1 }  // 从第一页开始
});
```

> 数据表格依赖 `table` 模块：`layui.use('table', function(){ var table = layui.table; })`

---

## 17. Bootstrap vs LayUI 知识点辨析

### 17.1 框架定位对比

| | Bootstrap | LayUI |
|-------|---------|-------|
| 开发者 | Twitter 开源社区 | 贤心（国人开发） |
| 版本 | v3.x（当前学习版本） | v2.5.6 |
| JS 依赖 | 依赖 jQuery | 自身模块化，内置 jQuery |
| 响应式 | 强，移动优先 | 支持响应式 |
| 组件丰富度 | 非常丰富 | 中等丰富 |
| 学习曲线 | 平缓 | 平缓 |
| 模块化 | 传统 script 引入 | `layui.use()` 模块化加载 |
| 生态 | 全球生态，主题极多 | 国内社区 |

### 17.2 栅格系统对比

|     | Bootstrap                          | LayUI                               |
| --- | ---------------------------------- | ----------------------------------- |
| 容器类 | `.container` / `.container-fluid`  | `.layui-container` / `.layui-fluid` |
| 行类  | `.row`                             | `.layui-row`                        |
| 列类  | `.col-md-*`                        | `.layui-col-md*`                    |
| 列偏移 | `.col-md-offset-*`                 | `.layui-col-md-offset*`             |
| 列排序 | `.col-md-push-*` / `col-md-pull-*` | 无（LayUI 无此功能）                       |
| 列边距 | 无内置                                | `.layui-col-space*`（1~30px）         |
| 可嵌套 | ✅                                  | ✅                                   |

### 17.3 导航对比

| | Bootstrap | LayUI |
|-------|---------|-------|
| 水平导航 | `.nav .nav-tabs` | `.layui-nav` |
| 胶囊导航 | `.nav .nav-pills` | — |
| 垂直/侧边导航 | — | `.layui-nav-tree` / `.layui-nav-side` |
| 面包屑 | `.breadcrumb` | `.layui-breadcrumb`（可自定义分隔符） |
| 二级菜单 | 下拉菜单 dropdown | `.layui-nav-child` |
| 分页 | `.pagination` | `laypage` 模块（JS 渲染） |

---

## 18. 易错 / 薄弱点

| 易错点 | 正确 | 错误 |
|--------|------|------|
| Bootstrap JS 依赖顺序 | 先 jQuery，后 Bootstrap JS | 先引入 Bootstrap 再引 jQuery |
| 栅格列数总和 | 不超过 12 | 超过 12 导致断行不加排查 |
| LayUI 模块化使用 | `layui.use('模块', fn)` 内获取对象 | 直接 `layui.模块` 在 use 外使用 |
| 列偏移与列数之和 | 列宽 + 偏移 ≤ 12 | 忽略总和导致布局错乱 |
| 表格栅格类名区分 | Bootstrap: `col-md-4`；LayUI: `layui-col-md4` | 混淆两种框架的类名格式 |
| LayUI 导航/选项卡初始化 | 需 use `element` 模块 | 仅添加 HTML 结构不加载模块 |
| LayUI 表单渲染 | 需 use `form` 模块；动态添加元素后调 `form.render()` | 添加表单项后不重新渲染 |

