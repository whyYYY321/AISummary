# SemanticChunker的理解

# 一步一步理解算法

假设：

```Plain Text
S1：LangChain 是一个大模型框架。

S2：LangGraph 用来构建 Agent。

S3：Agent 可以调用 Tool。

S4：今天北京天气很好。

S5：北京最高气温 30 度。

S6：Milvus 是一个向量数据库。
```

---

# 第一步：句子拆分

变成：

```Plain Text
S1
S2
S3
S4
S5
S6
```

默认实现通过正则表达式识别类似：

```Plain Text
.
?
!
```

这样的句子边界。当前源码中的默认 `sentence_split_regex` 是面向这种标点模式设计的。

这一点对**中文特别重要**，我们后面再说。

---

# 第二步：组合上下文

SemanticChunker 不是简单计算：

```Plain Text
S1 vs S2
S2 vs S3
S3 vs S4
```

它会给句子增加附近的上下文。

例如假设当前是：

```Plain Text
S2
```

可能组合：

```Plain Text
S1 + S2 + S3
```

形成一个窗口。

源码对此的描述是：先拆成句子，然后将邻近句子组成带上下文的句组，再进行语义比较。

这里有一个参数：

```Plain Text
buffer_size
```

默认：

```Plain Text
buffer_size=1
```

可以把它简单理解为：

> 当前句子左右各参考一定数量的相邻句子。
> 
> 

---

# 第三步：Embedding

例如：

```Plain Text
S1 + S2 + S3
```

经过：

```Plain Text
Embedding Model
```

变成：

```Plain Text
Vector1
```

比如：

```Plain Text
[0.12, -0.55, 0.87, ...]
```

然后：

```Plain Text
S2 + S3 + S4
```

得到：

```Plain Text
Vector2
```

再：

```Plain Text
S3 + S4 + S5
```

得到：

```Plain Text
Vector3
```

---

# 第四步：计算语义距离

接下来比较：

```Plain Text
Vector1 ↔ Vector2
Vector2 ↔ Vector3
Vector3 ↔ Vector4
```

源码采用 cosine similarity，然后转换成：

```Plain Text
distance = 1 - similarity
```

也就是说：

```Plain Text
similarity 越高
↓
distance 越小

similarity 越低
↓
distance 越大
```



---

# 真正精彩的地方来了

假设算出来：

```Plain Text
S1 → S2    distance = 0.08

S2 → S3    distance = 0.06

S3 → S4    distance = 0.82  ← 巨大变化

S4 → S5    distance = 0.09

S5 → S6    distance = 0.77  ← 又变了
```

画成图：

```Plain Text
distance

0.9 |
0.8 |          ●
0.7 |                         ●
0.6 |
0.5 |
0.4 |
0.3 |
0.2 |
0.1 | ●   ●          ●
    -----------------------------
      S1  S2  S3  S4  S5  S6
```

看到两个“山峰”：

```Plain Text
S3 → S4

S5 → S6
```

于是：

```Plain Text
Chunk 1
S1 S2 S3

Chunk 2
S4 S5

Chunk 3
S6
```

所以你可以记住一句话：

> **SemanticChunker 本质上是在寻找 Embedding 语义距离曲线中的突变点。**
> 
> 

理解这句话，SemanticChunker 就懂了一半。



# 参数

## breakpoint\_threshold\_type

breakpoint\_threshold\_type：表示距离多大才算“语义发生变化”？

当前有四个值：percentile、standard\_deviation、interquartile、gradient

### percentile

这是最好理解，也通常最适合先学习的。

例如：

```Plain Text
SemanticChunker(
    embeddings,
    breakpoint_threshold_type="percentile"
)
```

假设所有距离：

```Plain Text
0.05
0.08
0.10
0.12
0.13
0.15
0.20
0.25
0.70
0.85
```

如果：

```Plain Text
95 percentile
```

它会把特别靠前的“大距离”视为：

```Plain Text
Breakpoint
```

源码当前默认 percentile 阈值参数是：

```Plain Text
95
```

可以先粗暴理解：

> **只在那些语义变化特别大的地方切。**
> 
> 

### standard\_deviation

第二种：

```Plain Text
breakpoint_threshold_type="standard_deviation"
```

思想：

```Plain Text
平均距离
   +
若干个标准差
```

超过：“正常范围很多”，就认为：“主题发生变化”

当前实现对应的默认量为：

```Plain Text
3
```

### interquartile

```Plain Text
breakpoint_threshold_type="interquartile"
```

使用：

```Plain Text
IQR
四分位距
```

判断异常大的距离。

默认阈值量：

```Plain Text
1.5
```

这个思想其实和统计学里的： “箱线图异常值判断”很像。

### gradient

这个就更有意思了。

它不是单纯看：

```Plain Text
距离有多大
```

而更关注：

```Plain Text
距离变化有多突然
```

例如：

```Plain Text
0.10
0.11
0.13
0.15
0.72
```

这里：

```Plain Text
0.15 → 0.72
```

变化突然。

也就是寻找：

```Plain Text
梯度突变
```

当前源码也支持 `gradient` 阈值策略。

## number\_of\_chunks

例如你希望：

```Plain Text
一篇文章
↓
大约切 10 块
```

可以提供目标 Chunk 数量。

它会根据语义距离去寻找一个合适的 threshold。

因此这里有两种思想：

```Plain Text
方式 1

告诉它：
“语义距离达到什么程度时切”

→ threshold
```

或者：

```Plain Text
方式 2

告诉它：
“我大概想要几个 Chunk”

→ number_of_chunks
```

## buffer\_size 

假设：

```Plain Text
buffer_size=1
```

不要把它理解成：

```Plain Text
chunk_overlap=1
```

两者完全不同。

`buffer_size` 的作用更接近：

> 在计算某一句子的语义表示时，把它附近的句子也带进去。
> 
> 

例如：

```Plain Text
S1
S2
S3
S4
S5
```

分析：

```Plain Text
S3
```

可能不是只 Embedding：

```Plain Text
S3
```

而是：

```Plain Text
S2 + S3 + S4
```

这样更容易知道：

```Plain Text
S3 所在局部区域到底在讲什么。
```



