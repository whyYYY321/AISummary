# RAG 课程索引

RAG（Retrieval-Augmented Generation，检索增强生成）通过外部知识库增强模型回答。

## 笔记目录

| 文档 | 主题 | 入口 |
| --- | --- | --- |
| RAG 课件 | Document Loader / Text Splitter / Embedding / Vector Store / 检索与重排 / Corrective RAG / Adaptive RAG | [开始阅读](./rag-course.md) |
| Hybrid Fusion | Weighted Score、RRF、Hybrid + Reranker | [开始阅读](./hybrid-fusion.md) |
| SemanticChunker 的理解 | 语义分块算法分步拆解与参数说明 | [开始阅读](./semantic-chunker.md) |
| 多模态 RAG 的流程 | 文档入库与在线问答全链路 | [开始阅读](./multimodal-rag.md) |

## 配套资料

- [GraphRAG + 多模态 RAG + Ragas（含答案）](/rag/pdfs/graphrag-multimodal-rag-ragas.pdf)
- [RAG + LangGraph + Milvus](/rag/pdfs/rag-langgraph-milvus.pdf)
- [携程智能助手](/rag/pdfs/ctrip-assistant.pdf)
- 示例代码：[corrective_rag_demo.zip](/rag/files/corrective_rag_demo.zip)、[adaptive_rag_demo.zip](/rag/files/adaptive_rag_demo.zip)

## 学习路径

1. 通读 RAG 课件，掌握离线入库与在线检索两条链路。
2. 结合 SemanticChunker 理解分块策略，结合 Hybrid Fusion 理解混合检索。
3. 看多模态 RAG 流程，串联表格 / 图片等非文本内容的处理。
