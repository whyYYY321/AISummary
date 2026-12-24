# 第1章 LangGraph 快速入门

## 1.1 三个核心概念

| 概念 | 说明 |
| --- | --- |
| State | 全局共享状态，图中节点读写它 |
| Node | 一个函数，接收 State，返回状态增量 |
| Edge | 决定下一个执行哪个节点，可以是条件边 |

## 1.2 最小图

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    text: str

def upper(state: State):
    return {"text": state["text"].upper()}

builder = StateGraph(State)
builder.add_node("upper", upper)
builder.add_edge(START, "upper")
builder.add_edge("upper", END)
graph = builder.compile()

print(graph.invoke({"text": "hello"})["text"])  # HELLO
```

## 1.3 编译与运行

`compile()` 之后得到可执行图，支持 `invoke` / `stream` / `ainvoke`。
