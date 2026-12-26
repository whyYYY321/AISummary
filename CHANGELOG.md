# 修改记录

## 未发布

- 2026-12-26：大数据模块目录与首页顺序调整：左侧边栏、顶部导航与首页大数据卡片按「阶段一（ZooKeeper → Hadoop → Hive → Scala → Spark）→ 数仓与工具链 → 面试真题」排序，侧边栏分组「阶段二 · 数仓与工具链」更名为「数仓与工具链」并移至 Spark 之后、面试真题之前；`docs/bigdata/index.md` 页面章节互换为「Hadoop 生态与 Spark」在上、「数仓与工具链」在下，去掉章节标题中的「阶段一 / 阶段二」前缀（子标题与 TOC 同步简化，末节改为「整体学习路径」）。
- 2026-12-26：Java 模块精简与项目实战条目调整：删除《Linux 常用指令》（docs/java/linux.md）与《Redis 缓存》（docs/java/redis.md）两篇（已分别由运维模块 /ops/linux、大数据模块 /bigdata/redis 覆盖），同步移除顶部导航、侧边栏「部署与缓存」分组、Java 模块首页与首页卡片中的入口，清理 ops/shell.md 中指向 /java/linux 的失效链接；《云R记》条目统一更名为「云R记」（去掉「课件（PDF 转换版）」，页面 H1 同步改为「云R记」）；项目实战条目顺序调整为 云R记 → 用户模块构建思路 → 项目复盘总结；首页 Java 卡片更新为 18 篇笔记并重写简介。影响范围为 docs/java、docs/index.md、docs/.vitepress/config.mts、docs/ops/shell.md 与 CHANGELOG.md。
- 2026-12-26：接入「大数据阶段二」知识总结与面试题至大数据模块（docs/bigdata 新增 6 篇）：仅取 `02-知识总结` 中的 5 篇知识总结——《数仓维度建模理论知识总结》（warehouse-modeling.md）、《Flume & DataX 知识总结》（flume-datax.md）、《Presto 知识总结》（presto.md）、《DolphinScheduler 知识总结》（dolphinscheduler.md）、《Redis 知识总结》（redis.md），以及 `面试题/数仓面试问题解答.md` 整理为《大数据阶段二面试真题（数据仓库）》（interview-stage2.md，37 题）；未收录原始讲义、MOC 索引与课件 PDF。转换时去掉 Obsidian frontmatter，`[[wikilink]]` 转为站内链接（跨阶段一 / 运维模块），移除失效本地图片引用与课件 PDF 相对链接，修复 DWD 全称中嵌套加粗导致的 Markdown 解析错乱。`docs/bigdata/index.md` 重写为「阶段二 + 阶段一」双阶段首页（两套学习路径 Mermaid 图 + 分类目录），为 Mermaid 节点补充深色文字颜色修复暗色模式可读性；顶部导航、`/bigdata/` 侧边栏新增「阶段二 · 数仓与工具链」分组与阶段二面试真题入口，首页大数据卡片更新为 21 篇笔记并补充 6 个条目。影响范围为 docs/bigdata、docs/index.md、docs/.vitepress/config.mts 与 CHANGELOG.md。
- 2026-12-26：顶部导航五个模块全部改为下拉菜单（docs/.vitepress/config.mts、theme/custom.css）：Java 与大数据由单项链接改为下拉列表（模块首页 + 各自全部文档，顺序与侧边栏一致），与 Python / 运维 / AI 形式统一；Python 下拉补充 NumPy、Pandas 两篇。超长下拉菜单限制最大高度为视口高度并支持内部细滚动条。影响范围为全站顶部导航。
- 2026-12-26：文档左侧「本页目录」进入时默认缩略模式（theme/TocTree.vue）：构建标题树后将所有非根级可折叠章节默认折叠，仅展示文档标题与一级章节，进入页面不再自动展开标题；移除滚动时自动展开当前章节祖先的逻辑，改为完全由用户点击箭头展开/折叠，滚动仅保留当前项高亮。影响范围为全站文档页目录。
- 2026-12-26：首页「笔记入口」模块卡片界面再优化（docs/.vitepress/theme/KnowledgeHome.vue）：子列表改为固定整行高度（42px）并精确裁切 3 行，消除第 4 行半截露出；Chromium / Safari 改为 5px 自绘细滚动条并隐藏上下箭头（Firefox 保留原生 thin）；列表未滚到底时底部渐隐提示、滚到底自动消失；同排卡片列表统一贴底对齐，描述行数不同时分隔线与子条目仍保持水平对齐；「AI 大模型应用」宽卡片完整展示全部 7 个模块条目，不再内部滚动裁切；卡片右上箭头改为圆形按钮、悬停填充主题色，图标容器增加渐变与高光，条目箭头默认弱化、悬停高亮，分隔线改为柔和细实线，并微调圆角、阴影与间距。影响范围为首页模块卡片组件，兼容明暗主题、窄屏与移动端。

- 2026-12-26：新增《云R记（cloud-note）项目开发笔记》（docs/java/cloud-note-pdf.md）：将课件《云R记.pdf》（165 页，Typora 导出）转为 Markdown 并完整保留 80 张项目截图。正文按字号还原 H1~H4 标题，共 11 章（学习内容、项目简介、项目流程、需求分析、数据库设计、环境搭建、用户模块、类型模块、云记模块、主页模块、数据报表），重建 3 张表格、有序 / 无序列表与 94 个代码块（自动识别 java / html / xml / sql / properties / js / text 语言），正文段落按行距合并、代码行号对齐。图片提取为 WebP 存放于 docs/public/java/cloudnote/cloudnote-01.webp ~ cloudnote-80.webp。Java 模块首页、侧边栏「项目实战 · 云日记」与首页 Java 卡片（20 篇笔记）同步加入入口。影响范围为 docs/java/cloud-note-pdf.md、docs/public/java/cloudnote/、docs/java/index.md、docs/index.md、站点侧边栏配置与 CHANGELOG.md。
- 2026-12-26：接入「大数据阶段一」知识总结并完成模块拆分：大数据模块（docs/bigdata）由占位页改为完整模块，收录 ZooKeeper、HDFS、MapReduce、YARN、Hive、Scala（基础语法 / 面向对象 / 高阶函数 / 集合与泛型 / 模式匹配 / IO 流与隐式）、Spark（Core / SQL / 优化）共 14 篇知识总结与重写后的模块首页（含学习路径 Mermaid 图与分类目录）；Linux 与 Shell 部分（Linux 命令分类总结、Linux 命令速查表、Shell 脚本编程知识总结）归入运维模块（docs/ops）；原《第一阶段面试题答案知识总结》按模块拆分为《大数据阶段一面试真题》（docs/bigdata/interview.md，47 题：ZooKeeper / Hadoop / Hive / Scala / Spark + 易错点 + 辨析）与《Linux & Shell 面试真题》（docs/ops/linux-interview.md，10 题 + Shell 易错点），仅保留知识总结类 md 文档（不含讲义提纲与 PDF），去掉 Obsidian frontmatter、将 `[[wikilink]]` 转为站内链接。运维模块首页补充 Linux 与 Shell 分组及面试真题入口；顶部导航、侧边栏与首页大数据 / 运维卡片同步更新（大数据 15 篇、运维 9 篇）。影响范围为 docs/bigdata、docs/ops、docs/index.md、CHANGELOG.md 与站点导航/侧边栏配置。
- 2026-12-26：运维模块按 Docker 与 Kubernetes 拆分展示：将原《Docker & K8s 知识总结》拆为 docs/ops/docker.md（核心概念、Volumes、Dockerfile、Compose、Docker 易错点/辨析/命令速查）与 docs/ops/k8s.md（集群编排动机、集群架构、核心资源对象、K8s 易错点/辨析/kubectl 速查）；原《Docker & K8s 速查笔记》拆为 docs/ops/docker-ref.md 与 docs/ops/k8s-ref.md，删除旧合并文档。运维模块首页改为 Docker / Kubernetes / 面试真题 分组目录并更新学习路径；顶部导航、侧边栏改为 Docker 与 Kubernetes 两个分组，首页运维卡片更新为 5 篇笔记，面试真题页与 Python 并发笔记的失效链接同步改指新页面。影响范围为 docs/ops、docs/index.md、docs/python/network-concurrency.md 与站点导航/侧边栏配置。
- 2026-12-26：接入 JavaEE 阶段全部笔记（docs/java 由占位页改为完整模块，共 19 篇）：前端基础 6 篇（HTML、CSS、JavaScript 基础语法、JS 事件 + BOM + DOM + 表单、JQuery & Ajax、Bootstrap & LayUI）、JavaWeb 核心 4 篇（Servlet 入门 / 进阶、JSP、FreeMarker）、Spring 生态 5 篇（Spring IoC & DI、Spring AOP、Spring JDBC 与事务、SpringMVC、SpringBoot）、部署与缓存 2 篇（Linux 常用指令、Redis 缓存）、云日记项目实战 2 篇（用户模块构建思路、项目复盘总结）。源文件来自 Obsidian `javaEE/02-知识总结` 与 `03-代码练习/云日记`：去掉 Obsidian frontmatter，补齐缺失的 H1 标题，`[[wikilink]]` 转为站内链接或关联提示，Obsidian callout 转为 VitePress tip 容器，修正标题/表格中未转义的 `<tx:advice>`、`<if>` 等标签，清理本地 Windows 路径。`docs/java/index.md` 重写为模块首页（分类目录表 + 学习路径），侧边栏改为 5 个分组，首页 Java 卡片改为 19 篇笔记并补齐子条目。影响范围为 docs/java、docs/index.md 与站点侧边栏配置。

- 2026-12-26：新增 AI 模块首页（docs/ai/index.md）：按框架教程 / 项目实战 / 面试题库三类汇总 LangChain、LangGraph、RAG、携程助手、OpenClaw、Agent Loop 与面试题库入口，附学习路径；顶部导航 AI 下拉新增「模块首页」，新增 `/ai/` 侧边栏，首页 AI 卡片标题区链接改为 `/ai/`。影响范围为 docs/ai、docs/index.md 与站点导航/侧边栏配置。

- 2026-12-26：统一模块顺序为 Java、Python、大数据、运维、AI：首页 tagline、首页卡片顺序与顶部导航依次调整，站点 description 同步改写。影响范围为 docs/index.md 与 docs/.vitepress/config.mts。

- 2026-12-26：首页「AI 大模型应用」卡片标题区增加跳转链接（指向 /langchain/），与其它模块卡片一致支持点击进入并显示 ↗ 箭头与悬停高亮。影响范围为 docs/index.md。

- 2026-12-26：首页优化：「学习入口」改为「笔记入口」；大模块子条目改为固定显示 3 行（宽卡片 2 列 × 2 行共 4 项），超出部分在列表内滚轮滚动查看，并新增随主题色的细滚动条；模块顺序调整为 Java 后端、Python 编程最前；主按钮文案精简为「开始阅读」。影响范围为 docs/index.md 与 docs/.vitepress/theme/KnowledgeHome.vue。

- 2026-12-26：面试真题按模块拆分出独立文档：docs/ops/interview.md《Docker & K8s 面试真题》（9 题，Q1–Q9），docs/python/interview.md《Python 面试真题》（25 题，Q10–Q34：Python 语言基础、并发并行与异步、计算机网络）；Python / 运维索引页、首页卡片、导航与侧边栏加入入口，面试真题全本页与面试题库首页增加拆分指引。影响范围为 docs/ops、docs/python、docs/interview、docs/index.md 与站点导航。

- 2026-12-26：将 NumPy、Pandas 两篇笔记从「大数据」模块移至 Python 模块（docs/python/numpy.md、docs/python/pandas.md），Python 索引与侧边栏新增「数据分析基础库」分组，Python 首页卡片增至 7 篇；大数据模块改为「整理中」占位页，导航改为单项入口。影响范围为 docs/python、docs/bigdata、docs/index.md、站点导航与侧边栏。

- 2026-12-26：新增 Python、运维与云原生、大数据与数据分析、Java 后端四个独立模块（docs/python、docs/ops、docs/bigdata、docs/java）：Python 5 篇（基础编程、高级编程、网络与并发编程、聊天室代码拆解、聊天室运行流程走查），运维 2 篇（Docker & K8s 知识总结、速查笔记），大数据 2 篇（NumPy、Pandas），Java 为「整理中」占位页；面试题库新增《面试真题整理 75 题》（docs/interview/real-questions.md）。首页入口改为 Python / 运维 / 大数据 / AI / Java 五类分类卡片（彩色图标、强调色边框、子条目列表、暗色模式适配），导航与侧边栏同步重构。影响范围为 docs/index.md、docs/.vitepress/theme/KnowledgeHome.vue、docs/.vitepress/config.mts 及新增模块目录。

- 2026-12-26：新增独立模块《Agent Loop & Loop Engineering》（docs/agent-loop/index.md）：按标题层级重新编排为单 H1 + 5 章 H2 + 小节 H3/H4，6 张配图本地化至 docs/public/agent-loop/images，导航、侧边栏与首页加入入口。影响范围为 docs/agent-loop、站点导航与首页。

- 2026-12-26：替换《基于 Harness Engineering 架构的企业实战项目》（docs/openclaw/harness-project.md）为本地导出版：修正标题层级为单 H1 + 第一~第五 H2，24 张飞书外链图片全部改为 docs/public/openclaw/images 本地图片。影响范围为 docs/openclaw/harness-project.md 与 docs/public/openclaw/images。

- 2026-12-25：文档左侧「本页目录」改为可折叠标题树（theme/TocTree.vue、TocItem.vue、Layout.vue）：按 H1~H6 层级嵌套显示全部标题，带展开/折叠箭头与层级引导线，滚动时自动高亮并展开当前章节，标题单行省略悬停显示全文；目录栏加宽至 240px，替换 VitePress 默认平面目录。影响范围为全站文档页目录与主题样式。

- 2026-12-25：修正《OpenClaw 企业实战》文档标题层级：仅保留文档标题为一级标题，第一章至第十章降为二级标题，小节顺次下移一级并补正「第八章」章节名，章节标题现可正常显示在本页目录中。影响范围为 docs/openclaw/index.md。

- 2026-12-25：面试考核题库按 8 个一级大标题拆分为独立篇章（docs/interview/01-overview.md ~ 08-multimodal-ragas.md），index.md 改为分类导航页；右侧章节导航改为指向各篇；左侧本页目录长标题单行缩略并悬停显示全文。影响范围为 docs/interview、侧边栏配置与主题样式/脚本。

- 2026-12-25：面试考核模块右侧章节导航按文档 8 个一级大标题分组，并链接到对应锚点。影响范围为站点侧边栏配置。

- 2026-12-25：新增《模拟考核问题深度解析与面试参考答案》文档至 docs/interview/index.md，涵盖 7 大模块 86 道题目；导航、侧边栏与首页加入「面试考核题库」入口，并修正站外文件链接与公式排版。影响范围为 docs/interview、站点导航、首页与侧边栏。

- 2026-12-24：桌面端将章节导航移至右侧、本页目录移至左侧。影响范围为文档阅读布局，移动端导航保持原样。

- 2026-12-24：修正正文宽度被 VitePress 默认样式限制的问题，将桌面正文上限提升至 1200px，扩大宽屏布局范围。影响范围为文档阅读页。

- 2026-12-24：加宽桌面文档正文，收窄目录栏并优化宽屏空间分配。影响范围为文档阅读布局，移动端布局保持不变。

- 2026-12-24：首页新增「OpenClaw 企业实战」入口卡片，并为奇数个卡片时的末项补齐整行。影响范围为首页入口区。

- 2026-12-24：将携程与两篇 RAG 项目正文归入对应栏目，移除引入转接和根目录排除配置，清理站点检查截图与报告及空资源目录。影响范围为 docs 文档结构与站点配置，页面地址保持不变。

- 2026-12-24：新增《从Agent到手撕OpenClaw的企业实战》文档与 33 张配图，导航和侧边栏加入「OpenClaw 企业实战」入口。影响范围为 docs/openclaw、docs/public/openclaw、站点导航与侧边栏。

- 2026-12-24：调整文档目录底部渐隐，使其自然融入页面背景。影响范围为文档目录侧栏。

- 2026-12-24：调整首页介绍区与学习入口布局，适配窄屏单列显示并完善键盘焦点样式。影响范围为首页。
- 2026-12-24：为站点加入 Claude 风格暖米白与陶土橙背景及主题配色，适配深色模式。影响范围为全站视觉主题。

- 2026-12-24：移除首页“浏览 RAG 项目”按钮，保留 RAG 项目卡片。影响范围为首页操作区。
- 2026-12-24：新增项目约束文档，明确知识库维护、修改备注、GitHub 提交和站点构建流程。影响范围为项目维护流程。
