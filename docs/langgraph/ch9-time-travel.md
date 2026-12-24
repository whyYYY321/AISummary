> 来源：https://cloud.fynote.com/share/d/J0YWGVrq  
> 抓取时间：2026-11-24  
> 说明：在线笔记导出为 Markdown，图片保留远程链接。

# 9. LangGraph时间旅行

## 9.1. 时间旅行介绍及使用

第 3 章讲过，Checkpointer 会记录线程内每一步的状态快照（checkpoint），同一个 thread\_id 的所有检查点构成一条历史链。**时间旅行就是回到历史链上某个检查点，从那里重新执行，对已完成的流程进行"重放"或"改写"**。

**LangGraph 时间旅行靠 checkpointer 把每步状态存成 parent 链,用 `get_state_history` 回溯定位,再 Replay(`invoke(None, 旧config)`)原路重跑或 Fork(`update_state` 改状态 + `invoke`)走新分支——让不可重来的 LLM 执行变得可回退、可纠错、可复现**

LangGraph 提供两种时间旅行能力：

- **Replay**（重放）：从过去的检查点**重新执行**。检查点之前的节点不重跑（结果已保存），之后的节点重新执行。
- **Fork**（分叉）：从过去的检查点**修改状态**后再继续，探索一条不同的路径。

**核心规则**：检查点之前的节点复用已保存结果，之后的节点重新执行——包括 LLM 调用、API 请求、以及 interrupt() （可能产生不同结果）。

我们可以通过 **graph.get\_state\_history(config)** 获取Graph图中某些节点的config配置，然后基于该配置进行时间旅行。graph.get\_state\_history(config) 返回该线程所有检查点的迭代器，按时间倒序。每个 **StateSnapshot** 有两个关键字段：

- **next**：下一步要执行的节点。如 ("write\_article",) 表示"即将执行 write\_article"。用它定位"某节点之前"的检查点。
- **config**：该检查点自己的配置（含 checkpoint\_id），传给 invoke() / update\_state() 即可从它继续。

### 9.1.1. Replay重放

Replay 通过 **invoke(None, checkpoint.config)** 从指定 checkpoint 恢复执行，关键语义：

1. checkpoint 之前的节点不重新执行（复用已保存的结果）
2. checkpoint 之后的节点重新执行（LLM 调用、API 请求会再次发生）
3. 从最终 checkpoint（next 为空）重放是无操作

案例：文章流水线重放。

代码中注意如下几点：

1. **get\_state\_history 返回倒序历史**，next 字段清晰标出每一步"接下来要执行谁"：('\_\_start\_\_',) 是初始检查点，('plan\_title',) 是标题执行前，('write\_article',) 是正文执行前，() 是执行完毕。
2. 用 next(s for s in history if s.next == ("write\_article",)) 精确定位到"正文之前"的检查点，这是时间旅行里最常用的查找模式。
3. 重放后 title\_count 不变（标题节点结果复用、没重跑），article\_count 增加（正文节点真的重新执行了），计数器直观证明了 Replay 的"局部重跑"语义。

### 9.1.2. Fork分叉

Replay 只是"原样重跑"(基于恢复到的checkpoint状态)，Fork 则更进一步：在重跑之前，先用 update\_state() 修改某个过去检查点的状态，从而探索一条不同的路径。典型场景：生成结果不满意，回到中间步骤，改一个参数重新生成。

Fork 的两个关键动作：

1. **graph.update\_state(旧检查点.config, values={...})**：基于旧检查点**创建新检查点**，状态被修改，返回新分支的 config。
2. **graph.invoke(None, 新config)**：从新检查点继续执行。

特别注意：**update\_state 不会回滚线程，也不修改历史**。检查点是不可变的，它只是在历史链的指定位置追加了一个新分支，原来的执行历史原封不动地保留着，于是整条历史从"一条线"变成了"一棵树"。

案例：换标题探索不同的正文

以上代码中，update\_state(before\_article.config, values={"title": "LangGraph 深度实战"}) 创建新检查点，指定了此刻的状态值（values）,然后 invoke(None, fork\_config) 用新的状态来继续执行后续节点。

### 9.1.3. Replay与Fork区别

无论是 Replay 还是 Fork，它们在 **Checkpointer 历史中都会产生新分支，原始历史永远保留**（仅追加，不覆盖）。

两者的唯一区别在于 invoke 执行前，状态是否被外部修改：

- Replay：**直接使用 invoke(None, checkpoint.config)**。状态完全取自检查点，未做任何改动。后续节点拿到的输入与第一次执行时完全相同（只是因 LLM 随机性或时间变化，输出结果可能不同）。
- Fork：先执行 **update\_state(checkpoint.config, values={...})**，主动注入了新状态，**再执行 invoke**。后续节点拿到的是修改后的输入，从而走向完全不同的逻辑分支。

## 9.2. 从指定节点恢复执行

update\_state还可以指定**as\_node参数**，声明"这份修改由哪个节点产生"，决定图从哪个节点的后继继续。**以下情况**需要显式指定该参数：

- 并行分支：同一 Super-step **多个节点更新了状态**，LangGraph 无法判断哪个是最后写入（会抛 InvalidUpdateError）。
- 无执行历史：测试场景中，在**全新thread\_id中设置初始状态**。
- 跳过节点：把 as\_node 设为更靠后的节点，让图认为该节点已执行过。

案例：Graph流程-订单号->退款原因->确认退款几个步骤，演示通过update\_state跳过节点执行。

以上代码中注意如下几点：

1. fork\_config1指定从“ask\_order”执行后的状态进行恢复，修改了订单号为“ORD999”，经过“raph.invoke(None, fork\_config1)”执行后，依次执行后续节点。
2. fork\_config2指定从“ask\_order”执行后的状态进行恢复，修改了订单号为“ORD1000”，并设置“"原因=商品质量"”，指定了“as\_node”为“ask\_reason”，模拟该状态是“ask\_reason”节点执行后状态，所以跳过了实际的“ask\_reason”节点执行。

## 9.3. Fork后执行中断节点

通过update\_state可以得到新的fork对应的config，基于这个config进行执行即可以依次顺序执行后续流节点，但如果后续节点有中断，中断恢复时我们需要通过“graph.invoke(Command(resume="xxx"), config)”进行恢复，注意这里的**config要填写原始的config**（不带checkpoint\_id），不能填写update\_state对应的config（带checkpoint\_id）,否则每次 resume 都回到同一中断点,无法推进"。

案例：改写以上案例，演示Fork后执行中断节点使用方式。

## 9.4. 中断中进行Fork

我们也可以在interrupt()中断过程中,人工审批的时候修改状态或者跳转到对应节点。如下案例中，当出现interrupt时，审批环节输入 modify:新方案，触发 update\_state 在**历史检查点上 fork 新分支改写方案**，再从新分支恢复执行。
