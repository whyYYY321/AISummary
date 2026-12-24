# Hybrid Fusion

# 常见 Hybrid 融合方式一：Weighted Score

可以：

```Plain Text
最终分数 =
α × Dense Score
+
β × Sparse Score
```

但通常需要先：Normalization，即归一化。

例如：

```Plain Text
Dense：

A = 0.92
B = 0.80
C = 0.60
```

Sparse 转换后：

```Plain Text
A = 0.50
B = 0.95
C = 0.20
```

假设：

```Plain Text
Dense 权重 = 0.6
Sparse 权重 = 0.4
```

那么：

A的最终值为：0\.92 × 0\.6 \+ 0\.50 × 0\.4 = 0\.752
B的最终值为：0\.80 × 0\.6 \+ 0\.95 × 0\.4 = 0\.86

最终：B \> A

# 常见 Hybrid 融合方式二：RRF

RRF 全称：

> Reciprocal Rank Fusion
> 
> 

它不太关心：

```Plain Text
Dense 到底 0.91
BM25 到底 17.3
```

而是看：分别排第几名？

例如：

Dense 排名：

```Plain Text
1. A
2. B
3. C
```

BM25 排名：

```Plain Text
1. B
2. D
3. A
```

那么：

```Plain Text
A：
Dense #1
Sparse #3

B：
Dense #2
Sparse #1
```

两边都靠前的：A B

最终排名通常就高。

RRF 的简化公式：

```Plain Text
score(d) =
Σ 1 / (k + rank)
```

你现在不用背公式。

只需要理解：

```Plain Text
不是融合原始分数

而是：

融合“排名”
```

这个方法非常实用，因为：Dense Score 和 BM25 Score 没有统一尺度的问题基本绕过去了。

# Hybrid \+ Reranker

企业 RAG 中经常再进一步：

```Plain Text
Query
                      │
            ┌─────────┴─────────┐
            ↓                   ↓
        Dense Search        Sparse Search
            ↓                   ↓
          Top 20              Top 20
            └─────────┬─────────┘
                      ↓
                    Fusion
                      ↓
                    Top 20
                      ↓
                  Reranker
                      ↓
                    Top 5
                      ↓
                     LLM
```



Hybrid

解决：

> **怎么把不同检索方式的候选结果找出来？**
> 
> 

例如：Dense\+BM25

目标：提高召回率（Recall）

尽量：不要漏掉正确文档

---

Rerank

解决：

> **候选已经找到了，谁最相关？**
> 
> 

例如：

```Plain Text
Hybrid Top 30
      ↓
BGE-Reranker
      ↓
Top 5
```

目标：提高准确率（Precision）

