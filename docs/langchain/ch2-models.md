> 来源：https://cloud.fynote.com/share/d/GyAJGYW66  
> 抓取时间：2026-11-11  
> 说明：枫叶云笔记原文导出；已删除全部代码与运行结果截图，仅保留文字笔记。

# 2. **Models 模型**

## 2.1. **模型初始化**

LangChain 支持所有主流模型提供商，包括 OpenAI、Anthropic、Google、Azure、AWS Bedrock 等，每个提供商都提供多种具有不同功能的模型(Chat、Embedding、图像、多模态等)，有关 LangChain 支持模型的完整列表，请参阅：<https://docs.langchain.com/oss/python/integrations/providers/all_providers>

LangChain中使用模型可以单独使用或者在Agent中使用，无论哪种使用方式，都要进行模型初始化，本小节重点讲解LangChain中单独使用模型的初始化方式，关于在Agent中使用大模型可以学习后续章节。

在 LangChain 中初始化模型，主要可以通过直接使用特定的Model Class和使用统一的init\_chat\_model函数这两种方式来实现，下面分别介绍。

### **2.1.1. Model Class方式初始化模型**

Model Class方式初始化模型最为直接，需要根据要使用的模型提供商，导入对应的具体类（如 ChatOpenAI, ChatAnthropic）并进行实例化。

下面以聊天模型为例介绍常见的聊天模式初始化：ChatOpenAI、ChatAnthropic、ChatDeepSeek、ChatOllama、ChatHunyuan、ChatTongyi、ChatZhipuAI按照如下步骤初始化各个模型。

**1) 安装必要依赖**

**2) 在.env中配置各个模型所需的API\_KEY和模型BASE\_URL环境变量**

注意：以上OpenAI和Anthropic对应的apikey和base\_url 是通过中转key进行连接。

**3) 在env_**util.py****文件中获取配置的API\_KEY和BASE\_URL环境变量的值**

**4) 在my_**llm.py****中创建各个聊天大模型对象**

注意：使用不同的模型可能传入的参数名称不同，可以参考对应的源码。

**5) 创建init_**model.py****文件测试连接各个大模型**

使用Model Class方式初始化模型注意如下几点：

- **关于ChatOpenAI Model Class 进一步扩展使用**

如果一些模型供应商也同时兼容OpenAI ,那么也可以直接使用ChatOpenAI方式进行连接，这样对于一些目前LangChain不支持的模型供应商，但这些供应商支持标准的OpenAI 方式连接，就可以使用这种方式。例如：

- **关于各个聊天模型LangChain使用方式可以参考如下官网**

| **模型**供应商 | **LangChain使用相关链接** |
| --- | --- |
| **OpenAI** | https://docs.langchain.com/oss/python/integrations/chat/openai |
| **Anthropic** | <https://docs.langchain.com/oss/python/integrations/chat/anthropic> |
| **DeepSeek** | https://docs.langchain.com/oss/python/integrations/chat/deepseek |
| **Ollama** | https://docs.langchain.com/oss/python/integrations/chat/ollama |
| **腾讯混元** | https://docs.langchain.com/oss/python/integrations/chat/tencent\_hunyuan |
| **通义千问** | https://docs.langchain.com/oss/python/integrations/chat/tongyi |
| **智普AI** | <https://docs.langchain.com/oss/python/integrations/chat/zhipuai> |

- **关于各个聊天模型在线API\_Key及BaseURL查找**

OpenAI:

> api\_key地址：https://platform.openai.com/api-keys
>
> base\_url地址：固定值：https://api.openai.com/v1
>
> 模型地址：<https://platform.openai.com/docs/models>
>
> 模型价格：https://platform.openai.com/docs/pricing

Anthropic:

> api\_key地址：https://console.anthropic.com/settings/keys
>
> base\_url地址：https://console.anthropic.com/docs/zh-CN/get-started
>
> 模型地址：https://console.anthropic.com/docs/zh-CN/about-claude/models/overview
>
> 模型价格：https://console.anthropic.com/docs/zh-CN/about-claude/pricing

DeepSeek:

> api\_key地址：<https://platform.deepseek.com/api_keys>
>
> base\_url地址:https://api-docs.deepseek.com/zh-cn/
>
> 模型地址：<https://api-docs.deepseek.com/zh-cn/quick_start/pricing>
>
> 模型价格：<https://api-docs.deepseek.com/zh-cn/quick_start/pricing>

腾讯混元：

> api\_key地址：<https://console.cloud.tencent.com/cam/capi>
>
> base\_url地址：https://cloud.tencent.com/document/api/1729/105701
> 模型地址：<https://cloud.tencent.com/document/product/1729/104753>
>
> 模型价格：https://cloud.tencent.com/document/product/1729/97731

通义千问：

> api\_key地址：<https://bailian.console.aliyun.com/?tab=model#/api-key>
>
> base\_url地址：<https://bailian.console.aliyun.com/?tab=api#/api>
>
> 模型地址：<https://bailian.console.aliyun.com/?tab=model#/model-market/all>
>
> 模型价格：https://bailian.console.aliyun.com/?tab=doc#/doc/?type=model&url=2987148

智普AI:

> api\_key地址：<https://bigmodel.cn/usercenter/proj-mgmt/apikeys>
>
> base\_url地址：https://docs.bigmodel.cn/cn/api/introduction
>
> 模型地址：<https://docs.bigmodel.cn/cn/guide/start/model-overview>
>
> 模型价格：https://open.bigmodel.cn/pricing

| 模型供应商 | 相关链接 |
| --- | --- |
| **OpenAI** | api\_key地址：https://platform.openai.com/api-keys​<br /> base\_url地址：固定值：https://api.openai.com/v1​<br />模型地址：https://platform.openai.com/docs/models​<br />模型价格：https://platform.openai.com/docs/pricing |
| **Anthropic** | api\_key地址：https://console.anthropic.com/settings/keys​<br />base\_url地址：https://console.anthropic.com/docs/zh-CN/get-started​<br />模型地址：https://console.anthropic.com/docs/zh-CN/about-claude/models/overview​<br />模型价格：https://console.anthropic.com/docs/zh-CN/about-claude/pricing |
| **DeepSeek** | api\_key地址：https://platform.deepseek.com/api\_keys​<br />base\_url地址:https://api-docs.deepseek.com/zh-cn/​<br />模型地址：https://api-docs.deepseek.com/zh-cn/quick\_start/pricing​<br />模型价格：https://api-docs.deepseek.com/zh-cn/quick\_start/pricing |
| **腾讯混元** | api\_key地址：https://console.cloud.tencent.com/cam/capi​<br />base\_url地址：https://cloud.tencent.com/document/api/1729/105701​<br />模型地址：https://cloud.tencent.com/document/product/1729/104753​<br />模型价格：https://cloud.tencent.com/document/product/1729/97731 |
| **通义千问** | api\_key地址：https://bailian.console.aliyun.com/?tab=model#/api-key​<br />base\_url地址：https://bailian.console.aliyun.com/?tab=api#/api​<br />模型地址：https://bailian.console.aliyun.com/?tab=model#/model-market/all​<br />模型价格：https://bailian.console.aliyun.com/?tab=doc#/doc/?type=model&url=2987148 |
| **智普AI** | api\_key地址：https://bigmodel.cn/usercenter/proj-mgmt/apikeys​<br />base\_url地址：https://docs.bigmodel.cn/cn/api/introduction​<br />模型地址：https://docs.bigmodel.cn/cn/guide/start/model-overview​<br />模型价格：https://open.bigmodel.cn/pricing |

### **2.1.2. init\_chat\_model初始化模型**

init\_chat\_model 初始化模型是LangChain v1.0版本后推出的模型统一初始化方法，该方法像一个智能工厂，需要传入“model”（模型）、“model\_provider”（模型提供商）、“api\_key”、“base\_url”参数自动创建出对应的模型实例。初始化模型后，调用模型方式与ModelClass 方式完全一致。

model\_provider支持的常见参数:openai、anthropic、deepseek、ollama，同样，如果使用的模型供应商没有对应的provider，但是该模型供应商支持标准OpenAI访问，那么可以设置“model\_provider”为“openai”。

下面基于上文创建的.env、env_utils.py文件来演示init\_chat\_model方式初始化模型使用。

**1) 创建“init_**llm.py****”文件使用 init\_chat\_model方式初始化模型**

**2) 在init_**model.py****文件追加写入如下内容测试连接各个大模型**

### **2.1.3. 模型初始化参数解释**

在LangChain中，Model Class 和init\_chat\_model初始化模型共同的参数及解释：

| **参数**           | **类型** | **参数描述**                             |
| ---------------- | ------ | ------------------------------------ |
| **model**        | string | 指定要使用的模型标识符。                         |
| **api\_key**     | string | 用于身份验证的API密钥。建议通过环境变量设置，避免硬编码。       |
| **base\_url**    | string | 指定API端点。                             |
| **temperature**  | number | 控制输出的随机性，值越低，结果越确定、保守；值越高，结果越多样、有创意。 |
| **max\_tokens**  | number | 限制模型响应生成的最大令牌数，有效控制回复长度。             |
| **timeout**      | number | 设置等待模型响应的最大时间（秒），超时则取消请求。            |
| **max\_retries** | number | 定义请求失败（如网络问题、速率限制）时的最大重试次数，提高鲁棒性。    |

特别提示：

- Model Class初始化模型中每个聊天模型可能有额外的参数，可以参考对应的LangChain集成页面查看；model\_provider是init\_chat\_model方法中指定模型供应商的参数。
- Token并非简单的“字”或“词”，而是大模型通过分词器（Tokenizer）将输入文本拆分后的最小语义单元。不同的模型采用不同的分词算法（如BPE、WordPiece），因此同一段文本在不同模型中的Token数量可能不同。
  - 英文Token估算：1个Token约对应0.75个英文单词或4个字符；
  - 中文Token估算：1个汉字通常对应1~2个Token，但优化较好的模型（如通义千问、文心一言）约1:1的映射。

## 2.2. **模型调用**

在 LangChain 中，模型调用（Invocation）是指通过特定方法触发大语言模型生成输出的过程。根据不同的应用场景和需求，LangChain 提供了几种核心的调用方式，主要是 invoke(), stream()和 batch() 方法，以及它们的异步版本 ainvoke(), astream(), 和 abatch(),下面将系统地介绍这些方法。

| **核心方法** | **主要特点** | **适用场景** |
| --- | --- | --- |
| **invoke()** | 阻塞式，一次性返回完整结果 | 简单问答、批处理任务、无需实时反馈的场景。 |
| **ainvoke()** | 非阻塞，提高系统吞吐量 | 高并发Web应用、IO密集型任务。 |
| **stream()** | 流式输出，实时返回每个token | 聊天机器人、长文本生成、需要提升用户体验的交互应用。 |
| **asteam()** | 非阻塞，提高系统吞吐量 | 高并发Web应用、IO密集型任务。 |
| **batch()** | 批量处理多个输入 | 高并发场景，需要同时处理大量请求。 |
| **abatch()** | 非阻塞，提高系统吞吐量 | 高并发Web应用、IO密集型任务。 |

### **2.2.1. Invoke调用模型**

invoke()是最直接、最常用的模型调用方法。它的工作模式是阻塞式的，即程序会等待模型完全生成整个响应后，再一次性将结果返回给用户。

invoke方法非常灵活，支持三种形式的输入：单条消息、消息列表（字典格式）、消息列表（消息对象格式）。

**1) 单条消息**

该方式是最简单的方式，直接传入一个问题或指令，适用于不需要保留对话历史的简单生成任务。

**2) 消息列表（字典格式）**

该方式用于表达多轮对话历史，每条消息都需要通过 role字段指定其角色（如 system, user, assistant）。

**3) 消息列表（消息对象格式）**

这是LangChain**推荐**的方式，使用内置的消息类（如 SystemMessage, HumanMessage, AIMessage），类型更安全，功能也更丰富。

使用Invoke时注意如下几点：

- 关于Message types有 **System message、Human message、AI message 、ToolMessage**四种，解释如下：
  - System message：用于在对话开始时为模型设定角色、行为准则和上下文背景。它像是给AI助手的一份工作说明书，决定了其回答问题的风格、领域和专业范围。
  - HumanMessage：代表用户的输入，包含简单的文本问题，也可以是复杂的多模态内容（如图片、音频、文档等）。在多轮对话中，它表示用户的一次发言。
  - AIMessage ：代表模型的输出或回复，包括生成的文本、工具调用、元数据等。
  - ToolMessage：将工具执行的结果返回给模型，让模型基于这个结果继续生成回复。
- 在“消息列表（字典格式）”输入中，支持“system、user、assistant”写法，在某些支持高级功能（如工具调用）的场景下，还可能看到 "tool"等角色，虽然 "user"和 "human"有时可以互换，但遵循你选择的主要模型提供商（如OpenAI）的惯例使用 "user"是最稳妥的做法。
- ChatModel（聊天模型）的 invoke方法返回的是一个 AIMessage对象，你需要通过 .content属性来获取模型生成的文本内容。

### **2.2.2. 流式调用模型**

流式传输调用大模型允许大语言模型（LLM）在生成内容的过程中，逐块（Chunk）地实时输出结果，而不是等待整个响应完全生成后再一次性返回。流式调用大模型使用方式是通过调用 model.stream()方法会返回一个迭代器（Iterator），你可以通过循环来实时处理每一个新生成的内容块。

使用示例：

注意：stream()方法是流式调用，立即返回一个迭代器，逐个产生 AIMessageChunk对象。每个块都包含输出内容的一部分，并且这些块可以通过拼接，最终组合成一个完整的消息，其最终效果与使用 invoke()得到的结果一致。

### **2.2.3. 批量调用模型**

LangChain 中的批处理功能是一种通过并行处理多个独立请求来显著提升性能、降低成本的强大机制。批处理的核心思想是将多个独立的请求集合成一个批次，并行发送给模型处理。这与逐个顺序调用（invoke）相比，能大幅减少网络往返开销和等待时间，尤其适合处理问答、文本分类、情感分析等独立任务。

batch()特点是等待所有请求处理完毕，按原始输入顺序返回结果列表。当输入列表很大或单个模型调用耗时差异显著时，batch\_as\_completed()允许应用在收到第一个结果后立即开始后续处理，而不必等待最慢的那个请求，也就是说

batch\_as\_completed() 每个请求完成后立即 yield 结果，结果可能乱序，但包含索引信息。

此外，当需要处理大量输入时，为了避免对模型服务造成过大压力或触发速率限制，可以通过 RunnableConfig字典中的 max\_concurrency参数来控制最大并行数。

### **2.2.4. 异步调用模型**

在LangChain框架中，异步方法（ainvoke、astream、abatch）与它们的同步版本（invoke、stream、batch）相比，具备如下特点：

- 避免阻塞主线程：同步调用会阻塞程序执行，而异步方法让应用程序在等待API响应时保持响应性。
- 优化资源利用：异步操作可以更高效地利用系统资源，减少空闲等待时间

下面通过一个完整的示例展示如何在LangChain中使用异步方法调用模型。

## 2.3. **模型结构化输出**

调用模型时，我们可以设置结构化输出来约束大模型输出结果，使其符合预定义的数据结构（如 JSON、Pydantic 模型或字典），而不是任意的自然文本。确保模型生成的结果能够被程序精准解析，并无缝集成到下游系统（如数据库、API 或前端展示逻辑）中，从而显著提升应用的可靠性和自动化程度。

### **2.3.1. 定义输出结构的模式**

在 LangChain 中，可以使用如下三种方式定义期望的输出结构：Pydantic 模型、TypedDict、JSON Schema，调用大模型时，三种方式都可通过“with\_structured\_output”方法来返回结构化结果。

#### **2.3.1.1. Pydantic 模型（推荐）**

Pydantic 模型是使用 Python 的 Pydantic 库定义强类型数据模型,支持复杂嵌套结构。适合需要严格数据验证和复杂结构的场景，如生成 API 响应。

Pydanitc是一个基于 Python 类型注解的库，它通过在运行时强制执行类型提示，确保数据的正确性和一致性，定义这种类型时需要创建一个继承自BaseModel的类，使用类型提示（如 str, int）和 Field函数来声明每个字段的名称、类型、默认值和描述。使用方式参考：<https://docs.pydantic.dev/latest/concepts/models/#basic-model-usage。>

- **示例一（返回简单结构）**

注意：定义类型中字段的description 可以不写，但是强烈建议写上，这样可以帮助模型理解该字段应该存入什么样的数据。

- **示例二:（返回嵌套结构）**

#### **2.3.1.2. TypedDict**

TypedDict 是 Python 3.8+ 引入的一种类型提示工具，它允许为字典对象定义固定的键名和对应的值类型。TypeDict是使用 Python 的 TypedDict来定义带有类型提示的字典结构，无需额外依赖，适合需要快速定义字典结构且无需 Pydantic 重量级功能的场景。

- **示例一（返回简单结构）**

- **示例二（返回嵌套结构）**

#### **2.3.1.3. JSON Schema**

JSON Schema是提供一个标准的 JSON Schema 字典来定义结构。适合需要与多种编程语言交互或进行复杂数据约束定义的场景。

- **使用示例一（返回简单结构）**

注意以上代码中定义json\_schema的时候指定的title, description, type, properties, required是是遵循 JSON Schema 规范的标准关键字，是固定写法。几个关键字的解释如下：

> title：为整个 Schema 或特定属性提供一个人类可读的标题，不能是中文，用于提高可读性。

> description：提供更详细的文字描述，说明 Schema 或属性的用途等，和 title一样，旨在帮助理解。

> type：定义当前数据节点必须是什么数据类型。常见类型有 string, number, integer, boolean, object, array, null。object即是json对象。

> properties：用于定义JSON 对象（Object）中可以包含哪些属性（键），以及每个属性对应的值类型和说明。

> required：当 type为 "object"时使用，是一个数组，列出了对象中必须存在的属性名。

- **使用示例二（返回嵌套结构）**

### **2.3.2. 获取结构化结果方式**

以上定义输出结构的三种模式中，我们都是通过调用“with\_structured\_output”来获取结构化输出结果，除了这种方式外，还可以通过使用输出解释器来获取结构化输出结果。下面介绍这两种获取结构化结果的方式。

#### **2.3.2.1. 使用with\_structured\_output**

这种方式是最新、最简洁的API，直接让模型“理解”你需要的数据结构，并返回解析好的对象。但是一些国内大模型不支持这种方式，例如：deepseek-reasoner不支持该方式，那么就考虑其他两种方式。

#### **2.3.2.2. 使用输出解析器**

这种方法更传统，依赖于在提示词中明确指示模型输出特定格式的文本，然后使用解析器进行转换。其流程是：提示词指导 (引导生成指定类型）→ 模型生成文本 → 解析器转换。

## 2.4. **模型工具调用（了解）**

大模型工具调用（Tool Calling）可以扩展模型能力，使模型能够突破纯文本生成的限制，与外部系统和功能进行交互。在LangChain框架中，这一功能也被称为函数调用（Function Calling），两种术语可以互换使用。

### **2.4.1. 模型调用工具步骤**

如下是定义一个查询天气工具，工具名称为get\_weather，具体工具创建可以参考Agent章节部分工具创建方式。

所以如果真正要大模型根据工具调用结果进行回复，完整的调用流程包括如下四个步骤：

1. 模型绑定工具：通过model.bind\_tools([...])绑定一个或者多个工具。

2. 模型生成工具调用请求：用户输入问题，如果调用工具，模型返回工具调用信息（如工具名称和参数）。

3. 开发者手动执行工具：用户从响应中提取工具调用信息并手动调用对应的工具。

4. 将工具执行结果传递给模型生成最终结果：将之前用户提问内容和手动执行工具结果返回模型，模型最终生成回复。

特别注意：大模型调用工具是单次推理，直接响应，需要开发者手动执行工具并管理循环，适合简单、确定的任务。

### **2.4.2. 模型多工具调用**

大模型调用工具是单次推理，即每次运行调用一个工具，当调用多个工具时，需要用户自己管理多次调用循环。

案例：模型调用多个工具进行回复

以上示例中，有两个工具get\_stock\_price（获取公司股票价格）、search\_news（获取新闻），当用户提问“苹果公司今天的股价是多少？最近有什么新闻？”显然需要调用两个工具，那么第一次“model\_with\_tools.invoke(message)”调用执行会调用到“get\_stock\_price”工具（AIMessage对象中的tool\_calls有工具调用），第二次“model\_with\_tools.invoke(message)”会调用到“search\_news”工具（AIMessage对象中的tool\_calls有工具调用），当不再调用工具时，返回的AIMessage对象中的tool\_calls为空，所以我们使用一个While循环来自己管理工具多次调用循环，这样最终将所有消息交个大模型后，得到最终结果。

## 2.5. **模型其他使用**

### **2.5.1. Reasoning-模型推理**

大模型的“推理”能力，指的是其处理复杂问题时，模拟人类思维过程，进行逻辑链式思考和多步骤分析，而不仅仅是依赖模式匹配或简单检索来给出答案。

如果底层模型支持推理（一般是“深度思考模型”或“推理模型”，例如：deepseek-r1、openai o1/o3、qwen3-max等），我们可以在输出结果中显示推理过程。

我们也可以在流式/非流式调用大模型过程中获取推理输出内容，示例：

注意：content\_block是从消息中返回标准的、带类型的 ContentBlock 字典。关于LangChain中某些对象中的属性可以参考：<https://reference.langchain.org.cn/python/langchain/>

### **2.5.2. Rate limiting-速率限制**

大模型服务商（如OpenAI、Anthropic）通常会设定调用速率上限，例如每分钟或每秒最多允许一定数量的请求或处理的Token数量。如果短时间内发送过多请求，就会收到 429 Too Many Requests错误，导致后续请求失败。

LangChain 提供了 InMemoryRateLimiter对象用于限制调用大模型，实现在客户端主动控制请求发送的节奏，确保不会超过服务商的限制，调用大模型时通过rate\_limiter参数指定该速率限制对象。此限制器是线程安全的，可以由同一进程中的多个线程共享。

InMemoryRateLimiter对象参数如下：

| **参数名** | **作用** |
| --- | --- |
| requests\_per\_second | 核心限制：每秒允许的最大请求数。例如：0.1表示平均每10秒才允许发送1个请求。 |
| check\_every\_n\_seconds | 控制检查频率的时间粒度。例如：0.1表示每100毫秒检查一次是否可发送新请求。 |
| max\_bucket\_size | 允许的瞬时突发请求量。例如：10表示最多允许连续突发10个请求。 |

### **2.5.3. Invocation Config-调用配置**

config中支持配置的参数如下：

| **配置项** | **类型** | **描述** |
| --- | --- | --- |
| run\_name | str | 为当前运行设置一个可读的名称。如在LangSmith追踪系统中快速定位和识别不同的运行任务。 |
| tags | List[str] | 为运行设置标签，用于分类和过滤。如在LangSmith追踪系统中快速定位和识别不同的运行任务。 |
| metadata | Dict[str,Any] | 附加任意的键值对元数据。记录本次调用的业务上下文，如{"user\_id": "123", "session\_id": "abc"} |
| callbacks | List[BaseCallbackHandler] | 设置回调处理器，在运行的不同阶段（开始、流输出、结束等）触发。与一些监控平台（如LangSmith）集成进行深度追踪和调试。 |
| max\_concurrency | int | 限制当前可运行对象的最大并发运行数。防止对API接口或本地资源造成过大压力，实现简单的速率限制。 |
| recursion\_limit | int | 限制运行时递归调用的最大深度。主要在复杂的工作流（如Agent执行多步工具调用）中，防止出现无限递归循环。 |
| configurable | Dict[Str,Any] | 一个万能字典，用于传递其他可配置参数。实现更高级的动态行为，如配置可替代的模型或组件。 |

以上configurable中可配置的参数与init\_chat\_model初始化模型参数一样，与在初始化模型时设置的参数（如 temperature=0.7）的关键区别在于：

- 初始化参数：是模型的默认设置，适用于该模型实例的大部分场景。
- 运行时 config：是单次调用的特定设置，优先级更高，允许针对本次调用进行特殊调整。

使用config时注意如下几点：

- config中参数run\_name、tags、callbacks主要用在LangSmith中，用于追踪、筛选和调试；metadata可以配置用户指定的一些信息，在工作流开发中，当整个流程被包装为Runnable链时，可以将这些参数传递给后续的链节点使用。
- 配置configurable覆盖默认参数时需要在“init\_chat\_model”初始化模型中指定“configurable\_fields”参数来指定模型运行时可替换的参数有哪些，如果init\_chat\_model初始化模型时没有配置“configurable\_fields”参数且没有配置“model”，那么"model", "model\_provider"两个参数默认是可配置的。
- 以上MyCustomCallbackHandler是自定义回调函数，其中on\_llm\_start方法在模型调用开始执行，on\_llm\_end方法在模型调用结束执行，回调函数可以对接外部系统进行数据记录操作。
- 关于config中可配参数的解释参考：

> https://reference.langchain.com/python/langchain\_core/runnables/?\_gl=1*r34k3j*\_gcl\_au*MjA0ODg2Mzc0NS4xNzY0MzQyNDg4*\_ga*NjMzMjI3NTA2LjE3NjIxNTcwODg.*\_ga\_47WX3HKKY2\*czE3Njg0MDYxMjUkbzQwJGcwJHQxNzY4NDA2MTI1JGo2MCRsMCRoMA..#langchain\_core.runnables.RunnableConfig
