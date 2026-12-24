
# 常见 Hybrid 融合方式一：Weighted Score

可以：

但通常需要先：Normalization，即归一化。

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

而是看：分别排第几名？

那么：

两边都靠前的：A B

最终排名通常就高。

RRF 的简化公式：

你现在不用背公式。

只需要理解：

这个方法非常实用，因为：Dense Score 和 BM25 Score 没有统一尺度的问题基本绕过去了。

# Hybrid \+ Reranker

企业 RAG 中经常再进一步：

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

目标：提高准确率（Precision）
