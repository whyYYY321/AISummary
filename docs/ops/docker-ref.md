# Docker 速查笔记

> 配套：[Docker 知识总结](./docker.md) · [K8s 速查笔记](./k8s-ref.md) · [Docker & K8s 面试真题](./interview.md)

## 1. 概述

Docker 是一个用于 **构建 (build)、运行 (run)、传送 (share)** 应用程序的平台。

## 2. 虚拟机 vs 容器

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
- 容器 (container)：镜像运行出来的运行实例（做好的饭菜），可读写；同一个镜像可以实例化出多个容器

## 3. Docker Volumes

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

## 4. Dockerfile 制作镜像流程

- Step-1：编写 Dockerfile 文件，定义镜像构建规则。
- Step-2：基于 Dockerfile 执行 docker build ，构建出镜像。
- Step-3：基于镜像执行 docker run ，创建并运行容器。

## 5. Docker Compose

使用 docker-compose.yml 配置文件，一次性编排管理多个容器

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
    # 环境变量：对应原案例的数据库名、密码
    environment:
      POSTGRES_PASSWORD: postgres123
      POSTGRES_DB: langgraph_db
    # 数据卷挂载：持久化数据库数据
    volumes:
      - postgres_data:/var/lib/postgresql/data
    # 共享内存大小，对应原案例 --shm-size 参数
    shm_size: 256mb
    # 重启策略：异常退出自动重启，手动停止则不重启
    restart: unless-stopped
# 声明数据卷，由 Docker 统一管理生命周期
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
# 查看 PostgreSQL 服务实时日志
docker compose logs -f postgres
# 停止并删除容器（默认不删除数据卷，数据保留）
docker compose down
# 停止并删除容器 + 数据卷（数据永久删除）
docker compose down -v
```
