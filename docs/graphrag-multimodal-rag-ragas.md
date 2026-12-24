# 《GraphRAG + 多模态 RAG + Ragas 的项目开发》详细总结

## 1. 高级 RAG 技术链

高级 RAG 技术链：

整条链路可以浓缩成下面这张图：

```
普通 RAG 的不足
      ↓
   GraphRAG ──────────────→ 知识图谱构建 ──────────────→ Microsoft GraphRAG
      ↓                                                    ↓
   Neo4j 图数据库 ←──── LangChain + Neo4j ←──── LLM 自动抽取实体/关系
      ↓                                                    │
   GraphCypherQAChain 图查询                               │
      ↓                                                    │
   ┌──────────────────────────────────────────┐           │
   ▼                                          ▼           │
Dots.OCR 文档解析                          Milvus 向量数据库
   └──────────────────┬───────────────────────┘
                      ▼
                 多模态 RAG
                      ↓
            GME-Qwen2-VL Embedding
                      ↓
                  RAG 检索回答
                      ↓
                    Ragas
                      ↓
            检索质量 / 回答质量评估
                      ↓
                  继续优化系统
```

三个核心系统

| 系统 | 解决的问题 |
| --- | --- |
| GraphRAG | 传统 Chunk RAG 难以表达实体关系、做多跳推理的问题 |
| 多模态 RAG | 文字、表格、图片都能进入知识库并被检索 |
| Ragas | 对检索结果和生成结果进行量化评估，而不是靠感觉判断好坏 |

其中 GraphRAG 的定义是：把知识图谱与 RAG 结合，通过实体、关系、社区等图结构增强 LLM 的推理与回答能力。与传统 RAG 相比，它更强调结构化关系和多跳推理，这也是它与"切块 + 向量相似度"路线最本质的区别。

## 2. 为什么需要 GraphRAG

### 2.1 传统 RAG 的核心模式

传统 RAG 的基本流程可以概括为一条直线：先把文档切块（Chunk），对每个块做 Embedding 得到向量，存入向量数据库；用户提问时，把问题也转成向量，在库里做相似度检索，取回最相关的 Top-K 个块，连同问题一起交给 LLM 生成回答。

```
Document → Chunk → Embedding → Vector Database → Similarity Search
      → Top-K Chunk → LLM → Answer
```

它的核心思想用一句话说就是：**把文本切块，然后用向量相似度找与用户问题最接近的块**。这种模式在处理 FAQ（常见问题解答）、局部知识查询、文档片段匹配、简单事实问答这类场景时非常有效，因为答案往往就藏在某一个或某几个片段里，向量检索能快速定位到它们。

但问题也随之而来：知识原本是存在关系的，切块这个动作本身会把关系切断。原始知识可能是一张关系网，比如"阿里巴巴的创始人是马云，阿里巴巴旗下有淘宝"，切块之后，这三者可能散落在不同的文本块里，彼此之间的关联被物理地拆开了。最终向量库里只剩下一些彼此独立的文本块，它们各自"知道"自己包含的词，却不知道和其他块之间的语义关系。

这一点在涉及多跳推理的问题上尤其致命。比如用户问"马云和淘宝是什么关系"，正确答案需要沿着"马云 → 阿里巴巴 → 淘宝"这条路径走两步才能得出。传统向量检索本质上是在做"问题与文本片段的语义匹配"，它擅长找到"看起来相关"的片段，却不擅长沿着关系路径一步步推导。它可能找到"马云创立了阿里巴巴"这个块，也可能找到"阿里巴巴旗下拥有淘宝"这个块，但要它自己把这些信息拼接成一条推理链，就超出了纯向量检索的能力范围。

这就是 GraphRAG 的出发点：传统纯向量检索难以处理多实体关系、多跳推理，以及切块导致的上下文断裂问题。解决思路不是换一种切法，而是在知识表达和检索过程里引入图结构。

### 2.2 GraphRAG 的核心思想

GraphRAG 不再只保存 Chunk，它还会从文本中抽取实体（Entity）、关系（Relationship）、声明（Claim / Covariate）、社区（Community）社区报告（Community Report）。

也就是说，除了"原文切块"，它还额外维护了一张"知识地图"，记录谁和谁有关、有什么关系、属于哪个圈子。

举个具体例子。原文只有一句话："马云创立了阿里巴巴，阿里巴巴旗下拥有淘宝。"经过抽取后，会得到三个实体和两条关系：

```
(:Person {name: "马云"})  --FOUNDED-->  (:Company {name: "阿里巴巴"})  --OWNS-->  (:Company {name: "淘宝"})
```

这时再问"马云和淘宝是什么关系"，系统就能沿着图走一条明确的路径：马云 FOUNDED 阿里巴巴，阿里巴巴 OWNS 淘宝，从而完成多跳关系分析。这个例子很小，但它的意义在于：图结构把"关系"变成了可以被检索和推理的一等公民，而不只是文本中的隐含信息。

需要澄清一个常见误解：GraphRAG 的核心**不是**把向量数据库换成图数据库。它是在 RAG 的知识表达和检索过程中，额外引入实体、关系和社区结构，让 LLM 在回答时不仅能看到相关文本片段，还能看到这些片段背后的关系网络。向量检索和图检索在 GraphRAG 里通常是共存的，这一点在后面讲 Microsoft GraphRAG 时还会再强调。

### 2.3 Microsoft GraphRAG 的知识模型

Microsoft GraphRAG 定义了一套比较完整的数据模型，理解这套模型是理解整个框架的钥匙。它包含七个核心对象：

| 对象 | 含义 |
| --- | --- |
| `Document` | 原始输入文档 |
| `TextUnit` | 从 Document 切出来的文本单元，是抽取和检索的基本单位 |
| `Entity` | 从 TextUnit 中抽取出的实体（人、组织、地点、概念等） |
| `Relationship` | 实体之间的关系，带类型（如 FOUNDED、OWNS） |
| `Covariate` | 与实体相关的声明性信息（如时间、地点、状态等事实断言） |
| `Community` | 根据实体关系聚类出的社区（社区内的实体联系更紧密） |
| `Community Report` | LLM 对某个 Community 生成的总结报告 |

这些对象之间存在清晰的上下游关系：文档先切成 TextUnit，TextUnit 被 LLM 抽取出 Entity 和 Relationship，实体和关系构成知识图谱；图谱再按社区划分，每个社区生成一份 Community Report。整个数据流如下：

```
Document → TextUnit → Entity + Relationship → Knowledge Graph → Community → Community Report
```

注意 `Covariate` 这个对象容易和 `Claim` 混在一起理解。在 Microsoft GraphRAG 的语境里，Covariate 记录的是与实体绑定的、有时间或上下文限定的事实声明，比如"某公司于某年完成了某轮融资"，这类信息带有明显的事件属性，和单纯的实体描述（"阿里巴巴是一家电商公司"）不同。它们是图谱里"动态事实"的那一部分。

还需要注意的是，这套模型里几乎所有环节都有 LLM 参与：实体抽取、关系抽取、摘要生成、声明提取、社区报告生成，全部由 LLM 完成。这意味着 GraphRAG 的索引阶段本质上是一个"用 LLM 把非结构化文本转成结构化知识"的过程，成本主要在构建阶段，而不是查询阶段。

## 3. Microsoft GraphRAG：索引、查询与使用

### 3.1 索引流程：从文档到图谱

索引（Index）是整个 GraphRAG 部分最重要的流程，它回答的问题是"原始文档是怎么一步步变成图谱和报告的"。整个过程分两大阶段：先把文档切成文本单元，再对每个文本单元做图抽取。

#### 3.1.1 阶段一：Document → TextUnit

原始文档首先被切成若干文本单元（TextUnit），一个文档通常对应多个 TextUnit：

```
Document A
├── TextUnit 1
├── TextUnit 2
└── TextUnit 3
```

TextUnit 承担两个职责：一是作为 LLM 抽取知识的输入，二是作为图谱知识回溯原始文本的来源。也就是说，将来任何一个实体或关系，都能顺着 TextUnit 找到它在原文中的出处，这一点对可追溯性至关重要。

切块大小是可配置的，并且存在一组需要权衡的取舍。较小的 TextUnit 在抽取时保真度更好——LLM 一次读的文本少，不容易遗漏细节、不容易把不同话题的实体混在一起；但代价是参考文本更碎，后续做向量检索时可能找不到足够完整的上下文，而且相同量的文档会产生更多 TextUnit，抽取次数和成本都上升。较大的 TextUnit 正好相反：上下文更完整、处理速度更快，但抽取时 LLM 可能"顾头不顾尾"，保真度下降。实际使用中需要根据文档类型和预算在这三者之间找平衡点。

#### 3.1.2 阶段二：图抽取（Graph Extraction）

针对每个 TextUnit，LLM 会执行三类抽取任务：实体抽取（Entity Extraction）、关系抽取（Relationship Extraction）、声明抽取（Claim Extraction），产出对应的 Entities、Relationships、Claims。

以"马云创办了阿里巴巴"这句话为例，抽取结果大致是：实体"马云"（类型 Person）、实体"阿里巴巴"（类型 Company）、关系"马云 --FOUNDED--> 阿里巴巴"。注意这里的 FOUNDED 是关系类型，由 LLM 根据语义判断并命名，这也是为什么后续会有 Schema 约束的问题——如果不加约束，LLM 每次可能给同一种关系起不同的名字，图谱会迅速失控。

抽取完成之后，实体和关系被写入知识图谱，图谱的基本结构就成形了。

### 3.2 社区检测：让大图变得可读

有了实体和关系之后，会得到一张大型知识图谱。但如果图里有几十万甚至上百万个节点，直接让 LLM 去理解整张图同样不可行——上下文装不下，推理也做不动。所以 Microsoft GraphRAG 引入了社区（Community）的概念，用 **Leiden 算法** 做分层社区检测。

Leiden 算法是一种基于模块度优化的社区发现算法，它是 Louvain 算法的改进版，能更快地发现高质量社区，并且保证结果是连通的。所谓"社区"，就是图里联系紧密的一群节点：同一社区内部的实体关系密集，不同社区之间的关联稀疏。举例来说，一张包含众多公司的知识图谱，很可能聚出"电商社区"（阿里巴巴、淘宝、天猫）、"社交社区"（腾讯、微信、QQ）、"搜索社区"（百度、搜索引擎）这样的划分。

社区不是只有一级。Leiden 算法会在社区之上继续聚类，形成层级结构：Level 0 → Level 1 → Level 2，层级越深，社区越粗粒度，代表的知识粒度也越大。低层社区对应具体的小主题，高层社区对应宏观的大主题。这种分层设计非常重要，因为后面讲 Global Search 时，查询方要**主动选择在哪个层级上做总结**——选底层能得到细节，选顶层能得到全局。

课程用分层 Leiden 算法递归聚类图结构，最终生成实体表、关系表和社区表，这些表就是后续检索和报告生成的数据基础。

### 3.3 Community Report：社区的"总结报告"

社区建好之后，每个社区内的实体、关系、声明会被汇总起来，交给 LLM 生成一份社区报告（Community Report）。报告的内容不是简单的罗列，而是对该社区的概括性描述，比如"阿里巴巴是……其主要业务包括……淘宝与阿里巴巴之间……相关人物包括……"。

社区报告的价值在于：它把"一群实体 + 一堆关系"压缩成了一段可读的、自包含的文本。这样一来，系统在面对全局性问题时，不需要把整个社区的图谱细节都塞给 LLM，只需要把社区报告喂进去就够了。**Community Report 是后面 Global Search 的重要基础**，这一点在查询能力部分会反复用到。

所以 GraphRAG 真正拥有的不是一张图，而是四样东西的组合：原始文本（Text）+ 图谱（Graph）+ 社区（Community）+ 社区总结（Community Summary）。文本保细节，图谱保关系，社区和报告保全局视野。

### 3.4 向量嵌入仍然不可或缺

一个容易产生的误解是"GraphRAG 就不需要 Embedding 了"。实际上 Microsoft GraphRAG 最终仍会对需要向量搜索的数据生成 Embedding 并写入向量存储，主要针对三类数据：实体描述（Entity Description）、文本单元（TextUnit）、社区报告（Community Report）。

原因很直接：图谱擅长关系查询，但"这个问题和哪段内容最相关"这种入口问题，还是向量检索更拿手。GraphRAG 的查询是先定位（用向量找到相关的实体、文本或报告），再展开（沿图谱扩散或读取报告），两步缺一不可。

正确的理解是：

```
GraphRAG = Graph Structure + Text + Embedding + LLM
```

而不是"GraphRAG 等于 Neo4j"。图结构和向量索引是互补的两套索引，GraphRAG 把它们叠加起来用。

### 3.5 四种查询能力

Microsoft GraphRAG 提供了四种查询模式：Local Search（局部搜索）、Global Search（全局搜索）、DRIFT Search（动态推理搜索）、Question Generation（问题生成）。其中前三种是核心，对应不同的使用场景。

#### 3.5.1 Local Search：以实体为入口的扩散式查询

Local Search 以实体为入口，适合回答"某实体是谁""某实体有哪些业务""某实体有什么特性"这类具体问题，比如"马云是谁""阿里巴巴有哪些业务"。

它的完整流程是：先把用户问题通过 Embedding 或实体匹配映射到图谱中的相关实体，然后从这些实体出发向外扩展，把相邻的关系（Relationship）、声明（Covariate）、所在社区的社区报告（Community Report）、以及关联的原始文本（TextUnit）都收集起来，形成一个候选上下文池；再经过排序和过滤，把最相关的内容组装进上下文窗口，最后交给 LLM 生成回答。

一句话概括：**Local Search 是从一个具体知识点向周围扩散**。它把知识图谱中的结构化数据（实体、关系）与原始文本中的非结构化数据（TextUnit）组合成上下文，既能看到"谁和谁有关"，也能看到"原文到底怎么说的"。

#### 3.5.2 Global Search：从社区报告出发的全局总结

Global Search 不从具体实体开始，而是**从社区报告开始**。它适合回答那些没有明确实体指向的全局性问题，比如"整个知识库的主要主题是什么""整个行业有哪些重要趋势""这些公司整体上表现出了什么关系"。

它的处理过程采用 Map-Reduce 模式：先把用户问题与社区报告做匹配，选定一个社区层级（Community Level），取出该层级下的一批社区报告；然后把每份报告分批交给 LLM 独立生成中间答案（Map 阶段，每个中间答案对应一部分社区报告）；接着对这些中间答案评分、筛选出重点；最后再把筛选后的内容汇总给 LLM，生成最终答案（Reduce 阶段）。

Global Search 有个重要的成本权衡：**社区层级的选取会显著影响质量、Token 消耗和运行时间**。层级越细（选更低层），社区报告越多，每份报告的信息越详细，但 LLM 调用次数越多，成本和延迟随之上升；层级越粗，报告数量少、更概括，速度快但可能丢失细节。实际使用时要根据问题类型和预算选择合适的层级。

#### 3.5.3 DRIFT Search：全局方向 + 局部细节的折中

DRIFT 的全称是 Dynamic Reasoning and Inference with Flexible Traversal（带灵活遍历的动态推理与推断），它试图把 Global Search 的覆盖能力和 Local Search 的细节能力结合起来。

它的流程分三个核心阶段：首先在社区层做匹配，选出 Top-K 个社区并生成初步的宏观答案，同时产生一批 follow-up 问题（接下来该往哪个方向深挖）；然后转入 Local Search，沿着这些问题去探索具体的实体，得到新的答案和新的问题；这个过程反复迭代，最终形成一棵查询树，树根是宏观方向，树枝是逐步深入的细节，最后基于整棵树生成最终答案。

简单说，DRIFT 的思路是：**先从宏观社区找方向，再逐渐向具体实体深入**。它比纯 Global 更精准，比纯 Local 更有全局观，适合那些"既需要整体背景、又需要具体细节"的复杂问题。

#### 3.5.4 Question Generation：反客为主的问题生成

GraphRAG 还能基于已有知识生成用户可能进一步追问的问题。输入是图谱里的实体、关系、声明、社区报告和文本单元，输出是若干候选问题。

这带来一个能力上的扩展：GraphRAG 不仅能做 Question → Answer，还能做"已有问题 + 图上下文 → 推断值得进一步探索的问题"。这个能力在构建 Agent 场景、引导用户深度提问、或者做知识库的主动推荐时很有用。

### 3.6 使用方式：黑盒安装与源码安装

介绍两种使用 Microsoft GraphRAG 的方式。第一种是 `pip install graphrag` 安装官方发布版，称之为"黑盒应用"，主要通过 `init` （初始化配置）、`index` （构建索引）、`query` （查询）三个 CLI 命令完成初始化、建索引和查询，使用简单，但内部流程不可见、不可改。

第二种是源码安装，即从 GitHub 拉取源码自行运行。这种方式适合希望修改 GraphRAG Pipeline（流水线） 的场景，比如想调整抽取 prompt、换掉某个处理环节时，源码安装才有操作空间。

## 4. 用 Neo4j 自建 GraphRAG

不完全依赖 Microsoft GraphRAG 自己的 Pipeline，使用 Neo4j + LangChain 自己搭建一套 GraphRAG。这样做的好处是可控性强：用什么模型抽实体、用什么 Schema 存图、怎么写查询，全部可以由自己决定，也能看到每一步到底发生了什么。

### 4.1 Neo4j 解决什么问题

Neo4j 是一个图数据库（Graph Database），它保存的基本单元是节点（Node）、关系（Relationship）和属性（Property）。一个节点可以有若干属性，节点之间通过带类型的关系相连，例如"马云（Person 节点）--FOUNDED--> 阿里巴巴（Company 节点）"。

与之对照，传统关系数据库（如 MySQL、PostgreSQL）的基本单元是行（Row）、列（Column）和表（Table），数据通过外键和 JOIN 关联。关系数据库擅长存储"整齐的表格数据"，但查询多跳关系时，往往需要多次 JOIN，写起来繁琐、跑起来也慢。而图数据库把关系本身当作一等公民存储下来，查询"A 和 B 之间隔了几层关系"这类问题，就是沿着边遍历，天然高效。

所以 Neo4j 特别适合表达实体关系网络：社交关系、组织架构、知识图谱、供应链，都是它的典型场景。这也是选择它来存知识图谱的原因——图谱的本质就是"实体 + 关系"，和 Neo4j 的数据模型完全对应。

### 4.2 Cypher：图查询语言

Neo4j 使用 Cypher 作为查询语言。Cypher 的语法很接近自然语言，核心是 `MATCH` （匹配模式）、`RETURN` （返回结果）、`WHERE` （过滤条件）、`LIMIT` （限制数量）等子句。

课程给出的两个基础示例：

```
-- 查询 id 为"马云"的 Person 节点
MATCH (p:Person {id:'马云'})
RETURN p
-- 查询前 5 个 Person 节点
MATCH (people:Person)
RETURN people
LIMIT 5
```

可以看到，`(p:Person {id:'马云'})` 这种写法就是在声明一个模式：括号表示节点，冒号后面是标签，大括号里是属性条件。Cypher 的特点是用"画模式"的方式写查询，想查什么样的图结构，就把它画出来，可读性很强。

两个操作工具：Neo4j Browser 是网页端界面，用于执行和可视化 Cypher（能看到查询结果在图上怎么呈现）；Cypher Shell 是命令行工具，适合脚本化操作。开发和调试阶段通常先用 Browser 看图，确认查询正确后再写进代码。

### 4.3 APOC：LangChain 与 Neo4j 之间的桥梁

APOC（Awesome Procedures on Cypher）是 Neo4j 的一个扩展包，提供大量额外的过程、函数和工具，覆盖 Schema 查询、元数据访问、额外函数、图处理、条件执行等能力。 LangChain 的 `Neo4jGraph` 组件会调用 APOC 的扩展能力来完成一些底层操作，如果 Neo4j 环境里没有安装 APOC，LangChain 集成可能直接报错。

APOC 最常用的能力之一是 `apoc.meta.data()` ，它可以查询当前数据库的 Schema 元数据——有哪些标签、哪些属性、数据长什么样。在 LLM 生成 Cypher 的场景里，这个函数尤其有价值：模型在写查询之前，可以先调用它了解图结构，从而生成更准确的 Cypher。

APOC 视为 LangChain + Neo4j 工作流的重要依赖，搭建环境时属于必装项。

### 4.4 LangChain 的核心模块

LangChain 与 Neo4j 集成的七个核心对象：

| 模块 | 作用 |
| --- | --- |
| `Neo4jGraph` | Neo4j 操作封装，负责读写图、暴露 Schema 信息 |
| `Neo4jVector` | 在 Neo4j 上做向量检索（把图数据库当向量库用） |
| `GraphDocument` | 图结构数据的载体，承载节点、关系、来源等结构化信息 |
| `LLMGraphTransformer` | 用 LLM 把文本转成图结构（节点、关系、属性） |
| `GraphCypherQAChain` | 自然语言 → Cypher → 图查询 → 自然语言回答的完整链路 |
| `CypherQueryCorrector` | 对 LLM 生成的 Cypher 做修正，减少语法错误 |
| `Neo4jChatMessageHistory` | 把聊天记录存到 Neo4j，支持会话记忆 |

这些模块组合起来，正好构成一条自建 GraphRAG 的完整流水线：文档进来后，先由 `LLMGraphTransformer` 把文本转成 `GraphDocument` ，再通过 `Neo4jGraph` 写入 Neo4j；查询时，`GraphCypherQAChain` 负责把自然语言问题转成 Cypher、执行图查询、再把结果转回自然语言回答。`Neo4jVector` 和 `Neo4jChatMessageHistory` 则是两个扩展能力：前者让图库也能做向量检索，后者让图库还能当记忆存储用。

```
Documents → LLMGraphTransformer → GraphDocument → Neo4jGraph → Neo4j
      → GraphCypherQAChain → Question Answer
```

理解这条链路，就理解了"LangChain 自建 GraphRAG"的骨架：**索引侧是 LLM 抽图写库，查询侧是 LLM 生成 Cypher 查库**，中间隔着一层 Neo4j。

## 5. 知识图谱构建的工程质量

前面讲的是"怎么把文本变成图"，这里讲的是"怎么保证图建得对、建得稳"。ID 稳定性、唯一约束、Schema 控制，这些看似不起眼的问题，恰恰是决定知识图谱质量的关键。

### 5.1 实体碎片化：同一个实体被拆成多个节点

假设第一次抽取时，LLM 从文本里抽出了"阿里巴巴"；第二次抽取时，它写成了"阿里 巴巴"（中间带空格）；第三次变成了全角字符"Ａｌｉｂａｂａ"。如果直接把这些字符串原样作为节点写入图库，就会产生三个不同的节点——它们指向的是同一个真实实体，但在图里被拆散了。

这个现象叫**实体碎片化（Entity Fragmentation）**。它的危害不只是"多几个节点"那么简单：碎片化会让同一个实体的关系分散到多个节点上，查询时"阿里巴巴"只能查到一部分关系，图谱的连通性和答案质量都受影响。更麻烦的是，这个问题是随着 LLM 抽取的随机性反复出现的，不解决的话图谱会越建越乱。

针对这个问题引入两层机制。

#### 5.1.1 稳定 Document ID

第一层是给文档本身一个稳定的 ID。直接拿文件名当 ID 不够可靠——同名文件、不同版本、URL 变化都会导致同一个文档被当成两份。用 source URL，或者用"标题 + 摘要"做哈希，得到一个稳定的 Document ID。这样无论文档被处理多少次，只要内容来源没变，ID 就不会变，后续写入和溯源都能对得上。

#### 5.1.2 实体 ID 归一化

第二层是实体名称的归一化。使用 **Unicode NFKC 归一化 + 空白归一化** 处理实体名称：NFKC 会把全角字符转成半角（Ａｌｉｂａｂａ → Alibaba）、把兼容性字符统一到标准形式；空白归一化则把各种空白字符（半角空格、全角空格、制表符等）统一成同一种。经过这两步，"阿里 巴巴"和"阿里巴巴"在归一化后就会变成同一个字符串，写库时自然合并。

`stable_doc_id()` 和 `normalize_id()` 两套逻辑：前者负责给文档生成稳定 ID，后者负责给实体名做归一化。这是整个知识图谱工程质量的第一道防线。

### 5.2 数据库唯一约束与幂等写入

归一化只是应用层的努力，数据库层还需要一道保险：给实体 ID 建唯一约束。课程给出的 Cypher 如下：

```
CREATE CONSTRAINT entity_id IF NOT EXISTS
FOR (e:`__Entity__`)
REQUIRE e.id IS UNIQUE
```

这条约束的意思是：`__Entity__` 标签下的所有节点，其 `id` 属性必须唯一。有了它，数据库层面就保证了"同 ID 的实体不会被重复创建"。

唯一约束要配合 `MERGE` 使用才能发挥最大价值。`MERGE` 和 `CREATE` 的区别在于：`CREATE` 无条件创建新节点，`MERGE` 则先查找，存在就返回已有节点，不存在才创建。这保证了写入的**幂等性**——同样的数据写多少遍，结果都只有一份。所以完整的写入链路是：

```
文本实体 → normalize 归一化 → 稳定 ID → Unique Constraint → MERGE / Add Graph → 避免重复节点
```

到这里，应用层归一化 + 数据库层唯一约束 + MERGE 幂等写入，三层配合，实体碎片化问题才算被真正堵住。这也是"图数据库工程化"和"玩具 Demo"之间的一个分水岭。

### 5.3 LLMGraphTransformer：文本到图结构的转换器

`LLMGraphTransformer` 的作用是把非结构化文本转成图结构。它的工作方式是：把文本交给 LLM，让 LLM 从中抽取节点（Node）、关系（Relationship）和属性（Property），最后封装成 `GraphDocument` 输出。

```
LLMGraphTransformer(
    llm=llm,
    allowed_nodes=...,
    allowed_relationships=...,
    node_properties=...
)
```

它的三个核心参数体现了 Schema 控制的思想：

- `allowed_nodes` ：限制允许出现的实体类型。比如只允许 `Person` 和 `Company` ，那么 LLM 就不能抽取"城市"或"事件"类型的节点，除非你把它加进白名单。
- `allowed_relationships` ：限制允许出现的关系类型。比如只允许 `Person --WORKS_AT-->` `Company` ，LLM 就不能凭空造出"喜欢""讨厌"这类关系。
- `node_properties` ：指定节点上允许保留哪些属性。

这样做的目的是让多轮 LLM 抽取的结果保持统一的 Schema——不管文本怎么变，抽出来的图结构都遵循同一套约定，后续查询和下游处理才稳定可预期。

特别强调一个技术前提：用于图抽取的 LLM 需要支持 `with_structured_output` （结构化输出）。因为抽取结果的解析依赖模型返回结构化的 JSON，如果模型不支持结构化输出，就需要自己写 prompt 约束输出格式再手动解析，麻烦且不稳。

### 5.4 严格 Schema 与开放 Schema

基于上面的参数，给出两种 Schema 策略，对应不同的使用场景。

**严格 Schema**：配置 `allowed_nodes` 、`allowed_relationships` 、`strict_mode=True` ，并明确指定属性。优点是 Schema 稳定、噪声更少，抽取结果高度可控；缺点是灵活性差，遇到白名单之外的实体类型就只能丢掉。

**开放 Schema**：不限制节点和关系类型（或直接开启 `node_properties=True` 、`relationship_properties=True` ），让 LLM 自己决定抽什么。优点是能捕捉更多类型的信息，不遗漏新出现的实体；缺点是 Schema 不可控，可能出现同义异名的标签、混乱的关系类型，后期清洗成本高。

这两者之间体现的是同一个问题的两面：**Schema Control（模式控制）**。严格模式适合领域边界清晰、下游对结构有强要求的场景；开放模式适合探索期、语料主题宽泛的场景。实际项目中通常先开放抽取、再做一轮归一化和 Schema 收敛，或者先用小批量语料试跑，观察 LLM 的抽取规律后再定白名单。

### 5.5 写入 Neo4j 与来源追溯

得到 `GraphDocument` 之后，通过 `graph.add_graph_documents(...)` 批量写入 Neo4j。这一步有两个值得注意的参数：`baseEntityLabel` 和 `include_source` 。

`include_source=True` 时，文档本身也会作为一个节点保存，并通过 `Document --MENTIONS-->` `Entity` 这样的关系与它提到的实体相连。这样做的直接好处是**结果可追溯**：看到任何一个实体，都能顺着 MENTIONS 关系找到它出自哪份文档，再回到原文核实。对需要审计、需要引用出处的知识库场景，这几乎是必备能力。

`baseEntityLabel` 则是一个基础标签设计：给所有实体节点额外打上一个公共标签（ `__Entity__` ），这样查询时可以一键筛出"所有实体"，也方便统一建索引、统一做约束——前面那条唯一约束就是建在 `__Entity__.id` 上的。

### 5.6 GraphCypherQAChain：自然语言直达答案

图谱建好后，接下来是查询。`GraphCypherQAChain` 实现的是"自然语言 → Cypher → 图查询 → 自然语言回答"的完整链路：

```
User: "马云和阿里巴巴是什么关系？"
  → LLM 生成 Cypher
  → Neo4j 执行图查询
  → Query Result
  → LLM 转成自然语言回答
```

即 `NL` `→` `Cypher` `→` `Graph` `→` `Result` `→` `Answer` 。这个链路里，第一次 LLM 调用负责"把问题翻译成图查询"，第二次 LLM 调用负责"把查询结果翻译回人话"。中间任何一步出错（Cypher 写错、查询结果不对、回答没有忠实于结果），都会影响最终答案质量，这也是为什么前面要强调 Schema 稳定——LLM 写 Cypher 时依赖图结构信息，Schema 越乱，Cypher 越容易写错。

控制参数：

- `cypher_prompt` ：定制生成 Cypher 的提示词，可以注入图 Schema 信息，帮助 LLM 写出更准确的查询。
- `qa_prompt` ：定制把查询结果转成回答的提示词。
- `validate_cypher` ：是否在真正执行前校验 Cypher 的正确性。
- `return_intermediate_steps` ：是否返回中间步骤（生成的 Cypher、查询结果等），便于调试和追踪。
- `use_function_response=True` ：把查询结果以 Tool Response 的形式返回给上层 Agent，用于 Agent / Tool 集成场景——也就是说，GraphCypherQAChain 不仅能独立问答，还能作为 Agent 的一个工具被调用。

`allow_dangerous_requests=True` 。这个参数默认是关闭的，它放开了"允许执行任意 Cypher"的能力。为了跑通 Demo 打开了它，但在真实项目中这意味着 LLM 生成的任何查询都会被执行——包括可能破坏数据的 `DELETE` 、`DETACH DELETE` 等语句，属于需要特别留意的安全风险，生产环境应当通过只读账号、查询白名单等方式加以限制。

## 6. 多模态解析：从 PDF 到结构化 Markdown

多模态 RAG 要解决的问题很实际：企业知识库里大量文档是 PDF，而 PDF 里不仅有文字，还有表格、图片、复杂的排版布局。如果只把 PDF 当纯文本处理，表格和图片里的信息就全丢了。所以多模态 RAG 的第一步，是把 PDF 解析成结构化数据，之后再决定怎么入库。

### 6.1 Dots.OCR 在架构中的位置

使用 Dots.OCR 承担 PDF 解析这一步。要理解它的定位，先得明确它的职责边界：**Dots.OCR 不负责检索，它负责把原始复杂 PDF 转化成后续 RAG 可以处理的数据**。

企业 PDF 的原始形态通常包含文字、表格、图片、栏式排版等多种元素，这些元素混在一起，机器无法直接理解。Dots.OCR 通过 OCR（光学字符识别）+ 布局解析（Layout Parsing），把 PDF 里的内容识别出来、把版面结构还原出来，输出一份结构化文档（ Markdown 格式）。这一步是整个多模态链路的地基：解析质量直接决定后面所有环节的上限，如果 OCR 把表格识别乱了、把图片位置搞丢了，后续检索到的信息必然失真。

### 6.2 Dots.OCR 的部署方式

采用 `DotsOCR + vLLM` 的方式部署。vLLM 是一个高性能 LLM 推理引擎，负责把 Dots.OCR 的视觉语言模型跑起来，并通过 OpenAI 兼容接口对外提供推理服务——这意味着下游代码可以像调用 OpenAI API 一样调用它，接入成本很低。

部署时涉及的关键配置包括：`PYTHONPATH` （环境路径）、`trust-remote-code` （允许加载远程代码，vLLM 加载自定义模型时需要）、`served-model-name` （对外暴露的模型名）、`tensor-parallel-size` （张量并行度，多卡推理时切分）、`gpu-memory-utilization` （显存利用率上限，防止显存打满）。

调用解析函数时，可以控制的参数也很多，大致分几类：

- **输入输出**：`input_path` （待解析文件路径）、`output` （结果输出位置）。
- **模型与推理**：`model_name` 、`temperature` 、`top_p` （采样参数）、`max_completion_tokens` （最大生成长度）。
- **图像处理**：`dpi` （扫描分辨率）、`min_pixels` / `max_pixels` （图像像素范围，控制送入模型的分辨率）。
- **版面与并发**：`bbox` （版面框，指定要解析的区域）、`prompt` （解析指令）、`num_thread`（并发线程数）。

这些参数里，`dpi` 和 `min_pixels` / `max_pixels` 对 OCR 效果影响最大：分辨率太低识别不清，太高则拖慢推理速度、浪费显存，需要根据文档质量调平衡。

### 6.3 为什么先转 Markdown 而不是纯文本

这一流程的关键不是"PDF → 纯文本"，而是"PDF → 布局感知的 OCR → Markdown"。为什么要绕这一道？因为纯文本会把版面信息全部抹平——标题变成普通句子，表格变成一串字符，图片直接消失，后面想区分内容类型就无从下手了。

Markdown 的优势在于它保留了文档的结构：标题（Heading）、正文（Text）、表格（Table）、图片引用（Image Reference）都在。解析完成后，程序可以逐段判断"这是文本？这是表格？还是图片？"，然后让不同类型的内容进入不同的处理管线：

- 文本 → 走文本分块 + 文本 Embedding；
- 表格 → 可以按结构化文本处理，或转成文本描述；
- 图片 → 提取出来，走多模态 Embedding。

这种"按内容类型分流"的设计，正是多模态 RAG 区别于普通 RAG 的核心。

### 6.4 文本的分块策略

文本分块上采用两层策略。第一层用 `MarkdownHeaderTextSplitter` ，按照 Markdown 的标题结构切分——标题天然是文档的骨架，按标题切能让每个块自带上下文（属于哪一节），比盲目按字符数切更合理。

第二层是长度判断：如果切出来的 Chunk 仍然过长（课程示例的阈值是超过 1000），就用 `SemanticChunker` 再按语义切分一次。语义切分不是数字符，而是根据句子之间的语义连贯性找断点，尽量让每个块内部主题一致。

```
文档结构切分（MarkdownHeaderTextSplitter）+ 语义切分（SemanticChunker）
```

两层策略的组合逻辑是：先用结构信息（标题）定大框架，再用语义信息（连贯性）细化超长块，兼顾了"上下文完整"和"块粒度合理"两个目标。

### 6.5 图片的处理链路

对于 Markdown 中的图片，流程是：提取图片的 URL 或 Base64 数据 → 下载或解码 → 保存为 PNG → 交给多模态 Embedding 模型生成图像向量 → 写入 Milvus。

```
提取 URL / Base64 → 下载 / Decode → PNG → Multimodal Embedding Model → Image Vector → Milvus
```

这里的关键设计是：**图片不是走"OCR → 文字 → 文本 Embedding"这一条路**，而是直接保留图片本身的语义信息，进入多模态 Embedding。两套方案的区别在于：OCR 转文字会丢失图像信息——图表的结构、形状、颜色、空间布局，转成文字后都变了味；而直接对图片做 Embedding，图像本身的语义特征（比如这张图表达的趋势、关系、结构）能被原样保留下来。

这个取舍在具体场景里各有价值：如果图片里主要是文字（比如扫描的合同页），OCR 转文字更合适；如果图片里有图表、示意图、截图，直接多模态 Embedding 往往信息损失更小。选择后者，意味着知识库里图片是作为"图像"本身被检索的，而不是作为"文字的图片版"。

## 7. Milvus 向量检索与混合检索

### 7.1 为什么还需要向量数据库

在引入 Milvus 之前，已经有一套图谱存储（Neo4j）。那为什么还要再加一个向量数据库？因为两者的擅长领域不同：图数据库擅长实体和关系的查询（"谁和谁有什么关系"），向量数据库擅长嵌入向量的相似度搜索（"什么内容和这个问题最像"）。知识库里既有结构化的关系，也有非结构化的文本和图片，两者都需要被检索到。

Milvus 用来保存四类数据：文本嵌入（Text Embedding）、图像嵌入（Image Embedding）、稀疏嵌入（Sparse Embedding）、元数据（Metadata）。它的工作方式是把非结构化的文本、图像、音频等内容通过 Embedding 模型转成向量，放入 Collection 中，然后对向量做高速的相似度搜索。

### 7.2 Milvus 的三种部署模式

Milvus 提供三种部署模式，按规模选型：

| 模式 | 适用场景 | 大致规模量级 |
| --- | --- | --- |
| Milvus Lite | 开发、原型、小规模实验 | 几百万向量以内 |
| Standalone | 单机中型部署，生产可用 | 约 1 亿级向量 |
| Distributed | Kubernetes 集群上的大规模部署 | 亿级到数百亿级向量 |

### 7.3 Milvus 的数据模型

Milvus 的数据模型是四级结构：Database（数据库）→ Collection（集合）→ Schema（模式）→ Field（字段）。对照关系数据库来理解会更直观：Collection 约等于 Table（表），其中的一条记录约等于 Row（行），字段约等于 Column（列）。Collection 是检索的基本单位，一个库下可以有多个 Collection，每个 Collection 有自己的 Schema。

一个 Collection 可以包含多种类型的字段：

- Primary Key（主键）：每条记录的唯一定位。
- Dense Vector（稠密向量）：语义向量，用于相似度搜索。
- Sparse Vector（稀疏向量）：关键词向量，用于精确匹配。
- Text（原始文本）：保留原文，方便返回和展示。
- Metadata（元数据）：文件来源、类型、标题等附加信息，用于过滤。

最终设计的知识库 Collection 字段为：`id` 、`text` 、`category` 、`filename` 、`filetype` 、`title` 、`sparse` 、`dense` 。可以看到它同时包含了稠密向量和稀疏向量两个向量字段，这正是后面混合检索的基础——同一张表里既能做语义检索，也能做关键词检索，还可以两者结合。

### 7.4 稠密向量：语义检索的基础

稠密向量是一串密集的浮点数，比如 `[0.21, 0.31, ..., 0.78]` ，它由 Embedding 模型把文本、图像等输入压缩成固定维度的语义表示。稠密向量适合语义搜索（Semantic Search）：即使两个文本没有相同的词，只要语义相近，它们的向量在高维空间里也会离得近。

例子：查询"怎么学习 Python？"，文档"Python 编程入门教程"里没有"学习"这个词，但因为两者语义相关，Embedding 仍会把它们映射到相近的位置，检索时能被命中。这正是稠密检索的价值——突破字面匹配，理解语义。

Milvus 支持的稠密向量类型包括：`FLOAT_VECTOR` （标准 32 位浮点，最常用）、`FLOAT16_VECTOR`（16 位浮点，省一半内存）、`BFLOAT16_VECTOR` （bfloat16，深度学习常用的低精度格式）、`INT8_VECTOR` （8 位整数向量，进一步压缩）、`BINARY_VECTOR` （二值向量，每个维度只有 0/1，最省空间但精度受限）。选型时需要在精度和存储成本之间权衡，数据量大时降精度是常见的优化手段。

### 7.5 相似度度量：L2、IP、Cosine

向量搜索的核心是比较向量之间的相似度，Milvus 主要支持三种度量方式：

- **L2（欧氏距离）**：衡量两个向量之间的直线距离，距离越小越相似。它看重的是"绝对差异"，对向量的大小和方向都敏感。
- **IP（内积）**：两个向量对应维度乘积之和。它同时受方向和模长影响，适合衡量"向量的重合程度"。
- **Cosine（余弦相似度）**：只关注两个向量的方向夹角，夹角越小越相似，余弦值越接近 1 表示方向越一致。它对向量的模长不敏感，只看"朝向是否一致"。

三者之间有一个重要的对应关系：**归一化后的向量使用 IP，等价于余弦相似度**。因为归一化让所有向量的模长都变成 1，此时内积 = 模长乘积 × 余弦值 = 余弦值。这个性质很实用：很多场景下为了统一用 IP 做高效计算，会先把向量做 L2 归一化，这样既享受了 IP 的计算效率，又得到了余弦的语义。

### 7.6 稀疏向量与 BM25：精确匹配的补充

稠密向量关注语义，稀疏向量则强调词语 / 关键词匹配。稀疏向量的特点是维度很高（可能达到词汇表大小），但大部分维度是 0，只有少数维度有值——每个非零维度对应一个词及其权重。

精确型号"Qwen2.5-72B-Instruct"。对这个问题做稠密检索，可能找到"大语言模型""Qwen""模型部署"这类语义相关的块，但都匹配不到这个精确型号；而 BM25（一种经典的稀疏检索算法，基于词频和逆文档频率）能精确匹配"Qwen2.5-72B-Instruct"这个完整字符串，哪怕它只出现在一个块里。

所以稠密和稀疏是互补的：稠密负责"找意思相近的"，稀疏负责"找字面精确的"。 Milvus 里用 `SPARSE_FLOAT_VECTOR` （稀疏向量字段）+ `SPARSE_INVERTED_INDEX` （稀疏倒排索引）+ `BM25`（检索算法）组合来构建稀疏检索，倒排索引保证了"词 → 文档"的快速定位，BM25 负责给匹配结果打分排序。

### 7.7 Milvus 全文搜索

在较新版本的 Milvus 里，全文搜索（Full Text Search）把"分词 + 稀疏向量 + BM25"整个链路内建了。内部流程是：

```
Raw Text → Analyzer → Tokenizer → Token → BM25 Function → Sparse Vector → Sparse Index → Search
```

也就是说，输入原始文本后，Milvus 自动完成分词（Tokenizer 把文本切成词元 Token）、BM25 打分、生成稀疏向量、写入稀疏索引，最后直接支持检索。对使用者来说，不需要自己准备稀疏向量，直接喂文本即可，Milvus 把中间的活全干了。

分词配置随语言而异。中文示例使用 `jieba` （结巴分词，中文分词的事实标准）配合 `cnalphanumonly` （只保留中文、字母、数字的过滤器，去掉纯符号的词元）；英文则介绍标准流程：`standard` tokenizer（按空白和标点切分）+ `lowercase` （统一小写）+ `stemmer` （词干还原，把 running 归到 run）+ `stop words` （停用词过滤，去掉 the、a 之类的高频无意义词）。英文的这套组合

是检索系统的经典配置，中文场景则要依赖好的分词器。

### 7.8 混合检索：语义 + 关键词

最终 Collection 同时包含 `sparse` 和 `dense` 两个向量字段，这意味着知识库既能做稠密语义检索，也能做稀疏 / BM25 检索。整个检索层因此不再是单纯的向量搜索，而是"语义 + 关键词"的混合检索。

**全文检索（关键词）和稠密语义向量检索结合，可以提高搜索的准确性与相关性**。原因在于两类检索的失败模式互补——纯语义检索可能漏掉精确术语（型号、编号、专有名词），纯关键词检索理解不了同义改写和上下位词；两者结合，精确词条由 BM25 兜底，语义近义由稠密向量兜底，召回率明显提升。实际工程里把两路结果合并时通常还要做结果融合（常见做法是 RRF 等加权融合算法）

## 8. 多模态知识库：核心流程与 GME 嵌入

### 8.1 多模态 RAG 的完整数据流

把前面所有环节串起来

```
企业批量 PDF
      ↓
   Dots.OCR（OCR + 布局解析）
      ↓
   生成 Markdown
      ↓
   读取 Markdown，判断内容类型
      ├──────────────┬──────────────┐
      ▼              ▼              ▼
   Text / Table                  Image
      │                           │
      ↓                    Markdown 图片标签
   MarkdownHeaderTextSplitter      ↓
      ↓                    提取 URL / Base64
   Chunk 是否过长？                ↓
      ├──否──┐              下载 / 解码图片
      │      ↓                    ↓
      │   SemanticChunker   保存 PNG
      ↓      ↓                    ↓
   GME-Qwen2-VL 处理文本    GME-Qwen2-VL
      │                        │
      └──────────┬─────────────┘
                 ↓
              Embedding
                 ↓
               Milvus
```

整个流程可以拆成几步来理解。第一步，批量 PDF 交给 Dots.OCR，输出 Markdown——这一步把"人读的版面"变成"机器可读的结构"。第二步，程序读取 Markdown，逐段判断内容类型：文本和表格走文本管线，图片走图像管线。第三步，文本管线用 MarkdownHeaderTextSplitter 按标题切块，超长块再用 SemanticChunker 细化；图像管线则把图片下载 / 解码保存为 PNG。第四步，两类内容都交给 GME-Qwen2-VL 生成 Embedding，统一写入 Milvus。

这个流程的精髓在于"分流"：不同类型的模态走不同的预处理，最终却汇入同一个向量空间、同一个知识库，查询时才能统一检索。

### 8.2 GME-Qwen2-VL：多模态嵌入模型

引入 GME-Qwen2-VL 作为多模态 Embedding 模型，它同时支持文本和图像输入。三种嵌入思路，对应不同的使用场景：

| 方式 | 输入 | 更适合的场景 |
| --- | --- | --- |
| Text Embedding | 文本 | 纯文本检索 |
| Image Embedding | 图片 | 纯图片检索 |
| Fused-modal | 文本 + 图片 | 图片与文字强关联的场景 |

三种方式的取舍在于图片与文本的关系。当图片和它的标题、说明文字有很强的对应关系时（比如产品图配产品说明），Fused 模式能把两个模态的信息编码进同一个向量，检索时"图文互相呼应"；如果图片和文本本身是独立的（比如文档里插图只是辅助说明，各自单独成条），那分别做单独 Embedding 更简单、更清晰。

### 8.3 Fused Embedding 的对齐问题

融合 Embedding 有一个非常关键的工程细节：**模型自己不会去找"哪张图配哪段文字"的对应关系**，这个对应关系必须在应用层保证。具体来说，调用 Fused 模式时，传入的列表要满足下标对齐：

```
texts[0] ↔ images[0]
texts[1] ↔ images[1]
texts[2] ↔ images[2]
```

即第 i 个文本必须和第 i 个图片配套。这个配对关系需要在数据处理阶段自己维护——从 Markdown 解析时就要记录"这张图片属于哪个标题、哪段说明"，解析完保持顺序一致，喂给模型时才能对上。如果这一步做错（比如按两种管道分别处理完再硬拼列表），会出现"文本配错图"的静默错误：向量照样生成，但语义已经错了，而且这种错误很难通过肉眼发现。

### 8.4 最终的多模态知识库

走到这里，一个完整的多模态知识库就成型了。原始 PDF 被拆解成文本、表格、图片三类内容，各自 Embedding 后汇入 Milvus，Milvus 里的数据最终包含：稠密向量（Dense Vector）、稀疏向量（Sparse Vector）、原文（Text）、图像向量（Image Vector）、元数据（Metadata）。

```
PDF → Text / Table / Image → Embedding → Milvus
```

这样一套库支持多种检索模式：纯语义检索（稠密）、精确关键词检索（稀疏 / BM25）、图文混合检索（Fused 向量）、元数据过滤（Metadata 字段），再加上前面 Neo4j 的图检索，整个系统的检索能力已经覆盖了"语义、关键词、关系、多模态"四个维度。

## 9. Ragas：检索与回答质量的量化评估

### 9.1 为什么最后还需要评估

即使系统已经把 OCR、Embedding、向量库、图谱、LLM 全部搭好，也仍然无法凭"感觉回答不错"来判断系统质量。原因在于 RAG 系统的错误可能发生在多个环节：Query 理解错了、Retriever 检索错了、Context 拼错了、LLM 生成错了——每一环出问题都会传导到最终答案，而人工抽查既慢又不全面。

```
Query → Retriever 错 → Context 错 → LLM 错 → Answer 错
```

所以需要一套标准化的评估机制。Ragas 的目标就是：**自动化、标准化地评估 RAG / AI 应用**。它的底层思想是"以模型评估模型"——用评估 LLM 根据问题、上下文、答案和参考答案进行打分，把主观的"好不好"变成可复现的分数，这样才能在迭代时对比"改完到底变好了还是变坏了"。

### 9.2 Ragas 的数据模型

Ragas 用三个层次的数据结构来描述一次评估。

**SingleTurnSample（单轮样本）**：描述一次最简单的"问题 → 回答"评估，关键字段有四个：`user_input` （用户问题）、`response` （系统生成的答案）、`retrieved_contexts` （检索到的上下文）、`reference` （标准答案）。它对应的正是"问题 + 系统答案 + 检索内容 + 标准答案"这四件套——有了这四样，评估模型就能从不同角度打分。

**MultiTurnSample（多轮样本）**：用于评估 Agent、Workflow、多轮对话场景。它能表示对话中的 `HumanMessage` （用户消息）、`AIMessage` （模型消息）、`ToolMessage` （工具调用结果），甚至可以保存 `reference_tool_calls` （标准工具调用序列）。因此它能回答两类问题：Agent 有没有调用正确的 Tool、多轮流程走位是否正确。这是单轮样本覆盖不到的评估维度。

**EvaluationDataset（评估数据集）**：多个 SingleTurnSample 或 MultiTurnSample 的集合，可以理解为测试集。评估时把整个数据集喂给 Ragas，批量计算各项指标，得到整体的质量报告，而不是一次只评一条。

### 9.3 五个核心指标

Ragas 最常用的五个指标，建议重点记住。它们分别从检索和生成两个环节检查系统：

| 指标 | 主要检查 |
| --- | --- |
| Context Precision | 检索出来的内容是不是有用（准不准） |
| Context Recall | 该检索出来的重要内容有没有漏（全不全） |
| Response Relevancy | 回答有没有正面回应问题（答没答对题） |
| Faithfulness | 回答是否忠于检索到的上下文（有没有乱编） |
| Answer Accuracy | 回答和标准答案是否一致（对不对） |

#### 9.3.1 Context Precision：检索准不准

Context Precision 回答的是"检索结果准不准"。它衡量检索到的上下文中，相关片段所占的比例。比如查询"什么是 Python？"，检索返回四条：前两条是 Python 相关（✓），后两条是 Java、C++ 的内容（✗），那么 Precision 就偏低——虽然搜到了对的内容，但夹带了不少无关内容，把上下文窗口浪费了。

该指标有两种计算方式：With Reference（有参考答案时，用参考答案判断检索片段是否相关）和 Without Reference（无参考答案时，只能靠模型自己判断相关性）。有参考时判得更准，但依赖参考答案的质量。

#### 9.3.2 Context Recall：检索全不全

Context Recall 回答的是"重要知识有没有漏掉"。它衡量的是该检索到的内容是否都被找回来了。比如标准答案覆盖了 A、B、C、D 四个要点，但检索器只找回了 A 和 B，说明检索不完整，Recall 偏低。

Precision 和 Recall 的区别可以记成一句话：**Precision 是"搜到的东西够不够准"，Recall 是"该搜到的东西有没有搜全"**。一个管质量，一个管数量，两者通常此消彼长，检索系统的调参本质上就是在平衡这两个指标。注意 Context Recall 需要参考答案（reference）才能计算，因为它要拿"应该有哪些要点"和"实际搜到哪些"做对比。

#### 9.3.3 Response Relevancy：答没答对题

Response Relevancy 回答的是"LLM 有没有回答用户真正问的问题"。它评估的是答案与问题的意图匹配程度，而不是事实正确性。例子很典型：问"Python GIL 是什么"，回答却洋洋洒洒讲了 Python 的历史、创始人 Guido、怎么安装 Python、怎么选 IDE——这些内容单独看都是对的，但全都不是用户问的，所以 Relevancy 很低。

这个指标的价值在于抓住"答非所问"的问题：很多 RAG 系统的事实错误不多，但回答总偏题，用户体感很差。Relevancy 低往往意味着检索到的上下文和问题意图不匹配，或者 LLM 没有围绕问题组织回答。

#### 9.3.4 Faithfulness：有没有乱编

Faithfulness 是 RAG 中非常重要的指标，回答的是"LLM 的说法是否都能被检索到的上下文支持"。比如上下文中只有"公司成立于 2010 年"，LLM 回答"公司成立于 2010 年，总部位于上海，员工超过 1 万人"——"成立于 2010"有据可查，但"总部上海""员工 1 万"上下文里根本没有，后两条就是潜在幻觉。

Faithfulness 的评估逻辑是把答案拆解成若干条独立声明（Claim），然后逐条检查每条声明能否被上下文支持：

```
Answer → 拆 Claim → 逐个检查 → Context 是否支持 → Faithfulness Score
```

它本质上是在做"幻觉检测"：回答里有多少比例的内容是上下文支撑不了的。这个指标对 RAG 项目尤其重要，因为 RAG 的卖点就是"基于知识库回答"，如果回答里大量内容是知识库没有的，那这个系统就失去了意义。

#### 9.3.5 Answer Accuracy：和标准答案一致吗

Answer Accuracy 回答的是"最终答案和标准答案（Ground Truth）是否一致"。它需要 `response` （系统答案）和 `reference` （标准答案）两份输入，例如参考答案是"巴黎"，系统回答"法国首都是巴黎"，一致性就高。

它和 Faithfulness 的区别是整个评估体系中非常关键的一组对照：

```
Faithfulness：Answer ↔ Retrieved Context（答案 vs 检索上下文，查幻觉）
Answer Accuracy：Answer ↔ Reference Answer（答案 vs 标准答案，查对错）
```

Faithfulness 看的是"答案有没有忠于它读到的材料"，Answer Accuracy 看的是"答案有没有忠于正确答案"。两者可以组合出有意义的信号：如果 Faithfulness 高但 Accuracy 低，说明答案忠实于检索内容、但检索内容本身是错的——问题出在检索环节而不是生成环节。

### 9.4 五个指标如何串起整条链路

把五个指标放到 RAG 的完整流水线上，它们的定位一目了然：

```
User Query
   ↓
Retriever ──→ Context Precision（搜得准不准？）
   │
   └───────→ Context Recall（搜得全不全？）
   ↓
Retrieved Context
   ↓
LLM ────────→ Faithfulness（有没有乱编？）
   ↓
Answer ─────→ Response Relevancy（有没有答对问题？）
   │
   └─────────→ Answer Accuracy（和标准答案一致吗？）
```

前两个指标管检索环节，后三个指标管生成环节。实际排查问题时这个框架很实用：Relevancy 低、Faithfulness 低，通常问题出在 LLM 或 Prompt；Precision 低、Recall 低，问题出在检索（Embedding 模型、分块策略、检索算法）；而 Accuracy 低但 Faithfulness 高，则指向"检索到的东西本身不对"。这也是整份 Ragas 内容最值得形成的整体模型——五个指标不是孤立的分数，而是诊断 RAG 系统问题的定位工具。

## 10. 系统整合架构

### 10.1 整套项目的最终数据架构

把前面所有环节真正组合起来，整条技术主线就呈现出来了：原始文档经过两套并行的索引管线——一套走 OCR + 分块 + Embedding 进入 Milvus 做向量检索，另一套走 TextUnit + LLM 抽取实体关系进入 Neo4j 做图检索——检索阶段两路结果汇合成上下文交给 LLM 生成回答，最后用 Ragas 对回答质量做评估。

```
                  Raw Documents
                        ↓
                    Dots.OCR
                        ↓
                    Markdown
               ┌────────┴────────┐
               ▼                 ▼
             Text              Image
               │                 │
               ▼                 ▼
            Chunk          Image Process
               └────────┬────────┘
                        ▼
                  Embedding Model
                        │
                        ▼
                     Milvus ──────────────→ Vector Retrieval
                                                        │
Document → TextUnit → LLM Extraction → Entity +      │
Relationship → Neo4j → Graph Search ─────────────────┤
                                                        ▼
                                             Retrieval Context
                                                        ↓
                                                       LLM
                                                        ↓
                                                     Answer
                                                        ↓
                                                      Ragas
                                              （Retrieval Quality
                                                Answer Quality
                                                Faithfulness）
```

理解这张图的关键是注意到两条检索路径是**并行且互补**的：向量路径回答"什么内容语义最相关"，图路径回答"实体之间有什么关系"，两者共同提供检索上下文。这也是整个课程技术组合的核心抽象。

### 10.2 GraphRAG 与多模态 RAG 的区别

两者解决的是不同维度的问题：

| 维度 | GraphRAG | 多模态 RAG |
| --- | --- | --- |
| 主要解决 | 知识关系问题 | 数据模态问题 |
| 核心数据 | Entity + Relationship | Text + Image + Table |
| 核心存储 | Neo4j / Graph | Milvus / Vector |
| 主要优势 | 多实体、多跳关系推理 | 图片和文本统一检索 |
| 主要模型 | LLM Graph Extraction | Multimodal Embedding |
| 典型问题 | A 与 B 有什么关联 | 哪张图与问题最相关 |

一句话总结：GraphRAG 解决"知识之间怎么关联"，多模态 RAG 解决"不同形式的信息怎么统一检索"。二者不是替代关系，而是从不同维度增强 RAG 系统——课程把它们放在一起讲，正是要说明一个完整的企业 RAG 系统通常需要同时具备这两种能力。

### 10.3 Neo4j 与 Milvus 的分工

同理，两种数据库的职责也要分清：

| Neo4j | Milvus |
| --- | --- |
| 图数据库 | 向量数据库 |
| 存节点和关系 | 存向量和元数据 |
| 用 Cypher 查询 | 用相似度搜索 |
| 擅长多跳关系 | 擅长语义搜索 |
| 图遍历（Graph Traversal） | ANN / BM25 检索 |
| 面向结构化关系 | 面向非结构化语义 |

记忆方式：Neo4j 回答"谁和谁有什么关系"，Milvus 回答"什么内容和这个 Query 最相似"。前者沿着边遍历，后者在高维空间里找近邻，两种能力各管一摊，合起来才覆盖了知识库的全部检索需求。

### 10.4 Dense、Sparse、Graph 三套检索的定位

如果把检索层展开看，课程实际上出现了三种知识检索方式：

| 检索 | 原理 | 优势 | 典型场景 |
| --- | --- | --- | --- |
| Dense | 语义相似度 | 理解近义、语义相关 | 同义改写、模糊提问、概念相关 |
| Sparse / BM25 | 关键词匹配 | 精确命中专有名词 | 型号、编号、术语、精确字符串 |
| Graph | 实体关系 | 多跳关系、路径推理 | "A 与 B 什么关系"、全局关联查询 |

三者对同一查询会从不同角度给出候选：稠密向量找到语义相近的段落，BM25 命中精确词条，图检索沿关系路径找出关联实体。三路结果合并后，上下文的覆盖面和可靠性都会明显高于任何单一检索。

### 10.5 离线索引与在线查询：两条 Pipeline

整个系统可以统一理解为两条 Pipeline。

**离线索引 Pipeline（知识加工）**：处理发生在查询之前，一次性构建。流程是：PDF → OCR → Markdown → 分流 Text / Image → 分块 → Embedding → 写入 Milvus；同时另一路：TextUnit → LLMGraphTransformer → 抽取实体关系 → 写入 Neo4j → 生成社区 / 图谱。这条管线消耗的主要是计算和时间成本，产出是可供查询的索引。

**在线查询 Pipeline（知识检索 + 回答生成）**：处理发生在每次用户提问时。流程是：User Query → 理解查询 → 选择检索方式（Dense / BM25 / Graph）→ 汇总上下文 → LLM 生成回答 →（可选）Ragas 评估。这条管线要求低延迟，检索和生成都发生在毫秒到秒级。

理解这两条管线很重要：优化方向完全不同——索引管线可以慢、可以贵，重点是质量和覆盖；查询管线要快、要稳，重点是延迟和成本控制。很多项目性能优化的本质，就是把"能在离线做的"尽量挪到索引阶段。

### 10.6 核心问题

后续继续优化的方向：

- **降低幻觉**：对应 Faithfulness 指标，是 RAG 系统永恒的课题。
- **提高响应速度**：对应查询管线的延迟优化。
- **上下文工程 + 评估**：检索上下文的质量直接影响答案质量，评估则保证改进可度量。

### 10.7 最终知识体系：六层结构

把整条技术主线收拢，可以归纳成六个层次，从数据进来到质量评估出去：

| 层次 | 包含内容 |
| --- | --- |
| 数据解析层 | PDF、Dots.OCR、Markdown、Text、Table、Image |
| 知识表示层 | Chunk / TextUnit、Entity、Relationship、Claim、Community、Embedding |
| 存储层 | Neo4j（图）、Milvus（向量） |
| 检索层 | Local Search、Global Search、DRIFT、Cypher、Dense Search、Sparse Search、BM25 |
| 生成层 | LLM、GraphCypherQAChain、RAG Generation |
| 评估层 | Context Precision、Context Recall、Response Relevancy、Faithfulness、Answer Accuracy |

这六层就是整份资料的完整技术主线：解析是入口，表示是抽象，存储是底座，检索是能力，生成是出口，评估是闭环。

### 10.8 复习清单

学完这一整条链路后，可以用下面的清单自测，每条都对应前面正文里的一个知识点，答不上来就回头翻对应章节：

- 能解释传统 RAG 为什么难以处理多实体关系和多跳推理
- 能说明 GraphRAG 中 Document → TextUnit → Entity → Relationship → Community 的演进关系
- 能完整说明 Microsoft GraphRAG 的索引流程（两个阶段分别做什么）
- 能区分 Local Search、Global Search 与 DRIFT Search，并知道各自适合什么问题
- 能解释 Community 和 Community Report 为什么存在、Global Search 为什么依赖它们
- 能说明 GraphRAG 为什么仍然需要 Embedding（定位 + 展开两步走）
- 能理解 Neo4j 中 Node、Relationship、Property 与 Cypher 的基础写法
- 能理解 APOC 在 LangChain + Neo4j 方案中的作用
- 能说明 Neo4jGraph、GraphDocument、LLMGraphTransformer 各自的职责
- 能解释为什么知识图谱必须做 ID 稳定化、归一化和唯一约束，以及它们怎么配合
- 能说明 allowed_nodes、allowed_relationships 与 strict_mode 对 Schema 的控制作用
- 能解释 GraphCypherQAChain 的 NL → Cypher → Graph → Answer 流程
- 能解释 Dots.OCR 在整个 RAG 架构中的位置（解析，不是检索）
- 能说明 PDF → Markdown → Text / Image 分流流程
- 能理解 Milvus 中 Database、Collection、Schema、Field 的层级关系
- 能区分 Dense Vector 与 Sparse Vector，并说出各自适合什么检索
- 能区分 L2、IP、Cosine 与 BM25 的用途，以及归一化后 IP 与 Cosine 的关系
- 能解释全文检索与语义检索为什么可以结合、各自弥补什么短板
- 能解释多模态 RAG 中图片和文本如何分别进入向量数据库
- 能区分 Text、Image 与 Fused-modal Embedding 的适用场景
- 能说明 Fused Embedding 为什么必须自己维护 Text / Image 配对关系
- 能创建 SingleTurnSample，并理解 MultiTurnSample 的用途
- 能区分 Context Precision 和 Context Recall（准 vs 全）
- 能区分 Faithfulness、Response Relevancy 和 Answer Accuracy（乱编 vs 跑题 vs 不对）
- 能从 Retriever、Context、LLM 三个环节定位 RAG 质量问题

# 10.8 复习清单 · 参考答案

*《GraphRAG + 多模态 RAG + Ragas 的项目开发》详细总结 · 文末自测题（共 25 题）*

> 说明：答案优先依据原文各章节内容整理，每题末尾标注对应章节，便于回查原文。少量补充示例（如代码片段）仅帮助理解，不影响原文结论。

#### 1. 能解释传统 RAG 为什么难以处理多实体关系和多跳推理

- 传统 RAG 流程是一条直线：**Document → Chunk → Embedding → 向量库 → 相似度检索 →Top-K → LLM → Answer**，核心是“切块 + 向量相似度”。
- **关系被切断**：原始知识是一张关系网，切块后同一实体的不同关系散落在不同块里，向量库里只剩彼此独立的文本块，块与块之间的语义关联丢失。
- **擅长匹配、不擅长推理**：向量检索本质做的是“问题与文本片段的语义匹配”，擅长找“看起来相关”的片段，不会沿关系路径一步步推导。
- 典型例子：问“马云和淘宝是什么关系”，需沿 **马云 → 阿里巴巴 → 淘宝** 走两步；可能分别找到“马云创立阿里巴巴”“阿里巴巴拥有淘宝”两个块，却难以自动拼成推理链。

*出处：§2.1 传统 RAG 的核心模式*

#### 2. 能说明 GraphRAG 中 Document → TextUnit → Entity → Relationship → Community 的演进关系

- **Document**：原始输入文档。
- **TextUnit**：从 Document 切出的文本单元，是 LLM 抽取知识的输入，也是实体/关系回溯原文的出处。
- **Entity + Relationship**：LLM 从每个 TextUnit 中抽取实体（人、组织、地点、概念等）和带类型的关系（如 FOUNDED、OWNS），共同构成知识图谱。
- **Community → Community Report**：对图谱做 Leiden 分层社区检测，把联系紧密的实体聚成社区，再由 LLM 生成社区报告。

数据流：`Document → TextUnit → Entity + Relationship → Knowledge Graph → Community → Community`

`Report`

*出处：§2.3 Microsoft GraphRAG 的知识模型、§3.1–3.3*

#### 3. 能完整说明 Microsoft GraphRAG 的索引流程（两个阶段分别做什么）

- **阶段一：Document → TextUnit**：把原始文档切成若干文本单元（一个文档通常对应多个 TextUnit）。块大小需权衡：小块抽取保真度高，但上下文更碎、TextUnit 数量与抽取成本上升；大块上下文完整、处理快，但 LLM 容易“顾头不顾尾”，保真度下降。
- **阶段二：图抽取（Graph Extraction）**：对每个 TextUnit，LLM 执行三类抽取——**实体抽取、关系抽取、声明（Claim）抽取**，产出 Entities、Relationships、Claims，并写入知识图谱。
- **后续步骤**：分层 Leiden 社区检测生成社区；为每个社区生成 Community Report；对实体描述、TextUnit、社区报告生成 Embedding 写入向量存储。
- 索引阶段本质是“用 LLM 把非结构化文本转成结构化知识”，**成本主要在构建阶段**而非查询阶段。

*出处：§3.1 索引流程、§3.2 社区检测、§3.3 Community Report、§3.4*

#### 4. 能区分 Local Search、Global Search 与 DRIFT Search，并知道各自适合什么问题

| 模式 | 核心流程 | 适合的问题 |
| --- | --- | --- |
| **Local Search** | 以实体为入口：问题通过 Embedding / 实体匹配映射到相关实体，向外扩散收集关系、Covariate、社区报告、TextUnit，排序过滤后交 LLM 回答。 | 有具体实体指向的问题，如“马云是谁”“阿里巴巴有哪些业务”。 |
| **Global Search** | 从社区报告出发，Map-Reduce：问题匹配社区报告 → 选社区层级 → 每批报告交 LLM 生成中间答案（Map）→ 评分筛选 → 汇总生成最终答案（Reduce）。 | 无明确实体指向的全局问题，如“知识库主要主题是什么”“行业有哪些趋势”。社区层级越细，报告越多、成本与延迟越高。 |
| **DRIFT Search** | Dynamic Reasoning and Inference with Flexible Traversal：先在社区层匹配 Top-K 社区得宏观答案与 follow-up 问题，再转 Local Search 沿问题探索实体，迭代形成查询树，基于整棵树生成答案。 | 既需要整体背景、又需要具体细节的复杂问题；比纯 Global 精准，比纯 Local 有全局观。 |

此外还有第四种 **Question Generation**（非核心）：基于已有图谱元素生成用户可能进一步追问的候选问题，用于 Agent、主动推荐等场景。

*出处：§3.5 四种查询能力*

#### 5. 能解释 Community 和 Community Report 为什么存在、Global Search 为什么依赖它们

- **Community 为什么存在**：图谱可能有几十万甚至上百万节点，直接把整张图交给 LLM 不可行（上下文装不下、推理做不动）。用 Leiden 算法分层社区检测，把联系紧密的节点聚成社区；层级 Level 0 → 1 → 2 越深越粗粒度，低层对应小主题、高层对应宏观主题。
- **Community Report 为什么存在**：把社区内的实体、关系、声明汇总，由 LLM 生成概括、自包含的报告，把“一群实体 + 一堆关系”压缩成一段可读文本，全局提问时无需塞入整个社区图谱细节。
- **Global Search 为什么依赖它们**：Global Search 不从实体出发，而是从社区报告出发，靠 Map-Reduce 逐份处理报告生成全局答案；社区层级的选择直接决定质量、Token 消耗和运行时间。
- 一句话：GraphRAG 真正拥有的是 **Text + Graph + Community + Community Summary**——文本保细节，图谱保关系，社区和报告保全局视野。

*出处：§3.2、§3.3、§3.5.2*

#### 6. 能说明 GraphRAG 为什么仍然需要 Embedding（定位 + 展开两步走）

- 正确理解：`GraphRAG = Graph Structure + Text + Embedding + LLM` ，不是“GraphRAG 等于 Neo4j”，也不是“有图就不需要 Embedding”。
- Microsoft GraphRAG 仍会对三类数据生成 Embedding 写入向量存储：**实体描述（Entity Description）、文本单元（TextUnit）、社区报告（Community Report）**。
- **两步走**：图谱擅长关系查询，但“这个问题和哪段内容最相关”这种入口问题向量检索更擅长。查询时先**定位**（向量找到相关实体、文本或报告），再**展开**（沿图谱扩散或读取报告），两步缺一不可。
- 图结构与向量索引是互补的两套索引，GraphRAG 把它们叠加使用。

*出处：§3.4 向量嵌入仍然不可或缺*

#### 7. 能理解 Neo4j 中 Node、Relationship、Property 与 Cypher 的基础写法

- **数据模型**：Neo4j 是图数据库，基本单元是**节点（Node）、关系（Relationship）、属性（Property）**。节点可有若干属性，节点之间通过带类型的关系相连，例如 `(:Person {name:"马云"})--FOUNDED-->(:Company {name:"阿里巴巴"})` 。
- **对比关系数据库**：MySQL/PostgreSQL 的基本单元是行、列、表，靠外键与 JOIN 关联，多跳查询需多次 JOIN；图数据库把关系当一等公民存储，沿边遍历天然高效，适合实体关系网络。
- **Cypher**：核心子句 `MATCH` （匹配模式）、`RETURN` （返回）、`WHERE` （过滤）、`LIMIT` （限制数量）。写法像“画模式”：括号=节点，冒号=标签，大括号=属性条件。

```
-- 查询 id 为"马云"的 Person 节点
MATCH (p:Person {id:'马云'})
RETURN p
-- 查询前 5 个 Person 节点
MATCH (people:Person)
RETURN people
LIMIT 5
```

- **工具**：Neo4j Browser（网页端，执行并可视化 Cypher，调试图结构）；Cypher Shell（命令行，适合脚本化操作）。

*出处：§4.1、§4.2*

#### 8. 能理解 APOC 在 LangChain + Neo4j 方案中的作用

- **是什么**：APOC（Awesome Procedures on Cypher）是 Neo4j 的扩展包，提供大量额外过程、函数和工具，覆盖 Schema 查询、元数据访问、额外函数、图处理、条件执行等能力。
- **为什么必需**：LangChain 的 `Neo4jGraph` 组件会调用 APOC 的扩展能力完成底层操作；环境里没装 APOC，LangChain 集成可能直接报错，搭建环境时属于必装项。
- **关键能力**：`apoc.meta.data()` 可查询当前数据库的 Schema 元数据（有哪些标签、属性和数据形态）。在 LLM 生成 Cypher 的场景中，模型可先调用它了解图结构，从而写出更准确的 Cypher。

*出处：§4.3 APOC：LangChain 与 Neo4j 之间的桥梁*

#### 9. 能说明 Neo4jGraph、GraphDocument、LLMGraphTransformer 各自的职责

- **Neo4jGraph**：Neo4j 操作封装，负责读写图、暴露 Schema 信息。
- **GraphDocument**：图结构数据的载体，承载节点、关系、来源等结构化信息。
- **LLMGraphTransformer**：用 LLM 把非结构化文本转成图结构（节点、关系、属性），输出 `GraphDocument` ；核心参数 `allowed_nodes` 、`allowed_relationships` 、`node_properties` ，要求 LLM 支持 `with_structured_output` 。
- 三者串起自建 GraphRAG 的骨架：`Documents → LLMGraphTransformer → GraphDocument → Neo4jGraph→ Neo4j → GraphCypherQAChain → Answer` 。同族扩展还有 `Neo4jVector` （图库做向量检索）、`Neo4jChatMessageHistory` （会话记忆）、`GraphCypherQAChain` （NL→Cypher→Answer）、`CypherQueryCorrector` （修正 Cypher 语法）。

*出处：§4.4 LangChain 的核心模块、§5.3*

#### 10. 能解释为什么知识图谱必须做 ID 稳定化、归一化和唯一约束，以及它们怎么配合

- **要解决的问题——实体碎片化**：同一实体被 LLM 抽成“阿里巴巴”“阿里 巴巴”“Ａｌｉｂａｂａ”等不同字符串，原样写入会产生多个节点，关系被分散，查询只能查到一部分关系，图谱越建越乱。
- **第一层：稳定 Document ID**：不用文件名（同名/改版/URL 变化都不可靠），用 source URL 或“标题 + 摘要”哈希生成稳定 ID（`stable_doc_id()` ），保证多次处理仍能对上写入与溯源。
- **第二层：实体 ID 归一化**：`normalize_id()` 做 Unicode NFKC 归一化（全角转半角、兼容字符标准化）+ 空白归一化（统一半角/全角空格、制表符等），使“阿里 巴巴”与“阿里巴巴”归一后为同一字符串，写库时自然合并。
- **第三层：数据库唯一约束 + 幂等写入**：给 `__Entity__.id` 建唯一约束，保证同 ID 实体不被重复创建；配合 `MERGE` （先查后建，存在即返回，不存在才创建）替代无条件 `CREATE` ，保证写入幂等。

```
CREATE CONSTRAINT entity_id IF NOT EXISTS
FOR (e:`__Entity__`)
REQUIRE e.id IS UNIQUE
```

- **配合链路**：文本实体 → normalize 归一化 → 稳定 ID → Unique Constraint → MERGE / Add Graph → 避免重复节点。应用层归一化 + 数据库层唯一约束 + MERGE 幂等写入，三层配合才算真正堵住碎片化。

*出处：§5.1 实体碎片化、§5.2 唯一约束与幂等写入、§5.5 baseEntityLabel*

#### 11. 能说明 allowed_nodes、allowed_relationships 与 strict_mode 对 Schema 的控制作用

- **allowed_nodes**：限定允许抽取的实体类型白名单，如只允许 `Person` 、`Company` ，白名单外的类型不会被抽出。
- **allowed_relationships**：限定允许抽取的关系类型，如只允许 `Person --WORKS_AT--> Company` ，防止 LLM 凭空造出“喜欢”“讨厌”等关系。
- **node_properties**：指定节点允许保留的属性。
- **strict_mode=True**：配合上述白名单做严格 Schema，Schema 稳定、噪声少、高度可控；缺点是灵活性差，白名单外的类型会被丢弃。
- **对比开放 Schema**：不限制节点/关系（或开启 `node_properties=True` 、`relationship_properties=True` ），能捕捉更多信息但 Schema 不可控、后期清洗成本高。实践中常先开放试跑，再归一化与 Schema 收敛。
- 目的在于让多轮 LLM 抽取遵循同一套 Schema，后续查询稳定可预期；前提是 LLM 支持 `with_structured_output` 。

*出处：§5.3 LLMGraphTransformer、§5.4 严格 Schema 与开放 Schema*

#### 12. 能解释 GraphCypherQAChain 的 NL → Cypher → Graph → Answer 流程

- **流程**：用户自然语言问题 → 第一次 LLM 调用生成 Cypher → Neo4j 执行图查询 → Query Result→ 第二次 LLM 调用把结果翻译成自然语言回答（`NL → Cypher → Graph → Result → Answer` ）。
- **关键控制参数**：`cypher_prompt` （注入图 Schema 定制生成 Cypher 的提示词）、`qa_prompt` （结果转回答的提示词）、`validate_cypher` （执行前校验 Cypher）、`return_intermediate_steps` （返回 Cypher 与查询结果便于调试）、`use_function_response=True` （以 Tool Response 返回，供 Agent/Tool 集成）。
- **安全注意**：`allow_dangerous_requests=True` 默认关闭，开启后 LLM 生成的任意 Cypher（包括 `DELETE` 、`DETACH DELETE` ）都会被执行；生产环境应改用只读账号、查询白名单等限制。
- 任一环节出错（Cypher 写错、结果不对、回答不忠于结果）都会影响最终答案，Schema 越乱 LLM 越容易写错 Cypher；`CypherQueryCorrector` 可辅助修正语法错误。

*出处：§5.6 GraphCypherQAChain*

#### 13. 能解释 Dots.OCR 在整个 RAG 架构中的位置（解析，不是检索）

- **职责边界**：Dots.OCR 不负责检索，只负责把复杂 PDF（文字、表格、图片、栏式排版）通过**OCR+ 布局解析（Layout Parsing）** 转成结构化 Markdown。
- **架构位置**：位于离线索引管线的最前端——数据解析层：`Raw PDF → Dots.OCR → Markdown →` `分流` `Text/Image →` `分块/图片处理` `→ Embedding → Milvus` ，之后才轮到向量检索与 LLM。
- **为什么关键**：它是整条多模态链路的地基，解析质量直接决定后面所有环节的上限；OCR 把表格识别乱、图片位置搞丢，后续检索信息必然失真。
- 部署方式为 `DotsOCR + vLLM` ，通过 OpenAI 兼容接口对外提供推理服务。

*出处：§6.1 Dots.OCR 在架构中的位置、§6.2 部署方式、§8.1*

#### 14. 能说明 PDF → Markdown → Text / Image 分流流程

- **PDF → Markdown**：Dots.OCR 输出布局感知的 Markdown，保留标题、正文、表格、图片引用；纯文本会抹平版面（标题变句子、表格变字符、图片消失）。
- **逐段判断内容类型**：程序读取 Markdown，区分“文本 / 表格 / 图片”，按类型分流到不同处理管线——“按内容类型分流”正是多模态 RAG 区别于普通 RAG 的核心。
- **Text / Table 管线**：`MarkdownHeaderTextSplitter` 按标题切块 → Chunk 过长（示例阈值 1000）再用 `SemanticChunker` 按语义细化 → GME-Qwen2-VL 文本 Embedding。
- **Image 管线**：Markdown 图片标签 → 提取 URL / Base64 → 下载 / 解码 → 保存 PNG → GME-Qwen2-VL 图像 Embedding。
- **汇合**：两类内容统一写入 Milvus 同一个向量空间、同一个知识库，查询时才能统一检索。
- 补充：图片直接多模态 Embedding 是为了保留图表结构、形状、颜色、空间布局；若图片主要是文字（如扫描合同页），OCR 转文字更合适。

*出处：§6.3–6.5、§8.1 多模态 RAG 的完整数据流*

#### 15. 能理解 Milvus 中 Database、Collection、Schema、Field 的层级关系

- **四级结构**：`Database → Collection → Schema → Field` 。
- **对照关系数据库**：Collection ≈ Table，一条记录 ≈ Row，Field ≈ Column。
- **Collection** 是检索的基本单位，一个库下可有多个 Collection，每个 Collection 有自己的 Schema。
- 常见字段类型：**Primary Key**（唯一定位）、**Dense Vector**（语义向量）、**Sparse Vector**（关键词向量）、**Text**（保留原文）、**Metadata**（来源、类型、标题等过滤信息）。
- 知识库 Collection 最终字段：`id、text、category、filename、filetype、title、sparse、dense` ，同时含稠密与稀疏两个向量字段，是混合检索的基础。

*出处：§7.3 Milvus 的数据模型*

#### 16. 能区分 Dense Vector 与 Sparse Vector，并说出各自适合什么检索

- **Dense Vector（稠密向量）**：一串密集浮点数，由 Embedding 模型压缩成固定维度语义表示，适合**语义搜索**——即使没有相同词，语义相近也能命中（“怎么学习 Python” ↔ “Python 编程入门教程”）。Milvus 类型有 `FLOAT_VECTOR` 、`FLOAT16_VECTOR` 、`BFLOAT16_VECTOR` 、`INT8_VECTOR` 、`BINARY_VECTOR` ，需在精度与存储间权衡。
- **Sparse Vector（稀疏向量）**：维度很高（词表大小），大部分维度为 0，每个非零维度对应一个词及其权重，强调**词语 / 关键词精确匹配**，如精确型号 “Qwen2.5-72B-Instruct”。
- **Milvus 实现**：`SPARSE_FLOAT_VECTOR` 字段 + `SPARSE_INVERTED_INDEX` 倒排索引 + BM25 打分；全文搜索进一步内建了 `Raw Text → Analyzer → Tokenizer → Token → BM25 Function → Sparse Vector →Sparse Index → Search` 。
- 两者互补：稠密找“意思相近的”，稀疏找“字面精确的”，共同构成“语义 + 关键词”的混合检索。

*出处：§7.4、§7.6、§7.7*

#### 17. 能区分 L2、IP、Cosine 与 BM25 的用途，以及归一化后 IP 与 Cosine 的关系

| 名称 | 含义与特点 |
| --- | --- |
| **L2**（欧氏距离） | 两个向量的直线距离，越小越相似；看重绝对差异，对向量大小和方向都敏感。 |
| **IP**（内积） | 对应维度乘积之和，同时受方向和模长影响，衡量“向量的重合程度”。 |
| **Cosine**（余弦相似度） | 只看方向夹角，夹角越小越相似，越接近 1 方向越一致；对模长不敏感。 |
| **BM25** | 经典稀疏检索算法，基于词频和逆文档频率，用于精确字符串匹配并打分排序（配倒排索引）。 |

- **归一化后 IP 与 Cosine 的关系**：向量做 L2 归一化后模长都为 1，此时 `内积` `=` `模长乘积` `×` `余弦值` `=余弦值`，即**归一化向量上的 IP 等价于 Cosine**。工程上常先 L2 归一化再用 IP，既享受 IP 的计算效率，又得到余弦的语义。
- 用途选择：语义相似度选 Cosine（或归一化 + IP）或 L2；精确术语、型号、编号选 BM25。

*出处：§7.5 相似度度量、§7.6 稀疏向量与 BM25*

#### 18. 能解释全文检索与语义检索为什么可以结合、各自弥补什么短板

- **失败模式互补**：纯语义检索可能漏掉精确术语（型号、编号、专有名词）；纯关键词检索理解不了同义改写和上下位词。
- **结合效果**：精确词条由 BM25 兜底，语义近义由稠密向量兜底，能明显提升搜索的准确性与相关性，召回率提升。
- **落地方式**：Collection 同时含 `sparse` 与 `dense` 两个向量字段，检索层做“语义 + 关键词”混合检索；两路结果合并时做结果融合（常见如 RRF 等加权融合算法）。
- 扩展到全局：Dense（语义）、Sparse/BM25（关键词）、Graph（实体关系）三路结果合并后，上下文覆盖面和可靠性明显高于任何单一检索。

*出处：§7.6–7.8、§10.4*

#### 19. 能解释多模态 RAG 中图片和文本如何分别进入向量数据库

- **文本（含表格）**：Markdown → `MarkdownHeaderTextSplitter` 按标题切块，超长块用 `SemanticChunker` 细化 → 交给 GME-Qwen2-VL 做文本 Embedding（稀疏向量侧由 Milvus 全文搜索 / BM25 生成）→ 写入 Milvus。
- **图片**：Markdown 中的图片标签 → 提取 URL / Base64 → 下载 / 解码 → 保存 PNG → 交给 GME-Qwen2-VL 做图像 Embedding → 图像向量写入 Milvus。
- 图片**不是**走“OCR → 文字 → 文本 Embedding”，而是直接对图片做多模态 Embedding，保留图表的结构、形状、颜色、空间布局等语义；只有图片以文字为主（扫描合同页）时才优先 OCR 转文字。
- **最终知识库**：两类内容虽预处理不同，但汇入同一个向量空间、同一个 Collection；Milvus 中最终包含稠密向量、稀疏向量、原文、图像向量、元数据，支持语义、关键词、图文混合、元数据过滤多种检索模式。

*出处：§6.4、§6.5、§8.1、§8.4*

#### 20. 能区分 Text、Image 与 Fused-modal Embedding 的适用场景

| 方式 | 输入 | 更适合的场景 |
| --- | --- | --- |
| **Text Embedding** | 文本 | 纯文本检索。 |
| **Image Embedding** | 图片 | 纯图片检索。 |
| **Fused-modal Embedding** | 文本 + 图片 | 图片与文字强关联的场景（如产品图配产品说明），把两个模态编码进同一向量，实现“图文互相呼应”。 |

取舍标准在于图片与文本的关系：图文强对应时用 Fused；图文彼此独立（插图只是辅助说明、各自成条）时，分别单独 Embedding 更简单清晰。

*出处：§8.2 GME-Qwen2-VL：多模态嵌入模型*

#### 21. 能说明 Fused Embedding 为什么必须自己维护 Text / Image 配对关系

- 融合 Embedding 时，模型自己不会去找“哪张图配哪段文字”，调用传入的列表必须**下标对齐**：`texts[0] ↔ images[0]` 、`texts[1] ↔ images[1]` ……即第 i 个文本必须配第 i 张图片。
- 配对关系必须在**应用层数据处理阶段**维护：从 Markdown 解析时就记录“这张图片属于哪个标题、哪段说明”，解析完保持顺序一致，喂给模型时才能对上。
- 一旦做错（如两条管道分别处理完再硬拼列表），会产生“文本配错图”的**静默错误**：向量照样生成，但语义已经错了，而且肉眼很难发现。

*出处：§8.3 Fused Embedding 的对齐问题*

#### 22. 能创建 SingleTurnSample，并理解 MultiTurnSample 的用途

- **SingleTurnSample（单轮样本）**：描述一次“问题 → 回答”评估，四个关键字段：`user_input`（用户问题）、`response` （系统答案）、`retrieved_contexts` （检索上下文）、`reference` （标准答案）。

```python
from ragas import SingleTurnSample
sample = SingleTurnSample(
    user_input="法国的首都是哪里？",
    response="法国首都是巴黎。",
    retrieved_contexts=["巴黎是法国的首都。"],
    reference="巴黎",
)
```

- **MultiTurnSample（多轮样本）**：用于 Agent、Workflow、多轮对话评估，可表示 `HumanMessage` 、`AIMessage` 、`ToolMessage` ，还可保存 `reference_tool_calls` （标准工具调用序列）；能评估 Agent 是否调用了正确的 Tool、多轮流程是否正确，这是单轮样本覆盖不到的维度。
- **EvaluationDataset**：多个样本的集合（测试集），批量喂给 Ragas 计算各项指标，得到整体质量报告。

*出处：§9.2 Ragas 的数据模型*

#### 23. 能区分 Context Precision 和 Context Recall（准 vs 全）

- **Context Precision（准）**：检索到的上下文中相关片段所占比例，衡量检索结果是不是有用。如返回 4 条，只有前 2 条与 Python 相关、后 2 条是无关内容，Precision 偏低。有 With Reference 与 Without Reference 两种计算方式。
- **Context Recall（全）**：该检索到的重要内容有没有漏，衡量是否完整。如标准答案覆盖 A、B、C、D，检索只找回 A、B，则 Recall 偏低。**必须依赖参考答案（reference）**。
- 一句话：Precision 管质量（搜到的够不够准），Recall 管数量（该搜到的有没有搜全）；两者通常此消彼长，检索调参就是在两者间找平衡。

*出处：§9.3.1、§9.3.2*

#### 24. 能区分 Faithfulness、Response Relevancy 和 Answer Accuracy（乱编 vs 跑题 vs 不对）

| 指标 | 检查什么 | 评估逻辑 |
| --- | --- | --- |
| **Faithfulness** | 有没有乱编 | 答案是否忠于**检索上下文**：把答案拆成若干 Claim，逐条检查能否被上下文支持，本质是幻觉检测。Answer ↔ Retrieved Context。 |
| **Response Relevancy** | 有没有跑题 | 回答是否正面回应问题、与问题意图匹配，不评事实正确性；如问 GIL 却大谈 Python 历史与 IDE，则很低。常指向检索上下文与问题不匹配或 LLM 未围绕问题作答。 |
| **Answer Accuracy** | 对不对 | 系统答案与标准答案（Ground Truth）是否一致，需要 response 与 reference。Answer ↔ Reference Answer。 |

- 关键对照：**Faithfulness**看答案是否忠于读到的材料；**Answer Accuracy** 看答案是否忠于正确答案。
- 组合信号：Faithfulness 高但 Accuracy 低 → 答案忠实于检索内容，但检索内容本身错了，问题出在检索环节而非生成环节。

*出处：§9.3.3–9.3.5*

#### 25. 能从 Retriever、Context、LLM 三个环节定位 RAG 质量问题

- **五个指标映射链路**：前两个管检索——**Context Precision / Context Recall**（Retriever 输出的 Context 准不准、全不全）；后三个管生成——**Faithfulness**（LLM 有没有乱编）、**Response Relevancy**（Answer 有没有答对问题）、**Answer Accuracy**（和标准答案一致吗）。
- **故障定位**：
  - Relevancy 低、Faithfulness 低 → 问题通常出在 **LLM 或 Prompt**；
  - Precision 低、Recall 低 → 问题出在**检索**（Embedding 模型、分块策略、检索算法）；
  - Accuracy 低但 Faithfulness 高 → **检索到的内容本身不对**（Context 错）。
- 错误会沿链路传导：`Query → Retriever` `错` `→ Context` `错` `→ LLM` `错` `→ Answer` `错`；五个指标不是孤立分数，而是诊断 RAG 系统问题的定位工具。

*出处：§9.4 五个指标如何串起整条链路、§9.1*