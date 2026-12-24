# 第3章 Agent 智能体

## 3.1 Agent 的本质

Agent = LLM + 工具 + 循环。模型决定下一步做什么，框架负责执行工具并把结果回填。

```text
用户输入 → 模型思考 → 调用工具 → 观察结果 → 模型思考 → … → 最终回答
```

## 3.2 工具定义

```python
from langchain_core.tools import tool

@tool
def get_weather(city: str) -> str:
    """查询指定城市的天气"""
    return f"{city} 今天晴，20℃"
```

## 3.3 绑定工具并调用

```python
model_with_tools = model.bind_tools([get_weather])
ai_msg = model_with_tools.invoke("杭州今天天气怎么样？")
print(ai_msg.tool_calls)
```

## 3.4 小结

- 工具的描述文档就是模型的「使用说明书」，要写清入参与用途。
- 生产环境建议通过 LangGraph 控制循环与状态。
