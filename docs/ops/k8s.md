# Kubernetes (K8s) 知识总结

> 配套：[K8s 速查笔记](./k8s-ref.md) · [Docker 知识总结](./docker.md) · [Docker & K8s 面试真题](./interview.md)

## 1. 从 Docker 到 K8s：为什么需要集群编排 ★★

| 层级                 | 能力                       | 局限                                     |
| ------------------ | ------------------------ | -------------------------------------- |
| **Docker**         | 打包镜像、单机运行容器              | 只管一台机器                                 |
| **Docker Compose** | 单机编排，管理一台机器上多个容器         | 适合开发、测试环境；**不支持多机器集群**；缺少自愈、自动扩缩容、服务发现 |
| **Kubernetes**     | **分布式集群编排系统**，跨多台服务器管理容器 | 面向生产环境，解决多机器高可用、故障自愈、弹性伸缩、灰度发布         |

递进关系记法：**单容器 → 单机多容器 → 多机集群**，K8s 补的正是 Compose 缺的那几块（跨节点调度、自愈、弹性、服务发现）。

### 1.1 Docker Compose vs Kubernetes

| 维度 | Docker Compose | Kubernetes |
|------|----------------|------------|
| 范围 | 单机多容器 | 多机集群 |
| 定位 | 开发、测试环境 | 生产环境 |
| 自愈 | 弱（依赖 restart 策略） | 强（控制器调和循环） |
| 扩缩容 | 手动 | 声明式，可弹性伸缩 |
| 服务发现 | 靠 Compose 内置网络与 DNS | Service + kube-proxy |
| 学习成本 | 低 | 高 |

---

## 2. K8s 集群架构 ★★

### 2.1 控制平面（Control Plane，集群大脑）

| 组件 | 职责 |
|------|------|
| **kube-apiserver** | 集群唯一入口，所有 `kubectl` 命令和集群内部组件全部通过它交互；负责认证鉴权、校验配置、读写 etcd，是集群网关 |
| **etcd** | 分布式键值数据库，集群的「记忆」，存储全部状态数据（Pod、Service、节点信息）；只有 apiserver 能读写；生产环境高可用至少 3 个实例 |
| **kube-scheduler** | 调度器，监听尚未分配节点的 Pod，按 CPU、内存、亲和性等策略把 Pod 调度到最合适的 Worker 节点 |
| **kube-controller-manager** | 控制器管理器，一堆控制器的集合；核心是**调和循环**：不断对比「期望状态」与「实际状态」并自动修复差异 |

举个例子：副本控制器发现 Pod 数量不足会补建 Pod；节点故障控制器发现节点宕机，会把 Pod 迁移到其他节点。

### 2.2 工作节点（Worker Node，运行业务容器）

| 组件 | 职责 |
|------|------|
| **kubelet** | 节点代理，接收 apiserver 指令，管理本机 Pod 生命周期（创建、停止容器），并上报 Pod 状态 |
| **kube-proxy** | 网络代理，维护 Service 的网络规则，实现集群内部负载均衡与服务发现，把流量转发到后端 Pod |
| **CRI 容器运行时** | 如 containerd / docker，真正负责拉取镜像、运行容器 |

### 2.3 一次 `kubectl apply` 的流转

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

## 3. K8s 核心资源对象 ★★★

### 3.1 Node

一个节点就是一个物理机或者虚拟机。

### 3.2 Pod（最小调度单元）

Pod 是 K8s **最小可调度单元**，一个 Pod 内部可以运行 **1 个或多个容器**，Pod 内容器共享网络、存储。

两个关键特点：

1. 一个 Pod 相当于一组强绑定的容器，**一起调度、一起消亡**。
2. Pod IP 在集群内部可访问，但 **Pod 销毁重建后 IP 会改变**，不能直接用来对外提供服务。

### 3.3 Deployment（无状态应用管理，生产最常用）

用于管理**无状态应用**（前端、SpringBoot 后端这类不依赖本地磁盘数据的服务），不直接管 Pod，而是**间接管理**：

1. 指定副本数，保证集群一直运行对应数量的 Pod；
2. **滚动更新**：升级镜像时逐步替换 Pod，业务不中断；
3. **回滚**：新版本出问题可一键回退旧版本；
4. **故障自愈**：Pod 挂掉自动新建，补齐副本数。

层级关系是 `Deployment → ReplicaSet → Pod`：每次更新镜像会生成新的 ReplicaSet，旧 ReplicaSet 保留下来就是为了回滚。

### 3.4 StatefulSet（有状态应用）

用于**有状态应用**（MySQL、Redis），给 Pod 稳定的网络标识和稳定的存储。

与 Deployment 的根本区别：Pod 有了「身份」，重建后名字、网络标识、存储都还是原来那套。

### 3.5 Service（服务，固定访问入口 + 负载均衡）

Pod 会频繁重建销毁、IP 一直在变，所以需要一层稳定入口。**Service 给一组 Pod 提供固定不变的访问地址，并内置负载均衡**，通过标签 `selector` 匹配后端 Pod，自动把流量转发到健康 Pod。

| 类型 | 作用 |
|------|------|
| **ClusterIP（默认）** | 集群内部访问，供集群内其他 Pod / 服务调用，**不能外网访问** |
| **NodePort** | 每个节点打开同一个静态端口，通过 `节点IP:NodePort` 从外部访问服务 |
| **LoadBalancer** | 云厂商负载均衡，分配独立公网 IP 对外访问 |
| **ExternalName** | 把集群内 Service 映射为外部域名（CNAME 解析），**不做流量代理、不分配集群 IP** |

### 3.6 最小可用示例：Deployment + Service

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

### 3.7 Namespace（命名空间）

集群的逻辑隔离，相当于集群内部的虚拟分区，把同一集群的资源分组，避免资源重名冲突。

K8s 自带的默认命名空间：

| 命名空间 | 用途 |
|----------|------|
| `default` | 不指定 namespace 的资源默认放这里 |
| `kube-system` | K8s 系统组件 |
| `kube-public` | 公共资源 |

业务侧通常按环境自定义：`dev` 开发、`test` 测试、`prod` 生产，一套集群跑多套环境、互相隔离。

### 3.8 ConfigMap & Secret（配置管理）

作用是把**配置与镜像解耦**，配置不写死在镜像内部。

| 对象 | 存什么 | 存储方式 |
|------|--------|----------|
| **ConfigMap** | 普通非敏感配置：数据库地址、超时参数、配置文件 | 明文 |
| **Secret** | 敏感信息：数据库密码、token、密钥 | 内容仅 **Base64 编码，不是加密**；生产建议配合安全组件加强防护 |

两者都可以用「挂载成文件」或「注入成环境变量」两种方式给容器使用。

### 3.9 PV & PVC（持久化存储）

Pod 删除后容器内部数据全部丢失，所以要靠存储对象。

| 对象 | 是谁的视角 | 作用 |
|------|-----------|------|
| **PV（PersistentVolume）** | 集群 | 集群提供的存储资源（硬盘、云盘） |
| **PVC（PersistentVolumeClaim）** | Pod | Pod 申请存储，声明需要多大空间 |

流程：PVC 声明容量 → K8s 自动绑定满足条件的 PV → 挂载到 Pod。这样 **Pod 销毁后数据依然保留**，重建的 Pod 重新挂同一个 PVC 就能接上。

### 3.10 Ingress

Service（NodePort / LoadBalancer）对外访问有局限。Ingress 提供 **HTTP/HTTPS 七层路由**，作为统一域名入口，按域名、路径把请求转发到不同 Service，实现域名访问与 SSL 证书管理。

需要配套 **Ingress Controller**（如 nginx-ingress）才真正生效——Ingress 只是一份路由规则，不是流量入口本身。

### 3.11 资源对象关系速览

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

## 4. 易错与薄弱点 ★★

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| 把 Pod IP 当服务地址 | 对外统一走 Service / Ingress | 客户端硬编码 Pod IP | Pod 重建后 IP 必然变化 |
| 认为 Secret 是加密的 | Secret 只是 Base64 编码，需额外加密方案 | 把 Secret 当保险箱直接提交到 Git | Base64 可逆，等同于明文 |
| 用 Deployment 跑 MySQL | 有状态应用用 StatefulSet | 数据库容器重启后数据/身份错乱 | Deployment 的 Pod 无稳定标识与存储 |
| Service 建好却访问不通 | 检查 `selector` 与 Pod `labels` 是否匹配 | 只看 Service 不看标签 | Service 靠标签选 Pod，标签不对后端为空 |
| ClusterIP 想直接对外 | 对外用 NodePort / LoadBalancer / Ingress | 外网访问 ClusterIP 失败 | ClusterIP 只在集群内部可达 |
| 写了 Ingress 就以为能访问 | 必须部署 Ingress Controller | 规则生效但流量进不来 | Ingress 只是路由规则 |

---

## 5. 知识点辨析

### 5.1 Deployment vs StatefulSet

| 维度 | Deployment | StatefulSet |
|------|-----------|-------------|
| 应用类型 | 无状态（前端、后端 API） | 有状态（MySQL、Redis、ZK） |
| Pod 标识 | 随机名，可互换 | 稳定序号名（`-0`、`-1`…） |
| 存储 | 一般不绑定固定卷 | 每个 Pod 绑定自己的 PVC |
| 启停顺序 | 无序，可并行 | 有序，逐个启动/停止 |
| 典型用途 | 滚动更新、灰度发布 | 主从、集群类中间件 |

### 5.2 Service 四种类型

| 类型 | 可达范围 | 是否需要外部设施 | 典型用途 |
|------|----------|------------------|----------|
| ClusterIP | 仅集群内部 | 否 | 内部服务互调 |
| NodePort | 集群外（节点 IP + 端口） | 否 | 测试、临时对外 |
| LoadBalancer | 集群外（独立公网 IP） | 云厂商 LB | 生产对外服务 |
| ExternalName | —— | DNS | 把集群内名字指向外部域名 |

### 5.3 ConfigMap vs Secret

| 维度 | ConfigMap | Secret |
|------|-----------|--------|
| 内容 | 非敏感配置 | 密码、token、证书 |
| 存储形式 | 明文 | Base64 编码 |
| 是否加密 | 否 | **否**（需额外加密方案） |
| 使用方式 | 环境变量 / 挂载文件 | 环境变量 / 挂载文件 |

### 5.4 PV vs PVC

| 维度 | PV | PVC |
|------|----|-----|
| 视角 | 集群（供给方） | 应用（需求方） |
| 类比 | 一块真实硬盘 | 一张「我要 10G」的申请单 |
| 谁创建 | 管理员或 StorageClass 动态供给 | 开发者 |
| 绑定关系 | 一个 PV 绑定一个 PVC | 一个 PVC 绑定一个 PV |

### 5.5 Service vs Ingress

| 维度 | Service | Ingress |
|------|---------|---------|
| 工作层次 | 四层（TCP/UDP） | 七层（HTTP/HTTPS） |
| 能力 | 固定入口 + 负载均衡 | 域名/路径路由、SSL |
| 依赖 | kube-proxy | 需部署 Ingress Controller |
| 关系 | Ingress 的后端目标 | 把流量分发给多个 Service |

---

## 6. 命令速查

### 6.1 kubectl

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
