# RAG 项目

RAG（Retrieval-Augmented Generation，检索增强生成）通过检索外部知识，为模型回答提供可追溯的上下文。本部分按传统 RAG、多模态 RAG 和项目资料组织。

## 传统 RAG

| 文档 | 主题 |
| --- | --- |
| [RAG 课件](./rag-course.md) | 文档加载、切分、向量化、检索、重排与生成 |
| [Hybrid Fusion](./hybrid-fusion.md) | 加权融合、RRF 与混合检索 |
| [SemanticChunker](./semantic-chunker.md) | 语义分块的原理与参数 |

## 多模态 RAG

[多模态 RAG 流程](./multimodal-rag.md)：涵盖文档解析、图文入库、检索、答案评估与人工确认。

## 携程助手项目

- [携程智能助手项目](./ctrip-assistant.md)：网页内嵌 PDF，可直接翻阅。

## 其他配套资料

- [GraphRAG + 多模态 RAG + Ragas（含答案）](./graphrag-multimodal-rag-ragas.md)：网页内嵌 PDF，可直接翻阅。
- [RAG + LangGraph + Milvus](/rag/pdfs/rag-langgraph-milvus.pdf)

## 学习路径

1. 从 RAG 课件了解离线入库与在线检索的基本链路。
2. 阅读 SemanticChunker 与 Hybrid Fusion，了解分块和混合检索策略。
3. 阅读多模态 RAG 流程，串联图文解析、入库与问答。
