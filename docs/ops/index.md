# 运维与云原生

本模块覆盖 Linux 与 Shell 基础、Docker 单机容器化与 Kubernetes 集群编排：Linux 部分提供命令分类总结与一页速查表，Shell 部分覆盖脚本语法与大数据集群实战；Docker 侧重镜像、数据卷、Dockerfile 与 Compose，Kubernetes 侧重集群架构、核心资源对象与常用命令，另附速查笔记与面试真题。

## 笔记目录

### Linux 与 Shell

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| Linux 命令分类总结 | 基础与系统信息、关机重启、文件与目录、查看文件、Vi / Vim、文件传输、归档压缩、磁盘、网络、日期时间、用户组与权限、管道与重定向、进程管理、软件安装、systemd 服务、文本处理三剑客、定时任务、开机自启 | [开始阅读](./linux.md) |
| Linux 命令速查表 | 一页版常用命令速查：文件目录、查看文件、Vim、传输、压缩、网络、权限、重定向、进程、服务、三剑客、定时任务 | [开始阅读](./linux-ref.md) |
| Shell 脚本编程知识总结 | Shell 概述与第一个脚本、基础语法、字符串与数组、高级语法（条件判断 / 循环 / 函数）、大数据集群 Shell 实战、易错点与辨析 | [开始阅读](./shell.md) |

### Docker

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| Docker 知识总结 | 镜像与容器、三大组成部分、Volumes 生命周期、Dockerfile、Compose、易错点辨析、命令速查 | [开始阅读](./docker.md) |
| Docker 速查笔记 | 精简版复习清单：概述、虚拟机对比、Volume、Dockerfile、Compose | [开始阅读](./docker-ref.md) |

### Kubernetes (K8s)

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| Kubernetes 知识总结 | 从 Docker 到集群编排的动机、控制平面与工作节点、核心资源对象（Pod / Deployment / StatefulSet / Service / Namespace / ConfigMap & Secret / PV & PVC / Ingress）、易错点辨析、kubectl 命令速查 | [开始阅读](./k8s.md) |
| K8s 速查笔记 | 精简版复习清单：概述、集群架构、核心资源对象 | [开始阅读](./k8s-ref.md) |

### 面试真题

| 篇目 | 主题 | 入口 |
| --- | --- | --- |
| Linux & Shell 面试真题 | Linux 与 Shell 10 道高频面试题（Q1–Q10）：常用命令、创建用户与用户组、文件归属与权限、环境变量配置、软件安装方式、系统版本选择、SSH 免密、Shell 执行方式与脚本后缀、进程查看与终止 | [开始阅读](./linux-interview.md) |
| Docker & K8s 面试真题 | 部署、容器与云原生 9 道高频面试题（Q1–Q9）：传统部署痛点、Docker 与 K8s 区别、K8s 集群架构与核心资源对象、Docker 三大组成部分、`docker run` 参数、Volume 访问流程、虚拟机组成、工程化管理 | [开始阅读](./interview.md) |

## 学习路径

1. 先读《Linux 命令分类总结》，按分类建立命令索引，再用《Linux 命令速查表》快速复习常用命令。
2. 接着读《Shell 脚本编程知识总结》，重点掌握执行方式、变量与引号、条件判断、循环、函数以及集群启停脚本实战。
3. 再读《Docker 知识总结》第 1~4 章，掌握单机容器化：镜像 → 容器 → 卷 → Dockerfile → Compose。
4. 然后读《Kubernetes 知识总结》第 1~3 章，理解从单机编排到集群编排的动机，以及 K8s 控制平面、工作节点与各类资源对象。
5. 考前用两篇速查笔记与各总结的「易错点」「知识点辨析」「命令速查」快速过一遍。
6. 最后用《Linux & Shell 面试真题》《Docker & K8s 面试真题》自测，遮住答案口述后再对照参考答案。
