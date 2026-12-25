# 一、企业级考核知识点全景分析

从 8 份考核记录的提问分布来看，企业对 AI 应用开发工程师（Agent / RAG 方向）的考核不再停留在“调通 API”，而是聚焦于**生产级落地的五大核心能力**：

1. **可控性与确定性（Reliability）**：结构化输出（5次）、Tool Calling 参数校验、LangGraph 防死循环、Replay/Fork 与幂等性控制。
2. **上下文与状态治理（State & Memory）**：短期/长期记忆分工（5次）、上下文超限裁剪与摘要、多窗口并发隔离（`thread_id` / `user_id`）、敏感信息安全。
3. **标准化集成与安全边界（Integration & Security）**：MCP 协议价值（6次）、拦截器鉴权与审计（4次）、本地工具与 MCP 权衡（4次）、多 Server 工具重名冲突。
4. **复杂流程编排与人机协同（Orchestration & HITL）**：LangGraph 与 LangChain 定位（5次）、`interrupt`/`Command(resume)` 断点恢复、Supervisor 与 Handoff 多智能体协作、故障降级与成本核算。
5. **企业知识库检索质量与评测闭环（RAG & Eval）**：RAG 全流程（5次）、混合检索与 Reranker、PDF/图文表解析工程难点、权限过滤、多模态 RAG（4次）与 RAGAS 分层评估。
