---
layout: page

hero:
  name: 知识库笔记
  text: 大模型应用学习与项目实践
  actions:
    - theme: brand
      text: 开始阅读
      link: /langchain/

features:
  - icon: 🔗
    title: LangChain
    details: 模型调用、Agent、记忆、人机协同、安全护栏、Runtime 与 MCP。
    link: /langchain/
  - icon: 🕸️
    title: LangGraph
    details: 状态图编排、持久化、容错、流式输出、人机介入、子图与时间旅行。
    link: /langgraph/
  - icon: 🧳
    title: 携程助手项目
    details: 携程智能助手项目配套资料与项目背景文档。
    link: /ctrip/
  - icon: 📚
    title: RAG 项目
    details: 传统 RAG 检索增强、多模态文档解析与问答流程。
    link: /rag/
  - icon: 🦞
    title: OpenClaw 企业实战
    details: 从 Agent 概念到 OpenClaw：DeepAgents、文件后端、SubAgent、沙箱、上下文工程与 ERP 智能采购助手实战。
    link: /openclaw/
  - icon: 🔁
    title: Agent Loop & Loop Engineering
    details: Agent Loop 核心机制、Loop Engineering 演进脉络、五大构建块与记忆层、设计要素与风险，以及两个完整案例。
    link: /agent-loop/
  - icon: 📝
    title: 面试考核题库
    details: 第二阶段模拟考核 86 道去重题目深度解析与面试参考答案，覆盖 7 大模块。
    link: /interview/
---

<script setup>
import KnowledgeHome from './.vitepress/theme/KnowledgeHome.vue'
</script>

<KnowledgeHome />
