# Docker 知识总结

> 配套：[Docker 速查笔记](./docker-ref.md) · [Kubernetes 知识总结](./k8s.md) · [Docker & K8s 面试真题](./interview.md)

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

## 5. 易错与薄弱点 ★★

| 易错点 | 正确用法 | 常见错误 | 原因分析 |
|--------|----------|----------|----------|
| 以为删容器会丢卷数据 | 删容器后卷仍在，需 `docker volume rm` 才清除 | 用 `docker rm` 清理数据 | 卷的生命周期独立于容器 |
| 用 `down` 清环境却保留脏数据 | 要重置数据用 `docker compose down -v` | 反复 `up -d` 后发现旧数据还在 | `down` 默认不删数据卷 |
| `EXPOSE` 当成端口映射 | `EXPOSE` 只声明，映射用 `-p` 或 compose 的 `ports` | 以为写了 EXPOSE 就能外部访问 | 声明与实际发布是两件事 |

---

## 6. 知识点辨析

### 6.1 虚拟机 vs 容器

| 维度 | 虚拟机 | 容器 |
|------|--------|------|
| 虚拟化层次 | 硬件层（Hypervisor） | 操作系统层 |
| 是否自带 OS | 每台都带完整独立 OS | 共享宿主机内核，不带 OS |
| 资源开销 | 大（OS 重复占用） | 小 |
| 启动速度 | 慢（分钟级） | 快（秒级） |
| 隔离强度 | 强（硬件级） | 较弱（内核共享） |
| 典型场景 | 需要异构 OS、强隔离 | 微服务、快速交付、弹性伸缩 |

### 6.2 镜像 vs 容器

| 维度 | 镜像 image | 容器 container |
|------|-----------|----------------|
| 本质 | 静态模板（菜谱） | 运行实例（做好的饭菜） |
| 读写 | 只读 | 可读写（写时复制层） |
| 数量关系 | 一个镜像 | 可实例化多个容器 |
| 生命周期 | 长期存放于仓库/本地 | 随启停创建销毁 |

### 6.3 具名卷 vs 绑定挂载

| 维度 | `-v 卷名:/path` | `-v /宿主机绝对路径:/path` |
|------|-----------------|---------------------------|
| 管理方 | Docker | 用户自己 |
| 位置 | Docker 数据目录下 | 任意宿主机路径 |
| 可移植性 | 好 | 依赖宿主机目录结构 |
| 适用 | 生产数据持久化 | 开发时挂源码、配置文件 |

---

## 7. 命令速查

### 7.1 Docker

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

### 7.2 Docker Compose

```shell
docker compose up -d                # 后台启动
docker compose ps                   # 查看状态
docker compose logs -f postgres     # 跟踪服务日志
docker compose down                 # 停止并删除容器（保留卷）
docker compose down -v              # 连卷一起删（数据丢失）
```
