# 第1章 LangChain 介绍

## 1.1 什么是 LangChain

LangChain 是用于构建大模型应用的开源框架，提供模型抽象、工具调用、记忆、检索等标准化接口。

## 1.2 核心组件

| 组件 | 作用 |
| --- | --- |
| Models | 统一不同厂商模型的调用方式 |
| Prompts | 提示词模板管理 |
| Tools | 让模型调用外部函数 |
| Agent | 循环决策：思考 → 调用工具 → 观察结果 |
| Memory | 短期与长期记忆 |

## 1.3 最小示例

```python
from langchain.chat_models import init_chat_model

model = init_chat_model("gpt-4o-mini", model_provider="openai")
resp = model.invoke("用一句话解释什么是 Agent")
print(resp.content)
```

## 1.4 小结

- LangChain 负责「编排」，本身不训练模型。
- 本章只需跑通最小示例，后续章节逐层展开。
