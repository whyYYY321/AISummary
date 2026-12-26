# Linux & Shell 面试真题

> 摘自《第一阶段面试题答案知识总结》Linux 部分，共 10 题（Q1–Q10），覆盖常用命令、用户与权限、SSH 免密、Shell 脚本执行方式与进程管理。
> 配套笔记：[Linux 命令分类总结](./linux.md) · [Linux 命令速查表](./linux-ref.md) · [Shell 脚本编程知识总结](./shell.md)
> ZooKeeper / Hadoop / Hive / Scala / Spark 部分见[大数据阶段一面试真题](/bigdata/interview)（47 题）。

---

## 1. Linux 面试题答案（10 题）

### 1.1 说 10 个常用的 Linux 命令

| 命令                  | 作用         | 命令                  | 作用      |
| ------------------- | ---------- | ------------------- | ------- |
| `ls`                | 列出目录内容     | `grep`              | 文本过滤搜索  |
| `cd`                | 切换目录       | `ps -ef`            | 查看进程    |
| `pwd`               | 显示当前路径     | `kill -9`           | 强杀进程    |
| `mkdir`             | 创建目录       | `chmod`             | 修改权限    |
| `cp / mv`           | 复制 / 移动重命名 | `chown`             | 修改归属    |
| `rm -rf`            | 递归强制删除     | `tar -zcvf / -zxvf` | 压缩 / 解压 |
| `cat / more / less` | 查看文件内容     | `df -h / free -h`   | 磁盘 / 内存 |
| echo                | 输出内容到终端    | yum -y install      | yum 安装  |
| `vim`               | 编辑文件       | `systemctl`         | 服务管理    |
| `scp / rz`          | 远程 / 上传文件  | `ip addr`           | 查看网络    |

> 面试技巧：按"文件操作 → 内容查看 → 进程 → 权限 → 网络"分组说，逻辑清晰加分。

### 1.2 创建用户、用户组的命令

```bash
useradd zhangsan          # 创建用户（同时自动创建同名主组）
passwd zhangsan            # 设置密码
groupadd bigdata           # 创建用户组
usermod -g bigdata zhangsan    # 修改主组
usermod -G bigdata zhangsan   # 追加附加组
gpasswd -a zhangsan bigdata    # 把用户加入组（附加组）
userdel -r zhangsan        # 删除用户并删其主目录
```

### 1.3 修改文件所属、文件权限的命令

```bash
# chown 改归属：用户、组
chown zhangsan a.txt            # 改属主
chown zhangsan:bigdata a.txt    # 同时改属主和属组
chown -R zhangsan:bigdata dir/  # 递归修改目录

# chmod 改权限
chmod 755 a.sh          # rwxr-xr-x：属主读写执行，其他人读执行
chmod u+x,g-w a.sh      # 符号法
```

> 权限数字：r=4、w=2、x=1；755 = 7(属主 rwx) + 5(组 rx) + 5(其他 rx)。

### 1.4 用户目录在哪，环境变量有几种配置方式

- 普通用户主目录：`/home/用户名`；root 用户：`/root`。
- 环境变量配置方式（4 种）：

| 方件文件 | 作用范围 | 生效时机 |
|---------|---------|---------|
| `/etc/profile` | 所有用户全局 | 登录时 |
| `/etc/profile.d/*.sh` | 所有用户全局（分类存放，推荐） | 登录时 |
| `~/.bash_profile` | 当前用户 | 登录时（会调用 ~/.bashrc） |
| `~/.bashrc` | 当前用户 | 每次打开 shell / 登录时 |

> 修改后需 `source 文件` 立即生效。

### 1.5 Linux 安装软件的方式有几种，区别是什么

| 方式         | 命令示例                                  | 特点                                  |
| ---------- | ------------------------------------- | ----------------------------------- |
| **rpm 安装** | `rpm -ivh xx.rpm`                     | 离线安装，依赖需手动解决                        |
| **yum 安装** | `yum install -y xx`                   | 在线安装，自动解决依赖（推荐）                     |
| **源码编译**   | `./configure && make && make install` | 可自定义安装路径和功能，步骤繁琐                    |
| **二进制解压**  | `tar -zxvf xx.tar.gz -C /opt/`        | 解压即用（JDK、Hadoop、Spark 均此方式），需自配环境变量 |

### 1.6 如何选择 Linux 操作系统版本

| 考虑维度 | 说明 |
|---------|------|
| 稳定性 | 生产环境选长期支持版（CentOS 7 / Ubuntu LTS / Rocky Linux） |
| 社区生态 | 用的公司多、文档丰富，出问题好排查 |
| 软件兼容 | 与大数据组件（Hadoop 生态）的兼容性；集群节点版本必须统一 |
| 维护成本 | 停止维护的版本（如 CentOS 8）不能选；课程/企业环境多用 **CentOS 7** |

### 1.7 Linux 服务器之间免密是如何实现的

原理：**SSH 非对称加密验证**。客户端生成密钥对，私钥加密，公钥解密。把公钥分发到目标服务器的 `~/.ssh/authorized_keys` 中；登录时目标服务器用公钥验证签名，通过则免密。

```bash
# 1. 生成密钥对（三次回车）
ssh-keygen -t rsa
# 2. 分发公钥到目标机
ssh-copy-id node2
# 3. 验证
ssh node2
```

> 密钥文件：私钥 `~/.ssh/id_rsa`（自己保留），公钥 `~/.ssh/id_rsa.pub`。
> 集群场景：每台机器对自己和所有节点都做一次（可写脚本批量执行）。

### 1.8 Shell 脚本第一行是什么，运行方式有哪些，区别是什么

第一行：`#!/bin/bash` —— **指定脚本由哪个解释器执行**（shebang）。

| 运行方式 | 命令 | 是否需要执行权限 | 运行的 shell |
|---------|------|----------------|-------------|
| 路径执行 | `./test.sh` | 需要 `chmod +x` | **子 shell**，变量不回传当前终端 |
| bash 执行 | `bash test.sh` 或 `sh test.sh` | 不需要 | **子 shell** |
| source 执行 | `source test.sh` 或 `. test.sh` | 不需要 | **当前 shell**，脚本中的变量/函数保留在当前环境（常用于加载配置） |

### 1.9 Shell 脚本必须以 .sh 后缀结尾吗

**不是必须**。Linux 不靠后缀识别文件类型，靠文件内容（第一行 shebang）和权限。`.sh` 只是给人看的约定，`./test` 无后缀同样能执行。

### 1.10 查看进程和杀死进程的命令

```bash
ps -ef | grep java       # 查看进程（System V 风格，看 PPID）
ps aux | grep java       # 查看进程（BSD 风格，看 CPU/内存占用）
kill -9 <pid>            # 强制杀死进程（9 = SIGKILL，不可被捕获）
kill -15 <pid>           # 正常终止（默认，进程可做清理）
killall java             # 按进程名杀
pkill -f NameNode        # 按命令行匹配杀
netstat -tlnp / ss -tlnp # 查看端口占用进程
jps                      # 查看 Java 进程（大数据集群常用）
```

---

---

## 2. 易错 / 薄弱点 ★★

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| Shell 3 种执行方式 | `source xx.sh` 在**当前** shell 执行，变量保留 | 以为三种方式等价 | 路径/bash 执行开子 shell，export 变量不回传 |
