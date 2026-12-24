# 第2章 Models 模型

## 2.1 模型来源

- **主流 API 模型**：OpenAI、Anthropic、通义千问、DeepSeek 等。
- **本地模型**：Ollama、vLLM、llama.cpp。

## 2.2 初始化与切换

```python
from langchain.chat_models import init_chat_model

model = init_chat_model("deepseek-chat", model_provider="deepseek")
```

统一接口的好处：换模型只改一行初始化代码，业务代码不动。

## 2.3 流式输出

```python
for chunk in model.stream("写一段 200 字的自我介绍"):
    print(chunk.content, end="", flush=True)
```

## 2.4 常见参数

| 参数 | 说明 |
| --- | --- |
| `temperature` | 控制随机性，0 更稳定 |
| `max_tokens` | 最大输出长度 |
| `timeout` | 单次请求超时 |
