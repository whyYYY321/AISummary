---
layout: page

hero:
  name: 知识库笔记
  text: 大模型应用学习与项目实践
  tagline: LangChain、LangGraph、携程助手与 RAG，从基础概念到项目方案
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
---

<script setup>
import KnowledgeHome from './.vitepress/theme/KnowledgeHome.vue'
</script>

<KnowledgeHome />
