# Rag课件

# RAG（Retrieval\-Augmented Generation）

> RAG，也就是 Retrieval\-Augmented Generation，检索增强生成。它是大模型应用开发中非常常见的一种架构，尤其适合智能客服、企业知识库问答、合同/文档问答、课程资料问答、内部制度问答等场景。

学习目标：

1. RAG 的概念及基本作用

2. 能够画出 RAG 的完整流程，包括：文档加载、文本切分、Embedding 向量化、向量库入库、用户问题向量化、相似度检索、Prompt 拼接、大模型生成答案这几个关键阶段

3. 使用 LangChain 写出一个最小可运行的 RAG Demo，并能解释其中 `Document`、`TextSplitter`、`Embedding`、`VectorStore`、`Retriever`、`Prompt`、`LLM` 

## 1、为什么需要 RAG

大模型虽然可以回答很多通用问题，但它有几个明显限制。

第一，大模型不知道你的**私有知识**，比如公司制度、商品信息、课程资料、内部文档。

第二，大模型知识可能过时，而 RAG 可以连接**最新知识库**。

第三，大模型容易在没有依据时编造答案，而 RAG 可以让它**基于检索资料回答**。

所以，可以把 RAG 理解成一个“开卷考试系统”。大模型不是闭着眼睛答题，而是先翻资料，再根据资料回答。

## 2、RAG 的核心思想

RAG 的核心可以概括为一句话：

> 先检索，再生成。

它的核心思路是：大模型回答问题前，先去外部知识库里查找相关资料，再把查到的资料和用户问题一起交给大模型，让大模型基于资料生成答案。

基本流程如下：

```Plain Text
用户问题
  ↓
Embedding 模型把问题转换成向量
  ↓
向量数据库检索相似文档片段
  ↓
取出 Top-K 相关内容
  ↓
把相关内容和用户问题拼接成 Prompt
  ↓
大模型基于资料生成答案
```

---

## 3、RAG 和普通大模型问答的区别

普通大模型问答的流程比较简单：

```Plain Text
用户问题 → 大模型 → 答案
```

这种方式适合回答通用知识问题，比如解释 Python 的列表、介绍 Transformer、说明 Docker 的基本概念。

但是对于私有知识问答，它不可靠。例如用户问：

```Plain Text
我们公司的课程购买后多久可以退款？
```

如果没有接入公司内部售后规则，大模型只能猜。它可能会说“通常 7 天内可以退款”，但这不一定符合公司真实规则。

RAG 的流程是：

```Python
用户问题 → 检索公司知识库 → 取出退款规则 → 大模型基于规则回答
```

这样回答更**接近真实业务数据，也更容易做审计和追溯**。

---

## 4、RAG 的两个阶段

RAG 通常分成两个阶段：离线阶段和在线阶段。

![image\.png](/rag/images/image-3.png)

**离线阶段主要负责建设知识库**。系统会读取文档，把文档切分成多个小片段，然后使用 Embedding 模型把这些片段转换成向量，最后写入向量数据库。

**在线阶段主要负责回答用户问题**。用户提问后，系统会把问题也转换成向量，然后在向量数据库里查找相似片段，再把检索结果交给大模型生成答案。

### 1\. 离线阶段：知识入库

```Plain Text
原始文档
  ↓
文档加载 Loader
  ↓
文本切分 TextSplitter
  ↓
Embedding 向量化
  ↓
写入向量数据库 VectorStore
```

这个阶段不是每次用户提问都做。一般是在**知识库初始化、文档新增、文档修改、定时同步**时执行。

### 2\. 在线阶段：问答检索

```Plain Text
用户问题
  ↓
问题向量化
  ↓
向量库相似度检索
  ↓
返回相关文档片段
  ↓
Prompt 组装
  ↓
LLM 生成回答
```

这个阶段发生在**用户每次提问**时。

---

## 5、RAG 中的核心组件

### 1\.Document Loader

在 LangChain 中，文档通常会被包装成 `Document` 对象。一个 `Document` 通常包含两部分：

```Python
Document(
    page_content="文档正文内容",
    metadata={"source": "来源信息"}
)
```

`page_content` 是真正要参与检索和回答的文本内容。

`metadata` 是元数据，比如文件名、章节、URL、商品 ID、知识库类型、更新时间等。元数据的价值很大，因为它可以帮助系统做过滤、溯源和权限控制。

---

### 2\.Text Splitter

真实文档往往很长，不能整篇直接丢进向量库。因为文档太长会导致检索不精确，也会增加 Embedding 成本。

所以一般要先切分文档。

比如原始文档是：

```Plain Text
售后政策完整文档，共 5000 字
```

切分后可能变成：

```Plain Text
chunk 1：退货规则
chunk 2：换货规则
chunk 3：发票规则
chunk 4：人工客服规则
...
```

这样用户问“能不能退款”时，系统更容易检索到“退货规则”这一小段，而不是整篇售后文档。

常见参数有两个：

```Plain Text
chunk_size=500
chunk_overlap=100
```

`chunk_size` 表示每个片段大约多长。

`chunk_overlap` 表示相邻片段之间保留多少重复内容，目的是避免一句关键内容刚好被切断。

---

### 3\.Embedding

Embedding 模型负责把文本转换成向量。

文档入库时，需要把每个文档片段转换成向量。

用户提问时，也需要把用户问题转换成向量。

只有当文档和问题都被转换成向量之后，向量数据库才能计算它们之间的语义相似度。

---

### 4\.VectorStore

VectorStore 就是向量存储。它负责保存文本片段、向量和元数据，并支持相似度检索。

常见选择包括：

```Plain Text
FAISS：适合本地检索、教学演示、小型原型
Chroma：适合轻量级本地知识库、快速开发
Milvus：适合大规模、服务化、生产级向量检索
```

在教学中可以这样理解：

```Plain Text
Embedding 模型负责“把文本变成坐标”
VectorStore 负责“存坐标并查找最近的点”
Retriever 负责“按规则把相关文档取出来”
LLM 负责“基于取出的资料生成自然语言答案”
```

---

### 5\.Retriever

Retriever 可以理解为“检索器”、“召回器”。

VectorStore 本身负责存储和相似度搜索，而 Retriever 是 LangChain 中更上层的检索接口。它接收用户问题，返回相关的 `Document` 列表。

常见写法是：

```Python
retriever = vector_store.as_retriever(search_kwargs={"k": 3})
```

这里的 `k=3` 表示每次检索返回最相关的 3 个文档片段。

---

### 6\.Prompt

Prompt 的作用是告诉大模型：你应该如何使用检索到的资料回答。

RAG 中 Prompt 的重点不是“自由发挥”，而是限制模型尽量基于检索内容回答。

一个常见 Prompt 可以这样写：

```Plain Text
你是一个严谨的问答助手。
请只根据下面提供的资料回答问题。
如果资料中没有答案，请回答“资料中没有找到相关信息”，不要编造。

资料：
{context}

问题：
{question}
```

这个 Prompt 的重点是减少幻觉。大模型仍然可能出错，但比直接问大模型要可控很多。

---

## 6、RAG示例

### 前言

示例通常只演示一条简单链路。但真实项目中，还需要考虑很多工程问题。

首先是**数据来源**。真实 RAG 的知识可能来自 MySQL、PDF、Word、网页、客服工单、商品表、FAQ 表、飞书文档、企业微信文档等。

其次是**权限控制**。不同用户可能只能访问不同知识库，不能所有人都查同一批资料。

再次是**知识同步**。资料发生变化后，向量库要及时更新，否则会出现旧答案。

还要考虑**召回质量**。普通向量检索不一定足够，可能需要关键词检索、混合检索、重排序、多查询改写等方法。

最后还要考虑**可观测性**。系统应该记录用户问题、检索结果、最终回答、命中文档、相似度分数，方便后续排查问题。

### 示例一

示例代码

```Python
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_chroma import Chroma
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser

from env_utils import OPENAI_API_KEY, OPENAI_BASE_URL
from my_llm import llm

# 1. 准备原始长文档
# 实际项目中，这些内容可能来自 PDF、Word、网页、数据库、Markdown 文件等
raw_documents = [
    Document(
        page_content="""
        课程售后规则：
        用户购买课程后，如果在 7 天内没有观看超过 20% 的课程内容，可以申请退款。
        如果课程已经观看超过 20%，原则上不支持退款，但可以联系人工客服进行特殊情况审核。
        如果课程包含一次性资料包、专属社群服务或线下辅导服务，退款时需要根据实际使用情况进行核算。
        退款申请提交后，工作人员会在 3 个工作日内完成审核。
        """,
        metadata={"source": "refund_policy", "type": "售后规则"}
    ),
    Document(
        page_content="""
        发票规则：
        用户可以在订单完成后 30 天内申请电子普通发票。
        发票抬头可以选择个人或企业。
        如果需要企业发票，用户需要提供企业名称、纳税人识别号和接收邮箱。
        发票申请提交后，一般会在 5 个工作日内开具。
        """,
        metadata={"source": "invoice_policy", "type": "发票规则"}
    ),
    Document(
        page_content="""
        RAG 技术说明：
        RAG 的全称是 Retrieval-Augmented Generation，中文通常叫检索增强生成。
        它的核心流程是先根据用户问题检索相关知识，再把检索结果放入 Prompt，最后交给大模型生成答案。
        在 RAG 系统中，Embedding 模型负责把文本转换成向量，向量数据库负责相似度检索，大模型负责基于上下文组织答案。
        """,
        metadata={"source": "rag_intro", "type": "技术说明"}
    ),
]


# 2. 文本切分
# chunk_size：每个文本块的最大长度
# chunk_overlap：相邻文本块之间保留一部分重叠内容，减少语义断裂
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=120,
    chunk_overlap=30,
    separators=["\n\n", "\n", "。", "，", " ", ""]
)

split_documents = text_splitter.split_documents(raw_documents)

# 给每个切分后的 chunk 补充一个 chunk_id，方便观察和排查
for index, doc in enumerate(split_documents):
    doc.metadata["chunk_id"] = index

print("切分后的文档块数量：", len(split_documents))
for doc in split_documents:
    print("\n--- chunk ---")
    print("内容：", doc.page_content)
    print("元数据：", doc.metadata)


# 3. 准备 Embedding 模型
embedding_model = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,  # 维度
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)


# 4. 创建向量数据库
# 这里写入的是 split_documents，而不是 raw_documents
vector_store = Chroma.from_documents(
    documents=split_documents,
    embedding=embedding_model,
    collection_name="rag_demo",
    persist_directory="./chroma_rag_db"
)


# 5. 创建 Retriever
retriever = vector_store.as_retriever(
    search_kwargs={"k": 3}
)


# 6. 准备 Prompt
prompt = ChatPromptTemplate.from_template("""
你是一个严谨的课程问答助手。
请只根据下面提供的资料回答用户问题。
如果资料中没有答案，请明确回答：资料中没有找到相关信息。
不要编造不存在的规则。

资料：
{context}

用户问题：
{question}
""")


# 7. 定义文档格式化函数
# retriever 返回的是 Document 列表，需要把它们拼接成字符串放进 Prompt
# 这里顺便保留 source 和 chunk_id，方便观察答案来自哪些文档块

def format_docs(docs):
    formatted = []
    for doc in docs:
        source = doc.metadata.get("source", "unknown")
        chunk_id = doc.metadata.get("chunk_id", "unknown")
        formatted.append(
            f"来源：{source}，chunk_id：{chunk_id}\n内容：{doc.page_content}"
        )
    return "\n\n".join(formatted)


# 8. 构建 RAG Chain
rag_chain = (
    {
        "context": retriever | format_docs,
        "question": RunnablePassthrough()
    }
    | prompt
    | llm
    | StrOutputParser()
)


# 9. 提问测试
question = "我买了课程以后不想学了，可以退款吗？"
answer = rag_chain.invoke(question)

print("\n用户问题：", question)
print("模型回答：")
print(answer)
```

### 示例二（历史/上下文感知）

1\.安装需要的依赖包

```Python
pip install beautifulsoup4 # 这个包经常用于网络爬虫
```

2\.示例代码

```Python
import bs4
from operator import itemgetter

from langchain_chroma import Chroma
from langchain_community.document_loaders import WebBaseLoader

from langchain_core.chat_history import InMemoryChatMessageHistory
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.runnables import RunnablePassthrough
from langchain_core.runnables.history import RunnableWithMessageHistory
from langchain_openai import OpenAIEmbeddings

from langchain_text_splitters import RecursiveCharacterTextSplitter

from env_utils import OPENAI_API_KEY, OPENAI_BASE_URL
from langchain_demo.my_llm import llm

# =========================
# 1. 准备 Embedding 模型
# =========================
embedding_model = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,  # 维度
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)

# =========================
# 2. 创建 Chroma 向量数据库
# =========================
vector_store = Chroma(
    collection_name="t_agent_blog",
    embedding_function=embedding_model,
    persist_directory="../chroma_db",
)


# =========================
# 3. 构建向量数据库
# =========================
def create_dense_db():
    """
    把 Lilian Weng 关于 Agent 的博客数据写入向量数据库。

    注意：
    这个函数一般只在第一次构建知识库时运行。
    后续问答时不要重复运行，否则可能重复写入相同内容。
    """

    docs_list = WebBaseLoader(
        web_paths=("https://lilianweng.github.io/posts/2023-06-23-agent/",),
        bs_kwargs=dict(
            parse_only=bs4.SoupStrainer(
                class_=(
                    "post-content",
                    "post-title",
                    "post-header",
                )
            )
        ),
    ).load()

    print("原始 Document 数量：", len(docs_list))

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
    )

    splits = text_splitter.split_documents(docs_list)

    print("切分后的 chunk 数量：", len(splits))

    for index, doc in enumerate(splits):
        doc.metadata["chunk_id"] = index + 1
        doc.metadata["source"] = "lilianweng_agent_blog"

    ids = [f"agent_blog_chunk_{index + 1}" for index in range(len(splits))]

    vector_store.add_documents(
        documents=splits,
        ids=ids,
    )

    print("向量数据库构建完成")


# 第一次构建知识库时打开
# create_dense_db()


# =========================
# 4. 创建 Retriever
# =========================
retriever = vector_store.as_retriever(
    search_kwargs={"k": 4}
)


# =========================
# 5. 格式化检索结果
# =========================

def format_docs(docs):
    """
    把 Retriever 检索到的 Document 列表拼成字符串，
    用于填入 Prompt 的 {context}。
    """

    formatted_docs = []

    for index, doc in enumerate(docs, start=1):
        source = doc.metadata.get("source", "未知来源")
        chunk_id = doc.metadata.get("chunk_id", "未知片段")

        formatted_docs.append(
            f"【资料{index}】\n"
            f"来源：{source}\n"
            f"片段编号：{chunk_id}\n"
            f"内容：{doc.page_content}"
        )

    return "\n\n".join(formatted_docs)


# =========================
# 6. 构建“问题上下文”链
# =========================
contextualize_q_system_prompt = (
    "给定聊天历史和最新的用户问题（可能引用聊天历史中的上下文），"
    "将其重新表述为一个独立的问题（不需要聊天历史也能理解）。"
    "不要回答问题，只需在需要时重新表述问题，否则保持原样。"
)

contextualize_q_prompt = ChatPromptTemplate.from_messages(
    [
        ("system", contextualize_q_system_prompt),
        MessagesPlaceholder("chat_history"),
        ("human", "{input}"),
    ]
)

contextualize_question_chain = (
        contextualize_q_prompt
        | llm
        | StrOutputParser()
)

# =========================
# 7. 构建 RAG 回答链
# =========================

system_prompt = (
    "你是一个用于问答任务的助手。"
    "请根据下面检索到的上下文回答用户问题。"
    "上下文可能是英文资料，但你需要用中文回答。"
    "如果上下文中没有足够信息，请直接说不知道，不要编造答案。"
    "回答尽量简洁，最多三句话。"
    "\n\n"
    "检索到的上下文："
    "\n"
    "{context}"
)

qa_prompt = ChatPromptTemplate.from_messages(
    [
        ("system", system_prompt),
        MessagesPlaceholder("chat_history"),
        ("human", "{input}"),
    ]
)

rag_chain = (
    RunnablePassthrough.assign(
        # 1）根据聊天历史，把当前问题改写成独立问题
        standalone_question=contextualize_question_chain
    )
    .assign(
        # 2）用独立问题去向量数据库检索
        context=lambda x: retriever.invoke(x["standalone_question"])
    )
    .assign(
        # 3）把检索结果填入 Prompt，然后生成答案
        answer=(
                {
                    "context": lambda x: format_docs(x["context"]),
                    "chat_history": itemgetter("chat_history"),
                    "input": itemgetter("input"),
                }
                | qa_prompt
                | llm
                | StrOutputParser()
        )
    )
)

# =========================
# 8. 添加会话历史
# =========================

store = {}


def get_session_history(session_id: str):
    """
    根据 session_id 获取当前会话历史。

    当前示例使用内存保存历史记录。
    程序重启后，历史记录会丢失。
    真实项目中可以替换为 Redis、MySQL、PostgreSQL 等。
    """

    if session_id not in store:
        store[session_id] = InMemoryChatMessageHistory()

    return store[session_id]


conversational_rag_chain = RunnableWithMessageHistory(
    rag_chain,
    get_session_history,
    input_messages_key="input",
    history_messages_key="chat_history",
    output_messages_key="answer",
)

# =========================
# 9. 测试多轮问答
# =========================

session_config = {
    "configurable": {
        "session_id": "abc123"
    }
}

resp1 = conversational_rag_chain.invoke(
    {
        "input": "What is Task Decomposition?"
    },
    config=session_config,
)

print("第一轮回答：")
print(resp1["answer"])

print("\n第一轮改写后的独立问题：")
print(resp1["standalone_question"])

print("\n第一轮检索到的资料数量：")
print(len(resp1["context"]))

print("-" * 60)

resp2 = conversational_rag_chain.invoke(
    {
        "input": "What are common ways of doing it?"
    },
    config=session_config,
)

print("第二轮回答：")
print(resp2["answer"])

print("\n第二轮改写后的独立问题：")
print(resp2["standalone_question"])

print("\n第二轮检索到的资料数量：")
print(len(resp2["context"]))
```

### 示例三（添加中文分词器、历史/上下文感知）

1\.创建assets文件夹，并在包下添加一个文件“中华人民共和国刑法\.docx”

![image\.png](/rag/images/image-5.png)

2\.安装需要的依赖包

```Bash
pip install unstructured python-docx jieba3k
```

3\.添加中文分词器

```Python
import re
import jieba
from typing import List

from langchain_core.documents import Document


class JiebaChineseTextSplitter:
    """
    适合中文 RAG 的文本切分器。

    它不是把文档切成一个个词，而是：
    1. 先按中文标点切成句子；
    2. 再把句子组合成指定大小的 chunk；
    3. 使用 chunk_overlap 保留相邻 chunk 的重叠上下文；
    4. 可选使用 jieba 的搜索引擎模式生成分词信息，方便后续做 BM25 或关键词检索。
    """

    def __init__(
        self,
        chunk_size: int = 1000,
        chunk_overlap: int = 200,
        use_jieba_for_search: bool = True,
    ):
        if chunk_overlap >= chunk_size:
            raise ValueError("chunk_overlap 必须小于 chunk_size")

        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.use_jieba_for_search = use_jieba_for_search

    def split_text(self, text: str) -> List[str]:
        """
        把一段中文文本切成多个 chunk。
        """

        text = self._clean_text(text)

        if not text:
            return []

        sentences = self._split_to_sentences(text)

        chunks = []
        current_chunk = ""

        for sentence in sentences:
            sentence = sentence.strip()

            if not sentence:
                continue

            # 如果单个句子已经超过 chunk_size，就强制切开
            if len(sentence) > self.chunk_size:
                if current_chunk:
                    chunks.append(current_chunk)
                    current_chunk = ""

                chunks.extend(self._split_long_sentence(sentence))
                continue

            # 当前 chunk 还能放下这个句子
            if len(current_chunk) + len(sentence) <= self.chunk_size:
                current_chunk += sentence
            else:
                # 当前 chunk 放不下了，先保存
                if current_chunk:
                    chunks.append(current_chunk)

                # 从上一个 chunk 末尾取 overlap，作为新 chunk 的开头
                overlap_text = self._get_overlap_text(current_chunk)
                current_chunk = overlap_text + sentence

        if current_chunk:
            chunks.append(current_chunk)

        return chunks

    def split_documents(self, documents: List[Document]) -> List[Document]:
        """
        兼容 LangChain 的 Document 切分方式。
        """

        split_docs = []

        for doc_index, doc in enumerate(documents):
            chunks = self.split_text(doc.page_content)

            for chunk_index, chunk in enumerate(chunks):
                metadata = dict(doc.metadata)
                metadata["doc_index"] = doc_index
                metadata["chunk_id"] = chunk_index + 1

                # 可选：保存 jieba 分词结果，后续可用于关键词检索/BM25
                if self.use_jieba_for_search:
                    metadata["jieba_keywords"] = " ".join(jieba.cut_for_search(chunk))

                split_docs.append(
                    Document(
                        page_content=chunk,
                        metadata=metadata,
                    )
                )

        return split_docs

    def _clean_text(self, text: str) -> str:
        """
        清理多余空白。
        """

        text = re.sub(r"\r\n", "\n", text)
        text = re.sub(r"\n{3,}", "\n\n", text)
        text = re.sub(r"[ \t]+", " ", text)

        return text.strip()

    def _split_to_sentences(self, text: str) -> List[str]:
        """
        按中文标点切成句子，同时保留标点。
        """

        # 按句号、问号、感叹号、分号、换行等切分
        parts = re.split(r"([。！？；\n])", text)

        sentences = []

        for i in range(0, len(parts), 2):
            sentence = parts[i]

            if i + 1 < len(parts):
                sentence += parts[i + 1]

            sentence = sentence.strip()

            if sentence:
                sentences.append(sentence)

        return sentences

    def _split_long_sentence(self, sentence: str) -> List[str]:
        """
        如果某个句子本身太长，就按 chunk_size 强制切分。
        """

        chunks = []

        start = 0
        while start < len(sentence):
            end = start + self.chunk_size
            chunks.append(sentence[start:end])
            start = end - self.chunk_overlap

            if start < 0:
                start = 0

            if start >= len(sentence):
                break

        return chunks

    def _get_overlap_text(self, text: str) -> str:
        """
        获取上一个 chunk 末尾的重叠内容。
        """

        if not text:
            return ""

        return text[-self.chunk_overlap:]
```

4\.示例代码

```Python
from operator import itemgetter
from chinese_jieba_text_splitter import JiebaChineseTextSplitter
from langchain_openai import OpenAIEmbeddings
from langchain_chroma import Chroma
from langchain_community.document_loaders import UnstructuredWordDocumentLoader
from langchain_core.chat_history import InMemoryChatMessageHistory
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.runnables import RunnablePassthrough
from langchain_core.runnables.history import RunnableWithMessageHistory

from env_utils import OPENAI_API_KEY, OPENAI_BASE_URL
from langchain_demo.my_llm import llm

# =========================
# 1. 准备 Embedding 模型
# =========================
openai_embedding = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)

# =========================
# 2. 创建 Chroma 向量数据库
# =========================
vector_store = Chroma(
    collection_name="law_rag_demo",
    embedding_function=openai_embedding,
    persist_directory="./chroma_db",
)


# =========================
# 3. 构建向量数据库
# =========================
def create_vector_db():
    """
    加载 Word 文档，使用 jieba 辅助中文切分器切分，
    然后写入 Chroma 向量数据库。

    注意：
    这个函数一般只在第一次构建知识库时运行。
    后续问答时不要重复运行，否则可能重复写入相同内容。
    """

    docs = UnstructuredWordDocumentLoader(
        file_path="./assets/中华人民共和国刑法.docx",
        mode="elements",
    ).load()

    print("原始 Document 数量：", len(docs))

    text_splitter = JiebaChineseTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        use_jieba_for_search=True,
    )

    splits = text_splitter.split_documents(docs)

    print("切分后的 chunk 数量：", len(splits))

    for index, doc in enumerate(splits):
        doc.metadata["global_chunk_id"] = index + 1
        doc.metadata["source"] = "中华人民共和国刑法.docx"

    ids = [f"law_chunk_{index + 1}" for index in range(len(splits))]

    vector_store.add_documents(
        documents=splits,
        ids=ids,
    )

    print("向量数据库构建完成")


# 第一次构建知识库时打开
create_vector_db()


# =========================
# 4. 创建 Retriever
# =========================
retriever = vector_store.as_retriever(
    search_kwargs={"k": 4}
)


# =========================
# 5. 工具函数：格式化检索结果
# =========================
def format_docs(docs):
    """
    把 Retriever 检索到的 Document 列表拼接成字符串，
    放入 Prompt 的 {context} 中。
    """

    formatted_docs = []

    for index, doc in enumerate(docs, start=1):
        source = doc.metadata.get("source", "未知来源")
        chunk_id = doc.metadata.get("global_chunk_id", doc.metadata.get("chunk_id", "未知片段"))

        formatted_docs.append(
            f"【资料{index}】\n"
            f"来源：{source}\n"
            f"片段编号：{chunk_id}\n"
            f"内容：{doc.page_content}"
        )

    return "\n\n".join(formatted_docs)


# =========================
# 6. 构建“问题上下文化”链
# =========================
contextualize_q_system_prompt = (
    "给定聊天历史和最新的用户问题，"
    "最新问题可能引用了聊天历史中的上下文。"
    "请将最新问题改写成一个不依赖聊天历史也能理解的独立问题。"
    "不要回答问题，只需要在必要时改写问题；"
    "如果问题本身已经足够清楚，就保持原样。"
)

contextualize_q_prompt = ChatPromptTemplate.from_messages(
    [
        ("system", contextualize_q_system_prompt),
        MessagesPlaceholder("chat_history"),
        ("human", "{input}"),
    ]
)

contextualize_question_chain = (
        contextualize_q_prompt | llm | StrOutputParser()
)

# =========================
# 7. 构建 RAG 回答链
# =========================
system_prompt = (
    "你是一个严谨的问答助手。"
    "请只根据下面检索到的上下文回答用户问题。"
    "如果上下文中没有足够信息，请明确说明不知道，不要编造。"
    "回答要简洁、客观。"
    "\n\n"
    "检索到的上下文如下："
    "\n"
    "{context}"
)

qa_prompt = ChatPromptTemplate.from_messages(
    [
        ("system", system_prompt),
        MessagesPlaceholder("chat_history"),
        ("human", "{input}"),
    ]
)

rag_chain = (
    RunnablePassthrough.assign(
        # 第一步：根据聊天历史，把当前问题改写成独立问题
        standalone_question=contextualize_question_chain
    )
    .assign(
        # 第二步：用独立问题去检索向量数据库
        context=lambda x: retriever.invoke(x["standalone_question"])
    )
    .assign(
        # 第三步：把检索结果填入 Prompt，并让 LLM 生成答案
        answer=(
                {
                    "context": lambda x: format_docs(x["context"]),
                    "chat_history": itemgetter("chat_history"),
                    "input": itemgetter("input"),
                } | qa_prompt | llm | StrOutputParser()
        )
    )
)

# =========================
# 8. 添加会话历史
# =========================
store = {}


def get_session_history(session_id: str):
    """
    根据 session_id 获取当前会话历史。

    当前示例使用内存保存历史记录。
    程序重启后，历史记录会丢失。
    生产环境可以替换为 Redis、MySQL、PostgreSQL 等。
    """

    if session_id not in store:
        store[session_id] = InMemoryChatMessageHistory()

    return store[session_id]


conversational_rag_chain = RunnableWithMessageHistory(
    rag_chain,
    get_session_history,
    input_messages_key="input",
    history_messages_key="chat_history",
    output_messages_key="answer",
)

# =========================
# 9. 测试多轮问答
# =========================
session_config = {
    "configurable": {
        "session_id": "demo_user_001"
    }
}

response1 = conversational_rag_chain.invoke(
    {
        "input": "如果一个人被他人殴打后反击，法律上一般会如何判断？"
    },
    config=session_config,
)

print("第一轮回答：")
print(response1["answer"])

print("\n改写后的独立问题：")
print(response1["standalone_question"])

print("\n检索到的资料数量：")
print(len(response1["context"]))

print("-" * 60)

response2 = conversational_rag_chain.invoke(
    {
        "input": "如果造成了严重后果呢？"
    },
    config=session_config,
)

print("第二轮回答：")
print(response2["answer"])

print("\n改写后的独立问题：")
print(response2["standalone_question"])

print("\n检索到的资料数量：")
print(len(response2["context"]))
```



---

# 1、Document Loaders

## 1\.1 Document Loader 到底是什么？

你可以把 LangChain 的 RAG 数据处理流程理解成：

```Plain Text
PDF / Word / HTML / 网页 / Notion / Google Drive
                  ↓
           Document Loader
                  ↓
        LangChain Document
                  ↓
            Text Splitter
                  ↓
              Chunk
                  ↓
            Embedding
                  ↓
          Vector Store
                  ↓
                RAG
```

所以：

> **Document Loader 的作用就是把各种乱七八糟的数据源，转换成 LangChain 统一的 ****`Document`**** 对象。

LangChain 官方也是这样定义的：Document Loader 为**不同来源的数据提供统一读取接口**，例如 Slack、Notion、Google Drive，最后统一转换成 LangChain 的 `Document` 格式。所有 Loader 都实现 `BaseLoader` 接口。

## 1\.2 为什么需要 Document Loader？

假设你以后做一个企业知识库。

里面可能有：

```Plain Text
公司制度.pdf
产品说明.docx
培训材料.pptx
faq.html
README.md
公司官网
```

如果没有 LangChain，你可能要自己写：

```Plain Text
read_pdf()
read_word()
read_html()
read_ppt()
read_web()
```

然后每一种格式返回的数据还不一样。

LangChain 做了一层统一：

```Plain Text
PDF / Word / HTML / 网页 / Notion / Google Drive
           ↓
        Loader
           ↓
       Document
```

因此后面的：

```Plain Text
splitter
embedding
vector_store
retriever
```

根本不用关心：

> 这段文字原来是 PDF 还是 Word。

这是 Document Loader 最大的意义。

## 1\.3 最重要的对象：Document

一个 `Document` 本质上可以理解成：

```Plain Text
Document(
    page_content="文本内容",
    metadata={
        "source": "xxx.pdf",
        "page": 1
    }
)
```

![image\.png](/rag/images/image.png)

## 1\.4 为什么 metadata 非常重要？

很多初学者只注意：“page\_content”

但实际做 RAG 时，`metadata` 非常重要。

比如用户问：

> 公司年假是多少天？

RAG 搜索出来：

```Plain Text
员工工作满一年后，可享受5天带薪年假。
```

如果只有文本，大模型只能回答：

> 5天。

但如果保存了：

```Plain Text
metadata = {
    "source": "员工手册.pdf",
    "page_number": 18
}
```

你的系统就可以回答：

```Plain Text
员工工作满一年后享受5天带薪年假。

来源：
《员工手册.pdf》第18页
```

所以企业 RAG 通常都会保留这些 metadata：

```Plain Text
source
filename
page_number
category
document_id
department
update_time
```

## 1\.5 load\(\)和lazy\_load\(\)

- `load()`最简单，意思就是把所有文档全部加载到内存。如果文件数量多、文件比较大就会比较吃内存。

```Plain Text
documents = loader.load()
```

- `lazy_load()` 它的思想就是

![image\.png](/rag/images/image-10.png)

```Plain Text
for document in loader.lazy_load():
    print(document)
```

所以这里就有一个考点，`lazy_load()` 适合大型数据集。

## 1\.6 post\_processors 是什么？

post\_processors 非常实用

意思就是：

> 文档解析完成以后，再清洗文本。

例如 PDF 经常有：

```Plain Text
人工智能



正在改变



软件开发
```

中间很多空格。

于是使用：

```Plain Text
from unstructured.cleaners.core import clean_extra_whitespace
```

然后：

```Plain Text
loader = XxxLoader(
    "demo.pdf",
    post_processors=[
        clean_extra_whitespace
    ]
)
```

流程就是：

![image\.png](/rag/images/image-2.png)

注意。

它不是切块。

它只是清洗。

## 1\.7 Document Loader 的分类

Document Loader有很多，例如官网截图：

![image\.png](/rag/images/image-9.png)

![image\.png](/rag/images/image-4.png)

官方目前主要按这些类型列出来。

```Plain Text
Document Loader
│
├── Productivity tools
│
│   ├── Google Classroom
│   └── ...
│
├── Webpages
│
│   ├── Unstructured
│   ├── Docling
│   ├── Firecrawl
│   ├── Apify
│   └── ...
│
├── PDFs
│
│   ├── Unstructured
│   ├── Docling
│   ├── MinerU
│   └── ...
│
├── Cloud Providers
│
│   ├── Google Drive
│   ├── Google Cloud Storage
│   └── Azure Blob Storage
│
└── Common file types
    │
    ├── Unstructured
    ├── Docling
    └── ...
```

我们不用一个一个学，我建议研究其中的比较著名的即可：Unstructured、Docling、MinerU



## 1.8 Unstructured 

Unstructured准确来说是一个**非结构化文档解析引擎**，官方支持很多格式，例如：PDF、DOC、PPT、TXT、HTML、Markdown、CSV、Excel、图片、Email、XML。也就是说它解决的是：**把不同格式文件 → 统一文本结构**，Unstructured官方把这一能力叫做 **Partition（文档切分）。**

![image\.png](/rag/images/image-12.png)

例如一个 PDF：

![image\.png](/rag/images/image-1.png)

![image\.png](/rag/images/image-13.png)

人看到的是：

- 标题

- 段落

- 表格

- 图片

- 页码

- 页眉

计算机原始看到的是：

`010101010111000010101`

Unstructured 做的事情就是：

![image\.png](/rag/images/image-8.png)

它不是简单提取文字。

而是识别：

```Plain Text
标题是什么
正文是什么
表格是什么
图片是什么
页码是多少
坐标在哪里
```

最后生成很多 Element。

例如：

|Element 类型|含义|
|---|---|
|Title|标题|
|NarrativeText|正文|
|ListItem|列表|
|Table|表格|
|Image|图片|
|Header|页眉|
|Footer|页脚|

然后 LangChain 再把这些 Element 转换成 `Document`。

这就是官方文档里面为什么你看到 metadata 里面有：

- category

- page\_number

- coordinates

- filename

- languages

因为这些都是 Unstructured 解析出来的。

### 1\.8\.1 为什么 Unstructured 比普通 PDF Loader 更好用呢？

PDF A 

内容都是文字。

普通 Loader 可以很好读取。

![image\.png](/rag/images/image-7.png)

PDF B

里面有：

- 表格

- 双栏

- 图片

- 扫描件

- 印章

普通 Loader 就容易乱。

而 Unstructured 会根据**不同文档采用不同解析策略。官方把这件事情叫做 Partition Strategy。**

![image\.png](/rag/images/image-15.png)

内容都是文字。

普通 Loader 可以很好读取。

### 1\.8\.2 四种 Strategy 

官方目前主要讲 PDF 和图片时有四种。

![image\.png](/rag/images/image-6.png)

你可以记一句口诀。

> **文本用 Fast，扫描用 OCR，复杂版面用 HiRes，不知道就 Auto。**
> 
> 

这是实际开发最实用的理解。

或者根据官网来判断：

https://docs\.unstructured\.io/open\-source/core\-functionality/partitioning

### 1\.8\.3 为什么一个 PDF 会得到很多 Document

假设 PDF 有三页。

第一页：

```Plain Text
标题

人工智能发展

第一段
第二段
```

第二页：

```Plain Text
第三段
第四段
```

解析后可能变成：

```Plain Text
Document1 -> Title

Document2 -> 第一段

Document3 -> 第二段

Document4 -> 第三段

Document5 -> 第四段
```

也就是说：

> 不是一个 PDF 对应一个 Document。
> 
> 

而是：

> 一个 Element 对应一个 Document。
> 
> 

这也是为什么 metadata 有：

```Plain Text
category="Title"
```

或者：

```Plain Text
category="NarrativeText"
```

因为每个 Element 都有自己的类型。官方示例中展示了标题、正文等分类元数据。

这个概念非常重要。

之后做 Parent Chunk、语义切块都会依赖它。

### 1\.8\.4 Unstructured 使用的两种模式：API 模式 vs 本地模式

因为现在 `langchain-unstructured` 有两种运行方式。

![image\.png](/rag/images/image-11.png)

#### 第一种：API

官方代码：

```Python
loader = UnstructuredLoader(
    file_path="demo.docx",
    api_key=os.getenv("UNSTRUCTURED_API_KEY"),
    partition_via_api=True,
)
```

特点：

- 本地依赖少

- 不需要安装 OCR 环境

- 文档上传服务器解析

- 需要 API Key

官方默认安装偏向这种方式。

#### 第二种：Local

本地运行。

特点：

- 不需要 API Key

- 文件不上传

- 自己电脑解析

- 需要安装系统依赖

官方给出的本地依赖包括：

```Plain Text
libmagic
poppler
tesseract
```

### 1\.8\.5 在 **Windows 本机部署 Unstructured Local 模式。**

```Bash
# 安装 unstructured 本地模式
pip install "langchain-unstructured[local]"

# 安装处理pdf格式的解析器，如果处理别的格式文件，就在[]中写入别的格式
pip install "unstructured[pdf]" 

# Unstructured 的“本地模型推理层”依赖。
# Unstructured 在处理图片、PDF 高级版面分析、表格检测、OCR 结果结构化时会用到的一套推理组件
pip install "unstructured_inference"
```

然后我们还需要再windows额外装三个软件：libmagic poppler tesseract。根据不同的Strategy，Unstructured会选择调用不同的软件来进行解析，就比如tesseract这个就是一个OCR解析软件。

当然，我们也可以选择使用不同的Document Loader来对不同的文档类型进行解析：比如需要需要解析PDF中的图片，我们也可以选择MinerU这样的文档解析器

下面这段代码是对一个PDF文档进行解析示例：

```Python
from langchain_unstructured import UnstructuredLoader

file_loc = r"\xxx\xxx\layout-parser-paper.pdf"
loader = UnstructuredLoader(file_path=file_loc)

docs = loader.load()

for doc in docs:
    print("内容：", doc.page_content)
    print("元数据：", doc.metadata)
    print("-" * 50)
```

### 1\.8\.6 对Unstructured的理解

- 问题 1：为什么 LangChain 不直接自己解析 PDF，而要集成 Unstructured？

答案：  因为 LangChain 主要负责统一 AI 应用开发接口，而 Unstructured 专门负责复杂文档解析、OCR、版面分析和结构识别。两者职责不同。

- 问题 2：`load()` 和 `lazy_load()` 最大区别是什么？

答案：  load 一次性返回全部 Document。  lazy\_load 每生成一个 Document 就 yield 一个，更适合大文件和流式处理。

- 问题 3：`page_content` 和 `metadata` 分别做什么？

答案：  page\_content 保存正文文本。  metadata 保存页码、文件名、分类、坐标等附加信息，用于检索过滤和溯源。

- 问题 4：Unstructured 和 TextSplitter 谁负责 Chunk？

答案：  TextSplitter。  Unstructured 负责解析文档结构，不负责控制 Chunk 大小。

- 问题 5：扫描版 PDF 应优先考虑哪种策略？

答案：  优先考虑 OCR\_ONLY；复杂版面且需要结构识别时再考虑 HI\_RES；不知道时使用 AUTO。

## 1\.9 Docling



## 1\.10 MinerU



# 2、Text Splitter 

## 2\.1 Text Splitter 到底是干什么的？

我们之前的 `UnstructuredLoader`：

```Plain Text
loader = UnstructuredLoader("test.pdf")
docs = loader.load()
```

得到：

```Plain Text
[
    Document(
        page_content="这是一大段非常非常长的文本……",
        metadata={...}
    )
]
```

问题来了：

> 一个 PDF 可能有几十页甚至几百页，我们能直接把整个 Document 做 Embedding 吗？
> 
> 

Text Splitter 做的事情，就是：

```Plain Text
一个大 Document
        ↓
切割
        ↓
Document1
Document2
Document3
Document4
...
```

LangChain 官方对它的定位也是：把大型文档拆成更小、可以独立检索，并且能够适应模型上下文限制的 Chunk。

## 2\.2 理解 Chunk

假设有这么一篇文章：

```Plain Text
人工智能正在快速发展。

大语言模型是人工智能的重要方向。
Transformer 是现代大语言模型的核心架构。

LangChain 是一个大模型应用开发框架。
它可以帮助开发者构建 RAG 和 Agent。
```

假设我们设置：

```Plain Text
chunk_size=50
```

Splitter 可能切成：

```Plain Text
Chunk 1:
人工智能正在快速发展。
大语言模型是人工智能的重要方向。

Chunk 2:
Transformer 是现代大语言模型的核心架构。

Chunk 3:
LangChain 是一个大模型应用开发框架。
它可以帮助开发者构建 RAG 和 Agent。
```

这三个小块：

```Plain Text
Chunk 1
Chunk 2
Chunk 3
```

后面分别：

```Plain Text
Embedding
   ↓
Vector
   ↓
Milvus / FAISS / Elasticsearch
```

所以你以后做 RAG 时一定要形成这个认识：

> **向量数据库里存进去的通常不是“整个 PDF”，而是 PDF 被切出来的一个个 Chunk。**

## 2\.3 Splitters 官方文档的整体知识结构

说白了就是怎么切！

![image\.png](/rag/images/image-14.png)

接下来我们看一些比较常见的文本切分器！

## 2\.4 RecursiveCharacterTextSplitter

先看最基本代码：

```Plain Text
from langchain_text_splitters import RecursiveCharacterTextSplitter

text = """
LangChain 是一个大模型应用开发框架。

它可以帮助我们构建 RAG 系统。
RAG 的核心包括文档加载、文本切分、Embedding、
向量检索和大模型生成。

Text Splitter 的作用就是把长文本切分成多个 Chunk。
"""

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=100,
    chunk_overlap=20
)

chunks = text_splitter.split_text(text)

for chunk in chunks:
    print(chunk)
    print("=" * 50)
```

你首先记住它：Recursive = 递归、Character =字符、TextSplitter=文本切割器

也就是：

> **递归字符文本切割器。**
> 
> 

为什么叫“递归”切割？

默认情况下，它大致会按照：

```Plain Text
[
    "\n\n",
    "\n",
    " ",
    ""
]
```

依次尝试切割。

分别代表：

```Plain Text
"\n\n"
↓
段落

"\n"
↓
换行

" "
↓
单词之间的空格

""
↓
字符
```

所以它的思路不是：

```Plain Text
每 500 个字符
咔嚓一刀
```

而是：

```Plain Text
先尝试按段落切
        ↓
段落还是太大？
        ↓
按换行切
        ↓
还是太大？
        ↓
按空格切
        ↓
还是太大？
        ↓
按字符切
```

这就是：

> Recursive —— 递归。
> 
> 

官方解释也是：它尽量优先保留较大的自然语言单位，如果太大，再逐渐降级到更细粒度。

这种文本切分器有什么好处？

假设原文：

```Plain Text
Python 是一种高级编程语言。

Python 具有简单、易学的特点，
广泛应用于 Web、数据分析和人工智能。

LangChain 是一个大模型应用框架。
```

一种很笨的切法是：

```Plain Text
Python 是一种高级编程语言。

Python 具有简
```

下一个 Chunk：

```Plain Text
单、易学的特点，广泛应用于 Web、数据分析和人工智能。
```

这样：

```Plain Text
简单
```

一个词直接被切开了。

Embedding 时语义自然会受到影响。

而 RecursiveCharacterTextSplitter 会尽量：

```Plain Text
段落
↓
句子
↓
词
↓
字符
```

因此它更符合自然语言结构。

这也是为什么 LangChain 官方把它作为普通文本的首选方案。

**RecursiveCharacterTextSplitter的重要参数**：

- chunk\_size：每一个 Chunk 希望控制在多大

- chunk\_overlap：表示每个chunk允许重叠部分的大小

- length\_function：默认值就是len，意思是大约500个字符（不是token）

- separators： 默认值：\[     "\\n\\n",     "\\n",     " ",     "" \]，但这对于中文很不友好，可以增加一下中文符号

```Plain Text
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=500,
    chunk_overlap=50,
    separators=[
        "\n\n",
        "\n",
        "。",
        "！",
        "？",
        "；",
        "，",
        " ",
        "",
    ]
)
```

## 2\.5 CharacterTextSplitter

思想：

```Plain Text
给我一个 separator
↓
我就按这个东西切
```

例如：

```Plain Text
separator="\n\n"
```

就是：

```Plain Text
只主要认段落
```

而RecursiveCharacterTextSplitter的思想是：

```Plain Text
先按段落切

太大？
 ↓
按换行

还太大？
 ↓
按空格

还太大？
 ↓
按字符
```

> 普通 RAG 默认优先 RecursiveCharacterTextSplitter。
> 
> 

## 2\.6 TokenTextSplitter

基本代码：

```Plain Text
from langchain_text_splitters import TokenTextSplitter

splitter = TokenTextSplitter(
    chunk_size=100,
    chunk_overlap=20
)
```

它是直接按照 Token 切。但是这里有个你必须知道的坑：

> 中文、日文字符可能对应多个 Token，直接使用 `TokenTextSplitter` 有机会在字符内部切断 Token，从而产生非法 Unicode 文本。
> 
> 

## 2\.7 MarkdownHeaderTextSplitter

基本代码：

```Python
from langchain_text_splitters import MarkdownHeaderTextSplitter

headers_to_split_on = [
    ("#", "Header 1"),
    ("##", "Header 2"),
    ("###", "Header 3"),
]

splitter = MarkdownHeaderTextSplitter(
    headers_to_split_on=headers_to_split_on
)

documents = splitter.split_text(markdown_text)
```

官方就是通过指定 Markdown Header，将属于相同标题层级的内容组织到一起，并把标题保存成 metadata

例如结果可能是：

```Plain Text
Document(
    page_content="Embedding 用于文本向量化。",
    metadata={
        "Header 1": "LangChain",
        "Header 2": "RAG",
        "Header 3": "Embedding"
    }
)
```

看到这里你应该发现一个很重要的点：

> **结构化 Chunk 不只是“切得更漂亮”，它还能给 Chunk 增加语义 Metadata。**
> 
> 



## 2\.8 SemanticChunker 

基本代码：

```Python

```

`RecursiveCharacterTextSplitter`本质上还是根据**字符、分隔符和 Chunk 长度**决定在哪里切。比如我们把`chunk_size`设置成500，然后尽可能的“按照段落、换行、句子、字符”进行切割

但 `SemanticChunker` 的思想完全不同：

Semantic = 语义，即看文本意思进行切分

先看一个非常直观的例子：

假设原文：

```Plain Text
LangChain 是一个大模型应用开发框架。
LangGraph 可以用来开发复杂 Agent。
Agent 可以调用各种外部工具。

今天天气很好。
北京今天最高温度是 30 度。
明天可能会下雨。

Milvus 是一个向量数据库。
Milvus 可以存储 Embedding 向量。
它经常应用在 RAG 系统中。
```

如果使用`RecursiveCharacterTextSplitter`且把`chunk_size`设置为100：

可能按照长度得到：

```Plain Text
Chunk1
LangChain 是一个大模型应用开发框架。
LangGraph 可以用来开发复杂 Agent。
Agent 可以调用各种外部工具。
今天天气很好。
```

混在一起了。

因为 Recursive 根本不知道：

> “Agent”和“天气”不是一个主题。
> 
> 

SemanticChunker 就不一样了。它是按照语义进行切分的，最终类似：

```Plain Text
Chunk 1
LangChain 是一个大模型应用开发框架。
LangGraph 可以用来开发复杂 Agent。
Agent 可以调用各种外部工具。

-----------------------------

Chunk 2
今天天气很好。
北京今天最高温度是 30 度。
明天可能会下雨。

-----------------------------

Chunk 3
Milvus 是一个向量数据库。
Milvus 可以存储 Embedding 向量。
它经常应用在 RAG 系统中。
```

你可以发现：

> **每一个 Chunk 更像是一个完整的话题。**
> 
> 

这就是 Semantic Chunking 最大的价值。这就是它最值得学习的地方。

Semantic Chunking 核心依赖：就是使用了Embedding能力！

所以流程不是：

```Plain Text
Text
 ↓
直接切
```

而是：

```Plain Text
Text
 ↓
句子拆分
 ↓
句子组合
 ↓
Embedding
 ↓
计算相邻区域语义距离
 ↓
寻找语义突变点
 ↓
Chunk
```

LangChain 当前实现的高层思路就是先按句子拆分，再把相邻句子组合起来做 Embedding，然后根据 embedding space 中的距离决定断点。

[SemanticChunker的理解](https://mcnl276tmfne.feishu.cn/wiki/T1vXwwICliw4BCktwvmchSnYnnc)

# 3、Embedding

> Embedding：把文本转换成一组能够表示“语义”的数字。

## 3\.1 为什么需要 Embedding

例如：

```Plain Text
文本：
"苹果手机很好用"

        ↓ Embedding Model

向量：
[0.128, -0.423, 0.719, 0.034, ...]
```

这个向量可能有：

```Plain Text
384维
768维
1024维
1536维
3072维
...
```

但最重要的并不是这些数字本身。

而是：

```Plain Text
意思越接近的文本
        ↓
生成的向量距离越近x
```

比如：

```Plain Text
A：Python 是一种编程语言
B：Python 是一种开发语言
C：今天天气很好
```

经过 Embedding：

```Plain Text
向量空间

     A ●
        ● B



                         ● C
```

A 和 B 语义接近，所以向量也接近。

C 和它们没有什么关系，所以距离比较远。

LangChain 官方对 Embedding 的定义基本就是：把句子、段落等原始文本转换成固定长度的数值向量，通过这些向量让机器能够基于**语义**而不是完全相同的关键词进行比较和搜索。

---

## 3\.2 Embedding 模型和大语言模型的区别

很多初学者会把 Embedding 模型和大语言模型混在一起。它们都属于大模型应用体系的一部分，但职责不同。

Chat Model / LLM 主要负责理解上下文、组织语言、生成回答。比如用户问“这段代码为什么报错”，LLM 可以根据上下文解释原因。

Embedding 模型主要负责把文本转换成向量。它通常不直接回答用户问题，而是帮助系统判断“哪些文档和用户问题最相关”。

可以这样理解：

```Plain Text
Embedding 模型：负责找资料
LLM / Chat Model：负责读资料并生成答案
Vector Store：负责保存和检索向量
Retriever：负责把检索动作封装成可调用组件
```

在 RAG 系统里，这个分工非常关键。Embedding 找不到正确资料，后面的 LLM 再强，也容易生成错误答案。

## 3\.3 稠密向量与稀疏向量

### 3\.3\.1\.Dense Embedding 到底是什么？

> Dense Embedding，就是把一段文本转换成一个固定长度、绝大多数位置都有数值的稠密向量。
> 
> 

比如：

```Plain Text
"苹果手机很好用"
```

经过 Embedding 模型：

```Plain Text
Embedding Model
                   ↓

[0.12, -0.36, 0.81, 0.24, -0.17, ...]
```

假设这是一个 1024 维向量：

```Plain Text
[
    0.12,
    -0.36,
    0.81,
    ...
]  # 一共 1024 个数字
```

为什么叫 **Dense，稠密**？

因为里面通常绝大部分位置都有数字：

```Plain Text
[0.12, -0.36, 0.81, 0.24, -0.17, 0.05, ...]
 ↑       ↑      ↑      ↑       ↑
都有值
```

而后面的 Sparse Vector 往往会是：

```Plain Text
{
    12: 0.8,
    985: 1.2,
    1000: 0.6
}
```

绝大多数位置都是 0。

所以：

```Plain Text
Dense = 稠密

Sparse = 稀疏
```

### 3\.3\.2 Dense Embedding 最重要的能力：理解语义

Dense 最大的价值不是：

> 记住一个词出现没出现。
> 
> 

而是：

> **学习文本背后的语义。**
> 
> 

比如知识库中有：

```Plain Text
Document：

电脑突然没有反应，可以长按电源键重新启动设备。
```

用户问：

```Plain Text
Query：

电脑死机怎么办？
```

你会发现：

```Plain Text
Query：
死机

Document：
没有反应
```

两个文本甚至没有出现完全相同的关键词。

传统关键词检索可能认为：

```Plain Text
"死机" != "没有反应"
```

所以匹配不高。

但 Dense Embedding 有可能学到：

```Plain Text
死机
≈
系统无响应
≈
电脑没有反应
≈
设备卡死
```

于是：

```Plain Text
Query Vector
       ↓

Document Vector

两者距离很近
```

相似度可能是0\.89：

因此可以被**召回**。

这就是：

**Semantic Search**

语义搜索。

### 3\.3\.3 Dense 最大的问题

但是 Dense 有一个明显弱点：

> **它可能“理解意思”，却不够重视某些必须精确匹配的词。**
> 
> 

例如用户问：

```Plain Text
SKU：XZ-A153-8821 的库存是多少？
```

知识库：

```Plain Text
文档1：
XZ-A153-8821 当前库存 238 件。

文档2：
XZ-A153-8827 当前库存 912 件。
```

Dense 有可能认为：

```Plain Text
XZ-A153-8821
XZ-A153-8827
```

看起来非常像。

于是：

```Plain Text
文档1 similarity = 0.86

文档2 similarity = 0.84
```

这就危险了。因为，检索出来的数据是不对的。这是两个完全不同的 SKU。

但 Dense 更擅长：“整体意思像不像”，而不是：“字符串是不是完全一致”

### 3\.3\.4 Sparse Embedding 是什么？

Sparse：

> **Sparse Vector，稀疏向量，本质上更加关注词、Token、关键词及其权重。**
> 
> 

假设一句话：

```Plain Text
苹果手机价格是多少？
```

如果我们的词表有：

```Plain Text
0 苹果
1 香蕉
2 手机
3 电脑
4 价格
5 天气
...
```

那么可以表示为：

```Plain Text
苹果     → 0.8
手机     → 1.1
价格     → 0.9
```

其他词：

```Plain Text
香蕉     → 0
电脑     → 0
天气     → 0
...
```

于是理论上的向量可能：

```Plain Text
[
 0.8,
 0,
 1.1,
 0,
 0.9,
 0,
 0,
 0,
 ...
]
```

如果词表有：100万个词，真正有值的可能只有：3～20个位置，所以：大量位置 = 0

这就是：

**Sparse Vector**

稀疏向量。

### 3\.3\.5 BM25 是什么？

BM25 可以先理解成：

> **一种非常成熟的关键词相关性评分算法。**

它解决的问题：

```Plain Text
Query：

苹果 手机 价格
```

哪个文档和这些关键词最相关？

例如：

```Plain Text
D1：
苹果手机今天降价了，最新价格为5999元。

D2：
苹果是非常有营养的水果。

D3：
小米手机是一款智能手机。
```

BM25 会发现：

```Plain Text
D1：
苹果 ✅
手机 ✅
价格 ✅

D2：
苹果 ✅
手机 ❌
价格 ❌

D3：
苹果 ❌
手机 ✅
价格 ❌
```

所以：D1 分数最高

#### 3\.3\.5\.1 BM25 不只是“数出现次数”

很多人把 BM25 理解成：

```Plain Text
关键词出现越多 → 分数越高
```

这是不准确的。

BM25 核心考虑几个事情。

#### 3\.3\.5\.2 第一：TF（Term Frequency）

一个词在当前 Document 里出现多少次？

比如：

```Plain Text
Document A：

Python Python Python Python
```

那么："Python" 显然是这个文档的重要内容。

但是 BM25 不会无限奖励。

例如：

```Plain Text
出现：

1次 → 有价值
2次 → 更有价值
5次 → 有一些提升
100次 → 不会比5次高几十倍
```

否则垃圾文档：Python Python Python Python Python\.\.\.就能作弊被优先搜索到。

#### 3\.3\.5\.3 第二个：IDF（Inverse Document Frequency）

这是 BM25 最核心的思想之一。

IDF：

> **一个词越稀有，它越有区分度。**

例如知识库有 100 万篇文档。词："的"，可能：99万篇文档都有，所以："的"没什么价值。

但是："XZ\-A153\-8821" 可能整个知识库只出现2次，那么这个词：非常有区分度，所以：IDF 很高

BM25 会特别重视它。

这正是为什么 BM25 特别适合：

```Plain Text
SKU
产品编号
订单号
专业术语
人名
公司名
错误码
API 名称
函数名
```

#### 3\.3\.5\.4 第三个：文档长度归一化

假设：

```Plain Text
Document A：
100 个字，出现 Python 3 次

Document B：
10000 个字，出现 Python 3 次
```

你觉得哪个更可能主要讨论 Python？显然：A

因为文档出现100字出现3次和B文档出现10000个字出现3次意义不同

所以 BM25 还会考虑：“文档的长度”

避免超长文档天然因为包含更多词而获得更高分。

### 3\.3\.6 Hybrid Search 是什么？

Hybrid Search：

> **同时执行 Dense Search 和 Sparse/BM25 Search，然后把两边结果融合。**

架构：

```Plain Text
User Query
                         │
             X20260828001 为什么没了？
                         │
             ┌───────────┴───────────┐
             │                       │
             ↓                       ↓
      Dense Embedding               BM25
             │                       │
             ↓                       ↓
      Semantic Search          Keyword Search
             │                       │
       理解语义                  精确关键词
             │                       │
             └───────────┬───────────┘
                         ↓
                      Fusion
                         ↓
                       Top K
```

---

Hybrid 为什么有效？

根本原因就是：

> Dense 和 Sparse 的错误模式不同。
> 
> 

Dense 擅长：

```Plain Text
同义表达
近义词
自然语言
上下文语义
跨语言
问题改写
```

Sparse 擅长：

```Plain Text
SKU
订单号
产品名称
专业术语
错误码
函数名
缩写
数字
专有名词
```

所以它们可以：互补。这两个字是 Hybrid 最重要的理解。

还有一点特别重要：

**Hybrid Search 不是简单把分数直接相加**

这是工程上非常重要的一点。

假设：

Dense：

```Plain Text
Document A = 0.91
Document B = 0.75
```

BM25：

```Plain Text
Document A = 3.7
Document B = 16.2
```

你不能直接：

```Plain Text
0.91 + 3.7

0.75 + 16.2
```

因为：

```Plain Text
Dense Score
```

和：

```Plain Text
BM25 Score
```

不是同一个量纲。

类似于：

```Plain Text
一个是摄氏度
一个是人民币
```

直接相加没有意义。

所以需要：

**Fusion**

结果融合算法。

[Hybrid Fusion](https://mcnl276tmfne.feishu.cn/wiki/XwK9wKH8MilIz3kTNqicIYB2npb)

## 3\.4 langchain中的稠密向量使用 

LangChain 对不同模型厂商提供了统一的接口。以 OpenAI Embedding 为例，当前常用包是 `langchain-openai`，Embedding 类是 `OpenAIEmbeddings`。

安装依赖：

```Bash
pip install -U langchain langchain-openai
```

最简单示例：

```Python
from langchain_openai import OpenAIEmbeddings

from env_utils import OPENAI_API_KEY, OPENAI_BASE_URL

openai_embedding = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,  # 维度
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)
res1 = openai_embedding.embed_query('今天的天气非常不错！')
print(res1)
print(len(res1))
```

这段代码会把“一个文本”转换成一个向量。输出结果大致是一个 Python 列表，里面包含很多浮点数。

不要纠结每个数字本身的含义。重点是理解：这一串数字整体代表了文本的语义特征。



### 3\.4\.1 embed\_query 和 embed\_documents 的区别

LangChain 中常见的两个方法是：

```Python
embed_query(text)
embed_documents(text**s**)
```

`embed_query` 通常用于处理用户的问题，也就是查询文本。它接收一个字符串，返回一个向量。

```Python
query_vector = embeddings.embed_query("如何申请退款？")
```

`embed_documents` 通常用于处理知识库文档。它接收一个字符串列表，返回多个向量。

```Python
docs = [
    "课程购买后 7 天内可以申请退款。",
    "发票申请需要联系人工客服。",
    "直播课回放可以在学习中心查看。"
]

doc_vectors = embeddings.embed_documents(docs)

print(len(doc_vectors))      # 3
print(len(doc_vectors[0]))   # 第一个文本对应的向量维度
```

可以简单记忆为：

用户问题：embed\_query

知识文档：embed\_documents

### 3\.4\.2 余弦相似度公式

$\text{cosine\_similarity}(A, B)
=
\frac{A \cdot B}{\|A\|_2 \|B\|_2}
=
\frac{
\sum_{i=1}^{n} A_i B_i
}{
\sqrt{\sum_{i=1}^{n} A_i^2}
\cdot
\sqrt{\sum_{i=1}^{n} B_i^2}
}$

展开式：

$\text{cosine\_similarity}(A, B)
=\frac{
A_1B_1 + A_2B_2 + A_3B_3 + \cdots + A_nB_n
}{
\sqrt{A_1^2 + A_2^2 + A_3^2 + \cdots + A_n^2}
\cdot
\sqrt{B_1^2 + B_2^2 + B_3^2 + \cdots + B_n^2}}$

代码实现：

```Python
import math

def cosine_similarity(vec1, vec2):
    """
    计算两个向量之间的余弦相似度
    相似度范围一般在 -1 到 1 之间：
    1  表示方向完全相同
    0  表示基本不相关
    -1 表示方向完全相反
    """

    # 1. 判断两个向量长度是否一致
    if len(vec1) != len(vec2):
        raise ValueError("两个向量的维度必须相同")

    # 2. 计算点积：a1*b1 + a2*b2 + ...
    dot_product = sum(a * b for a, b in zip(vec1, vec2))

    # 3. 计算 vec1 的模长
    norm_vec1 = math.sqrt(sum(a * a for a in vec1))

    # 4. 计算 vec2 的模长
    norm_vec2 = math.sqrt(sum(b * b for b in vec2))

    # 5. 避免除以 0
    if norm_vec1 == 0 or norm_vec2 == 0:
        raise ValueError("零向量不能计算余弦相似度")

    # 6. 余弦相似度 = 点积 / 两个向量模长的乘积
    return dot_product / (norm_vec1 * norm_vec2)


# 示例：三个简单向量
query = [1, 2, 3]

doc1 = [1, 2, 3]      # 和 query 完全一样
doc2 = [2, 4, 6]      # 和 query 方向一样，只是放大了
doc3 = [3, 2, 1]      # 和 query 有一定相似，但不完全一样
doc4 = [-1, -2, -3]   # 和 query 完全相反
print("query 和 doc1 的相似度：", cosine_similarity(query, doc1))
print("query 和 doc2 的相似度：", cosine_similarity(query, doc2))
print("query 和 doc3 的相似度：", cosine_similarity(query, doc3))
print("query 和 doc4 的相似度：", cosine_similarity(query, doc4))
```

### 3\.4\.3 文本的向量相似度评分

余弦相似度可以看到“语义相近的文本，分数更高”。

```Python
import math
from langchain_openai import OpenAIEmbeddings
from env_utils import OPENAI_API_KEY, OPENAI_BASE_URL

# 自定义余弦相似度公式
def cosine_similarity(vec1, vec2):
    dot_product = sum(a * b for a, b in zip(vec1, vec2))
    norm_vec1 = math.sqrt(sum(a * a for a in vec1))
    norm_vec2 = math.sqrt(sum(b * b for b in vec2))
    return dot_product / (norm_vec1 * norm_vec2)

embeddings = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,  # 维度
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)

query = "我买的课程不想学了，可以退款吗？"

sentences = [
    "课程购买后 7 天内未开通学习记录，可以申请退款。",
    "发票申请需要联系人工客服处理。",
    "直播课回放可以在学习中心查看。",
    "学习账号密码可以在个人中心修改。"
]

query_vector = embeddings.embed_query(query)
doc_vectors = embeddings.embed_documents(sentences)

for i in range(len(doc_vectors)):
    score = cosine_similarity(query_vector, doc_vectors[i])
    print(f"相似度：{score:.4f} | 文本：{sentences[i]}")
```

预期现象是：和退款相关的第一条文本相似度最高。

余弦相似度：它不是看两个句子有没有相同字，而是比较两个向量的方向是否接近。方向越接近，语义越可能相似。

### 3\.4\.4 LangChain向量存储

在真实项目中，我们不会每次都手动计算所有文档的相似度，而是把向量存进向量数据库。LangChain 中可以先使用 `InMemoryVectorStore` 做演示，它不需要额外部署数据库，适合课堂入门。

```Python
from langchain_openai import OpenAIEmbeddings
from langchain_core.vectorstores import InMemoryVectorStore

from env_utils import OPENAI_API_KEY, OPENAI_BASE_URL

embeddings = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,  # 维度
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)

texts = [
    "课程购买后 7 天内未开通学习记录，可以申请退款。",
    "发票申请需要联系人工客服处理。",
    "直播课回放可以在学习中心查看。",
    "学习账号密码可以在个人中心修改。"
]

vectorstore = InMemoryVectorStore.from_texts(
    texts=texts,
    embedding=embeddings
)

retriever = vectorstore.as_retriever(search_kwargs={"k": 2})

results = retriever.invoke("我买了课后不想学了，能退吗？")

for doc in results:
    print(doc.page_content)
```

这段代码完成了一个最小语义检索流程：

```Plain Text
文本列表 -> 生成向量 -> 存入向量存储 -> 用户提问 -> 返回最相关文本
```

这还不是完整 RAG，只是 RAG 中的“检索部分”。完整 RAG 还需要把检索结果放进 Prompt，再交给 LLM 生成回答，这一章节先不讨论。

## 3\.5 BM25SparseEmbedding

这里我们就不专门测试SparseEmbedding

因为：`BM25SparseEmbedding` 需要应用端自己管理：

```Plain Text
Corpus
词频
IDF
```

这在实际系统里比较麻烦；Milvus 服务端的 Built\-in Function 会帮你处理这些事情。

所以我们不需要再写：

```Python
bm25_function = Function(
    name="text_bm25_emb",
    input_field_names=["text"],
    output_field_names=["sparse"],
    function_type=FunctionType.BM25
)
```

# 4、Vector store

## 4\.1 Vector store解决什么问题？

假设有一个 PDF：

```Plain Text
公司员工手册.pdf
```

经过：

```Plain Text
Document Loader / Unstructured
        ↓
List[Document]
        ↓
TextSplitter
        ↓
很多小 Document
```

例如：

```Plain Text
[
    Document(page_content="员工每年享有5天带薪年假"),
    Document(page_content="员工请假需要提前提交申请"),
    Document(page_content="公司每月10日发放工资"),
]
```

然后我们前面学过 **Embedding**：

```Plain Text
"员工每年享有5天带薪年假"

            ↓ Embedding

[0.12, -0.43, 0.88, ..., 0.21]
```

问题来了：

> 这些向量生成以后放哪里？
> 
> 

以及：

> 用户问“公司一年有多少天年假？”的时候，我怎么从几十万、几百万个向量里面把最相关的内容找出来？
> 
> 

这就是 **Vector Store（向量存储）** 解决的问题。

官方对 Vector Store 的定义其实非常简单：

> Vector Store 用来存储 embedding 数据，并执行 similarity search（相似度搜索）。
> 
> 

## 4\.2 为什么几十万向量不能直接一个个比？

假设数据库只有：100个 Vector

查询时和100个分别计算相似度，没什么问题。

但是如果：10,000,000 个 Vector

你每查询一次都和 10,000,000 个 Vector

成本就非常高。

所以 Vector Database 有另外一个特别重要的东西：

**Index**

即：

> 向量索引。
> 
> 

**Index 可以怎么理解？**

假设有 100 万个人。

你要找：

> “谁长得最像老王？”
> 
> 

最笨的方法：

```Plain Text
老王
 ↓
和第1个人比较
 ↓
第2个人
 ↓
第3个人
 ↓
...
 ↓
第100万人
```

这就是类似：

```Plain Text
FLAT
```

暴力搜索。

---

建立索引以后，可以粗略理解为：

```Plain Text
所有人
               │
        ┌──────┼──────┐
        ↓      ↓      ↓
       A类    B类     C类
               │
          ┌────┼────┐
          ↓    ↓    ↓
         B1   B2   B3
```

Query 进来以后先找到：

```Plain Text
最可能的区域
```

再到这个区域找。

所以不用比较全部向量。

这类搜索通常属于：

```Plain Text
ANN
Approximate Nearest Neighbor

近似最近邻搜索
```

核心思想：

> 我牺牲一点点“绝对精确”，换取巨大的查询速度提升。
> 
> 

## 4\.3 Metadata Filtering

这是实际 RAG 项目里非常重要的功能。

假设你的知识库有：

```Plain Text
100万 Documents
```

其中：

```Plain Text
HR部门       10万
研发部门      30万
财务部门      20万
销售部门      40万
```

用户是 HR：

```Plain Text
用户：
公司的年假政策是什么？
```

没有 metadata filter：

```Plain Text
100万 Document
        ↓
Vector Search
```

加入：

```Plain Text
metadata={
    "department": "HR"
}
```

以后，可以先限定：

```Plain Text
department == HR
```

然后：

```Plain Text
10万 Documents
      ↓
Vector Search
```

LangChain 官方给的抽象示例就是：

```Plain Text
vector_store.similarity_search(
    "query",
    k=3,
    filter={
        "source": "tweets"
    }
)
```

**这里有一个非常重要的坑：filter 并不完全一样**

虽然 LangChain 尽量提供统一：

```Plain Text
VectorStore
```

但每个数据库的过滤语法还是可能不同。

例如官方 Milvus 示例：

```Plain Text
results = vector_store.similarity_search(
    "LangChain provides abstractions to make working with LLMs easy",
    k=2,
    expr='source == "tweet"',
)
```

注意它这里用的是： “expr=” 而不是：“filter=”

所以以后你一定要有这个意识：

```Plain Text
LangChain VectorStore

统一的是：
add_documents
delete
similarity_search
as_retriever
...

但：

index 参数
filter 语法
Hybrid Search
score
collection配置
连接参数

仍然和具体数据库有关。
```

这是非常重要的工程经验。



## 4\.4 常见的向量数据库：

FAISS 更像一个高性能向量检索库，适合本地实验和算法验证。

Chroma 更适合 LangChain 框架学习、小项目、本地知识库 Demo。

Milvus 更偏生产级，适合数据量较大、需要服务化部署、需要扩展能力的项目。



我们准备一份公共数据：

```Python
documents = [
    Document(
        page_content="LangChain 是一个用于构建大模型应用的开发框架。",
        metadata={"source": "langchain", "type": "framework"}
    ),
    Document(
        page_content="FAISS 是一个适合本地高性能向量检索的库。",
        metadata={"source": "faiss", "type": "vector_db"}
    ),
    Document(
        page_content="Chroma 是一个适合快速原型开发的开源向量数据库。",
        metadata={"source": "chroma", "type": "vector_db"}
    ),
    Document(
        page_content="Milvus 是一个面向大规模向量检索场景的向量数据库。",
        metadata={"source": "milvus", "type": "vector_db"}
    ),
    Document(
        page_content="RAG 的核心流程是先检索相关资料，再交给大模型生成答案。",
        metadata={"source": "rag", "type": "architecture"}
    ),
]
```

### FAISS

FAISS 更像一个“本地向量检索库”，适合单机、本地测试、课程演示、小规模 RAG 原型。它本身不是完整的服务型数据库，默认没有独立服务、账号权限、分布式能力这些东西。

安装：

```Plain Text
pip install -U langchain-community faiss-cpu
```

示例代码：

```Python
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings

from env_utils import OPENAI_API_KEY, OPENAI_BASE_URL

# 1. 准备 Embedding 模型
embeddings = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,  # 维度
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)
# 2. 准备文档
documents = [
    Document(page_content="LangChain 是一个用于构建大模型应用的开发框架。",
             metadata={"source": "langchain"}),
    Document(page_content="FAISS 是一个适合本地高性能向量检索的库。",
             metadata={"source": "faiss"}),
    Document(page_content="Chroma 是一个适合快速原型开发的开源向量数据库。",
             metadata={"source": "chroma"}),
    Document(page_content="Milvus 是一个面向大规模向量检索场景的向量数据库。",
             metadata={"source": "milvus"}),
    Document(page_content="RAG 的核心流程是先检索相关资料，再交给大模型生成答案。",
             metadata={"source": "rag"}),
]

# 3. 创建 FAISS 向量库
vector_store = FAISS.from_documents(
    documents=documents,
    embedding=embeddings
)

# 4. 执行相似度检索
query = "哪个向量数据库适合本地快速检索？"

results = vector_store.similarity_search(query, k=2)

print("检索结果：")
for doc in results:
    print("内容：", doc.page_content)
    print("元数据：", doc.metadata)
    print("-" * 30)

# 5. 带分数的检索
results_with_score = vector_store.similarity_search_with_score(query, k=2)

print("带分数的检索结果：")
for doc, score in results_with_score:
    print("分数：", score)
    print("内容：", doc.page_content)
    print("-" * 30)

# 6. 保存到本地
vector_store.save_local("./faiss_db")

# 7. 重新加载
loaded_vector_store = FAISS.load_local(
    "faiss_db",
    embeddings,
    allow_dangerous_deserialization=True
)

new_results = loaded_vector_store.similarity_search("RAG 是什么？", k=2)

print("重新加载后的检索结果：")
for doc in new_results:
    print(doc.page_content)

# from langchain_community.vectorstores import FAISS
# from langchain_community.docstore.in_memory import InMemoryDocstore
# import faiss
#
# embedding_dim = 1536
#
# index = faiss.IndexFlatL2(embedding_dim)
#
# vector_store = FAISS(
#     embedding_function=embeddings,
#     index=index,
#     docstore=InMemoryDocstore(),
#     index_to_docstore_id={}
# )
#
# documents = []
#
# vector_store.add_documents(documents) # 往空库里添加数据

# FAISS.from_documents()  = 自动建库 + 自动向量化 + 自动存文档
# FAISS()                 = 手动建空库，需要你自己准备底层结构
```

这里的 `allow_dangerous_deserialization=True` 是因为 FAISS 本地加载时会涉及反序列化。只加载你自己生成的索引文件，不要随便加载别人给你的未知索引文件。

### Chroma

Chroma 更适合做本地原型、教学项目、轻量知识库。它比 FAISS 更像“数据库”，可以设置 collection，也可以指定 `persist_directory` 持久化到本地目录。LangChain 官方文档也说明，Chroma 可以用内存模式，也可以通过 `persist_directory` 保存数据。

安装：

```Plain Text
pip install -U langchain-chroma
```

示例代码：

```Python
from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings

from env_utils import OPENAI_API_KEY, OPENAI_BASE_URL

# 1. 准备 Embedding 模型
embeddings = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,  # 维度
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)

# 2. 准备文档
documents = [
    Document(page_content="LangChain 是一个用于构建大模型应用的开发框架。",
             metadata={"source": "langchain"}),
    Document(page_content="FAISS 是一个适合本地高性能向量检索的库。",
             metadata={"source": "faiss"}),
    Document(page_content="Chroma 是一个适合快速原型开发的开源向量数据库。",
             metadata={"source": "chroma"}),
    Document(page_content="Milvus 是一个面向大规模向量检索场景的向量数据库。",
             metadata={"source": "milvus"}),
    Document(page_content="RAG 的核心流程是先检索相关资料，再交给大模型生成答案。",
             metadata={"source": "rag"}),
]

# 3. 创建 Chroma 向量库
# persist_directory 表示把数据保存到本地目录
vector_store = Chroma.from_documents(
    documents=documents,
    embedding=embeddings,
    collection_name="demo_collection",
    persist_directory="./chroma_db"
)


# 4. 执行相似度检索
query = "哪个数据库适合快速做原型？"

results = vector_store.similarity_search(query, k=2)

print("检索结果：")
for doc in results:
    print("内容：", doc.page_content)
    print("元数据：", doc.metadata)
    print("-" * 30)

# 5. 带分数的检索
results_with_score = vector_store.similarity_search_with_score(query, k=2)

print("带分数的检索结果：")
for doc, score in results_with_score:
    print("分数：", score)
    print("内容：", doc.page_content)
    print("-" * 30)

# 6. 重新连接已经存在的 Chroma 数据库
loaded_vector_store = Chroma(
    collection_name="demo_collection",
    embedding_function=embeddings,
    persist_directory="./chroma_db"
)

new_results = loaded_vector_store.similarity_search("RAG 的流程是什么？", k=2)

print("重新加载后的检索结果：")
for doc in new_results:
    print(doc.page_content)
```

Chroma 这里主要演示“向量数据库持久化”的概念。运行后会在当前目录生成：

```Plain Text
./chroma_db
```

下次重新运行时，仍然可以读取之前的 collection。

### Milvus

Milvus 更偏生产级，适合大规模向量检索。可以使用 Docker 或 Kubernetes 部署 Milvus Server

下载docker\-compose\.xml文件

```Bash
wget https://github.com/milvus-io/milvus/releases/download/v2.6.15/milvus-standalone-docker-compose.yml -O docker-compose.yml
```

然后通过docker compose启动容器：

```Python
docker compose up -d
```

接下来可以写代码测试：

首先安装python包，这里说明一下，最新的pymilvus支持的不是很好，2\.5\.14是一个比较兼容的版本：

```Bash
pip install -U "pymilvus==2.5.14" "langchain-milvus>=0.1.7"
```

示例代码：

```Python
from langchain_milvus import Milvus
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings

from env_utils import OPENAI_API_KEY,OPENAI_BASE_URL

# 1. 准备 Embedding 模型
embeddings = OpenAIEmbeddings(
    model="text-embedding-3-large",
    dimensions=2560,
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL,
)

# 2. 准备文档
documents = [
    Document(page_content="LangChain 是一个用于构建大模型应用的开发框架。",metadata={"source": "langchain"}),
    Document(page_content="FAISS 是一个适合本地高性能向量检索的库。",metadata={"source": "faiss"}),
    Document(page_content="Chroma 是一个适合快速原型开发的开源向量数据库。",metadata={"source": "chroma"}),
    Document(page_content="Milvus 是一个面向大规模向量检索场景的向量数据库。",metadata={"source": "milvus"}),
    Document(page_content="RAG 的核心流程是先检索相关资料，再交给大模型生成答案。",metadata={"source": "rag"}),
]

# 3. 使用 Milvus Docker部署方式
vector_store = Milvus.from_documents(
    documents=documents,
    embedding=embeddings,
    collection_name="demo_collection",
    connection_args = {"uri": "http://192.168.8.128:19530"},
    drop_old=True
)

# 4. 执行相似度检索
query = "哪个向量数据库适合大规模检索？"

results = vector_store.similarity_search(query, k=2)

print("检索结果：")
for doc in results:
    print("内容：", doc.page_content)
    print("元数据：", doc.metadata)
    print("-" * 30)

# 5. 带分数的检索
results_with_score = vector_store.similarity_search_with_score(query, k=2)

print("带分数的检索结果：")
for doc, score in results_with_score:
    print("分数：", score)
    print("内容：", doc.page_content)
    print("-" * 30)

# 6. 重新连接已有 Milvus 数据库
loaded_vector_store = Milvus(
    embedding_function=embeddings,
    collection_name="demo_collection",
    connection_args = {"uri": "http://192.168.8.128:19530"},
)

new_results = loaded_vector_store.similarity_search("什么是向量数据库？", k=2)

print("重新加载后的检索结果：")
for doc in new_results:
    print(doc.page_content)
```

Attu是milvus数据库的可视化工具：https://zilliz\.com\.cn/attu

## 4\.5 以milvus为核心的复杂检索

### 4\.5\.1 检索方式总览

检索方式总览：

|**检索方式**|**输入**|**主要能力**|**更适合的问题**|**典型短板**|
|---|---|---|---|---|
|ANN 搜索|查询稠密向量|语义相似度匹配|同义表达、自然语言问答|可能漏掉编号、专有名词等精确词|
|过滤搜索|向量 \+ 标量条件<br>|在指定业务范围内做语义搜索|部门、年份、权限、产品线约束|过滤过严可能没有结果|
|全文搜索|原始查询文本<br>|BM25 关键词匹配<br>|产品编号、人名、术语、错误码|对同义改写和深层语义理解较弱|
|混合搜索|文本 \+ 稠密向量|同时利用语义与关键词|企业知识库的默认主链路|需要融合策略和权重调优|
|重排|多路候选或候选文档|优化最终 Top\-K 顺序|高精度问答、候选较多时<br>|增加延迟和计算成本|

企业知识库的默认流程设计为：

### 4\.5\.2 统一示例：企业制度知识库

假设知识库中的每个实体是一段已切分的制度文本，字段设计如下。

|**字段**|**类型**|**用途**|
|---|---|---|
|id|INT64|主键，自动生成|
|text|VARCHAR|原始文本；开启 analyzer，供 BM25 使用|
|source|VARCHAR|文件名或来源|
|department|VARCHAR|部门过滤|
|publish\_year|INT64|年份过滤|
|dense|FLOAT\_VECTOR|语义检索的稠密向量|
|sparse|SPARSE\_FLOAT\_VECTOR|BM25 生成的稀疏向量|

一个 Collection 同时承担三类信息：

- 标量元数据：控制检索范围和权限。

- 原文：返回给大模型作为上下文，也用于全文分析。

- 向量字段：分别支撑语义召回和关键词召回。

### 4\.5\.3 创建 Collection

下面示例按 PyMilvus 当前常用接口组织。`DIM` 必须与实际 Embedding 模型输出维度一致。

```Python
from pymilvus import (
    MilvusClient,
    DataType,
    Function,
    FunctionType,
    AnnSearchRequest,
    WeightedRanker,
    RRFRanker,
)

URI = "http://localhost:19530"
COLLECTION = "enterprise_kb"
DIM = 1024  # 示例值：必须替换为实际嵌入模型的维度

client = MilvusClient(uri=URI)

# 1. 定义 Schema
schema = client.create_schema(enable_dynamic_field=False)

schema.add_field(
    field_name="id",
    datatype=DataType.INT64,
    is_primary=True,
    auto_id=True,
)
schema.add_field(
    field_name="text",
    datatype=DataType.VARCHAR,
    max_length=8192,
    enable_analyzer=True,
)
schema.add_field(
    field_name="source",
    datatype=DataType.VARCHAR,
    max_length=512,
)
schema.add_field(
    field_name="department",
    datatype=DataType.VARCHAR,
    max_length=128,
)
schema.add_field(
    field_name="publish_year",
    datatype=DataType.INT64,
)
schema.add_field(
    field_name="dense",
    datatype=DataType.FLOAT_VECTOR,
    dim=DIM,
)
schema.add_field(
    field_name="sparse",
    datatype=DataType.SPARSE_FLOAT_VECTOR,
)

# 2. 声明内置 BM25 函数：text -> sparse
bm25_function = Function(
    name="text_bm25_embedding",
    input_field_names=["text"],
    output_field_names=["sparse"],
    function_type=FunctionType.BM25,
)
schema.add_function(bm25_function)

# 3. 为稠密向量和稀疏向量分别创建索引
index_params = client.prepare_index_params()

index_params.add_index(
    field_name="dense",
    index_name="dense_index",
    index_type="AUTOINDEX",
    metric_type="COSINE",
)
index_params.add_index(
    field_name="sparse",
    index_name="sparse_index",
    index_type="SPARSE_INVERTED_INDEX",
    metric_type="BM25",
    params={"inverted_index_algo": "DAAT_MAXSCORE"},
)

# 4. 创建 Collection
client.create_collection(
    collection_name=COLLECTION,
    schema=schema,
    index_params=index_params,
)
```

关键点：

- `text` 必须开启 analyzer，Milvus 才能对原始文本分词和分析。

- BM25 Function 会在插入 `text` 时自动生成 `sparse`，业务代码不必手工构造该字段。

- `dense` 仍需要外部 Embedding 模型生成。

- Collection、索引和搜索时的度量类型要相互匹配。

### 4\.5\.4 插入数据

```Python
documents = [
    {
        "text": "员工提交合规报销单后，财务部通常在五个工作日内完成付款。",
        "source": "员工报销制度.pdf",
        "department": "财务",
        "publish_year": 2025,
    },
    {
        "text": "差旅费报销需要上传行程单、发票以及审批记录。",
        "source": "差旅管理办法.pdf",
        "department": "财务",
        "publish_year": 2024,
    },
    {
        "text": "新员工应在入职后三日内完成信息安全培训。",
        "source": "入职手册.pdf",
        "department": "人力资源",
        "publish_year": 2025,
    },
]

# 伪函数：替换为项目中的 Embedding 服务，并确保输出维度为 DIM
dense_vectors = embed_documents([doc["page_context"] for doc in documents])

rows = []
for doc, vector in zip(documents, dense_vectors):
    rows.append({**doc, "dense": vector})

# 不传 sparse；Milvus 的 BM25 Function 会根据 text 自动生成
result = client.insert(collection_name=COLLECTION, data=rows)
print(result)
```

生产环境还应保存 `document_id`、`chunk_id`、版本、租户、权限标签和更新时间等字段，以便追踪来源、去重和权限过滤。

### 4\.5\.5 ANN 搜索：按语义找相近内容

近似近邻（ANN=Approximate Nearest Neighbor）搜索以记录向量嵌入排序顺序的索引文件为基础，根据接收到的搜索请求中携带的查询向量查找向量嵌入子集，将查询向量与子群中的向量进行比较，并返回最相似的结果。

```Python
query = "报销的钱一般几天到账？"
query_vector = embed_query(query)

ann_results = client.search(
    collection_name=COLLECTION,
    data=[query_vector],
    anns_field="dense",
    search_params={
        "metric_type": "COSINE",
        "params": {},
    },
    limit=5,
    output_fields=["text", "source", "department", "publish_year"],
)
```

结果通常是“每个查询对应一个命中列表”。每个命中项包含主键、距离或相似度，以及 `output_fields` 中指定的业务字段。

ANN 擅长：

- “报销款什么时候能收到”匹配“在五个工作日内完成付款”。

- 查询和原文用词不同，但表达相同含义。

- 从海量文本中快速召回语义相近的候选段落。

ANN 不一定擅长：

- 精确的错误码、合同编号、产品型号和人名。

- 必须逐字出现的法律条款。

- 只允许检索某个部门或时间范围的场景。

**索引参数说明**

`nprobe` 只适用于 IVF 类索引，用来控制查询时探测多少个聚类桶。值越大通常召回率越高、延迟也越高；如果使用 `AUTOINDEX`、HNSW 等索引，应按实际索引调整对应参数，不要机械添加 `nprobe`。

### 4\.5\.6 过滤搜索：先满足业务约束，再比较语义

ANN 搜索能找到与指定向量嵌入最相似的向量嵌入。但是，搜索结果不一定总是正确的。您可以在搜索请求中包含过滤条件，这样 Milvus 就会在进行 ANN 搜索前进行元数据过滤，将搜索范围从整个 Collections 缩小到只搜索符合指定过滤条件的实体。

如果 Collections 同时包含向量嵌入及其元数据，您可以在 ANN 搜索之前过滤元数据，以提高搜索结果的相关性。Milvus 收到携带过滤条件的搜索请求后，会将搜索范围限制在符合指定过滤条件的实体内。

过滤搜索本质上是“标量表达式 \+ ANN”。例如，只检索财务部门 2025 年及以后的制度：

```Python
filtered_results = client.search(
    collection_name=COLLECTION,
    data=[query_vector],
    anns_field="dense",
    filter='department == "财务" and publish_year >= 2025',
    search_params={
        "metric_type": "COSINE",
        "params": {},
    },
    limit=5,
    output_fields=["text", "source", "department", "publish_year"],
)
```

常用过滤表达式示例：

```Python
# 数值比较
filter = "publish_year >= 2024"

# 字符串相等
filter = 'department == "财务"'

# 集合包含
filter = 'department in ["财务", "人力资源"]'

# 模糊匹配
filter = 'source like "差旅%"'

# 逻辑组合
filter = '(department == "财务" or department == "法务") and publish_year >= 2025'
```

过滤条件最好来自结构化业务规则，而不是直接把用户原话拼接进表达式。生产环境应使用白名单字段、类型校验和安全的表达式构造器，避免非法条件和越权检索。

当过滤条件非常复杂或选择性很强时，可以评估 Milvus 的迭代过滤能力；是否收益明显，需要用真实数据测试延迟和召回率。

### 4\.5\.7 全文搜索：使用 BM25 精确匹配关键词

全文搜索是一种在文本数据集中检索包含特定术语或短语的文档，然后根据相关性对结果进行排序的功能。该功能克服了语义搜索可能会忽略精确术语的局限性，确保您获得最准确且与上下文最相关的结果。此外，它还通过接受原始文本输入来简化向量搜索，自动将您的文本数据转换为稀疏嵌入，而无需手动生成向量嵌入。

该功能使用 BM25 算法进行相关性评分，在检索增强生成 \(RAG\) 场景中尤为重要，它能优先处理与特定搜索词密切匹配的文档。

全文搜索在 Milvus Standalone 和 Milvus Distributed 中可用，但在 Milvus Lite 中不可用

全文搜索接收原始文本。Milvus 使用 analyzer 处理查询文本，内置 BM25 Function 将其映射为稀疏表示，再按 BM25 相关性排序。

```Python
bm25_results = client.search(
    collection_name=COLLECTION,
    data=["员工报销 五个工作日"],
    anns_field="sparse",
    limit=5,
    output_fields=["text", "source", "department", "publish_year"],
)
```

全文搜索的核心价值是弥补稠密向量检索的精确匹配短板。例如：

- 查询错误码 `E1027`。

- 查询合同编号、产品型号或政策名称。

- 用户问题里包含必须出现的专业术语。

- 文本很长，但关键区别只由少量词决定。

注意：全文搜索不是 SQL 的字符串包含查询。它包含文本分析、词项统计和 BM25 排序，更适合按相关性检索文本。

### 4\.5\.8 混合搜索：同时召回语义结果和关键词结果

混合搜索分别在 `dense` 与 `sparse` 字段执行搜索，再将两组候选结果融合为一组最终排名。

```Python
query = "财务报销多久能到账？"
query_vector = embed_query(query)

dense_request = AnnSearchRequest(
    data=[query_vector],
    anns_field="dense",
    param={"metric_type": "COSINE", "params": {}},
    limit=20,  # 候选集应大于最终返回数量
    expr='department == "财务"',
)

sparse_request = AnnSearchRequest(
    data=[query],          # BM25 路径直接传原始文本
    anns_field="sparse",
    param={"metric_type": "BM25", "params": {}},
    limit=20,
    expr='department == "财务"',
)

hybrid_results = client.hybrid_search(
    collection_name=COLLECTION,
    reqs=[dense_request, sparse_request],
    ranker=RRFRanker(),
    limit=5,
    output_fields=["text", "source", "department", "publish_year"],
)
```

这里有两个不同的 K：

- 候选 K：每一路召回多少文档，例如各取 20 条。

- 最终 K：融合后返回多少文档，例如取 5 条给大模型。

如果每一路只召回最终所需的 5 条，真正相关但单路排名稍低的文档可能没有机会进入融合阶段。因此通常先扩大候选集，再融合或精排。

### 4\.5\.9 重排：WeightedRanker、RRFRanker 与模型精排

#### 4\.5\.9\.1 WeightedRanker：按业务经验分配权重

```Python
weighted_results = client.hybrid_search(
    collection_name=COLLECTION,
    reqs=[dense_request, sparse_request],
    ranker=WeightedRanker(0.7, 0.3),  # dense 0.7，sparse 0.3
    limit=5,
    output_fields=["text", "source"],
)
```

适合以下情况：

- 已通过评测确认语义召回更重要，可提高 dense 权重。

- 编号、术语匹配非常关键，可提高 sparse 权重。

- 业务场景稳定，权重可以通过验证集反复调优。

权重不是“越大越好”，应使用标注查询集，比较 Recall@K、MRR、nDCG 和最终答案质量后确定。

#### 4\.5\.9\.2 RRFRanker：按排名融合，不依赖原始分数尺度

RRF（Reciprocal Rank Fusion）根据文档在各路结果中的排名计算融合分数：

$\operatorname{RRF}(d)=\sum_{i=1}^{N}\frac{1}{k+\operatorname{rank}_i(d)}$

```Python
rrf_results = client.hybrid_search(
    collection_name=COLLECTION,
    reqs=[dense_request, sparse_request],
    ranker=RRFRanker(k=60),
    limit=5,
    output_fields=["text", "source"],
)
```

RRF 适合：

- 不确定语义检索和关键词检索谁更重要。

- 两路得分的量纲或分布不同，不想直接比较原始分数。

- 希望优先提升被多路检索共同认可的文档。

`k` 是平滑参数。较小的 `k` 会放大靠前名次之间的差异；较大的 `k` 会减弱名次差异。它不会天然偏爱 dense 或 sparse，最终效果取决于各路排名。

|参数|高排名敏感性|结果多样性|使用场景|
|---|---|---|---|
|k=60|更强\(激进\)|较低|需优先保证Top结果精准\(如问答系统\)|
|k=100|较弱\(保守\)|较高|需平衡多样性与相关性\(如推荐系统\)|

**示例说明**

假设两路检索结果如下：

- **稠密向量检索** ：文档A排名第1，文档B排名第5。

- **稀疏向量检索** ：文档A排名第3，文档B排名第1。

**`k=60`****的得分计算** ：

- 文档A：**1/**\(**60**\+**1**\)**\+**1/**\(**60**\+**3**\)**≈**0\.032**

- 文档B：**1/**\(**60**\+**5**\)**\+**1/**\(**60**\+**1**\)**≈**0\.034** → **文档B胜出**

**`k=100`****的得分计算** ：

- 文档A：**1/**\(**100**\+**1**\)**\+**1/**\(**100**\+**3**\)**≈**0\.020**

- 文档B：**1/**\(**100**\+**5**\)**\+**1/**\(**100**\+**1**\)**≈**0\.019** → **文档A胜出**

可见，`k=60`更倾向稀疏向量检索的高排名项（文档B），而 `k=100`平衡了双方权重。

#### 4\.5\.9\.3 Milvus 融合重排与 Cross\-Encoder 精排的区别

|方式|输入|依据|成本|主要作用|
|---|---|---|---|---|
|Weighted/RRF 融合|多路检索排名或得分|多路结果的一致性和权重|低|合并 dense、sparse 等候选集|
|Cross\-Encoder 精排|查询与每篇候选文档|模型直接判断问句与文档相关性|较高|提升最终少量候选的排序精度|

完整的两阶段方案可以是：

1. Milvus dense \+ BM25 各召回 20～100 条。

2. 使用 RRF 或 WeightedRanker 合并并截取前 20 条。

3. 用 Cross\-Encoder 对“问题—文档”逐对评分。

4. 选择前 3～8 条作为大模型上下文。

不要把“多路融合”和“模型精排”混为一谈。前者解决不同召回器如何合并，后者让模型进一步理解查询与文档的细粒度相关性。

### 4\.5\.10 一个可复用的混合检索函数

```Python
def retrieve_from_milvus(
    query: str,
    department: str | None = None,
    candidate_k: int = 20,
    final_k: int = 5,
    use_rrf: bool = True,
):
    query_vector = embed_query(query)
    expr = f'department == "{department}"' if department else ""

    dense_req = AnnSearchRequest(
        data=[query_vector],
        anns_field="dense",
        param={"metric_type": "COSINE", "params": {}},
        limit=candidate_k,
        expr=expr,
    )
    sparse_req = AnnSearchRequest(
        data=[query],
        anns_field="sparse",
        param={"metric_type": "BM25", "params": {}},
        limit=candidate_k,
        expr=expr,
    )

    ranker = RRFRanker(k=60) if use_rrf else WeightedRanker(0.7, 0.3)

    return client.hybrid_search(
        collection_name=COLLECTION,
        reqs=[dense_req, sparse_req],
        ranker=ranker,
        limit=final_k,
        output_fields=["text", "source", "department", "publish_year"],
    )
```

示例为了突出检索逻辑，直接构造了 `expr`。生产代码应使用严格的白名单和转义机制构造过滤表达式。

### 4\.5\.11 检索策略如何选择

|**用户问题特征**|**推荐策略**|
|---|---|
|自然语言改写、同义表达多|ANN|
|有部门、年份、权限等硬约束|过滤 \+ ANN/混合搜索|
|含精确编号、人名、错误码、专有术语|BM25 全文搜索|
|通用企业问答，问题类型复杂|dense \+ BM25 混合搜索|
|召回结果很多、答案准确率要求高|混合搜索 \+ Cross\-Encoder 精排|
|两路重要性明确|WeightedRanker|
|两路重要性不明确或分数不可比|RRFRanker|

### 4\.5\.12 常见问题与排查清单

1. **维度不一致**：Collection 的 `dim` 必须等于 Embedding 输出维度。

2. **模型不一致**：文档和查询必须使用同一套兼容的 Embedding 模型。

3. **字段用错**：ANN 的 `anns_field` 指向 `dense`，BM25 指向 `sparse`。

4. **输入形式用错**：dense 路径传向量，内置 BM25 路径传原始文本。

5. **度量不一致**：建索引与检索时的 metric 应匹配。

6. **候选集太小**：融合或精排前的 candidate K 应大于 final K。

7. **过滤过严**：先检查符合过滤条件的实体数量，再判断是不是向量召回问题。

8. **只看相似度**：离线标注集应验证“相关性”，不能凭单个分数判断质量。

9. **重复分块**：相邻 Chunk 可能高度重复，应按文档和位置去重或合并。

10. **版本差异**：Milvus、PyMilvus 和部署形态支持的功能可能不同，应以所安装版本的官方文档为准。

# 5、从“检索后就回答”到“先判断再行动”

一个 RAG 系统即使已经接入向量数据库，也可能回答得不准确。

例如，用户问：“这个产品的离线功能有哪些限制？”检索系统找到了三段资料：一段介绍离线编辑，一段介绍界面主题，还有一段是旧版本的功能说明。如果把它们一起交给大模型，模型可能混淆版本，也可能根据不完整的信息补出一个看似合理的答案。

问题不只在于“能不能搜到资料”，还在于：**搜到的资料能不能用？这些资料是否足以回答问题？当前处理方式不合适时，系统能否换一种做法？**

Corrective RAG 和 Adaptive RAG 就是在这些位置增加判断与控制。

## 5\.1 普通 RAG 的流程，为什么还需要改进？

### 5\.1\.1 普通 RAG 做了什么

RAG，即检索增强生成，将外部资料引入大模型的回答过程。以已经完成知识库构建的系统为例，一次问答通常分为三个步骤：

1. 根据用户问题，从知识库中召回相关片段。

2. 将问题与这些片段组织成提示词。

3. 让模型根据上下文生成答案。

这个流程容易实现，也便于控制调用成本。但它默认接受了一个前提：**检索返回的内容值得作为回答依据。**

现实中，这个前提不一定成立。

### **5\.1\.2 检索结果与答案之间，还有三道关**

首先是相关性。向量检索返回“比较相似”的内容，不等于返回“能够回答这个问题”的内容。问题中的一个关键词，就可能把主题接近但实际无用的资料带进来。

其次是依据性。即使资料正确，模型也可能在组织答案时加入资料没有提到的细节。

最后是完整性。答案可能每句话都有出处，却只回答了问题的一部分。

|**判断维度**|**实际检查什么**|**失败时通常应该做什么**|
|---|---|---|
|文档相关性|这段资料对回答当前问题有帮助吗？|过滤资料，调整查询或更换来源|
|答案依据性|答案的事实性主张得到资料支持了吗？|根据现有证据重新生成|
|答案有效性|答案回应了用户的要求和约束吗？|补充证据，重新检索或明确无法回答|

后面两种 RAG 方法，可以看成是在基础流程中加入不同的决策点。

## 5\.2 Corrective RAG——检索不可靠时，先纠正证据

### 5\.2\.1 Corrective RAG 的核心思想

Corrective RAG，通常简称 CRAG，关注的是：**当检索结果质量不佳时，如何调整提供给生成模型的证据。**

与普通 RAG 相比，它在检索与生成之间增加了一个评估环节。系统先判断检索结果的可用程度，再决定直接使用、补充其他资料，还是换一个来源重新获取证据。

可以把它理解成写技术文章时的资料核对：搜索引擎返回了十篇文章，不应该直接把十篇内容混在一起写，而应先判断哪些有帮助、哪些需要排除、还有哪些信息没有找到。

[Corrective Retrieval Augmented Generation](https://arxiv.org/abs/2401.15884)

### 5\.2\.2 三种检索结果，对应三种处理方式

为了便于理解，可以将检索结果分成三种情况。

**第一种：资料整体可用。** 检索结果与问题相关，能够为生成提供证据。系统保留这些内容，继续生成答案。

**第二种：只有部分资料可用。** 一些片段确实有帮助，另一些只是主题相近。系统丢弃无关片段，同时保留有用的部分，再通过网络搜索等方式补充资料。

**第三种：资料不可用，或者根本没有召回。** 此时继续依赖当前知识库结果没有意义，应考虑改写查询或使用外部来源。

|**评估结果**|**原有资料如何处理**|**后续动作**|
|---|---|---|
|可用|保留相关资料|进入生成|
|部分可用|保留有用部分，排除噪声|补充检索后再生成|
|不可用或零召回|不把无关内容作为证据|寻找替代来源|

这里的“整体可用”是一种策略判断。简单示例可以逐篇打 `yes/no`，再汇总结果；更复杂的系统可以使用置信度、覆盖程度或整体证据充分性判断。两者不应混为同一种算法。

### 5\.2\.3 流程图：纠正发生在生成之前

这张图有两个值得注意的地方。

第一，外部搜索得到的内容也必须检查。把来源从向量库换成网页，不会自动让证据变得可靠。

第二，部分资料有用时，应该保留这些资料。补查的目的是弥补缺口，而不是无条件覆盖已有证据。

### 5\.2\.4 用一个具体过程理解“纠正”

假设用户问：“某款笔记软件能否离线编辑？离线时能不能同步？”

本地召回了三段内容：

- A：介绍离线编辑功能。

- B：介绍软件的主题设置。

- C：介绍账户管理。

A 能回答问题的一部分，B 和 C 对当前问题帮助不大。纠正过程会保留 A，过滤 B、C，再围绕“离线编辑与同步限制”寻找补充证据。

如果补查后获得了有效的同步说明，模型就可以分别回答“能否编辑”和“能否同步”。如果仍然找不到同步限制的依据，就应说明这一部分缺少资料，而不是通过常识补全产品行为。

这里的纠正对象是**证据集合**：从“检索返回了什么就用什么”，变成“检查以后再决定使用什么”。

### 5\.2\.5 CRAG 能改善什么，又不能保证什么？

CRAG 对检索噪声、知识库覆盖不足等问题提供了处理路径，但它不能保证最终答案一定正确。

文档评估器可能误判，网页可能过时，相关资料也可能没有覆盖全部子问题。如果还希望检查生成内容，就需要在生成后增加依据性与有效性判断。

因此，不宜把 CRAG 简单定义为“模型生成答案后，自己检查并不断重写”。这种说法描述了更广义的自我纠正循环，却忽略了 CRAG 在检索侧的主要设计。



## 5\.3 Adaptive RAG——根据问题和反馈，选择处理路径

### 5\.3\.1 为什么固定检索流程不适合所有问题？

考虑两个问题：

“知识库中记录的产品导出格式有哪些？”

“这款产品今天发布了什么新功能？”

第一个问题适合查业务知识库。第二个问题涉及最新变化，如果知识库还没有更新，即使向量检索非常准确，也只能找到旧资料。

这说明 RAG 不仅要判断“资料好不好”，还要判断“这个问题适合采用什么策略”。

**Adaptive RAG 的核心是让处理路径随问题特征与中间结果变化。** 自适应可以体现在来源选择、检索次数、是否拆解问题，或者是否继续生成等方面。

### 5\.3\.2 Adaptive RAG，具体指什么？

> “检索增强型大语言模型（LLMs）通过将外部知识库中的非参数化知识融入LLM中，已成为提升多项任务（如问答QA）响应准确性的有前景的方法。然而，尽管已有多种方法处理不同复杂度的查询，但它们要么在处理简单查询时带来不必要的计算开销，要么无法充分应对复杂的多步骤查询；而用户的请求并非都仅属于简单或复杂中的某一类。为此，我们提出了一种新颖的自适应问答框架，能够根据查询的复杂程度，从最简单的到最复杂的策略中动态选择最适合（检索增强型）LLM的处理方式。此外，该选择过程通过一个分类器实现，该分类器是一个较小的语言模型，利用自动收集的标签进行训练，以预测输入查询的复杂程度，这些标签来源于模型的实际预测结果以及数据集中固有的归纳偏差。该方法提供了一种平衡策略，能够根据查询复杂度的不同，无缝地在迭代式、单步检索增强型大语言模型以及无检索方法之间进行切换。我们在涵盖多种查询复杂度的开放域问答数据集上对模型进行了验证，结果表明，与包括自适应检索方法在内的相关基线相比，我们的方法显著提升了问答系统的整体效率和准确性。Code is available at: [this https URL](https://github.com/starsuzi/Adaptive-RAG)\.”
> 
> 

Adaptive\-RAG 论文研究根据问题复杂度选择不检索、单步检索或多步检索，可以把 Adaptive RAG 拆成三个部分：先选来源，再检查证据，最后评估答案并决定是否调整路径。

### 5\.3\.3 第一步：根据问题选择来源

路由器读取用户问题，判断它更适合进入哪条路径。

对于知识库已经覆盖的稳定信息，优先本地检索；对于需要最新信息或超出知识库范围的问题，选择网络搜索。

路由可以由规则实现，也可以交给输出固定枚举值的模型。无论采用哪一种方法，都必须让路由器知道知识库实际包含什么。知识库内容改变后，路由说明也应同步更新。

### 5\.3\.4 第二步：检查证据，再生成答案

来源选对了，不代表结果就一定可用，因此仍需要文档相关性检查。

如果有可用资料，就组织上下文并生成；如果资料不足，就改写查询或寻找其他来源。这里可以直接结合上一章的检索纠正机制。

这也是为什么 Corrective RAG 和 Adaptive RAG 可以同时出现在一个系统里：一个关注如何纠正证据，另一个关注如何选择和调整处理策略。

### 5\.3\.5 第三步：区分“没有依据”和“没有答到点上”

生成之后，先判断答案是否得到资料支持。

如果资料只提到某软件支持离线编辑，答案却增加了“支持完全离线同步”，这就是没有依据。此时可以先保留证据，让模型根据明确反馈重新生成。

如果答案准确介绍了离线编辑，却没有回答同步限制，它可能有依据，但没有完整解决问题。此时单纯换一种表达方式通常不够，应考虑寻找缺失的证据。

|**评估结论**|**更可能缺少什么**|**调整方向**|
|---|---|---|
|答案没有依据|生成约束没有被遵守，或证据与主张不匹配|删除无依据内容，带反馈重新生成|
|答案有依据但无效|证据覆盖不全，或问题理解不完整|改写查询，补充证据后作答|
|有依据且有效|当前自动评估认为已满足要求|返回答案|

模型评分仍会出错。这里的“通过”表示通过了系统内部检查，不等于经过独立事实核验。

### 5\.3\.6 流程图：反馈决定下一步

图中的循环有明确的退出路径。缺少退出条件的“自适应”，很容易变成重复调用模型。

### 5\.3\.7 两个容易忽略的实现细节

**原问题与检索语句应分开保存。**

原问题是用户真正希望解决的任务；检索语句是为了找到证据而优化的表达。改写可以让查询更适合搜索，但不能悄悄缩小最终回答的目标。

例如，“离线编辑和同步分别有哪些限制”可能被改写为“离线同步限制”。后者适合补查缺口，但最终仍应回答原问题中的两个部分。

**重试必须有预算。**

如果知识库没有答案，网络也没有可靠证据，多生成几遍不会凭空产生新知识。应限制处理轮数，并在预算耗尽后明确退出。模型请求超时、API 重试次数和图中的业务重试次数也属于不同层次，不应混用。

## 5\.4 不同RAG的比较

|**维度**|**普通 RAG**|**Corrective RAG**|**Adaptive RAG**|
|---|---|---|---|
|主要关注点|根据检索资料生成|检索质量不佳时纠正证据|根据问题与反馈调整路径|
|初始来源|通常固定|通常先查知识库|先判断本地或网络|
|检索后评估|基础流程中没有|核心环节|通常保留|
|外部搜索|取决于预设流程|用于补充或替换证据|可作为初始路径或后续补查|
|答案自评|基础流程中没有|可以扩展，本文 CRAG 简例未包含|本文检查依据性与有效性|
|代价|流程较短|增加评分与补查调用|增加路由、评分和可能的多轮执行|

[corrective\_rag\_demo\.zip](/rag/files/corrective_rag_demo.zip)

[adaptive\_rag\_demo\.zip](/rag/files/adaptive_rag_demo.zip)

# 总结：RAG\&Embedding

在 RAG、搜索、推荐、知识库问答里，使用 **Embedding 模型**的核心原因是：让计算机能够比较“语义相似度”，而不是只比较字面文字是否一样。

比如用户问：

> “怎么退货？”
> 
> 

知识库里可能写的是：

> “商品支持七天无理由退换。”
> 
> 

如果只靠关键词匹配，“退货”和“退换”不完全一样，可能搜不到。但 Embedding 模型可以把这两句话转换成向量，让系统知道它们语义接近。

Embedding 模型的作用可以简单理解为：

> 把文本、图片、代码等内容转换成一串数字向量，用数字表示它们的含义。
> 
> 

例如：

```Plain Text
"怎么退货？"        -> [0.12, -0.33, 0.87, ...]
"支持七天无理由退换" -> [0.10, -0.30, 0.82, ...]
"今天天气怎么样"    -> [-0.66, 0.41, 0.05, ...]
```

前两句话的向量距离更近，说明语义更接近；第三句话距离更远，说明不相关。

所以在 RAG 中，Embedding 模型主要负责“找资料”，不是负责“生成答案”。

LLM 是用来理解问题、组织语言、生成回答的；Embedding 模型是用来把用户问题和知识库内容都变成向量，然后在 Milvus、Faiss、Chroma 这类向量数据库里查找最相似的内容。

流程大概是：

```mermaid
flowchart TD
    A[原始文档] --> B[文档加载 Loader]
    B --> C[文本切分 TextSplitter]
    C --> D[Embedding 模型]
    D --> E[向量数据库 VectorStore]

    U[用户问题] --> Q[问题 Embedding]
    Q --> R[Retriever 检索]
    E --> R
    R --> K[相关文档 Top-K]
    K --> P[Prompt 组装]
    U --> P
    P --> L[LLM 生成答案]
    L --> O[最终回答]
```

为什么不直接让大模型回答？因为大模型本身不一定知道你的私有知识，比如公司商品、售后规则、课程资料、内部文档。而且直接把所有知识都塞进提示词里也不现实，太贵、太慢、上下文也放不下。

Embedding 模型解决的是这个问题：

> 用户问一句话时，系统应该从大量资料里先找出最相关的几段，再交给大模型回答。
> 
> 

举个客服项目里的例子：

用户问：

> “我买的课程不想学了，可以退款吗？”
> 
> 

知识库可能有多条内容：

```Plain Text
1. 课程购买后7天内未开通学习记录，可申请退款。
2. 课程试看内容不支持单独退款。
3. 发票申请需要联系人工客服。
4. 直播课回放可在学习中心查看。
```

Embedding 检索会更容易找到第 1、2 条，而不是第 3、4 条。然后 LLM 根据检索到的规则回答用户。

总结一下：

Embedding 模型主要有三个价值。

第一，让系统可以做语义搜索，不只是关键词搜索。

第二，让私有知识库可以被检索，解决大模型不知道内部资料的问题。

第三，降低成本和上下文压力，不需要把全部资料都传给大模型，只传最相关的几段。

所以在大模型应用里，Embedding 模型不是用来聊天的，而是用来“建立语义索引”和“找相关资料”的。RAG 里没有 Embedding 模型，很多时候就只剩下普通关键词搜索，效果会明显变差。

