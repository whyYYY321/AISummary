---
layout: page

hero:
  name: 知识库笔记
  text: 从编程基础到 AI 大模型应用
  tagline: Java、Python、大数据、运维与 AI 五大方向的学习笔记与项目实战复盘。
  actions:
    - text: 开始阅读
      link: /python/

groups:
  - key: java
    icon: ☕
    color: '#8b6bd0'
    title: Java 后端
    meta: 19 篇笔记
    details: HTML / CSS / JavaScript 前端基础、Servlet / JSP / FreeMarker 与 Spring 全家桶、SpringBoot、Linux 部署、Redis 缓存及云日记项目实战。
    link: /java/
    items:
      - title: HTML 知识总结
        link: /java/html
      - title: CSS 知识总结
        link: /java/css
      - title: JavaScript 基础语法
        link: /java/js-basic
      - title: Servlet 入门
        link: /java/servlet-basic
      - title: Servlet 进阶
        link: /java/servlet-advanced
      - title: JSP
        link: /java/jsp
      - title: Spring IoC & DI
        link: /java/spring-ioc-di
      - title: SpringMVC
        link: /java/springmvc
      - title: SpringBoot
        link: /java/springboot
      - title: Linux 常用指令
        link: /java/linux
      - title: Redis 缓存
        link: /java/redis
      - title: 云日记 · 项目复盘总结
        link: /java/cloud-note-review
  - key: python
    icon: 🐍
    color: '#3b7ddd'
    title: Python 编程
    meta: 8 篇笔记
    details: 基础语法、高级特性、网络与并发编程、NumPy / Pandas 数据分析、聊天室项目拆解与面试真题。
    link: /python/
    items:
      - title: Python 基础编程
        link: /python/basic
      - title: Python 高级编程
        link: /python/advanced
      - title: Python 网络与并发编程
        link: /python/network-concurrency
      - title: NumPy 知识总结
        link: /python/numpy
      - title: Pandas 知识总结
        link: /python/pandas
      - title: 聊天室项目代码拆解
        link: /python/chatroom-code
      - title: 聊天室运行流程走查
        link: /python/chatroom-flow
      - title: Python 面试真题（25 题）
        link: /python/interview
  - key: bigdata
    icon: 📊
    color: '#c08a2e'
    title: 大数据
    meta: 整理中
    details: Hadoop、Hive、Spark、Flink 等大数据笔记整理中；NumPy 与 Pandas 已归入 Python 模块。
    link: /bigdata/
    pending: true
  - key: ops
    icon: 🐳
    color: '#2e9e8f'
    title: 运维与云原生
    meta: 5 篇笔记
    details: Docker 与 Kubernetes 独立分册：Docker 镜像、数据卷、Dockerfile、Compose；K8s 集群架构、核心资源对象与命令速查，附 9 道面试真题。
    link: /ops/
    items:
      - title: Docker 知识总结
        link: /ops/docker
      - title: Docker 速查笔记
        link: /ops/docker-ref
      - title: Kubernetes 知识总结
        link: /ops/k8s
      - title: K8s 速查笔记
        link: /ops/k8s-ref
      - title: Docker & K8s 面试真题（9 题）
        link: /ops/interview
  - key: ai
    icon: 🤖
    color: '#a44930'
    title: AI 大模型应用
    meta: 7 个模块
    details: LangChain、LangGraph、RAG 与项目实战，覆盖 Agent 开发、企业实战与面试题库。
    link: /ai/
    wide: true
    items:
      - title: LangChain
        link: /langchain/
      - title: LangGraph
        link: /langgraph/
      - title: RAG 项目
        link: /rag/
      - title: 携程助手项目
        link: /ctrip/
      - title: OpenClaw 企业实战
        link: /openclaw/
      - title: Agent Loop & Loop Engineering
        link: /agent-loop/
      - title: 面试考核题库
        link: /interview/
---

<script setup>
import KnowledgeHome from './.vitepress/theme/KnowledgeHome.vue'
</script>

<KnowledgeHome />
