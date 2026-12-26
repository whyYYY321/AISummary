import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

export default withMermaid(defineConfig({
  // 部署到 GitHub Pages 项目站点时需与仓库名一致
  base: '/AISummary/',
  lang: 'zh-CN',
  title: '知识库笔记',
  description: '个人知识库：AI 大模型、LangChain、LangGraph、RAG 等学习笔记',
  cleanUrls: true,
  ignoreDeadLinks: true,

  mermaid: {
    theme: 'default'
  },

  themeConfig: {
    aside: 'left',
    nav: [
      { text: '首页', link: '/' },
      {
        text: 'AiNote',
        items: [
          { text: 'LangChain', link: '/langchain/' },
          { text: 'LangGraph', link: '/langgraph/' },
          { text: '携程助手项目', link: '/ctrip/' },
          { text: 'RAG', link: '/rag/' },
          { text: 'OpenClaw 企业实战', link: '/openclaw/' },
          { text: 'Agent Loop & Loop Engineering', link: '/agent-loop/' },
          { text: '面试考核题库', link: '/interview/' }
        ]
      }
    ],

    sidebar: {
      '/langchain/': [
        {
          text: '课程索引',
          link: '/langchain/'
        },
        {
          text: 'LangChain 教程',
          items: [
            { text: '第1章 LangChain 介绍', link: '/langchain/ch1-intro' },
            { text: '第2章 Models 模型', link: '/langchain/ch2-models' },
            { text: '第3章 Agent 智能体', link: '/langchain/ch3-agent' },
            { text: '第4章 Agent 短期记忆', link: '/langchain/ch4-memory-short' },
            { text: '第5章 Agent 长期记忆', link: '/langchain/ch5-memory-long' },
            { text: '第6章 人机协同 HITL', link: '/langchain/ch6-hitl' },
            { text: '第7章 Guardrails 安全护栏', link: '/langchain/ch7-guardrails' },
            { text: '第8章 Runtime 与 Agent 上下文', link: '/langchain/ch8-runtime' },
            { text: '第9章 MCP 模型上下文协议', link: '/langchain/ch9-mcp' }
          ]
        }
      ],
      '/langgraph/': [
        {
          text: '课程索引',
          link: '/langgraph/'
        },
        {
          text: '学习脉络',
          items: [
            { text: 'LangGraph 学习脉络梳理', link: '/langgraph/overview' }
          ]
        },
        {
          text: 'LangGraph 教程',
          items: [
            { text: '第1章 LangGraph 快速入门', link: '/langgraph/ch1-quickstart' },
            { text: '第2章 工作模式与运行', link: '/langgraph/ch2-modes' },
            { text: '第3章 Checkpointer 短期记忆', link: '/langgraph/ch3-checkpointer' },
            { text: '第4章 Store 长期记忆', link: '/langgraph/ch4-store' },
            { text: '第5章 容错 Fault Tolerance', link: '/langgraph/ch5-fault-tolerance' },
            { text: '第6章 流式输出', link: '/langgraph/ch6-streaming' },
            { text: '第7章 人工介入', link: '/langgraph/ch7-hitl' },
            { text: '第8章 子图', link: '/langgraph/ch8-subgraph' },
            { text: '第9章 时间旅行', link: '/langgraph/ch9-time-travel' }
          ]
        }
      ],
      '/ctrip/': [
        { text: '携程助手项目', link: '/ctrip/' }
      ],
      '/rag/': [
        {
          text: '课程索引',
          link: '/rag/'
        },
        {
          text: 'RAG 课件',
          items: [
            { text: 'RAG 课件（完整版）', link: '/rag/rag-course' }
          ]
        },
        {
          text: '专题笔记',
          items: [
            { text: 'Hybrid Fusion 混合检索', link: '/rag/hybrid-fusion' },
            { text: 'SemanticChunker 语义分块', link: '/rag/semantic-chunker' },
            { text: '多模态 RAG 流程', link: '/rag/multimodal-rag' }
          ]
        },
        {
          text: '项目资料',
          items: [
            { text: 'GraphRAG + 多模态 RAG + Ragas', link: '/rag/graphrag-multimodal-rag-ragas' },
            { text: 'RAG + LangGraph + Milvus', link: '/rag/rag-langgraph-milvus' }
          ]
        }
      ],
      '/openclaw/': [
        {
          text: 'OpenClaw 企业实战',
          link: '/openclaw/'
        },
        {
          text: '企业实战项目案例',
          items: [
            { text: '基于 Harness Engineering 架构的企业实战项目', link: '/openclaw/harness-project' }
          ]
        }
      ],
      '/agent-loop/': [
        {
          text: 'Agent Loop & Loop Engineering',
          link: '/agent-loop/'
        }
      ],
      '/interview/': [
        {
          text: '面试考核',
          link: '/interview/'
        },
        {
          text: '大标题索引',
          items: [
            { text: '一、企业级考核知识点全景分析', link: '/interview/01-overview' },
            { text: '二、LangChain 模型与 Agent 开发（14 题）', link: '/interview/02-langchain' },
            { text: '三、短期记忆、长期记忆及 Runtime（16 题）', link: '/interview/03-memory-runtime' },
            { text: '四、MCP 集成与安全机制（6 题）', link: '/interview/04-mcp-security' },
            { text: '五、LangGraph 工作流编排（21 题）', link: '/interview/05-langgraph' },
            { text: '六、多智能体项目开发（9 题）', link: '/interview/06-multi-agent' },
            { text: '七、RAG 企业知识库开发（16 题）', link: '/interview/07-rag' },
            { text: '八、多模态 RAG 与 RAGAS（4 题）', link: '/interview/08-multimodal-ragas' }
          ]
        }
      ]
    },

    outline: {
      level: [2, 3],
      label: '本页目录'
    },

    docFooter: {
      prev: '上一页',
      next: '下一页'
    },

    search: {
      provider: 'local'
    },

    footer: {
      message: '基于 VitePress 构建，托管于 GitHub Pages',
      copyright: 'Copyright © 2026'
    },

    lastUpdated: {
      text: '最后更新于',
      formatOptions: { dateStyle: 'short', timeStyle: 'short' }
    }
  }
}))
