import { defineConfig } from 'vitepress'

export default defineConfig({
  // 部署到 GitHub Pages 项目站点时改为 '/<仓库名>/'
  base: '/knowledge-base/',
  lang: 'zh-CN',
  title: '知识库笔记',
  description: '个人知识库：AI 大模型、LangChain 等学习笔记',
  cleanUrls: true,
  ignoreDeadLinks: true,

  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      {
        text: 'AiNote',
        items: [
          { text: 'LangChain', link: '/langchain/' },
          { text: 'LangGraph', link: '/langgraph/' },
          { text: 'RAG', link: '/rag/' }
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
            { text: '第3章 Agent 智能体', link: '/langchain/ch3-agent' }
          ]
        }
      ],
      '/langgraph/': [
        {
          text: '课程索引',
          link: '/langgraph/'
        },
        {
          text: 'LangGraph 教程',
          items: [
            { text: '第1章 快速入门', link: '/langgraph/ch1-quickstart' },
            { text: '第2章 工作模式与运行', link: '/langgraph/ch2-modes' }
          ]
        }
      ],
      '/rag/': [
        {
          text: '课程索引',
          link: '/rag/'
        },
        {
          text: 'RAG 教程',
          items: [
            { text: '第1章 RAG 流程', link: '/rag/ch1-pipeline' },
            { text: '第2章 Hybrid Fusion 混合检索', link: '/rag/ch2-hybrid' }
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
})
