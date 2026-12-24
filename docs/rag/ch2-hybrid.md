# 第2章 Hybrid Fusion 混合检索

## 2.1 为什么混合

单一向量检索对专有名词、编号不敏感；BM25 对语义改写不敏感。两者互补。

## 2.2 融合策略

| 方式 | 说明 |
| --- | --- |
| RRF（倒数排名融合） | 只看排名，按 `1/(k+rank)` 累加，无需调分数权重 |
| 加权融合 | 对向量分与关键词分归一化后加权求和 |

## 2.3 RRF 示例

```python
def rrf(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for rank, doc_id in enumerate(ranking, start=1):
            scores[doc_id] = scores.get(doc_id, 0) + 1 / (k + rank)
    return sorted(scores, key=scores.get, reverse=True)
```

## 2.4 SemanticChunker 语义分块

按句子 embedding 相似度的「断崖点」切分，比固定长度更贴合语义边界。
