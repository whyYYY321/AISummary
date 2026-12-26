# 运维与云原生

本模块将 Docker 与 Kubernetes 拆分为独立分册：Docker 侧重单机容器化（镜像、数据卷、Dockerfile、Compose），Kubernetes 侧重集群编排（集群架构、核心资源对象与常用命令），另附速查笔记与面试真题。

## 笔记目录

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
| Docker & K8s 面试真题 | 部署、容器与云原生 9 道高频面试题（Q1–Q9）：传统部署痛点、Docker 与 K8s 区别、K8s 集群架构与核心资源对象、Docker 三大组成部分、`docker run` 参数、Volume 访问流程、虚拟机组成、工程化管理 | [开始阅读](./interview.md) |

## 学习路径

1. 先读《Docker 知识总结》第 1~4 章，掌握单机容器化：镜像 → 容器 → 卷 → Dockerfile → Compose。
2. 再读《Kubernetes 知识总结》第 1~3 章，理解从单机编排到集群编排的动机，以及 K8s 控制平面、工作节点与各类资源对象。
3. 考前用《Docker 速查笔记》《K8s 速查笔记》和两篇总结的「易错点」「知识点辨析」「命令速查」快速过一遍。
4. 最后用《Docker & K8s 面试真题》自测，遮住答案口述后再对照参考答案。
