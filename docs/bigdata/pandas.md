# Pandas 知识总结 - 2026-12-02

> 关联：[NumPy 知识总结](/bigdata/numpy)、[Python 基础编程知识总结](/python/basic)
> 素材：课件《第2章-数据分析-Pandas》（杨淑娟）与工作区 21 个编号实操文件

---

## 1. 定位与两个核心结构 ★

Pandas 是 Python 的**结构化数据分析库**。Anaconda 自带 Pandas；独立环境使用 `pip install pandas`，读写 Excel 时另需 `xlrd`、`xlwt`。

| 对象 | 维度 | 组成 | 创建方式 |
| --- | --- | --- | --- |
| Series | 一维 | 一组数据 + 与之对应的标签（索引） | `pd.Series(data, index=index)` |
| DataFrame | 二维 | 行索引 `index` + 列索引 `columns` | `pd.DataFrame(data, index, columns, dtype)` |

```python
import pandas as pd
df = pd.DataFrame(
    data=[['小太阳', 320.9, 100], ['鼠标', 150.3, 50]],
    columns=['名称', '单价', '数量'],
)
```

| 名称 | 类别 | 作用 | 取值 / 默认 |
| --- | --- | --- | --- |
| `pd.DataFrame` | 类 / 类型 | 由列表、字典等构造二维表 | `data` 必填；`index`、`columns` 省略时生成从 0 开始的整数索引 |
| `columns` | 参数 | 指定列名 | 列表；与 `data` 的列数对应 |

Series 可存储整数、浮点数、字符串和 Python 对象。DataFrame 的每列可以是不同类型。

---

## 2. Series：创建、索引与切片

Series 同时提供位置索引 `[0, N-1]` 和标签索引。标签索引用 `s['张三']`，多个标签用 `s[['张三','王五']]`；位置切片 `s[0:2:1]` 含头不含尾，标签切片 `s['张三':'王五']` 含头含尾。

```python
s = pd.Series(data=[90, 98, 87], index=['张三', '李四', '王五'])
print(s['张三'])          # 标签索引，返回标量
print(s[['张三', '王五']])  # 多标签，返回 Series
print(s[0:2:1])           # 位置切片，含 0 不含 2
print(s['张三':'王五'])    # 标签切片，包含终点
print(s.index, s.values)  # 索引对象与 ndarray 值
```

| 名称 | 类别 | 作用 | 取值 / 默认 |
| --- | --- | --- | --- |
| `index` | 参数 / 属性 | 标签索引 | 省略时自动生成 `RangeIndex`；`s.index` 返回索引对象 |
| `values` | 属性 | 取出底层值数组 | 返回 `numpy.ndarray` |
| `[start:stop:step]` | 关键字 | 切片语法 | 位置切片不含 `stop`；标签切片含 `stop` |

两个 Series 相加时按标签对齐，标签不同的位置产生 `NaN`。`reindex` 可为缺失标签补值：`s.reindex(range(1,6), fill_value=0)`；`method='ffill'` 与 `method='bfill'` 分别用前值、后值填充。

---

## 3. DataFrame：属性与统计函数

| 属性 | 作用 |
| --- | --- |
| `values` / `dtypes` | 查看全部元素值 / 各列类型 |
| `index` / `columns` | 查看并可重新赋值行名 / 列名 |
| `T` | 行列转置 |
| `head(n)` / `tail(n)` | 前 / 后 n 条，默认 5 |
| `shape` | `(行数, 列数)`，`shape[0]` 为行，`shape[1]` 为列 |
| `info()` | 索引、类型、非空数量与内存信息 |

| 函数 | 作用 |
| --- | --- |
| `describe()` | 各列统计汇总 |
| `count()` | 各列非空值个数 |
| `sum()` / `max()` / `min()` | 各列求和 / 最大值 / 最小值，无法计算时返回空值 |

`info` 是方法，调用需写 `df.info()`；`df.info` 只取得方法对象，不输出信息。

---

## 4. 导入外部数据

| 函数                                                       | 关键参数                                             | 说明                                        |
| -------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------- |
| `pd.read_excel(io, sheet_name, header, usecols)`         | `sheet_name=0`；`header=0`；`sheet_name=None` 读所有表 | `header=None` 表示数据无列名；`usecols` 可按位置或列名选列 |
| `pd.read_csv(filepath_or_buffer, sep, header, encoding)` | `sep=','`；`header=0`；`encoding=None`             | 路径也可为 URL；中文 GBK 文件需显式 `encoding='gbk'`   |
| `pd.read_csv(..., sep='\t', ...)`                        | `sep='\t'`                                       | 用同一函数读取制表符分隔的 txt                         |
| `pd.read_html(io, match, flavor, header, encoding)`      | `flavor='lxml'`；`match='.+'`                     | 从网页表格生成 DataFrame，返回值为列表                  |

```python
df = pd.read_excel('京东鞋子评论信息.xlsx', sheet_name='码数分析', header=None)
df = pd.read_excel('02微机原理学员成绩统计.xlsx', usecols=['姓名', '总成绩'])
df = pd.read_csv('京东鞋子评论数据.csv', sep=',', encoding='gbk')
df = pd.read_csv('rating.txt', sep='\t', encoding='gbk', header=None)
```

| 名称 | 类别 | 作用 | 取值 / 默认 |
| --- | --- | --- | --- |
| `sheet_name` | 参数 | 选择工作表 | `0` 第一个；`1` 第二个；名称字符串；列表；`None` 全部 |
| `header` | 参数 | 指定列名所在行 | `0` 第一行；`None` 无列名 |
| `usecols` | 参数 | 选择读入的列 | 列位置列表或列名列表 |
| `encoding` | 参数 | 文件编码 | `None` 由系统判定；中文数据源可使用 `gbk` |

---

## 5. 抽取与增删改

`loc` 以行名、列名为参数，`iloc` 以位置序号为参数。二者只有一个参数时都取整行；逗号左侧为行、右侧为列。

```python
df.loc['张三']                       # 按行标签取一行
df.iloc[0]                           # 按位置取一行
df.loc[['张三', '王五'], ['数学', '语文']]
df.iloc[0:2, 0:2]                    # 行、列均按位置切片
df.loc[(df['语文'] >= 60) & (df['数学'] >= 60)]  # 布尔条件抽取
```

| 名称 | 类别 | 作用 | 取值 / 默认 |
| --- | --- | --- | --- |
| `loc` | 属性（DataFrame） | 按标签抽取 | 标签、标签列表、标签切片、布尔数组 |
| `iloc` | 属性（DataFrame） | 按位置抽取 | 整数、整数列表、`start:stop:step` 切片 |
| `&` | 关键字 | 逐元素「且」 | 多个布尔 Series 组合，各条件须加括号 |

增加列：`df['政治'] = [...]`、`df.loc[:, '化学'] = [...]`、`df.insert(1, '历史', lst)`。增加行：`df.loc['陈六'] = [...]` 或对已有对象追加另一个 DataFrame。修改列名用 `df.columns = [...]` 或 `df.rename(columns={...}, inplace=True)`；修改行名用 `df.index = ...` 或 `df.rename(..., axis=0, inplace=True)`；单元格赋值用 `loc` / `iloc`。

删除统一使用 `drop`：

| 参数 | 作用 | 默认 |
| --- | --- | --- |
| `labels` | 行标签或列标签 | `None` |
| `axis` | `0` 按行，`1` 按列 | `0` |
| `index` / `columns` | 直接指定删除行 / 列 | `None` |
| `inplace` | 是否原地修改 | `False`，返回新对象 |

---

## 6. 清洗与索引重建 ★

缺失值判断用 `info()`、`isnull()`、`notnull()`。处理方式包括不处理、删除、填充或替换、按均值/中位数/众数插值。重复值用 `duplicated()` 判断，用 `drop_duplicates(subset, keep)` 删除。

```python
df = df.dropna()                                   # 删除含缺失值的行
df['课程总数量'] = df['课程总数量'].fillna(0)         # 指定列填充
df = df[df['课程总数量'].notnull()]                  # 保留非空行
df.drop_duplicates(['买家实际支付金额'], keep='last') # 按列去重，保留最后一条
```

| 名称 | 类别 | 作用 | 取值 / 默认 |
| --- | --- | --- | --- |
| `dropna` | 方法（DataFrame） | 删除缺失值 | 返回新对象；默认按行删除 |
| `fillna` | 方法（Series / DataFrame） | 填充缺失值 | 标量、字典；按列填充时用字典指定 |
| `drop_duplicates` | 方法（DataFrame） | 删除重复行 | `subset=None` 全列判断；`keep='first'`，可设 `'last'` / `False` |

异常值指超出或低于正常范围的值。检测手段：给定范围判断、均方差、箱形图；处理方式：删除、按缺失值处理、作为特殊情况分析。

索引影响查询路径：唯一索引走哈希表，非唯一但有序索引走二分查找，完全随机的索引需要全表扫描。

| 方法 | 作用 | 关键参数 |
| --- | --- | --- |
| `reindex(labels, index, columns, axis, method, fill_value)` | 按新标签重排，缺失标签补 `NaN` 或指定值 | `method='ffill'` / `'bfill'`；`fill_value=0` |
| `set_index(keys)` | 把某列设为行索引 | 列名或列名列表 |
| `reset_index(drop=True)` | 重建从 0 开始的连续索引 | `drop=True` 时不保留原索引列 |

---

## 7. 排序、排名与数据计算

`sort_values` 的 `by` 接收列名或列名列表；`ascending` 可传布尔列表实现多列不同方向。

| 参数 | 作用 | 默认 |
| --- | --- | --- |
| `by` | 排序依据的列名 / 列表 | 必填 |
| `ascending` | 升序 / 降序；多列可传列表 | `True` |
| `axis` | `0` 按行，`1` 按列 | `0` |
| `kind` | `quicksort`、`mergesort`、`heapsort` | `'quicksort'` |
| `na_position` | 空值位置 `first` / `last` | `'last'` |
| `ignore_index` | 是否重排索引为 0 起整数 | `False` |
| `inplace` | 是否原地排序 | `False` |

`rank(axis, method, ascending, na_option)` 处理并列值：`average` 取平均名次（默认）、`min` 取最小名次、`max` 取最大名次、`first` 按出现顺序、`dense` 密集排名。

| 函数 | 作用 | 常用参数与默认 |
| --- | --- | --- |
| `sum()` / `mean()` / `max()` / `min()` | 求和、均值、极值 | `axis=0` 按列，`axis=1` 按行；`skipna=True` |
| `median()` | 中位数 | `axis=None`、`skipna=None` |
| `mode()` | 众数 | `axis=0`、`dropna=True`，结果可为多行 |
| `var()` / `std()` | 方差、标准差 | 采用无偏口径，分母为样本数 − 1 |
| `quantile(q)` | 分位数 | `q=0.5`、`axis=0`、`numeric_only=True`；设为 `False` 可计算日期与 timedelta |

`skipna=True` 时，缺失值在计算中被排除；全为缺失值时结果为 `NaN`。

---

## 8. 格式化、转换与分组统计 ★

`round(decimals)` 可接收整数、列名→位数字典或 Series，对不同列设置不同小数位。百分比与千位分隔符用 `format(x, '.2%')`、`format(int(x), ',')` 配合 `apply` / `map` 生成字符串列。

| 函数 | 作用范围 | 返回值 |
| --- | --- | --- |
| `apply(func, axis=0)` | Series 每个元素；DataFrame 的整行或整列 | Series |
| `map(func_or_dict)` | Series 每个元素；参数可为函数或映射字典 | Series |
| `applymap(func)` | DataFrame 每个元素 | DataFrame |

数据转换的三类操作：

| 操作 | 方法 | 关键参数 |
| --- | --- | --- |
| 一列拆多列 | `Series.str.split(pat, n, expand)` | `pat` 分隔符 / 正则，`n=-1` 全部拆分，`expand=True` 返回 DataFrame |
| 行列互换 | `stack()` / `unstack()` / `pivot(index, columns, values)` | `stack` 把列索引压到最内层行索引；`unstack` 反向；`pivot` 按三列重组 |
| 对象转换 | `to_dict()`、`values.tolist()`、`to_html(path)` | 分别转为字典、列表、HTML 文件 |

分组统计按 `groupby(by, axis, as_index, sort)` 拆分组 → 对每组应用函数 → 合并结果。

```python
df1 = df[['产品名称', '数量', '成交金额']]
print(df1.groupby('产品名称')['数量'].sum())
print(df1.groupby('产品名称').agg({'数量': ['sum', 'mean'],
                                   '成交金额': ['max', 'min']}))
for name, group in df1.groupby('产品名称'):
    print(name, group.shape)
```

| 名称 | 类别 | 作用 | 取值 / 默认 |
| --- | --- | --- | --- |
| `groupby` | 方法（DataFrame） | 按条件拆分组 | `as_index=True` 分组键进索引；`False` 保留为列；`sort=True` |
| `agg` | 方法（GroupBy） | 对不同列应用不同聚合函数 | 函数列表或 `{列: 函数列表}` 字典，返回聚合后的 DataFrame |
| `value_counts` | 方法（Series） | 统计各值出现次数 | 返回以值为索引、次数为值的 Series |

分组键还可来自字典或 Series：`df.groupby(dict1, axis=1).sum()` 按字典映射把多列归并成地区列。

---

## 9. 合并与导出 ★★

`merge` 按键匹配列，`concat` 按轴拼接对象。

| 参数 | 作用 | 默认 |
| --- | --- | --- |
| `how` | `inner`、`left`、`right`、`outer` | `'inner'` |
| `on` | 两侧共有的连接键 | `None` |
| `left_on` / `right_on` | 两侧键名不同时分别指定 | `None` |
| `left_index` / `right_index` | 用索引作为连接键 | `False` |

```python
new_df = pd.merge(df1, df2, on='编号', how='left')
new_df = pd.merge(df1, df2, left_index=True, right_index=True)
df = pd.concat([df1, df2, df3], keys=['表1', '表2', '表3'])
df = pd.concat([df1, df2], axis=1, join='inner')
```

| 名称 | 类别 | 作用 | 取值 / 默认 |
| --- | --- | --- | --- |
| `pd.merge` | 函数 | 按键合并两个对象 | `right` 必填；返回新 DataFrame |
| `pd.concat` | 函数 | 沿轴拼接多个对象 | `objs` 必填；`axis=0` 纵向行相加，`axis=1` 横向列相加；`join='outer'`，`ignore_index=False`，`keys=None` 生成层次索引 |

合并按键的基数分为一对一、多对一和多对多；一对多时结果行数按匹配组合展开。

导出：

| 函数 | 关键参数 | 默认 |
| --- | --- | --- |
| `to_excel(path, sheet_name, index)` | `sheet_name` 工作表名；`index=False` 不写索引 | `index=True` |
| `pd.ExcelWriter(path)` | 同一工作簿写入多个 sheet；写完调用 `save()` | — |
| `to_csv(path_or_buf, sep, float_format, columns, header, index)` | `float_format='%.1f'` 控制小数位；`columns` 选择导出列 | `sep=','`、`header=True`、`index=True` |

---

## 10. 日期处理与时间序列 ★★

`pd.to_datetime(arg, errors, dayfirst, yearfirst, format)` 把多列组合成日期列，也可解析多种字符串日期。

| 参数 | 作用 | 默认 |
| --- | --- | --- |
| `errors` | `ignore` 返回原值、`raise` 抛异常、`coerce` 置为 `NaT` | `'ignore'` |
| `dayfirst` | 先解析日，如 `02/09/2020` → 2020-09-02 | `False` |
| `yearfirst` | 先解析年，如 `14-Feb-20` → 2014-02-20 | `False` |
| `format` | 指定日期格式字符串 | `None` |

`dt` 是 Series 的日期访问器，提供 `year`、`month`、`day`、`day_name()`、`quarter`、`is_leap_year`、`is_year_end` 等属性与方法。日期设为索引后可用 `df['2020']`、`df['2020-05']`、`df['2020-06-01':'2020-06-30']` 按年、月、日区间取数。

```python
idx = pd.date_range('2021-1-1', periods=9, freq='T')
s = pd.Series(data=range(9), index=idx)
print(s.resample('3T').sum())                  # 降采样并聚合
print(s.resample('6H').ffill())                # 升采样后前值填充
print(s.resample('5min').ohlc())               # 汇总开高低收
print(s.rolling(3, min_periods=1).mean())      # 三周期移动均值
```

| 名称 | 类别 | 作用 | 取值 / 默认 |
| --- | --- | --- | --- |
| `date_range` | 函数 | 生成固定频率时间索引 | `start`、`end`、`periods` 三者选二；`freq='D'`，可用 `W`、`M`、`H`、`T`、`S` |
| `resample(rule, closed)` | 方法（Series / DataFrame） | 调整时间频率 | `rule` 目标频率；`closed='right'` 左开右闭，`'left'` 左闭右开 |
| `rolling(window, min_periods)` | 方法 | 移动窗口计算 | `window` 窗口大小；`min_periods` 最小非空样本数 |
| `to_period(freq)` | 方法 | 把时间戳转为周期显示 | `freq` 周期别名 `A` / `Q` / `M` / `W` 等 |

降采样把高频转为低频并聚合，升采样把低频转为高频并引入缺失值；填充方式包括 `asfreq()` 不填充、`ffill()` / `pad()` 前值填充、`bfill()` 后值填充。

---

## 11. 易错点汇总 ★★

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
| --- | --- | --- | --- |
| 位置切片与标签切片边界 | `s[0:2:1]` 不含终点；`s['张三':'王五']` 含终点 | 把两种切片的边界规则混用 | 标签切片按索引值定位，位置切片按序号定位 |
| `loc` 与 `iloc` 切片 | `df.loc[0:2]` 含标签 2；`df.iloc[0:2]` 不含位置 2 | 认为二者切片边界一致 | 前者解释标签，后者解释整数位置 |
| 方法调用 | `df.info()` | 写 `df.info` 只得到方法对象 | 属性与方法未区分 |
| `set_option` 拼写 | `display.unicode.east_asian_width` | `display.unicode.east_asian.width` | 选项名多写了一个点，设置不生效 |
| 日期转换函数名 | `pd.to_datetime` | 课件写作 `pd.to_datatime` | 实操代码使用 `to_datetime`，拼写以可运行代码为准 |
| `concat` 的轴向 | `axis=0` 纵向行相加，`axis=1` 横向列相加 | 按课件文字把 `axis=0` 当成列方向 | 课件与实操代码的 axis 描述不一致；实操代码体现上述行为 |
| `drop` 的原地修改 | `df.drop(..., inplace=True)` 或接收返回值 | 调用 `df.drop(...)` 后期待原对象已改变 | `inplace` 默认 `False`，默认返回新对象 |
| `groupby` 的分组键位置 | `as_index=False` 保留分组键为列 | 分组后直接把分组键当普通列引用 | `as_index=True` 时分组键进入索引 |

---

## 12. 知识点辨析 ★★

### 12.1 Series vs DataFrame

| 维度 | Series | DataFrame |
| --- | --- | --- |
| 结构 | 一维数据与一组标签 | 多个 Series 共享行索引与列索引 |
| 取值 | `s['张三']` 返回标量 | `df['数学']` 返回 Series，`df.loc['张三']` 返回 Series |
| 统计 | 单列统计，结果多为标量 | 默认按列统计，返回 Series |

**怎么选**：处理单列序列用 Series；同时处理多列且需要列间对齐用 DataFrame。

### 12.2 loc vs iloc

| 维度 | loc | iloc |
| --- | --- | --- |
| 参数含义 | 行名、列名 | 行号、列号 |
| 切片边界 | 包含终点 | 不含终点 |
| 布尔筛选 | 支持布尔数组 | 支持布尔数组，但索引仍按位置解释 |

**怎么选**：知道标签用 `loc`，知道排第几用 `iloc`。

### 12.3 merge vs concat

| 维度 | merge | concat |
| --- | --- | --- |
| 依据 | 键列或索引匹配 | 沿轴堆叠，不按内容匹配 |
| 方向 | 横向补列 | `axis=0` 纵向加行，`axis=1` 横向加列 |
| 重复键 | 多对一、多对多按匹配组合展开 | 保留原有行，可用 `keys` 标记来源 |

**怎么选**：按业务键拼接字段用 `merge`；同结构表追加记录或并排拼列用 `concat`。

### 12.4 apply vs map vs applymap

| 维度 | apply | map | applymap |
| --- | --- | --- | --- |
| 作用对象 | Series 每元素；DataFrame 每行 / 每列 | Series 每元素 | DataFrame 每元素 |
| 参数形式 | 函数 | 函数或字典 | 函数 |
| 返回 | Series 或聚合结果 | Series | DataFrame |

**怎么选**：单列逐元素替换且映射关系固定用 `map`；单列自定义计算或按行 / 列聚合用 `apply`；整表逐元素处理用 `applymap`。

### 12.5 resample vs rolling

| 维度 | resample | rolling |
| --- | --- | --- |
| 分组依据 | 时间频率，按日历区间重划 | 固定样本数窗口 |
| 结果索引 | 重采样后的时间区间 | 原时间索引 |
| 典型用途 | 按周 / 月汇总、升采样填充 | 移动均值、移动波动 |

**怎么选**：按时间周期聚合用 `resample`；按连续 N 条记录计算移动指标用 `rolling`。
