
# 一步一步理解算法

假设：

---

# 第一步：句子拆分

默认实现通过正则表达式识别类似：

这样的句子边界。当前源码中的默认 `sentence_split_regex` 是面向这种标点模式设计的。

这一点对**中文特别重要**，我们后面再说。

---

# 第二步：组合上下文

SemanticChunker 不是简单计算：

它会给句子增加附近的上下文。

可能组合：

形成一个窗口。

源码对此的描述是：先拆成句子，然后将邻近句子组成带上下文的句组，再进行语义比较。

可以把它简单理解为：

> 当前句子左右各参考一定数量的相邻句子。
> 
> 

---

# 第三步：Embedding

得到：

---

# 第四步：计算语义距离

也就是说：

---

# 真正精彩的地方来了

所以你可以记住一句话：

> **SemanticChunker 本质上是在寻找 Embedding 语义距离曲线中的突变点。**
> 
> 

理解这句话，SemanticChunker 就懂了一半。

# 参数

## breakpoint\_threshold\_type

breakpoint\_threshold\_type：表示距离多大才算“语义发生变化”？

当前有四个值：percentile、standard\_deviation、interquartile、gradient

### percentile

这是最好理解，也通常最适合先学习的。

可以先粗暴理解：

> **只在那些语义变化特别大的地方切。**
> 
> 

### standard\_deviation

思想：

超过：“正常范围很多”，就认为：“主题发生变化”

### interquartile

使用：

判断异常大的距离。

默认阈值量：

这个思想其实和统计学里的： “箱线图异常值判断”很像。

### gradient

这个就更有意思了。

这里：

变化突然。

也就是寻找：

当前源码也支持 `gradient` 阈值策略。

## number\_of\_chunks

例如你希望：

可以提供目标 Chunk 数量。

它会根据语义距离去寻找一个合适的 threshold。

## buffer\_size 

不要把它理解成：

两者完全不同。

`buffer_size` 的作用更接近：

> 在计算某一句子的语义表示时，把它附近的句子也带进去。
> 
>
