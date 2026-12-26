# AI 大模型应用

本模块收录 AI 大模型应用方向全部学习笔记与项目实战：从 LangChain / LangGraph 框架教程、RAG 知识库，到多智能体项目、企业级 Agent 实战与面试题库，覆盖「框架 → 项目 → 面试」的完整链路。

## 笔记目录

### 框架教程

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| LangChain 教程（9 章） | 框架介绍、Models 模型、Agent 智能体、短期记忆、长期记忆、人机协同 HITL、Guardrails 安全护栏、Runtime 与上下文工程、MCP 模型上下文协议与电商售后综合案例 | [进入模块](/langchain/) |
| LangGraph 教程（导览 + 9 章） | 学习脉络梳理、快速入门、工作模式与运行、Checkpointer 短期记忆、Store 长期记忆、容错、流式输出、人工介入、子图、时间旅行 | [进入模块](/langgraph/) |
| RAG 项目（6 篇） | RAG 课件、Hybrid Fusion 混合检索、SemanticChunker 语义分块、多模态 RAG 流程、GraphRAG + 多模态 RAG + Ragas、RAG + LangGraph + Milvus | [进入模块](/rag/) |

### 项目实战

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| 携程智能助手项目 | 基于 LangGraph 的旅行领域多 Agent 助手：整体架构与业务流程、单 Agent 到多专业 Agent 演进、工具分级、LangGraph 工作流、多智能体方案、父子图与并行父子图、源码说明 | [开始阅读](/ctrip/) |
| 从Agent到手撕OpenClaw的企业实战 | 10 章：Agent 与 OpenClaw 概念、DeepAgents 框架、文件后端 Backend、SubAgent 子智能体、OpenSandbox 沙箱、上下文工程、手撕 OpenClaw 与 ERP 智能采购助手、Harness 架构实现、SSE 事件流前后端、Nginx 补充 | [开始阅读](/openclaw/) |
| 基于 Harness Engineering 架构的企业实战项目 | 项目总体介绍、Harness 架构实现、项目亮点、SSE 事件流前后端、异步后台执行的 AsyncSubAgent | [开始阅读](/openclaw/harness-project) |
| Agent Loop & Loop Engineering | Agent Loop 核心机制（观察 → 思考 → 行动 → 反馈）、Loop Engineering 新范式、五大构建块 + 记忆层、两个 Loop Engineering 工程案例 | [开始阅读](/agent-loop/) |

### 面试题库

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| 面试考核题库（86 题 · 8 篇） | 企业级考核知识点全景、LangChain 模型与 Agent 开发、短期/长期记忆与 Runtime、MCP 集成与安全、LangGraph 工作流编排、多智能体项目开发、RAG 企业知识库、多模态 RAG 与 RAGAS | [进入题库](/interview/) |
| 面试真题整理（75 题） | 10 个主题去重真题：部署容器、Python 语言基础、并发并行与异步、计算机网络、LangChain 核心与模型调用、Agent 中间件、记忆系统、HITL、结构化与流式输出、安全护栏与 PII | [开始阅读](/interview/real-questions) |

> 部署容器与 Python / 并发 / 网络部分已拆分到独立文档：[Docker & K8s 面试真题](/ops/interview)（9 题）· [Python 面试真题](/python/interview)（25 题）。

## 学习路径

1. **LangChain 打底**：先读第 1~3 章（框架介绍、Models、Agent 与工具调用），再读第 4~8 章记忆体系与生产化能力，第 9 章 MCP 与综合案例收尾。
2. **LangGraph 进阶**：先读《LangGraph 学习脉络梳理》建立全局地图，再按第 1~9 章推进建图编排、记忆、容错、流式、人工介入、子图与时间旅行。
3. **RAG 专题**：先用 RAG 课件跑通离线入库与在线检索，再读 SemanticChunker 与 Hybrid Fusion，接着多模态 RAG 流程，最后进入 GraphRAG / Milvus 两个项目。
4. **项目实战**：按「携程智能助手 → OpenClaw 企业实战 → Harness 架构项目 → Agent Loop & Loop Engineering」由浅入深。
5. **面试前自测**：用《面试考核题库》按模块过题，再用《面试真题整理 75 题》查漏补缺。
