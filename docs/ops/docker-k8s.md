# Docker & K8s 知识总结 - 2026-11-03

---

## 1. Docker 核心概念 ★

### 1.1 Docker 是什么

Docker 是一个用于**构建（build）、运行（run）、传送（share）应用程序**的平台。它把**应用和依赖的运行环境一起打包**，使「在我机器上能跑」变成「在哪都能跑」。

三个动词对应三条主线：

| 动作    | 做的事           | 对应产物      |
| ----- | ------------- | --------- |
| build | 按规则打出镜像       | image     |
| run   | 用镜像启动容器       | container |
| share | 把镜像推到仓库、从仓库拉取 | registry  |

### 1.2 虚拟机 vs 容器

**虚拟机**：物理服务器之上通过 Hypervisor 做虚拟化，**每一台虚拟机都自带完整独立的操作系统**，里面各自装应用程序和依赖库。

- 缺点：资源开销大、操作系统被重复占用、启动慢（分钟级）。

**容器**：多个容器**共享宿主机操作系统内核**，每个容器只打包自己的应用和依赖库，**不需要自带完整操作系统**。
[聊天室运行流程走查](/python/chatroom-flow)
- 优点：轻量、启动快（秒级）、资源占用小。

一句话记法：**虚拟机虚拟的是硬件，容器虚拟的是操作系统之上的运行环境。**

### 1.3 Docker 的三大组成部分

| 部分                  | 角色              | 关键内容                                                                                             |
| ------------------- | --------------- | ------------------------------------------------------------------------------------------------ |
| **客户端 Client**      | 执行 docker 命令的地方 | `docker run` 运行容器、`docker build` 构建镜像、`docker pull` 拉取镜像                                         |
| **服务端 Docker Host** | 真正干活的一侧         | `docker daemon` 守护进程接收命令并处理；`images` 镜像文件（mysql、alpine、redis、nginx、ubuntu）；`containers` 镜像运行后的实例 |
| **仓库 Registry**     | 存放现成镜像          | 公共仓库（alpine、redis、ubuntu、nginx、mongoDB 等），daemon 可拉取，也可把本地镜像推上去                                  |

### 1.4 镜像 vs 容器

类比：**镜像像菜谱，容器像照菜谱做出来的饭菜。**

- **镜像（image）**：静态模板，**只读**。
- **容器（container）**：镜像运行出来的实例，**可读写**；同一个镜像可以实例化出多个容器。

所以「一个镜像 → 多个容器」是常态，容器里改的东西不会回写镜像。

---

## 2. 数据持久化：Docker Volumes ★

### 2.1 为什么要 Volumes

Docker 容器里的数据是**不持久化**的：容器一删，内部文件系统随之消失。

Volumes（逻辑卷）把容器中的目录或指定路径**映射到宿主机**的某个目录或位置，数据落到宿主机磁盘上，从而实现持久化。

### 2.2 完整生命周期验证

```shell
# 创建卷 mydata
docker volume create mydata
# 挂载卷 mydata 启动容器 nginx
docker run -d -v mydata:/data nginx
# 删除容器（mydata 卷数据还在！）
docker rm -f 容器id
# 删除卷（数据彻底清除）
docker volume rm mydata
```

这段四步是本节的考点：**删容器 ≠ 删数据，删卷才删数据**。卷的生命周期独立于容器。

### 2.3 `-v` 的两种写法

| 写法 | 类型 | 数据实际位置 | 特点 |
|------|------|--------------|------|
| `-v mydata:/data` | 具名卷（named volume） | 由 Docker 统一管理（Linux 上在 `/var/lib/docker/volumes/`） | 跨平台一致，推荐正式使用 |
| `-v /host/abs/path:/data` | 绑定挂载（bind mount） | 你指定的宿主机绝对路径 | 路径直观，适合开发时挂源码 |

前者写的是**卷名**，后者写的是**宿主机绝对路径**——冒号左边是否以 `/` 开头，是区分二者的直接标志。

---

## 3. Dockerfile 制作镜像流程 ★

### 3.1 三步流程

1. **Step-1**：编写 `Dockerfile` 文件，定义镜像构建规则。
2. **Step-2**：基于 Dockerfile 执行 `docker build`，构建出镜像。
3. **Step-3**：基于镜像执行 `docker run`，创建并运行容器。

```shell
docker build -t myapp:1.0 .
docker run -d -p 8080:8080 --name myapp myapp:1.0
```

`build` 的最后一个参数 `.` 是**构建上下文（build context）**，不是 Dockerfile 的路径；Dockerfile 默认取上下文根目录下的 `Dockerfile`。

### 3.2 常用指令

| 指令 | 作用 |
|------|------|
| `FROM` | 指定基础镜像，必须是第一条有效指令 |
| `WORKDIR` | 设置后续指令的工作目录 |
| `COPY` / `ADD` | 把构建上下文里的文件复制进镜像（`COPY` 更可控，优先使用） |
| `RUN` | 构建阶段执行命令，**每条 RUN 生成一层镜像** |
| `ENV` | 设置环境变量 |
| `EXPOSE` | 声明容器监听端口（**仅声明，不做端口映射**） |
| `CMD` / `ENTRYPOINT` | 容器启动时执行的命令，`ENTRYPOINT` 更固定、`CMD` 可被 `docker run` 后面的参数覆盖 |

---

## 4. Docker Compose ★

### 4.1 作用

用一份 `docker-compose.yml` 配置文件，**一次性编排管理多个容器**，不用手写一长串 `docker run`。

### 4.2 配置文件逐项拆解

```yaml
# docker-compose.yml 示例
version: '3.8'
services:
  # PostgreSQL 数据库服务
  postgres:
    image: postgres:16
    container_name: postgres16
    # 端口映射：宿主机端口:容器内端口
    ports:
      - "5432:5432"
    # 环境变量：数据库名、密码
    environment:
      POSTGRES_PASSWORD: postgres123
      POSTGRES_DB: langgraph_db
    # 数据卷挂载：持久化数据库数据
    volumes:
      - postgres_data:/var/lib/postgresql/data
    # 共享内存大小，对应 docker run 的 --shm-size 参数
    shm_size: 256mb
    # 重启策略：异常退出自动重启，手动停止则不重启
    restart: unless-stopped
# 声明数据卷，由 Docker 统一管理生命周期
volumes:
  postgres_data:
    driver: local
```

几个容易看漏的点：

- `services` 下面是**每个容器的定义**，`volumes` 是**顶层声明**，两者缩进层级不同，混在一起会直接解析失败。
- `ports` 的顺序是 `宿主机:容器`，写反了会映射到意料之外的端口。
- 顶层声明了 `postgres_data`，`services` 里才能用 `postgres_data:/var/lib/postgresql/data` 引用它。
- `restart: unless-stopped` 与 `always` 的差别在「手动停止后还会不会自己起来」。

### 4.3 常用命令

```shell
# 后台启动所有服务
docker compose up -d
# 查看服务运行状态
docker compose ps
# 查看 PostgreSQL 服务实时日志
docker compose logs -f postgres
# 停止并删除容器（默认不删除数据卷，数据保留）
docker compose down
# 停止并删除容器 + 数据卷（数据永久删除）
docker compose down -v
```

`down` 与 `down -v` 的区别就是**数据留不留**，这是最容易误伤生产数据的一条命令。

---

## 5. 从 Docker 到 K8s：为什么需要集群编排 ★★

| 层级                 | 能力                       | 局限                                     |
| ------------------ | ------------------------ | -------------------------------------- |
| **Docker**         | 打包镜像、单机运行容器              | 只管一台机器                                 |
| **Docker Compose** | 单机编排，管理一台机器上多个容器         | 适合开发、测试环境；**不支持多机器集群**；缺少自愈、自动扩缩容、服务发现 |
| **Kubernetes**     | **分布式集群编排系统**，跨多台服务器管理容器 | 面向生产环境，解决多机器高可用、故障自愈、弹性伸缩、灰度发布         |

递进关系记法：**单容器 → 单机多容器 → 多机集群**，K8s 补的正是 Compose 缺的那几块（跨节点调度、自愈、弹性、服务发现）。

---

## 6. K8s 集群架构 ★★

### 6.1 控制平面（Control Plane，集群大脑）

| 组件 | 职责 |
|------|------|
| **kube-apiserver** | 集群唯一入口，所有 `kubectl` 命令和集群内部组件全部通过它交互；负责认证鉴权、校验配置、读写 etcd，是集群网关 |
| **etcd** | 分布式键值数据库，集群的「记忆」，存储全部状态数据（Pod、Service、节点信息）；只有 apiserver 能读写；生产环境高可用至少 3 个实例 |
| **kube-scheduler** | 调度器，监听尚未分配节点的 Pod，按 CPU、内存、亲和性等策略把 Pod 调度到最合适的 Worker 节点 |
| **kube-controller-manager** | 控制器管理器，一堆控制器的集合；核心是**调和循环**：不断对比「期望状态」与「实际状态」并自动修复差异 |

举个例子：副本控制器发现 Pod 数量不足会补建 Pod；节点故障控制器发现节点宕机，会把 Pod 迁移到其他节点。

### 6.2 工作节点（Worker Node，运行业务容器）

| 组件 | 职责 |
|------|------|
| **kubelet** | 节点代理，接收 apiserver 指令，管理本机 Pod 生命周期（创建、停止容器），并上报 Pod 状态 |
| **kube-proxy** | 网络代理，维护 Service 的网络规则，实现集群内部负载均衡与服务发现，把流量转发到后端 Pod |
| **CRI 容器运行时** | 如 containerd / docker，真正负责拉取镜像、运行容器 |

### 6.3 一次 `kubectl apply` 的流转

```
kubectl → kube-apiserver（认证、鉴权、校验）→ 写入 etcd
                              ↓
        kube-scheduler 发现未调度 Pod → 选定节点 → 回写 apiserver
                              ↓
        目标节点 kubelet 收到指令 → 通过 CRI 拉起容器 → 上报状态
                              ↓
        kube-controller-manager 持续对比期望/实际，发现偏差就修正
```

---

## 7. K8s 核心资源对象 ★★★

### 7.1 Node

一个节点就是一个物理机或者虚拟机。

### 7.2 Pod（最小调度单元）

Pod 是 K8s **最小可调度单元**，一个 Pod 内部可以运行 **1 个或多个容器**，Pod 内容器共享网络、存储。

两个关键特点：

1. 一个 Pod 相当于一组强绑定的容器，**一起调度、一起消亡**。
2. Pod IP 在集群内部可访问，但 **Pod 销毁重建后 IP 会改变**，不能直接用来对外提供服务。

### 7.3 Deployment（无状态应用管理，生产最常用）

用于管理**无状态应用**（前端、SpringBoot 后端这类不依赖本地磁盘数据的服务），不直接管 Pod，而是**间接管理**：

1. 指定副本数，保证集群一直运行对应数量的 Pod；
2. **滚动更新**：升级镜像时逐步替换 Pod，业务不中断；
3. **回滚**：新版本出问题可一键回退旧版本；
4. **故障自愈**：Pod 挂掉自动新建，补齐副本数。

层级关系是 `Deployment → ReplicaSet → Pod`：每次更新镜像会生成新的 ReplicaSet，旧 ReplicaSet 保留下来就是为了回滚。

### 7.4 StatefulSet（有状态应用）

用于**有状态应用**（MySQL、Redis），给 Pod 稳定的网络标识和稳定的存储。

与 Deployment 的根本区别：Pod 有了「身份」，重建后名字、网络标识、存储都还是原来那套。

### 7.5 Service（服务，固定访问入口 + 负载均衡）

Pod 会频繁重建销毁、IP 一直在变，所以需要一层稳定入口。**Service 给一组 Pod 提供固定不变的访问地址，并内置负载均衡**，通过标签 `selector` 匹配后端 Pod，自动把流量转发到健康 Pod。

| 类型 | 作用 |
|------|------|
| **ClusterIP（默认）** | 集群内部访问，供集群内其他 Pod / 服务调用，**不能外网访问** |
| **NodePort** | 每个节点打开同一个静态端口，通过 `节点IP:NodePort` 从外部访问服务 |
| **LoadBalancer** | 云厂商负载均衡，分配独立公网 IP 对外访问 |
| **ExternalName** | 把集群内 Service 映射为外部域名（CNAME 解析），**不做流量代理、不分配集群 IP** |

### 7.6 最小可用示例：Deployment + Service

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-demo
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx-demo
  template:
    metadata:
      labels:
        app: nginx-demo
    spec:
      containers:
        - name: nginx
          image: nginx:1.25
          ports:
            - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: nginx-demo-svc
spec:
  type: ClusterIP
  selector:
    app: nginx-demo      # 必须与 Pod 的 labels 对上，否则后端为空
  ports:
    - port: 80
      targetPort: 80
```

`Deployment.spec.selector.matchLabels` 与 `template.metadata.labels` 必须一致，`Service.spec.selector` 也要能匹配到 Pod 的标签——**标签对不上是「Service 访问不通」的第一大原因**。

### 7.7 Namespace（命名空间）

集群的逻辑隔离，相当于集群内部的虚拟分区，把同一集群的资源分组，避免资源重名冲突。

K8s 自带的默认命名空间：

| 命名空间 | 用途 |
|----------|------|
| `default` | 不指定 namespace 的资源默认放这里 |
| `kube-system` | K8s 系统组件 |
| `kube-public` | 公共资源 |

业务侧通常按环境自定义：`dev` 开发、`test` 测试、`prod` 生产，一套集群跑多套环境、互相隔离。

### 7.8 ConfigMap & Secret（配置管理）

作用是把**配置与镜像解耦**，配置不写死在镜像内部。

| 对象 | 存什么 | 存储方式 |
|------|--------|----------|
| **ConfigMap** | 普通非敏感配置：数据库地址、超时参数、配置文件 | 明文 |
| **Secret** | 敏感信息：数据库密码、token、密钥 | 内容仅 **Base64 编码，不是加密**；生产建议配合安全组件加强防护 |

两者都可以用「挂载成文件」或「注入成环境变量」两种方式给容器使用。

### 7.9 PV & PVC（持久化存储）

Pod 删除后容器内部数据全部丢失，所以要靠存储对象。

| 对象 | 是谁的视角 | 作用 |
|------|-----------|------|
| **PV（PersistentVolume）** | 集群 | 集群提供的存储资源（硬盘、云盘） |
| **PVC（PersistentVolumeClaim）** | Pod | Pod 申请存储，声明需要多大空间 |

流程：PVC 声明容量 → K8s 自动绑定满足条件的 PV → 挂载到 Pod。这样 **Pod 销毁后数据依然保留**，重建的 Pod 重新挂同一个 PVC 就能接上。

### 7.10 Ingress

Service（NodePort / LoadBalancer）对外访问有局限。Ingress 提供 **HTTP/HTTPS 七层路由**，作为统一域名入口，按域名、路径把请求转发到不同 Service，实现域名访问与 SSL 证书管理。

需要配套 **Ingress Controller**（如 nginx-ingress）才真正生效——Ingress 只是一份路由规则，不是流量入口本身。

### 7.11 资源对象关系速览

```
用户请求
   ↓ 域名 / 路径
Ingress（七层路由）
   ↓
Service（固定 VIP + 负载均衡，靠 selector 选 Pod）
   ↓
Pod（1..N 个容器，共享网络与存储）
   ↓
容器（CRI 运行时拉起）

管理关系：Deployment → ReplicaSet → Pod
存储关系：Pod → PVC → PV → 实际磁盘
配置关系：Pod ← ConfigMap / Secret
隔离关系：Namespace 包住以上所有资源
```

---

## 8. 易错与薄弱点 ★★

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| 以为删容器会丢卷数据 | 删容器后卷仍在，需 `docker volume rm` 才清除 | 用 `docker rm` 清理数据 | 卷的生命周期独立于容器 |
| 用 `down` 清环境却保留脏数据 | 要重置数据用 `docker compose down -v` | 反复 `up -d` 后发现旧数据还在 | `down` 默认不删数据卷 |
| 把 Pod IP 当服务地址 | 对外统一走 Service / Ingress | 客户端硬编码 Pod IP | Pod 重建后 IP 必然变化 |
| 认为 Secret 是加密的 | Secret 只是 Base64 编码，需额外加密方案 | 把 Secret 当保险箱直接提交到 Git | Base64 可逆，等同于明文 |
| 用 Deployment 跑 MySQL | 有状态应用用 StatefulSet | 数据库容器重启后数据/身份错乱 | Deployment 的 Pod 无稳定标识与存储 |
| Service 建好却访问不通 | 检查 `selector` 与 Pod `labels` 是否匹配 | 只看 Service 不看标签 | Service 靠标签选 Pod，标签不对后端为空 |
| ClusterIP 想直接对外 | 对外用 NodePort / LoadBalancer / Ingress | 外网访问 ClusterIP 失败 | ClusterIP 只在集群内部可达 |
| `EXPOSE` 当成端口映射 | `EXPOSE` 只声明，映射用 `-p` 或 compose 的 `ports` | 以为写了 EXPOSE 就能外部访问 | 声明与实际发布是两件事 |
| 写了 Ingress 就以为能访问 | 必须部署 Ingress Controller | 规则生效但流量进不来 | Ingress 只是路由规则 |

---

## 9. 知识点辨析

### 9.1 虚拟机 vs 容器

| 维度 | 虚拟机 | 容器 |
|------|--------|------|
| 虚拟化层次 | 硬件层（Hypervisor） | 操作系统层 |
| 是否自带 OS | 每台都带完整独立 OS | 共享宿主机内核，不带 OS |
| 资源开销 | 大（OS 重复占用） | 小 |
| 启动速度 | 慢（分钟级） | 快（秒级） |
| 隔离强度 | 强（硬件级） | 较弱（内核共享） |
| 典型场景 | 需要异构 OS、强隔离 | 微服务、快速交付、弹性伸缩 |

### 9.2 镜像 vs 容器

| 维度 | 镜像 image | 容器 container |
|------|-----------|----------------|
| 本质 | 静态模板（菜谱） | 运行实例（做好的饭菜） |
| 读写 | 只读 | 可读写（写时复制层） |
| 数量关系 | 一个镜像 | 可实例化多个容器 |
| 生命周期 | 长期存放于仓库/本地 | 随启停创建销毁 |

### 9.3 具名卷 vs 绑定挂载

| 维度 | `-v 卷名:/path` | `-v /宿主机绝对路径:/path` |
|------|-----------------|---------------------------|
| 管理方 | Docker | 用户自己 |
| 位置 | Docker 数据目录下 | 任意宿主机路径 |
| 可移植性 | 好 | 依赖宿主机目录结构 |
| 适用 | 生产数据持久化 | 开发时挂源码、配置文件 |

### 9.4 Docker Compose vs Kubernetes

| 维度 | Docker Compose | Kubernetes |
|------|----------------|------------|
| 范围 | 单机多容器 | 多机集群 |
| 定位 | 开发、测试环境 | 生产环境 |
| 自愈 | 弱（依赖 restart 策略） | 强（控制器调和循环） |
| 扩缩容 | 手动 | 声明式，可弹性伸缩 |
| 服务发现 | 靠 Compose 内置网络与 DNS | Service + kube-proxy |
| 学习成本 | 低 | 高 |

### 9.5 Deployment vs StatefulSet

| 维度 | Deployment | StatefulSet |
|------|-----------|-------------|
| 应用类型 | 无状态（前端、后端 API） | 有状态（MySQL、Redis、ZK） |
| Pod 标识 | 随机名，可互换 | 稳定序号名（`-0`、`-1`…） |
| 存储 | 一般不绑定固定卷 | 每个 Pod 绑定自己的 PVC |
| 启停顺序 | 无序，可并行 | 有序，逐个启动/停止 |
| 典型用途 | 滚动更新、灰度发布 | 主从、集群类中间件 |

### 9.6 Service 四种类型

| 类型 | 可达范围 | 是否需要外部设施 | 典型用途 |
|------|----------|------------------|----------|
| ClusterIP | 仅集群内部 | 否 | 内部服务互调 |
| NodePort | 集群外（节点 IP + 端口） | 否 | 测试、临时对外 |
| LoadBalancer | 集群外（独立公网 IP） | 云厂商 LB | 生产对外服务 |
| ExternalName | —— | DNS | 把集群内名字指向外部域名 |

### 9.7 ConfigMap vs Secret

| 维度 | ConfigMap | Secret |
|------|-----------|--------|
| 内容 | 非敏感配置 | 密码、token、证书 |
| 存储形式 | 明文 | Base64 编码 |
| 是否加密 | 否 | **否**（需额外加密方案） |
| 使用方式 | 环境变量 / 挂载文件 | 环境变量 / 挂载文件 |

### 9.8 PV vs PVC

| 维度 | PV | PVC |
|------|----|-----|
| 视角 | 集群（供给方） | 应用（需求方） |
| 类比 | 一块真实硬盘 | 一张「我要 10G」的申请单 |
| 谁创建 | 管理员或 StorageClass 动态供给 | 开发者 |
| 绑定关系 | 一个 PV 绑定一个 PVC | 一个 PVC 绑定一个 PV |

### 9.9 Service vs Ingress

| 维度 | Service | Ingress |
|------|---------|---------|
| 工作层次 | 四层（TCP/UDP） | 七层（HTTP/HTTPS） |
| 能力 | 固定入口 + 负载均衡 | 域名/路径路由、SSL |
| 依赖 | kube-proxy | 需部署 Ingress Controller |
| 关系 | Ingress 的后端目标 | 把流量分发给多个 Service |

---

## 10. 命令速查

### 10.1 Docker

```shell
docker pull nginx:1.25              # 拉取镜像
docker images                       # 查看本地镜像
docker build -t myapp:1.0 .         # 构建镜像
docker run -d -p 8080:80 --name web nginx:1.25   # 运行容器
docker ps -a                        # 查看容器（含已停止）
docker logs -f web                  # 跟踪日志
docker exec -it web bash            # 进容器
docker rm -f web                    # 删除容器
docker volume ls / rm mydata        # 卷管理
```

### 10.2 Docker Compose

```shell
docker compose up -d                # 后台启动
docker compose ps                   # 查看状态
docker compose logs -f postgres     # 跟踪服务日志
docker compose down                 # 停止并删除容器（保留卷）
docker compose down -v              # 连卷一起删（数据丢失）
```

### 10.3 kubectl

```shell
kubectl get nodes / pods / svc / deploy -n default
kubectl describe pod <pod> -n default
kubectl logs -f <pod> -n default
kubectl apply -f app.yaml
kubectl delete -f app.yaml
kubectl exec -it <pod> -- sh
kubectl rollout undo deploy/nginx-demo    # 回滚
```

排查顺序建议：`get` 看状态 → `describe` 看事件 → `logs` 看应用输出 → `exec` 进容器验证。
