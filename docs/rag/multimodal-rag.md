# 多模态RAG的流程

离线存储：

在线检索：


为了方便大家理解整个RAG的流程，我整理了一个包含代码调用方法的版本：

# 1、文档入库：每一步对应哪些代码

离线阶段：

## 1\.1 上传 PDF 和发起解析

代码：upload\_pdf\(\)、ProcessorAPP\.parse\_pdf\(\)、do\_parse\(\)。

`upload_pdf()` 把上传路径保存到 `self.pdf_path`，并切换“解析 PDF”按钮状态。`parse_pdf()` 计算预期 Markdown 目录、清理该目录，然后调用解析器。

当前主入口的关键参数是：

```Python
do_parse(
    input_path=self.pdf_path,
    num_thread=32,
    no_fitz_preprocess=True,
    backend="bailian_ocr",
    model_name="qwen-vl-ocr-latest",
    prompt="prompt_layout_all_en",
)
```

`do_parse()` 校验提示模式，创建 `DotsOCRParser`，再调用 `parse_file()`。`parse_file()` 根据扩展名选择 PDF 或单图处理，并创建 `<output>/<文件名>/` 目录。

## 1\.2 PDF 页面渲染与并发解析

代码：DotsOCRParser\.parse\_pdf\(\)、load\_images\_from\_pdf\(\)、\_parse\_single\_image\(\)。

输入是 PDF 路径，处理顺序如下：

1. `load_images_from_pdf()` 使用 PyMuPDF 逐页渲染，默认 DPI 为 200，得到页面图像列表。

2. 为每页创建任务，包含 `origin_image`、`page_idx`、保存目录和提示模式。

3. 百炼/vLLM 分支使用 `min(页数, num_thread)` 个线程；HF 分支使用 1 个线程。

4. 每个任务执行 `_parse_single_image()`；任务完成顺序可以不同。

5. 最后按 `page_no` 排序，并把原 PDF 路径加到结果字典。

`page_idx` 来自 `enumerate()`，因此文件名中的页面编号从 0 开始。页面结果主要保存路径信息，并不是直接用于 Milvus 入库的 `Document`。

## 1\.3 单页预处理与 OCR 调用

代码：\_parse\_single\_image\(\)、fetch\_image\(\)、\_infer\_with\_active\_backend\(\)、inference\_with\_bailian\_ocr\(\)。

单页函数先通过 `fetch_image()` 做图像读取、颜色转换和尺寸调整，再获取当前提示词。`_infer_with_active_backend()` 依次判断 HF、百炼、vLLM，当前主入口进入百炼分支。

百炼调用的消息包含两部分：页面图片的 Data URL 和文本提示词。`_inference_with_bailian()` 在提示词包含 `layout` 或 `bbox` 时设置 `document_parsing` 任务参数。接口返回的 `message.content` 进入后处理。

这一阶段只是取得模型响应；是否能解析出标准版面块、是否需要补图或回退，需要后面的代码决定。

## 1\.4 版面后处理、坐标转换和兜底

这是前面流程图中“版面后处理 / 坐标转换”对应的核心部分。

**调用链：**

```Plain Text
DotsOCRParser._parse_single_image()
  └─ post_process_output(response, prompt_mode, origin_image, image)
       ├─ _try_parse_json_payload()         解析模型响应
       ├─ _normalize_cells()                统一版面块结构
       │    └─ _rotate_rect_to_bbox()        旋转矩形转外接矩形
       └─ _infer_and_convert_bbox_space()    推断坐标空间
            └─ post_process_cells()         输入图坐标还原到原图
```

### 1\.4\.1 解析响应并统一格式

代码：post\_process\_output\(\)、\_try\_parse\_json\_payload\(\)、\_normalize\_cells\(\)。

后处理尝试处理普通 JSON、带代码围栏的 JSON、JSON 字符串套字符串，以及夹在其他文本中的 JSON 片段。随后把以下形式统一为 `bbox/category/text`：

|**模型返回形式**|**转换方式**|
|---|---|
|`bbox + category + text`|保留前四个坐标，整理类别和文本|
|`{"cells": [...]}`|取出内部列表后继续处理|
|`pos_list` 内含 `rotate_rect`|把位置条目分别展开为版面块|
|`rotate_rect + layout_category + layout_text`|转换矩形，映射类别和文本字段|

统一后的示例结构如下，数值仅用于说明：

```JSON
{
  "bbox": [100, 200, 800, 500],
  "category": "Text",
  "text": "Flink 支持有状态流处理。"
}
```

\_rotate\_rect\_to\_bbox\(\) 按旋转角计算四个角点，再取最小和最大坐标得到轴对齐外接框。它转换的是框的表示方式，不会旋转或校正页面图片本身。

如果首次解析失败，`post_process_output()` 再调用 `OutputCleaner`；清洗结果为列表时重新标准化和转换坐标。成功返回 `(cells, False)`，无法恢复标准结构时返回 `(清洗结果, True)`。

### 1\.4\.2 将 OCR 框转换到原始图像坐标

代码：\_infer\_and\_convert\_bbox\_space\(\)、post\_process\_cells\(\)。

`origin_image` 是原始页面图像，`input_image` 是预处理后的图像。代码按以下顺序判断，前一个条件满足后就直接返回：

|**判断顺序**|**条件**|**操作**|
|---|---|---|
|1|所有框的最大右/下边界不超过 1000，且原图至少一边大于 1000|当作 0–1000 归一化坐标，按原图宽高缩放|
|2|最大右/下边界不超过原图宽高的 1\.05 倍|当作已经是原图坐标，保持不变|
|3|最大右/下边界不超过输入图宽高的 1\.2 倍|调用 `post_process_cells()` 还原坐标|
|4|都不满足|保持原坐标|

归一化坐标转换的核心代码是：

```Python
sx = ow / 1000.0
sy = oh / 1000.0
c["bbox"] = [
    int(x1 * sx), int(y1 * sy),
    int(x2 * sx), int(y2 * sy),
]
```

例如原图为 2000 × 3000，归一化框 `[100, 200, 400, 500]` 会变成 `[200, 600, 800, 1500]`。

`post_process_cells()` 则先调用 `smart_resize()` 得到用于换算的输入尺寸，再执行：

```Python
scale_x = input_width / original_width
scale_y = input_height / original_height
# 每个坐标转换为：
x_original = int(float(x_input) / scale_x)
y_original = int(float(y_input) / scale_y)
```

**实现边界：**这是根据数值范围做的启发式判断，没有读取显式的坐标空间标记。当页面内容只在左上区域，或输入图比原图小，框可能同时满足多个规则；由于判断有先后顺序，存在误判可能。当前函数也没有把最终框统一裁剪到图像边界。

### 1\.4\.3 PDF 原生坐标转换和图片补充

代码：\_scale\_pdf\_rect\_to\_image\_bbox\(\)、\_build\_cells\_from\_pdf\_blocks\(\)、\_augment\_picture\_cells\_from\_pdf\(\)。

这里还有一条独立的坐标转换链：PyMuPDF 返回的 PDF 页面坐标，需要换算成渲染图像像素坐标：

```Plain Text
横向比例 = 原图宽度 / PDF 页面宽度
纵向比例 = 原图高度 / PDF 页面高度
图像坐标 = PDF 页面坐标 × 对应比例
```

`_build_cells_from_pdf_blocks()` 读取页面原生文本/图片块，构造 `Text`、`Section-header` 或 `Picture`。它依赖 PDF 自身可读取的块信息，对扫描页不能保证恢复出文本。

`_augment_picture_cells_from_pdf()` 优先用图片 xref 和 `get_image_rects()` 找出位置，再补充为 `Picture`。它过滤面积小于 2000 像素的框，并按 IoU 大于 0\.85 与已有图片框去重；没有找到图片框时，再尝试原生 image block。

这个补图过程与 `extract_embedded_images` 开关是两回事：前者补充版面中的 `Picture` 框；后者把 PDF 原始内嵌图片提取成独立文件并生成路径引用，当前默认关闭。

### 1\.4\.4 质量检查与回退条件

代码：\_is\_low\_quality\_layout\_cells\(\)、单页解析的分支入口。

“低质量”判断包括：列表为空、没有非空文本，或只有一两个块且文本总长度不足 20。

|**条件**|**后续处理**|
|---|---|
|结构解析成功，但 PDF 版面质量不足|尝试用 PDF 原生块替换|
|结构解析成功|对 PDF 补充图片区域|
|结构解析失败，且模式不是仅版面检测|优先尝试 PDF 原生块；成功后写出 JSON/JPG/MD 并返回|
|结构失败，原生块也不可用|保存原始响应和原始图片；如果清洗结果不是有效非空字符串，再调用 Markdown OCR|
|正常分支生成 Markdown 前仍判为低质量|重新调用 `prompt_ocr_markdown`|

回退是尽量保留页面内容，并不保证每种失败情况下都有准确的版面 JSON、标注框和图片块。图像绘框出错时也会退回保存原始页面图。

## 1\.5 生成 Markdown、版面 JSON 和标注图片

代码：draw\_layout\_on\_image\(\)、layoutjson2md\(\)、\_parse\_single\_image\(\)。

|**产物**|**生成方式**|**后续用途**|
|---|---|---|
|`<文件名>_page_N.json`|保存标准版面块；某些失败分支保存原始响应|查看类别、文本和位置，排查解析结果|
|`<文件名>_page_N.jpg`|在原始页面图像上绘框，失败时保存原图|人工检查框的位置和类型|
|`<文件名>_page_N.md`|`layoutjson2md()` 或 OCR 回退文本|后续切分和入库的主要输入|

`layoutjson2md()` 遍历版面块。`Picture` 根据 `bbox` 在原图上裁剪，再编码为 `![](data:image/...;base64,...)`；`Formula` 做文本清洗和公式格式处理；其他类型主要使用模型返回的文本。

因此，坐标转换影响的不只是标注框是否准确，还决定了入库图片是否裁剪正确。表格走文本表示，项目没有单独建立“表格集合”。该函数也不会仅凭 `Title/Section-header` 类别自动补 `#`，后续标题切分依赖 Markdown 中实际存在的标题标记。

## 1\.6 Markdown 分块和图片提取

代码：save\_to\_knowledge\(\)、process\_md\_dir\(\)、process\_md\_file\(\)、process\_images\(\)、add\_title\_hierarchy\(\)。

`save_to_knowledge()` 创建 `MarkdownDirSplitter`，读取当前 Markdown 目录，返回 `List[Document]` 后再进入入库函数。

切分顺序为：

1. 按页码读取 Markdown 文件。

2. 用 `MarkdownHeaderTextSplitter` 按 `#`、`##`、`###` 切分。

3. 对含 Base64 图片的块，将图片解码、按内容哈希命名后保存；去掉图片标记后的文字保留为文本文档。

4. 对 `page_content` 长度大于 `text_chunk_size=1000` 的条目调用 `SemanticChunker`，采用 `percentile` 断点策略。

5. 合并所有页的结果，补充标题层级，并将 `source` 统一为原 PDF 路径。

**1000 是触发语义切分的字符长度阈值，不是保证每个块最终最多 1000 字符，也不是 token 上限。**

两类文档的结构不同：

```Python
# 示意：文本 Document
Document(
    page_content="Flink 支持有状态流处理……",
    metadata={"embedding_type": "text", "source": "示例.pdf", "Header 1": "概述"},
)

# 示意：图片 Document
Document(
    page_content="图片文件路径",
    metadata={"embedding_type": "image", "source": "示例.pdf", "Header 1": "概述"},
)
```

当前图片识别主路径处理 Base64 Markdown 图片，不会把普通本地路径图片引用自动变成图片 `Document`。而且每个标题块中是先加入清理后的文本，再加入图片，后续“前后文”依据这个文档列表确定，不是精确的页面坐标邻接关系。

## 1\.7统一字段并为图片生成描述

代码：do\_save\_to\_milvus\(\)、doc\_to\_dict\(\)、generate\_image\_description\(\)、get\_surrounding\_text\_content\(\)。

`doc_to_dict()` 把 `Document` 整理为 `text/category/filename/filetype/image_path/title`。文本条目会把标题层级拼接到正文前；图片条目的 `page_content` 转成 `image_path`，最初的 `text` 为空。

图片描述函数从列表中向前、向后寻找最近的文本条目，连同原图一起交给 `multiModal_llm`，提示生成最好不超过 300 个汉字的描述，并写回图片条目的 `text`。这一长度要求来自提示词，没有代码截断。

描述有两个用途：一是与图片一起参与稠密向量编码；二是作为文本进入 BM25 和后续回答上下文。因此文本问题可以通过图片描述找到图片记录。

## 1\.8 向量化、限流和入库

代码：process\_item\_with\_guard\(\)、call\_dashscope\_once\(\)、write\_to\_milvus\(\)、create\_db\_collection\(\)。

当前文档向量化使用 `multimodal-embedding-v1`，输入构造是：

```Python
if image_raw:
    img = normalize_image(image_raw)[0]
    input_data = [{"image": img, "text": raw_content}]
else:
    input_data = [{"text": raw_content}]
```

对图片条目，`raw_content` 已经是生成好的图片描述。这段代码把图和描述放在同一个输入项中调用模型，没有在本地分别计算两个向量再手动拼接。

`call_dashscope_once()` 返回 `(ok, embedding, status, retry_after)`。成功后将向量放到 `dense`；失败时放空列表。`do_save_to_milvus()` 负责逐条处理和重试，最后调用 `client.insert()`。

限流器配置为每 60 秒 120 次。虽然开关名是 `RETRY_ON_429`，当前重试循环实际上只检查 `dense` 是否非空，没有按 HTTP 状态限定为 429；超过重试次数后仍把空向量条目加入待写入列表。外层和 API 调用处也都调用了 `limiter.acquire()`。

`create_db_collection()` 定义 `t_doc_collection`：

|**字段**|**来源或用途**|
|---|---|
|`id`|自动生成的主键|
|`text`|带标题的文本，或图片描述；启用中文分词|
|`category`|`text` 或 `image`|
|`filename`、`filetype`|原 PDF 来源及扩展名|
|`image_path`|图片条目的本地路径；文本条目为空|
|`title`|用 `-->` 连接的标题层级|
|`dense`|schema 要求的 1024 维稠密向量，使用 IP 相似度|
|`sparse`|Milvus 从 `text` 自动生成的 BM25 稀疏向量|

BM25 由集合的 `FunctionType.BM25` 完成，业务入库代码不手工构造 `sparse`。集合创建函数需要单独执行，不由 `write_to_milvus()` 自动调用。

# 2、在线问答：每一个节点做什么

在线阶段：

## 2\.1 输入封装与状态初始化

代码：execute\_graph\(\)、submit\_llm\(\)、process\_input\(\)、MultiModalRAGState。

CLI 支持普通文本、本地图片路径，以及用 `&` 分隔的“文本\&图片路径”。Gradio 则从最近一次助手消息后的用户记录提取文本和图片，封装成 `HumanMessage(content=[...])`。

`process_input()` 提取 `input_text`、`input_image` 和配置中的 `user_name`，仅在“没有文本且存在图片”时标记为 `only_image`，否则标记为 `has_text`。

|**状态字段**|**写入者**|**使用者**|
|---|---|---|
|`messages`|入口、chatbot、工具节点|大模型节点、工具条件路由、最终回复写入|
|`input_type`|`process_input`|输入路由、知识库检索、评估路由|
|`input_text`、`input_image`|`process_input`|查询构造、回答生成、评估|
|`user`|`process_input`|历史检索过滤、历史记录写入|
|`context_retrieved`、`images_retrieved`|`retriever_node`|`third_chatbot`、答案评估|
|`evaluate_score`|`evaluate_node`|人工审批路由|
|`human_answer`|图外 `update_state`|`route_human_approval_node`|

`needs_retrieval`、`final_response` 虽然在类型中声明，但当前主流程没有实际用它们控制检索或保存最终回答。最终 AI 回复从 `messages` 中取出。

状态只保存单个 `input_image` 和单个 `input_text`；同类消息项重复出现时，后面的值会覆盖前面的值。因此 Gradio 允许多文件上传，不等于检索和最终生成节点都支持多图联合处理。

## 2\.2 输入路由与第一次模型调用

代码：route\_only\_image\(\)、first\_chatbot\(\)。

`route_only_image()` 的执行逻辑是：纯图片直接进入 `retriever_node`；含文本进入 `first_chatbot`。该函数现有注释与执行方向不一致，阅读时以返回值为准。

`first_chatbot()` 给多模态模型绑定 `search_context`，提示词要求 Flink 技术问题优先查询历史上下文。随后 `tools_condition` 根据实际返回的工具调用决定走向：有工具调用则执行 `search_context`，没有则直接结束。

因此，“必须检索”主要来自提示词约束，图结构本身保留了初始模型直接回答的路径。

## 2\.3 历史上下文检索与过滤

代码：SearchContextToolNode\.**call**\(\)、search\_context\(\)、RAGEvaluator\.evaluate\_context\(\)、route\_llm\_or\_retriever\(\)。

工具节点读取模型的 `tool_calls`，取模型提供的 `query`；缺少该参数时使用 `input_text`。它把当前用户传给工具，使用 `ainvoke()` 异步执行，并通过 `asyncio.gather()` 收集多个调用结果，封装为带 `tool_call_id` 的 `ToolMessage`。

`search_context()` 的内部顺序是：

1. 用 `call_dashscope_once()` 对查询文本编码。

2. 按用户过滤 `t_context_collection`。

3. 对 `context_dense` 做 IP 检索，对 `context_sparse` 做 BM25 检索。

4. 用 `WeightedRanker(1.0, 1.0)` 合并，返回最多 3 条。

5. 提取历史文本，调用 RAGAS `ContextRelevance`。

6. 如果评分 `< 1.0`，清空结果；无可用结果时返回固定字符串“没有找到相关的历史上下文信息。”。

这里的阈值是历史上下文评分阈值，与后面的答案评分 0\.7 不同。虽然部分注释写“只需要语义检索”，实际执行的是混合检索。

路由函数不直接读取评分，而是检查最后一条工具消息：空内容或固定的未命中文案进入文档检索，其余非空内容进入 `second_chatbot()`。

## 2\.4 历史命中后直接回答

代码：second\_chatbot\(\)、图的边定义。

该节点直接调用 `multiModal_llm.invoke(state["messages"])`。历史内容位于 `ToolMessage` 中，不会写入 `context_retrieved`。

当前 `second_chatbot → evaluate_node` 的边被注释，也没有给该节点配置其他后继。这个分支执行到此结束，不经过知识库回答的评分和人工审批流程。流程图中连到“本轮结束”的箭头表示这个终止行为，不是额外存在一条显式 `add_edge(..., END)`。

## 2\.5 文档知识库检索

代码：retriever\_node\(\)、dense\_search\(\)、hybrid\_search\(\)。

|**输入类型**|**查询编码**|**Milvus 检索**|
|---|---|---|
|纯图片|`[{"image": input_image}]`|`dense_search(..., limit=3)`|
|纯文本|`[{"text": input_text}]`|文本稠密检索 \+ BM25，融合后 Top 3|
|文本 \+ 图片|同样只编码 `input_text`|与纯文本使用相同检索路径|

`dense_search()` 搜索整个文档集合的 `dense` 字段，没有把类别过滤为 `image`，因此纯图片查询也可能返回文本条目。

`hybrid_search()` 创建两个 `AnnSearchRequest`，分别查询 `sparse` 和 `dense`，再交给 `WeightedRanker`。这是检索分数的加权融合，代码中没有额外的 Cross\-Encoder 重排模型。

节点把结果整理为：

```Python
{
    "context_retrieved": [
        {"text": "检索内容", "category": "text或image",
         "image_path": "图片路径或空值", "filename": "来源"}
    ],
    "images_retrieved": ["命中的图片路径"]
}
```

这里的结构展示的是节点希望从检索响应中读取的业务字段；实际 SDK 返回是否把字段嵌套在 `entity` 中，需要与当前运行环境核对，见第 2\.8 节。

## 2\.6 基于检索结果生成多模态回答

代码：third\_chatbot\(\)。

该节点把每条 `text` 和 `filename` 组织成系统提示词中的上下文，再把用户文本和用户输入图片构造成消息内容，调用 `ChatPromptTemplate → multiModal_llm`。

提示词要求使用 Markdown、展示相关图片路径、在末尾给出来源，并在检索内容不足时说明没有答案。这些输出要求由模型遵循提示词完成，没有后处理代码强制补齐或验证引用。

需要区分两类图片：

|**图片来源**|**实际如何参与生成**|
|---|---|
|用户上传的图片|作为 `image_url` 消息传给多模态模型|
|知识库检索出的图片|图片描述进入上下文，路径列表进入提示词；没有逐张读取原图并构造成视觉消息|

因此当前实现确实有多模态输入和图片向量检索，但不能把这一步理解为“模型重新查看了所有检索图片的像素”。本地图片路径能否在回答页面显示，还取决于 UI 的文件访问能力。

## 2\.7 答案评估与人工确认

代码：route\_evaluate\_node\(\)、evaluate\_answer 节点、RAGEvaluator\.evaluate\_answer\(\)、route\_human\_node\(\)、update\_state\(\)。

`third_chatbot()` 完成后，纯图片输入跳过评分；含文本输入进入评估节点。评估节点读取问题、检索文本和最后一条 AI 回复，用 `SingleTurnSample` 调用 `ResponseRelevancy`，把结果写入 `evaluate_score`。

当前路径只调用答案相关性指标，没有同时计算忠实性、事实正确率或召回率。因此“评分通过”表示通过这一项相关性阈值，不等于答案事实已被全面验证。

评分达到 0\.7 则结束；低于 0\.7 则准备进入 `human_approval`。图编译时设置 `interrupt_before=['human_approval']`，所以暂停发生在人工节点执行之前。

恢复过程为：

```Plain Text
检测 current_state.next
  → 把用户输入交给 update_state()
  → 写入 human_answer
  → graph.astream(None, config, ...)
  → 执行 human_approval
  → route_human_approval_node 决定结束或联网
```

只有输入严格等于 `approve` 才写入通过状态；其他输入都写入 `rejected`。`human_approval()` 自身只记录日志，不会弹出 UI 或读取终端输入。交互发生在入口函数中。

## 2\.8 联网搜索和回复：CLI 与 Gradio 的差异

代码：CLI fourth\_chatbot\(\)、Gradio fourth\_chatbot\(\)、my\_search\(\)、route\_human\_approval\_node\(\)。

人工不认可后进入 `fourth_chatbot()`。它绑定 `my_search`；若模型返回工具调用，`web_search_node` 使用 `ToolNode` 执行搜索，再回到 `fourth_chatbot()`。没有工具调用则结束，联网回复后没有接回答案评分节点。

`my_search()` 调用智谱 `web_search.web_search(search_engine="search_pro", search_query=query)`，拼接搜索结果中的 `content`，无结果或异常时返回“没有搜索到任何内容！”。虽然模型配置文件中还出现 Tavily 对象，这条工作流实际绑定的是 `my_search`。

|**入口**|**当前实现**|**对流程的影响**|
|---|---|---|
|CLI|给模型传入 `[system_message] + state["messages"]`|搜索返回的 `ToolMessage` 能再次进入模型；提示词要求已有结果时直接回答|
|Gradio|每次重新构造 `[system_message, 当前问题]`|搜索返回的消息没有传给模型，可能反复调用工具，也无法按该消息构造直接利用搜索结果|

这是源码中已有的差异。本文只记录，不修改实现。

## 2\.9 保存最终 AI 回复与历史检索闭环

代码：CLI execute\_graph\(\)、Gradio submit\_llm\(\)、OptimizedMilvusAsyncWriter\.async\_insert\(\)、create\_store\_collection\(\)。

工作流结束且最后一条消息是 `AIMessage` 时，入口通过 `asyncio.create_task()` 调度写入。保存的内容包括 `context_text`、`user`、时间戳、消息类型和 `context_dense`。`_sync_insert()` 在线程池执行 Milvus 插入。

当前保存的是最终 AI 回复，没有在这条路径中把本轮用户问题和回复一起保存成完整问答对。`async_insert()` 内部仍同步调用 `embedding.embed_query()`，只是数据库插入被放入线程池；任务被调度也不等于写入已经完成。

CLI 的“审批后恢复”分支在 `astream(None, ...)` 之后直接 `return`，跳过函数后面的最终回复写入逻辑。Gradio 恢复后继续走统一的尾部处理，所以没有同样的提前返回问题。

另外，历史写入与历史查询使用了不同的 embedding 配置，见第 6 节；这会影响历史命中的可靠性。





