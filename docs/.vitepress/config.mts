import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

export default withMermaid(defineConfig({
  // 部署到 GitHub Pages 项目站点时需与仓库名一致
  base: '/AISummary/',
  lang: 'zh-CN',
  title: '知识库笔记',
  description: '个人知识库：Java、Python、大数据、运维与云原生、AI 大模型（LangChain、LangGraph、RAG）学习笔记',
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
        text: 'Java',
        items: [
          { text: '模块首页', link: '/java/' },
          { text: 'HTML 知识总结', link: '/java/html' },
          { text: 'CSS 知识总结', link: '/java/css' },
          { text: 'JavaScript 基础语法', link: '/java/js-basic' },
          { text: 'JS 事件 + BOM + DOM + 表单', link: '/java/js-dom' },
          { text: 'JQuery & Ajax', link: '/java/jquery-ajax' },
          { text: 'Bootstrap & LayUI', link: '/java/bootstrap-layui' },
          { text: 'Servlet 入门', link: '/java/servlet-basic' },
          { text: 'Servlet 进阶', link: '/java/servlet-advanced' },
          { text: 'JSP', link: '/java/jsp' },
          { text: 'FreeMarker', link: '/java/freemarker' },
          { text: 'Spring IoC & DI', link: '/java/spring-ioc-di' },
          { text: 'Spring AOP', link: '/java/spring-aop' },
          { text: 'Spring JDBC 与事务', link: '/java/spring-jdbc-tx' },
          { text: 'SpringMVC', link: '/java/springmvc' },
          { text: 'SpringBoot', link: '/java/springboot' },
          { text: 'Linux 常用指令', link: '/java/linux' },
          { text: 'Redis 缓存', link: '/java/redis' },
          { text: '用户模块构建思路', link: '/java/cloud-note-user' },
          { text: '项目复盘总结', link: '/java/cloud-note-review' },
          { text: '云R记课件（PDF 转换版）', link: '/java/cloud-note-pdf' }
        ]
      },
      {
        text: 'Python',
        items: [
          { text: '模块首页', link: '/python/' },
          { text: 'Python 基础编程', link: '/python/basic' },
          { text: 'Python 高级编程', link: '/python/advanced' },
          { text: 'Python 网络与并发编程', link: '/python/network-concurrency' },
          { text: '聊天室项目代码拆解', link: '/python/chatroom-code' },
          { text: '聊天室运行流程走查', link: '/python/chatroom-flow' },
          { text: 'NumPy 知识总结', link: '/python/numpy' },
          { text: 'Pandas 知识总结', link: '/python/pandas' },
          { text: 'Python 面试真题', link: '/python/interview' }
        ]
      },
      {
        text: '大数据',
        items: [
          { text: '模块首页', link: '/bigdata/' },
          { text: '数仓维度建模理论知识总结', link: '/bigdata/warehouse-modeling' },
          { text: 'Flume & DataX 知识总结', link: '/bigdata/flume-datax' },
          { text: 'Presto 知识总结', link: '/bigdata/presto' },
          { text: 'DolphinScheduler 知识总结', link: '/bigdata/dolphinscheduler' },
          { text: 'Redis 知识总结', link: '/bigdata/redis' },
          { text: 'ZooKeeper 知识总结', link: '/bigdata/zookeeper' },
          { text: 'HDFS 知识总结', link: '/bigdata/hdfs' },
          { text: 'MapReduce 知识总结', link: '/bigdata/mapreduce' },
          { text: 'YARN 知识总结', link: '/bigdata/yarn' },
          { text: 'Hive 知识总结', link: '/bigdata/hive' },
          { text: 'Scala 基础语法', link: '/bigdata/scala-basic' },
          { text: 'Scala 面向对象', link: '/bigdata/scala-oop' },
          { text: 'Scala 高阶函数', link: '/bigdata/scala-higher-order' },
          { text: 'Scala 集合与泛型', link: '/bigdata/scala-collection' },
          { text: 'Scala 模式匹配', link: '/bigdata/scala-pattern-matching' },
          { text: 'Scala IO 流与隐式', link: '/bigdata/scala-io-implicit' },
          { text: 'Spark Core', link: '/bigdata/spark-core' },
          { text: 'Spark SQL', link: '/bigdata/spark-sql' },
          { text: 'Spark 优化', link: '/bigdata/spark-optimize' },
          { text: '大数据阶段二面试真题（37 题）', link: '/bigdata/interview-stage2' },
          { text: '大数据阶段一面试真题（47 题）', link: '/bigdata/interview' }
        ]
      },
      {
        text: '运维',
        items: [
          { text: '模块首页', link: '/ops/' },
          { text: 'Linux 命令分类总结', link: '/ops/linux' },
          { text: 'Linux 命令速查表', link: '/ops/linux-ref' },
          { text: 'Shell 脚本编程知识总结', link: '/ops/shell' },
          { text: 'Docker 知识总结', link: '/ops/docker' },
          { text: 'Docker 速查笔记', link: '/ops/docker-ref' },
          { text: 'Kubernetes 知识总结', link: '/ops/k8s' },
          { text: 'K8s 速查笔记', link: '/ops/k8s-ref' },
          { text: 'Linux & Shell 面试真题', link: '/ops/linux-interview' },
          { text: 'Docker & K8s 面试真题', link: '/ops/interview' }
        ]
      },
      {
        text: 'AI',
        items: [
          { text: '模块首页', link: '/ai/' },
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
      '/python/': [
        {
          text: 'Python 编程',
          link: '/python/'
        },
        {
          text: '课程笔记',
          items: [
            { text: 'Python 基础编程', link: '/python/basic' },
            { text: 'Python 高级编程', link: '/python/advanced' },
            { text: 'Python 网络与并发编程', link: '/python/network-concurrency' }
          ]
        },
        {
          text: '聊天室项目实战',
          items: [
            { text: '项目代码拆解分析', link: '/python/chatroom-code' },
            { text: '项目运行流程走查', link: '/python/chatroom-flow' }
          ]
        },
        {
          text: '数据分析基础库',
          items: [
            { text: 'NumPy 知识总结', link: '/python/numpy' },
            { text: 'Pandas 知识总结', link: '/python/pandas' }
          ]
        },
        {
          text: '面试真题',
          items: [
            { text: 'Python 面试真题（25 题）', link: '/python/interview' }
          ]
        }
      ],
      '/ops/': [
        {
          text: '运维与云原生',
          link: '/ops/'
        },
        {
          text: 'Linux 与 Shell',
          items: [
            { text: 'Linux 命令分类总结', link: '/ops/linux' },
            { text: 'Linux 命令速查表', link: '/ops/linux-ref' },
            { text: 'Shell 脚本编程知识总结', link: '/ops/shell' }
          ]
        },
        {
          text: 'Docker',
          items: [
            { text: 'Docker 知识总结', link: '/ops/docker' },
            { text: 'Docker 速查笔记', link: '/ops/docker-ref' }
          ]
        },
        {
          text: 'Kubernetes',
          items: [
            { text: 'Kubernetes 知识总结', link: '/ops/k8s' },
            { text: 'K8s 速查笔记', link: '/ops/k8s-ref' }
          ]
        },
        {
          text: '面试真题',
          items: [
            { text: 'Linux & Shell 面试真题（10 题）', link: '/ops/linux-interview' },
            { text: 'Docker & K8s 面试真题（9 题）', link: '/ops/interview' }
          ]
        }
      ],
      '/bigdata/': [
        {
          text: '大数据',
          link: '/bigdata/'
        },
        {
          text: '阶段二 · 数仓与工具链',
          items: [
            { text: '数仓维度建模理论知识总结', link: '/bigdata/warehouse-modeling' },
            { text: 'Flume & DataX 知识总结', link: '/bigdata/flume-datax' },
            { text: 'Presto 知识总结', link: '/bigdata/presto' },
            { text: 'DolphinScheduler 知识总结', link: '/bigdata/dolphinscheduler' },
            { text: 'Redis 知识总结', link: '/bigdata/redis' }
          ]
        },
        {
          text: '分布式协调',
          items: [
            { text: 'ZooKeeper 知识总结', link: '/bigdata/zookeeper' }
          ]
        },
        {
          text: 'Hadoop',
          items: [
            { text: 'HDFS 知识总结', link: '/bigdata/hdfs' },
            { text: 'MapReduce 知识总结', link: '/bigdata/mapreduce' },
            { text: 'YARN 知识总结', link: '/bigdata/yarn' }
          ]
        },
        {
          text: '数据仓库',
          items: [
            { text: 'Hive 知识总结', link: '/bigdata/hive' }
          ]
        },
        {
          text: 'Scala',
          items: [
            { text: 'Scala 基础语法', link: '/bigdata/scala-basic' },
            { text: 'Scala 面向对象', link: '/bigdata/scala-oop' },
            { text: 'Scala 高阶函数', link: '/bigdata/scala-higher-order' },
            { text: 'Scala 集合与泛型', link: '/bigdata/scala-collection' },
            { text: 'Scala 模式匹配', link: '/bigdata/scala-pattern-matching' },
            { text: 'Scala IO 流与隐式', link: '/bigdata/scala-io-implicit' }
          ]
        },
        {
          text: 'Spark',
          items: [
            { text: 'Spark Core', link: '/bigdata/spark-core' },
            { text: 'Spark SQL', link: '/bigdata/spark-sql' },
            { text: 'Spark 优化', link: '/bigdata/spark-optimize' }
          ]
        },
        {
          text: '面试真题',
          items: [
            { text: '大数据阶段二面试真题（37 题）', link: '/bigdata/interview-stage2' },
            { text: '大数据阶段一面试真题（47 题）', link: '/bigdata/interview' }
          ]
        }
      ],
      '/java/': [
        {
          text: 'Java 后端',
          link: '/java/'
        },
        {
          text: '前端基础',
          items: [
            { text: 'HTML 知识总结', link: '/java/html' },
            { text: 'CSS 知识总结', link: '/java/css' },
            { text: 'JavaScript 基础语法', link: '/java/js-basic' },
            { text: 'JS 事件 + BOM + DOM + 表单', link: '/java/js-dom' },
            { text: 'JQuery & Ajax', link: '/java/jquery-ajax' },
            { text: 'Bootstrap & LayUI', link: '/java/bootstrap-layui' }
          ]
        },
        {
          text: 'JavaWeb 核心',
          items: [
            { text: 'Servlet 入门', link: '/java/servlet-basic' },
            { text: 'Servlet 进阶', link: '/java/servlet-advanced' },
            { text: 'JSP', link: '/java/jsp' },
            { text: 'FreeMarker', link: '/java/freemarker' }
          ]
        },
        {
          text: 'Spring 生态',
          items: [
            { text: 'Spring IoC & DI', link: '/java/spring-ioc-di' },
            { text: 'Spring AOP', link: '/java/spring-aop' },
            { text: 'Spring JDBC 与事务', link: '/java/spring-jdbc-tx' },
            { text: 'SpringMVC', link: '/java/springmvc' },
            { text: 'SpringBoot', link: '/java/springboot' }
          ]
        },
        {
          text: '部署与缓存',
          items: [
            { text: 'Linux 常用指令', link: '/java/linux' },
            { text: 'Redis 缓存', link: '/java/redis' }
          ]
        },
        {
          text: '项目实战 · 云日记',
          items: [
            { text: '用户模块构建思路', link: '/java/cloud-note-user' },
            { text: '项目复盘总结', link: '/java/cloud-note-review' },
            { text: '云R记课件（PDF 转换版）', link: '/java/cloud-note-pdf' }
          ]
        }
      ],
      '/ai/': [
        {
          text: 'AI 大模型应用',
          link: '/ai/'
        },
        {
          text: '框架教程',
          items: [
            { text: 'LangChain', link: '/langchain/' },
            { text: 'LangGraph', link: '/langgraph/' },
            { text: 'RAG 项目', link: '/rag/' }
          ]
        },
        {
          text: '项目实战',
          items: [
            { text: '携程智能助手项目', link: '/ctrip/' },
            { text: 'OpenClaw 企业实战', link: '/openclaw/' },
            { text: 'Agent Loop & Loop Engineering', link: '/agent-loop/' }
          ]
        },
        {
          text: '面试题库',
          items: [
            { text: '面试考核题库（86 题）', link: '/interview/' },
            { text: '面试真题整理（75 题）', link: '/interview/real-questions' }
          ]
        }
      ],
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
        },
        {
          text: '面试真题整理',
          items: [
            { text: '面试真题 75 题（全本）', link: '/interview/real-questions' }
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
