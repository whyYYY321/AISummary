# 第2章 工作模式与运行

## 2.1 常见工作模式

| 模式 | 适用场景 |
| --- | --- |
| 链式 | 固定顺序，一次性完成 |
| 分支 | 按条件走不同节点 |
| 循环（ReAct） | 工具调用、反思重试 |
| 并行 | 多个子任务同时执行后汇总 |

## 2.2 条件边示例

```python
def route(state: State) -> str:
    return "continue" if state["text"] else "stop"

builder.add_conditional_edges("upper", route, {"continue": "upper", "stop": END})
```

## 2.3 流式与人工介入

- `graph.stream(..., stream_mode="updates")` 可看到每个节点的增量输出。
- 设置 `checkpointer` 后支持中断、恢复与时间旅行。
