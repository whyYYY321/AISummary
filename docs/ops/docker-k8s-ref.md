# Docker & K8s 速查笔记

## 1. Docker

### 1.1 概述

Docker 是一个用于 **构建 (build)、运行 (run)、传送 (share)** 应用程序的平台

### 1.2 虚拟机 vs 容器

**虚拟机：**

物理服务器之上通过 Hypervisor 虚拟化，**每一台虚拟机都自带完整独立操作系统**，每个虚拟机包含自己的应用程序、依赖包软件库。

缺点：资源开销大，操作系统重复占用资源，启动慢。

**容器：**

多个容器**共享宿主机操作系统内核**，每个容器只打包自身应用、依赖包软件库，**不需要自带完整操作系统**。

优点：轻量、启动速度快、资源占用小。

Docker 分为三大部分：客户端 Client、服务端 Docker Host、仓库 Registry

- **客户端 Client**：
  - 执行 docker 命令的地方，常用命令：
    - docker run ：运行容器
    - docker build ：构建镜像
    - docker pull ：拉取镜像
- **服务端 Docker Host**
  - docker daemon ：Docker 守护进程，接收客户端命令做实际处理
  - images ：镜像文件，比如 mysql、alpine、redis、nginx、ubuntu 等镜像
  - containers ：镜像运行之后生成的运行实例，一个镜像可以启动多个容器
- **仓库 Registry**
- 公共镜像仓库，存放各种现成镜像（alpine、redis、ubuntu、nginx、mongoDB 等），daemon 可以从仓库拉取镜像，也可以推送本地镜像到仓库。

镜像类比菜谱，容器类比按照菜谱做出来的饭菜：

- 镜像 (image)：静态模板（菜谱），只读
- 容器 (container)：镜像运行出来的运行实例（做好的饭菜），可读写； 同一个镜像可以实例化出多个容器

### 1.3 Docker Volumes

Volumes 表示逻辑卷，逻辑卷是 Docker 中用来存储数据的。

Docker 容器中的数据是不会持久化的，Volumes 可以把容器中的目录或者指定路径映射到宿主机的某一个目录或者位置上，这样就可以将数据保存到宿主机的磁盘上，实现了数据的持久化。

```shell
# 创建卷 mydata
docker volume create mydata
# 挂载卷 mydata 启动容器 nginx
docker run -d -v mydata:/data nginx
# 删除容器（mydata卷数据还在！）
docker rm -f 容器id
# 删除卷（数据彻底清除）
docker volume rm mydata
```

### 1.4 Dockerfile 制作镜像流程

Step‑1：编写 Dockerfile 文件，定义镜像构建规则。

Step‑2：基于 Dockerfile 执行 docker build ，构建出镜像。

Step-3：基于镜像执行 docker run ，创建并运行容器。

### 1.5 Docker Compose

使用 docker‑compose.yml 配置文件，一次性编排管理多个容器

```yaml
# docker-compose.yml 示例
version: '3.8'
services:
  # PostgreSQL数据库服务
 postgres:
   image: postgres:16
   container_name: postgres16
    # 端口映射：宿主机端口:容器内端口
   ports:
     - "5432:5432"
    # 环境变量：对应原案例的数据库名、密码
   environment:
     POSTGRES_PASSWORD: postgres123
     POSTGRES_DB: langgraph_db
    # 数据卷挂载：持久化数据库数据
   volumes:
     - postgres_data:/var/lib/postgresql/data
    # 共享内存大小，对应原案例--shm-size参数
   shm_size: 256mb
    # 重启策略：异常退出自动重启，手动停止则不重启
   restart: unless-stopped
# 声明数据卷，由Docker统一管理生命周期
volumes:
 postgres_data:
   driver: local
```

```shell
# 常用 Compose 操作命令
# 后台启动所有服务
docker compose up -d
# 查看服务运行状态
docker compose ps
# 查看PostgreSQL服务实时日志
docker compose logs -f postgres
# 停止并删除容器（默认不删除数据卷，数据保留）
docker compose down
# 停止并删除容器 + 数据卷（数据永久删除）
docker compose down -v
```









## 2. Kubernetes(K8s)

### 2.1 概述

1. Docker：负责打包镜像、单机运行容器。
2. Docker Compose：单机编排，管理一台机器上多个容器，适合开发、测试环境，**不支持多机器集群**，缺少自愈、自动扩缩容、服务发现能力。
3. K8s：**分布式集群编排系统**，可以跨多台服务器管理容器，面向生产环境，解决多机器高可用、故障自愈、弹性伸缩、灰度发布等问题。

### 2.2 K8s 集群架构

#### 2.2.1 控制平面（Control Plane，集群大脑）

- kube‑apiserver：集群唯一入口，所有 kubectl 命令、集群内部组件全部通过它交互；负责认证鉴权、校验配置，读写 etcd 数据库，是集群网关。
- etcd：分布式键值数据库，集群的 “记忆”，存储集群全部状态数据（Pod、Service、节点信息），只有 apiserver 可以读写 etcd，生产环境高可用部署至少 3 个实例。
- kube‑scheduler：调度器，监听未分配节点的 Pod，根据节点 CPU、内存、亲和性等策略，把 Pod 调度到最合适的Worker 节点上运行。
- kube‑controller‑manager：控制器管理器，一堆控制器集合，调和循环：不断对比集群期望状态和实际状态，自动修复差异。 例如：副本控制器检测 Pod 数量不足，自动新建 Pod；节点故障控制器检测节点宕机，把 Pod 迁移到其他节点。

#### 2.2.2 工作节点（Worker Node，运行业务容器）

- kubelet：节点代理，接收 apiserver 指令，管理本机 Pod 生命周期（创建、停止容器），上报 Pod 状态给控制平面
- kube‑proxy：网络代理，维护 Service 网络规则，实现集群内部负载均衡、服务发现，转发流量到后端 Pod
- CRI 容器运行时：如 containerd/docker，真正负责拉取镜像、运行容器

### 2.3 K8s 核心资源对象

#### 2.3.1 Node

一个节点就是一个物理机或者虚拟机。

#### 2.3.2 Pod （最小调度单元）

Pod 是 K8s 最小可调度单元，**一个** **Pod** **内部可以运行** **1** **个或多个容器**，Pod 内容器共享网络、存储。

特点：

1. 一个 Pod 相当于一组强绑定的容器，一起调度、一起消亡
2. PodIP 集群内部可访问，但 Pod 销毁重建 IP 会改变，不能直接用来对外提供服务

#### 2.3.3 Deployment（无状态应用管理，生产最常用）

Deployment 用于管理**无状态应用**（前端、SpringBoot 后端这类，不依赖本地磁盘数据），间接管理 Pod，能力：

1. 指定副本数，保证集群一直运行对应数量 Pod；
2. **滚动更新**：升级镜像，逐步替换 Pod，业务不中断；
3. **回滚**：新版本出问题，一键回退旧版本；
4. 故障自愈：Pod 挂掉，自动新建 Pod 补齐副本数。

> StatefulSet，用于有状态应用（MySQL、Redis），给 Pod 稳定网络标识、稳定存储。

#### 2.3.4 Service（服务，固定访问入口 + 负载均衡）

Pod 会频繁重建销毁，IP 一直在变。**Service** **给一组** **Pod** **提供稳定不变访问地址，内置负载均衡**，通过标签 selector匹配后端 Pod，自动转发流量到后端健康 Pod。

| 类型                  | 作用                                                         |
| --------------------- | ------------------------------------------------------------ |
| **ClusterIP（默认）** | 集群内部访问，集群内其他 Pod / 服务调用，**不能外网访问**    |
| **NodePort**          | 每个节点打开同一个静态端口，通过 `节点IP:NodePort` 外部访问服务 |
| **LoadBalancer**      | 云厂商负载均衡，分配独立公网 IP 对外访问                     |
| **ExternalName**      | 把集群内 Service 映射为外部域名（CNAME 解析），**不做流量代理、不分配集群 IP** |

#### 2.3.5 Namespace 命名空间

集群逻辑隔离，相当于集群内部虚拟分区，把同一集群的资源分组隔离，避免资源重名冲突。

- K8s 自带默认 namespace：

  - default ：不指定 namespace 的资源默认放这里

  - kube-system ：k8s 系统组件

  - kube-public ：公共资源

- 业务自定义：dev 开发环境、test 测试环境、prod 生产环境，一套集群跑多套环境，互相隔离。

#### 2.3.6 ConfigMap & Secret（配置管理）

把配置和容器镜像解耦，配置不写死在镜像内部。

- **ConfigMap**：存放普通非敏感配置，数据库地址、超时参数、配置文件。明文存储
- **Secret**：存放敏感信息，数据库密码, token, 密钥；内容仅 Base64 编码，**不是加密**，生产建议配合安全组件加强防护

#### 2.3.7 PV & PVC 持久化存储

Pod 删除后容器内部数据全部丢失。

PV (PersistentVolume)：集群提供存储资源（硬盘、云盘）；

PVC (PersistentVolumeClaim)：Pod 申请存储，声明需要多大存储，K8s 自动绑定 PV，挂载到 Pod，Pod 销毁数据保留，实现持久化存储。

#### 2.3.8 Ingress

Service (NodePort/LoadBalancer) 对外访问有局限。Ingress 提供**HTTP/HTTPS** **七层路由**，统一域名入口，根据域名、路径转发到不同 Service，实现域名访问、SSL 证书。
