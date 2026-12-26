
# Linux 常用指令知识总结 - 2026-08-14 ★★★

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [JavaEE 学习路径](/java/) | MOC 枢纽页 |
| [SpringBoot](/java/springboot) | 前置：SpringBoot 打包部署（jar/war 部署到 Linux） |
| [Servlet 入门](/java/servlet-basic) | 前置：JavaWeb 部署基础 |

---

## 1. Linux 概述 ★★★

> 来源：Linux 部署学习笔记

### 1.1 什么是 Linux

Linux 是一套免费使用和自由传播的类 Unix 操作系统，是一个基于 POSIX 和 UNIX 的多用户、多任务、支持多线程和多 CPU 的操作系统。在服务器领域占据绝对主导地位，Java 项目最终几乎都部署在 Linux 服务器上。

| 特性 | 说明 |
|------|------|
| 开源免费 | 内核开源，任何人可自由使用和修改 |
| 多用户多任务 | 多个用户同时登录，多个任务并发执行 |
| 稳定性强 | 服务器可连续运行数月甚至数年不重启 |
| 安全性高 | 严格的文件权限机制，病毒极少 |
| 常用发行版 | CentOS / Ubuntu / Debian / RedHat |

### 1.2 目录结构 ★★

Linux 采用树形目录结构，一切从根目录 `/` 开始：

| 目录 | 作用 | 类比 Windows |
|------|------|-------------|
| `/` | 根目录，所有目录的起点 | C:\ |
| `/bin` | 基本命令（二进制可执行文件），所有用户可用 | system32 |
| `/sbin` | 系统管理命令，通常需 root 权限 | — |
| `/home` | 普通用户家目录（如 /home/zhangsan） | C:\Users\zhangsan |
| `/root` | root 用户的家目录 | — |
| `/etc` | 系统配置文件目录 | 注册表/配置文件 |
| `/usr` | 用户程序和应用软件安装目录 | Program Files |
| `/var` | 经常变化的数据（日志、缓存等） | — |
| `/opt` | 可选软件安装目录（第三方软件） | — |
| `/tmp` | 临时文件目录 | Temp |
| `/dev` | 设备文件（一切皆文件） | 设备管理器 |
| `/proc` | 内存中的进程与内核信息（虚拟文件系统） | — |

> 注意事项：Linux 中没有 C盘 D盘 的概念，所有分区都挂载到目录树的某个节点上；`/proc` 和 `/sys` 是虚拟文件系统，不占磁盘空间。

---

## 2. 文件与目录操作命令 ★★★

> 来源：Linux 部署学习笔记

### 2.1 路径与目录导航

| 命令 | 作用 | 示例 |
|------|------|------|
| `pwd` | 显示当前所在目录的绝对路径 | `pwd` → /home/user |
| `cd` | 切换目录 | `cd /etc` |
| `cd ~` | 回到当前用户家目录 | `cd ~` |
| `cd ..` | 回到上一级目录 | `cd ..` |
| `cd -` | 回到上一次所在的目录 | `cd -` |
| `ls` | 列出目录内容 | `ls /home` |
| `ls -l` | 长格式显示（权限、大小、时间等） | `ls -l` |
| `ls -a` | 显示隐藏文件（以 . 开头的文件） | `ls -a` |
| `ls -lh` | 人性化显示文件大小（KB/MB） | `ls -lh` |
| `ls -R` | 递归显示子目录内容 | `ls -R /opt` |

```bash
# 组合使用
ls -lah        # 长格式 + 显示隐藏 + 人性化大小
ls -lt         # 按修改时间排序（最新在前）
ls -lrt        # 按修改时间逆序（最旧在前，常用找最新修改的文件）
```

### 2.2 目录操作

| 命令 | 作用 | 示例 |
|------|------|------|
| `mkdir` | 创建目录 | `mkdir mydir` |
| `mkdir -p` | 递归创建多级目录 | `mkdir -p a/b/c` |
| `rmdir` | 删除空目录 | `rmdir mydir` |
| `rm -r` | 递归删除目录及内容 | `rm -r mydir` |
| `rm -rf` | 强制递归删除（不询问） | `rm -rf mydir` |

> 注意事项：`rm -rf /` 是灾难性操作，绝对不能执行；删除前务必确认路径，建议先用 `ls` 查看再删。

### 2.3 文件操作

| 命令 | 作用 | 示例 |
|------|------|------|
| `touch` | 创建空文件 / 更新时间戳 | `touch a.txt` |
| `cp` | 复制文件 | `cp a.txt b.txt` |
| `cp -r` | 递归复制目录 | `cp -r dir1 dir2` |
| `mv` | 移动/重命名文件 | `mv a.txt /tmp/` 或 `mv old.txt new.txt` |
| `rm` | 删除文件 | `rm a.txt` |
| `rm -f` | 强制删除不询问 | `rm -f a.txt` |
| `find` | 查找文件 | `find / -name "*.log"` |

```bash
# find 常用用法
find / -name "nginx.conf"           # 按文件名查找
find /home -name "*.log" -mtime -7  # 查找7天内修改过的log文件
find . -type f -size +100M          # 查找大于100MB的文件
find /var/log -name "*.log" -exec rm {} \;  # 查找并删除
```

### 2.4 文件查看

| 命令 | 作用 | 示例 |
|------|------|------|
| `cat` | 一次性显示整个文件内容 | `cat /etc/passwd` |
| `tac` | 倒序显示（从最后一行开始） | `tac file.txt` |
| `more` | 分页查看（空格翻页，q退出） | `more bigfile.txt` |
| `less` | 分页查看（可上下翻） | `less bigfile.txt` |
| `head -n` | 显示前 n 行 | `head -20 /var/log/messages` |
| `tail -n` | 显示后 n 行 | `tail -50 app.log` |
| `tail -f` | 实时追踪文件末尾新增内容 | `tail -f /var/log/messages` |

> 注意事项：`tail -f` 是部署排错最常用的命令，实时查看日志输出；`Ctrl+C` 退出。`cat` 不适合查看大文件，会一次性刷屏。

### 2.5 文件编辑 vi/vim ★★

vim 是 Linux 自带的文本编辑器，部署时修改配置文件必用：

| 模式 | 进入方式 | 说明 |
|------|---------|------|
| 命令模式 | 默认 / 按 `Esc` | 移动光标、复制粘贴、删除 |
| 插入模式 | 按 `i/a/o` | 输入文字 |
| 底行模式 | 命令模式下按 `:` | 保存退出、搜索替换 |

**命令模式常用操作：**

| 按键 | 作用 |
|------|------|
| `i` | 在光标前插入 |
| `a` | 在光标后插入 |
| `o` | 在下一行新建一行插入 |
| `gg` | 跳到文件首行 |
| `G` | 跳到文件末行 |
| `dd` | 删除（剪切）当前行 |
| `ndd` | 删除当前行起的 n 行（如 5dd） |
| `yy` | 复制当前行 |
| `nyy` | 复制 n 行（如 3yy） |
| `p` | 粘贴 |
| `u` | 撤销 |
| `Ctrl+r` | 恢复撤销 |

**底行模式常用操作：**

| 命令 | 作用 |
|------|------|
| `:w` | 保存 |
| `:q` | 退出 |
| `:wq` | 保存并退出 |
| `:q!` | 强制退出不保存 |
| `:set nu` | 显示行号 |
| `:set nonu` | 取消行号 |
| `:/keyword` | 向下搜索关键字（n 下一个，N 上一个） |
| `:%s/old/new/g` | 全局替换 old 为 new |

> 注意事项：修改配置文件前务必备份（`cp file file.bak`）；vim 中 `:wq` 和 `:x` 都能保存退出，但 `:x` 仅在文件有修改时才更新时间戳。

---

## 3. 用户与权限管理 ★★★

> 来源：Linux 部署学习笔记

### 3.1 用户管理

| 命令 | 作用 | 示例 |
|------|------|------|
| `useradd` | 添加用户 | `useradd -m zhangsan` |
| `passwd` | 设置/修改密码 | `passwd zhangsan` |
| `userdel` | 删除用户 | `userdel -r zhangsan` |
| `userdel -r` | 删除用户并删除家目录 | `userdel -r zhangsan` |
| `id` | 查看用户信息（UID/GID） | `id zhangsan` |
| `whoami` | 显示当前登录用户名 | `whoami` |
| `su` | 切换用户 | `su - root` |
| `sudo` | 以管理员权限执行命令 | `sudo systemctl restart nginx` |
| `exit` | 退出当前用户 | `exit` |

```bash
# 创建用户并设置密码
useradd -m deploy               # -m 自动创建家目录
passwd deploy                   # 输入两次密码

# 切换到 root 用户
su - root                       # 加 - 表示同时加载目标用户环境变量

# 给普通用户添加 sudo 权限
visudo                          # 编辑 /etc/sudoers
# 在 root ALL=(ALL) ALL 下面添加：
# deploy ALL=(ALL) ALL
```

> 注意事项：`su` 和 `su -` 的区别：`su` 只切换用户不加载环境变量，`su -` 会完整切换到目标用户的环境（推荐用 `su -`）。

### 3.2 文件权限 ★★★

Linux 文件权限分为三组：**所有者(u) / 所属组(g) / 其他用户(o)**，每组三个权限 **读(r=4) / 写(w=2) / 执行(x=1)**。

```bash
# 查看 ls -l 输出
-rwxr-xr--  1 deploy deploy 2048 Aug 14 10:00 deploy.sh
# 第1位：- 普通文件 / d 目录 / l 软链接
# 第2-4位 rwx：所有者权限（读+写+执行）
# 第5-7位 r-x：所属组权限（读+执行）
# 第8-10位 r--：其他用户权限（只读）
```

| 权限 | 数字 | 对文件 | 对目录 |
|------|------|--------|--------|
| r | 4 | 可查看文件内容 | 可列出目录内容（ls） |
| w | 2 | 可修改文件内容 | 可在目录中创建/删除文件 |
| x | 1 | 可执行 | 可进入目录（cd） |

**chmod 修改权限（两种方式）：**

```bash
# 方式一：数字法（常用）
chmod 755 deploy.sh     # rwxr-xr-x（所有者全权限，组和其他读+执行）
chmod 644 config.yml    # rw-r--r--（所有者读写，其他只读）
chmod 777 /opt/app      # rwxrwxrwx（所有人全权限，不推荐）

# 方式二：符号法
chmod u+x deploy.sh     # 给所有者加执行权限
chmod g-w config.yml    # 去掉组的写权限
chmod o=r file.txt      # 其他用户只读
chmod a+r file.txt      # 所有人加读权限（a=all）
```

| 命令 | 作用 | 示例 |
|------|------|------|
| `chmod` | 修改文件权限 | `chmod 755 script.sh` |
| `chown` | 修改文件所有者 | `chown deploy:deploy app/` |
| `chgrp` | 修改文件所属组 | `chgrp devteam app/` |
| `chmod -R` | 递归修改目录及子文件权限 | `chmod -R 755 /opt/app` |
| `chown -R` | 递归修改所有者 | `chown -R deploy:deploy /opt/app` |

> 注意事项：部署 jar 包或脚本时必须确保有执行权限（`chmod +x`）；`777` 权限存在安全隐患，生产环境不推荐使用。

---

## 4. 进程与服务管理 ★★★

> 来源：Linux 部署学习笔记

### 4.1 进程管理

| 命令 | 作用 | 示例 |
|------|------|------|
| `ps aux` | 查看所有进程（BSD格式） | `ps aux` |
| `ps -ef` | 查看所有进程（标准格式，含父进程） | `ps -ef` |
| `ps aux \| grep java` | 查找包含 java 的进程 | `ps aux \| grep java` |
| `top` | 实时显示进程资源占用（类似任务管理器） | `top` |
| `kill PID` | 终止进程 | `kill 12345` |
| `kill -9 PID` | 强制终止进程 | `kill -9 12345` |
| `killall` | 按进程名终止 | `killall nginx` |
| `nohup` | 后台运行，忽略挂断信号 | `nohup java -jar app.jar &` |
| `&` | 放到后台运行 | `java -jar app.jar &` |
| `jobs` | 查看后台任务 | `jobs` |
| `fg` | 将后台任务调到前台 | `fg %1` |

```bash
# 部署 Java 应用最常用的后台运行方式
nohup java -jar myapp.jar > /dev/null 2>&1 &

# nohup 解析：
# nohup    → 不受终端关闭影响（终端断开后进程继续运行）
# > /dev/null  → 标准输出丢弃（不产生 nohup.out）
# 2>&1     → 标准错误(2)重定向到标准输出(1)的位置
# &        → 放到后台运行

# 查找占用端口的进程
netstat -tlnp | grep 8080        # 查看哪个进程监听8080端口
# 或
ss -tlnp | grep 8080
```

> 注意事项：`nohup` 默认会生成 `nohup.out` 文件记录输出；`2>&1` 必须写在重定向之后（`> /dev/null 2>&1` 是正确的，`2>&1 > /dev/null` 是错误的）。

### 4.2 服务管理（systemctl / service）★★

CentOS 7+ / Ubuntu 16+ 统一使用 `systemctl` 管理服务：

| 命令 | 作用 |
|------|------|
| `systemctl start 服务名` | 启动服务 |
| `systemctl stop 服务名` | 停止服务 |
| `systemctl restart 服务名` | 重启服务 |
| `systemctl status 服务名` | 查看服务状态 |
| `systemctl enable 服务名` | 设置开机自启 |
| `systemctl disable 服务名` | 取消开机自启 |
| `systemctl reload 服务名` | 重新加载配置（不重启） |
| `systemctl list-units --type=service` | 列出所有服务 |

```bash
# 常见服务管理示例
systemctl start firewalld         # 启动防火墙
systemctl stop firewalld          # 停止防火墙
systemctl status firewalld        # 查看防火墙状态
systemctl enable firewalld        # 防火墙开机自启
systemctl disable firewalld       # 取消防火墙开机自启

# 旧版 service 命令（兼容写法，已不推荐）
service nginx start
service nginx status
```

> 注意事项：`systemctl restart` 会先停止再启动（有短暂中断），`systemctl reload` 只是重新加载配置（不中断服务，更优雅）。

### 4.3 防火墙管理（firewalld）★

| 命令 | 作用 |
|------|------|
| `firewall-cmd --state` | 查看防火墙状态 |
| `firewall-cmd --list-all` | 查看所有开放规则 |
| `firewall-cmd --add-port=8080/tcp` | 临时开放 8080 端口 |
| `firewall-cmd --permanent --add-port=8080/tcp` | 永久开放 8080 端口 |
| `firewall-cmd --permanent --remove-port=8080/tcp` | 永久关闭 8080 端口 |
| `firewall-cmd --reload` | 重新加载防火墙规则 |
| `firewall-cmd --list-ports` | 查看已开放的端口 |

```bash
# 开放 Java 应用端口（永久生效，必须 reload）
firewall-cmd --permanent --add-port=8080/tcp
firewall-cmd --permanent --add-port=3306/tcp
firewall-cmd --reload

# 查看已开放的端口
firewall-cmd --list-ports
```

> 注意事项：`--permanent` 是永久生效但必须配合 `--reload` 重新加载才生效；不加 `--permanent` 立即生效但重启后失效。

---

## 5. 网络与远程连接 ★★

> 来源：Linux 部署学习笔记

### 5.1 网络查看

| 命令 | 作用 | 示例 |
|------|------|------|
| `ip addr` / `ifconfig` | 查看 IP 地址 | `ip addr` |
| `ping` | 测试网络连通性 | `ping 192.168.1.100` |
| `netstat -tlnp` | 查看端口监听情况 | `netstat -tlnp` |
| `ss -tlnp` | 查看端口监听（netstat 替代） | `ss -tlnp` |
| `curl` | 发送 HTTP 请求 | `curl http://localhost:8080/api` |
| `wget` | 下载文件 | `wget https://example.com/file.tar.gz` |
| `scp` | 安全复制文件到远程主机 | `scp file.tar.gz user@ip:/opt/` |
| `hostname` | 查看主机名 | `hostname` |
| `hostnamectl set-hostname` | 设置主机名 | `hostnamectl set-hostname web-server` |

```bash
# 查看本机 IP
ip addr show eth0

# 测试端口连通性
curl -I http://192.168.1.100:8080    # 发 HEAD 请求看响应头

# 从本地上传文件到服务器
scp app.jar root@192.168.1.100:/opt/app/

# 从服务器下载文件到本地
scp root@192.168.1.100:/var/log/app.log ./
```

### 5.2 SSH 远程连接 ★

| 命令 | 作用 |
|------|------|
| `ssh user@ip` | SSH 远程登录 |
| `ssh -p 2222 user@ip` | 指定端口连接 |
| `ssh-keygen` | 生成 SSH 密钥对 |
| `ssh-copy-id user@ip` | 将公钥复制到远程主机（免密登录） |

```bash
# 远程登录服务器
ssh root@192.168.1.100

# 配置免密登录
ssh-keygen -t rsa                    # 生成密钥对（一路回车）
ssh-copy-id root@192.168.1.100       # 将公钥传到服务器
# 之后 ssh root@192.168.1.100 不需要输密码
```

> 注意事项：生产环境不建议直接用 root 远程登录，应创建普通用户 + sudo 权限；SSH 默认端口 22，建议修改为非标准端口提升安全性。

---

## 6. 软件包管理 ★★

> 来源：Linux 部署学习笔记

### 6.1 RPM 系（CentOS / RedHat）

| 命令 | 作用 |
|------|------|
| `yum install 包名` | 安装软件包 |
| `yum install -y 包名` | 自动回答 yes 安装 |
| `yum remove 包名` | 卸载软件包 |
| `yum update` | 更新所有软件包 |
| `yum list installed` | 列出已安装的包 |
| `yum search 关键词` | 搜索软件包 |
| `yum info 包名` | 查看软件包信息 |
| `rpm -qa` | 列出所有已安装的 rpm 包 |
| `rpm -ivh 包.rpm` | 安装本地 rpm 包 |
| `rpm -e 包名` | 卸载 rpm 包 |

```bash
# 安装常用工具
yum install -y wget                 # 下载工具
yum install -y vim                  # 文本编辑器
yum install -y net-tools            # netstat 等网络工具
yum install -y lrzsz                # rz/sz 上传下载工具

# 安装 JDK
yum install -y java-1.8.0-openjdk java-1.8.0-openjdk-devel
```

### 6.2 DEB 系（Ubuntu / Debian）

| 命令 | 作用 |
|------|------|
| `apt install 包名` | 安装软件包 |
| `apt remove 包名` | 卸载软件包 |
| `apt update` | 更新软件源列表 |
| `apt upgrade` | 更新所有已安装的软件 |
| `apt search 关键词` | 搜索软件包 |
| `dpkg -l` | 列出已安装的包 |
| `dpkg -i 包.deb` | 安装本地 deb 包 |

> 注意事项：`yum update` 和 `apt upgrade` 会更新所有软件包，生产环境应谨慎执行，避免内核升级导致重启后无法启动。

---

## 7. 压缩与解压 ★★

> 来源：Linux 部署学习笔记

### 7.1 tar 命令（最常用）

```bash
# 打包 + gzip 压缩（.tar.gz）
tar -zcvf archive.tar.gz dir/          # 压缩
tar -zxvf archive.tar.gz               # 解压到当前目录
tar -zxvf archive.tar.gz -C /opt/      # 解压到指定目录

# 打包 + bzip2 压缩（.tar.bz2，压缩率更高）
tar -jcvf archive.tar.bz2 dir/         # 压缩
tar -jxvf archive.tar.bz2              # 解压

# 仅打包不压缩（.tar）
tar -cvf archive.tar dir/              # 打包
tar -xvf archive.tar                   # 解包
```

| 参数 | 作用 |
|------|------|
| `-c` | 创建新归档（打包） |
| `-x` | 从归档中提取（解包） |
| `-v` | 显示处理过程（verbose） |
| `-f` | 指定文件名（必须放在最后，如 `-zcvf`） |
| `-z` | 使用 gzip 压缩/解压（.tar.gz） |
| `-j` | 使用 bzip2 压缩/解压（.tar.bz2） |
| `-C` | 解压到指定目录 |

### 7.2 其他压缩格式

| 命令 | 压缩 | 解压 |
|------|------|------|
| zip | `zip -r archive.zip dir/` | `unzip archive.zip` |
| gzip | `gzip file` | `gunzip file.gz` |
| bzip2 | `bzip2 file` | `bunzip2 file.bz2` |

> 注意事项：`tar -f` 参数后面必须紧跟文件名，不能和其他参数连在一起（如 `-zcvf` 中 f 在最后是正确的）；`-C` 指定解压目录时该目录必须已存在。

---

## 8. 磁盘与系统信息 ★

> 来源：Linux 部署学习笔记

### 8.1 磁盘管理

| 命令 | 作用 | 示例 |
|------|------|------|
| `df -h` | 查看磁盘使用情况（人性化） | `df -h` |
| `du -sh` | 查看目录总大小 | `du -sh /opt/app` |
| `du -sh *` | 查看当前目录各子项大小 | `du -sh *` |
| `du -h --max-depth=1` | 查看一级子目录大小 | `du -h --max-depth=1 /var` |
| `lsblk` | 查看磁盘和分区信息 | `lsblk` |
| `mount` | 挂载磁盘 | `mount /dev/sdb1 /data` |
| `umount` | 卸载磁盘 | `umount /data` |
| `free -h` | 查看内存使用情况 | `free -h` |

### 8.2 系统信息

| 命令 | 作用 | 示例 |
|------|------|------|
| `uname -r` | 查看内核版本 | `uname -r` |
| `cat /etc/os-release` | 查看系统版本 | `cat /etc/os-release` |
| `uptime` | 查看系统运行时间和负载 | `uptime` |
| `date` | 查看/设置系统时间 | `date` |
| `who` | 查看当前登录用户 | `who` |
| `history` | 查看命令历史 | `history` |
| `env` | 查看环境变量 | `env` |
| `echo $JAVA_HOME` | 查看指定环境变量 | `echo $JAVA_HOME` |

---

## 9. Java 应用部署实战 ★★★

> 来源：Linux 部署学习笔记

### 9.1 环境准备：安装 JDK

```bash
# 方式一：yum 安装 OpenJDK
yum install -y java-1.8.0-openjdk java-1.8.0-openjdk-devel

# 方式二：手动安装 Oracle JDK
# 1. 下载 JDK（可先下载到本地再 scp 上传）
tar -zxvf jdk-8uXXX-linux-x64.tar.gz -C /usr/local/

# 2. 配置环境变量
vim /etc/profile
# 在文件末尾添加：
export JAVA_HOME=/usr/local/jdk1.8.0_xxx
export PATH=$JAVA_HOME/bin:$PATH
export CLASSPATH=.:$JAVA_HOME/lib/dt.jar:$JAVA_HOME/lib/tools.jar

# 3. 使环境变量生效
source /etc/profile

# 4. 验证
java -version
javac -version
```

> 注意事项：`/etc/profile` 是全局环境变量，对所有用户生效；修改后必须 `source` 或重新登录才能生效；推荐将环境变量写在 `/etc/profile.d/` 下单独文件中，便于管理。

### 9.2 部署 SpringBoot jar 应用

```bash
# 1. 上传 jar 包到服务器
scp target/myapp.jar root@192.168.1.100:/opt/app/

# 2. 后台运行 jar 包
cd /opt/app
nohup java -jar myapp.jar --spring.profiles.active=prod > app.log 2>&1 &

# 3. 查看是否启动成功
ps aux | grep myapp.jar
netstat -tlnp | grep 8080
tail -f app.log

# 4. 开放防火墙端口
firewall-cmd --permanent --add-port=8080/tcp
firewall-cmd --reload

# 5. 测试访问
curl http://localhost:8080/hello
```

### 9.3 部署 WAR 包到 Tomcat

```bash
# 1. 下载并解压 Tomcat
wget https://archive.apache.org/dist/tomcat/tomcat-9/v9.0.xx/bin/apache-tomcat-9.0.xx.tar.gz
tar -zxvf apache-tomcat-9.0.xx.tar.gz -C /usr/local/
mv /usr/local/apache-tomcat-9.0.xx /usr/local/tomcat

# 2. 上传 war 包到 webapps 目录
cp myapp.war /usr/local/tomcat/webapps/

# 3. 启动 Tomcat
/usr/local/tomcat/bin/startup.sh

# 4. 停止 Tomcat
/usr/local/tomcat/bin/shutdown.sh

# 5. 查看日志
tail -f /usr/local/tomcat/logs/catalina.out
```

### 9.4 注册 systemd 服务（生产推荐）★★

```bash
# 创建 systemd 服务文件
vim /etc/systemd/system/myapp.service

# 写入以下内容
[Unit]
Description=My SpringBoot Application
After=network.target

[Service]
Type=simple
User=deploy
ExecStart=/usr/local/jdk1.8.0_xxx/bin/java -jar /opt/app/myapp.jar --spring.profiles.active=prod
ExecStop=/bin/kill -15 $MAINPID
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target

# 重新加载 systemd 配置
systemctl daemon-reload

# 启动 / 停止 / 查看状态
systemctl start myapp
systemctl stop myapp
systemctl status myapp

# 设置开机自启
systemctl enable myapp

# 查看应用日志
journalctl -u myapp -f
```

> 注意事项：使用 systemd 管理服务可以实现开机自启、自动重启、统一日志（journalctl），比 nohup 更适合生产环境。

### 9.5 安装 MySQL 数据库

```bash
# 1. 下载 MySQL yum 源
wget https://dev.mysql.com/get/mysql80-community-release-el7-7.noarch.rpm
rpm -ivh mysql80-community-release-el7-7.noarch.rpm

# 2. 安装 MySQL
yum install -y mysql-community-server

# 3. 启动 MySQL 并设置开机自启
systemctl start mysqld
systemctl enable mysqld

# 4. 获取临时密码
grep 'temporary password' /var/log/mysqld.log

# 5. 登录并修改密码
mysql -u root -p
ALTER USER 'root'@'localhost' IDENTIFIED BY 'NewPassword123!';
```

### 9.6 安装 Nginx 反向代理

```bash
# 安装 Nginx
yum install -y nginx

# 启动并设置开机自启
systemctl start nginx
systemctl enable nginx

# 修改配置文件反向代理到 Java 应用
vim /etc/nginx/conf.d/myapp.conf

# 写入反向代理配置
server {
    listen 80;
    server_name www.example.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# 重新加载配置
nginx -t              # 测试配置语法
systemctl reload nginx
```

---

## 10. 其他常用命令 ★

> 来源：Linux 部署学习笔记

| 命令 | 作用 | 示例 |
|------|------|------|
| `echo` | 输出内容 | `echo "hello"` |
| `echo $变量` | 输出环境变量值 | `echo $PATH` |
| `grep` | 文本搜索（过滤） | `ps aux \| grep java` |
| `wc -l` | 统计行数 | `cat file \| wc -l` |
| `wc -w` | 统计单词数 | `wc -w file.txt` |
| `sort` | 排序 | `sort file.txt` |
| `uniq` | 去重（需先 sort） | `sort file \| uniq` |
| `diff` | 比较两个文件差异 | `diff file1 file2` |
| `ln -s` | 创建软链接 | `ln -s /usr/local/tomcat /tomcat` |
| `which` | 查看命令的完整路径 | `which java` |
| `whereis` | 查找命令及其配置文件位置 | `whereis nginx` |
| `man` | 查看命令帮助手册 | `man ls` |
| `命令 --help` | 查看命令帮助（简版） | `ls --help` |
| `date` | 查看系统时间 | `date` |
| `crontab -e` | 编辑定时任务 | `crontab -e` |
| `crontab -l` | 查看定时任务列表 | `crontab -l` |

### 管道符与重定向

```bash
# 管道符 | ：将前一个命令的输出作为后一个命令的输入
ps aux | grep java           # 查找 java 进程
cat access.log | grep 404   # 查找日志中的 404 错误
ls -l | wc -l               # 统计文件数量

# 输出重定向
echo "hello" > file.txt      # 覆盖写入
echo "world" >> file.txt     # 追加写入

# 错误重定向
java -jar app.jar 2>error.log    # 只重定向错误输出
java -jar app.jar >all.log 2>&1  # 标准输出和错误都写入同一文件

# 输入重定向
mysql -u root -p < init.sql     # 执行 SQL 脚本
```

---

## 11. 易错/薄弱点汇总 ★★

| 易错点 | 正确写法/用法 | 错误写法/用法 | 原因分析 |
|-------|-------------|-------------|---------|
| rm -rf 路径 | 先 `ls` 确认再删除 | `rm -rf /` 或路径写错 | 路径错误导致删除整个系统，不可恢复 |
| nohup 重定向顺序 | `> /dev/null 2>&1` | `2>&1 > /dev/null` | 2>&1 必须在标准输出重定向之后，否则错误仍输出到终端 |
| chmod 数字计算 | 755 = 7+5+5 = rwxr-xr-x | 755 当成七百五十五 | 权限是八进制，每位独立计算 r(4)+w(2)+x(1) |
| vim 退出 | 先按 Esc 回到命令模式再 `:wq` | 直接输入 :wq（还在插入模式） | 插入模式下 :wq 会被当成文字输入 |
| tar 参数顺序 | `tar -zcvf file.tar.gz dir/` | `tar -fcvz file.tar.gz dir/` | -f 必须紧跟文件名，参数顺序有要求 |
| 环境变量生效 | 修改 /etc/profile 后 `source` | 修改后不 source 直接验证 | 环境变量修改不会自动生效，需 source 或重新登录 |
| firewalld 永久端口 | `--permanent --add-port` + `--reload` | 只加 `--permanent` 不 reload | permanent 只写入配置，需 reload 才生效 |
| 后台进程被杀 | 用 `nohup ... &` | 只用 `&`（不用 nohup） | 终端关闭时 SIGHUP 信号会杀掉不带 nohup 的进程 |
| su 切换 | `su - root`（带横杠） | `su root`（不带横杠） | 不带 - 不会加载 root 的环境变量，PATH 可能不完整 |
| 权限不够执行脚本 | 先 `chmod +x script.sh` | 直接 `./script.sh` | 脚本无执行权限无法运行 |
| kill vs kill -9 | 先 `kill PID`（优雅终止） | 直接 `kill -9 PID` | kill -9 是强制终止，进程来不及清理资源 |
| 解压到指定目录 | `tar -zxvf f.tar.gz -C /opt/` | `tar -zxvf f.tar.gz /opt/` | 不加 -C 会把 /opt 当成要解压的文件 |
| vim 搜索 | `:/keyword`（底行模式） | 在命令模式直接输入 /keyword（部分版本需先按 :） | 必须在正确模式下操作 |
| scp 路径格式 | `scp file user@ip:/path/` | `scp user@ip:/path/ file`（方向搞反） | 远程路径必须在 user@ip: 之后 |
| systemctl vs service | CentOS7+ 用 `systemctl` | CentOS7 用旧版 `service` | service 是旧语法，功能不完整 |

---

## 12. 知识点辨析

### 12.1 nohup vs & vs screen/tmux

| 维度 | nohup | & | screen/tmux |
|------|-------|---|-------------|
| 作用 | 忽略挂断信号 | 放到后台运行 | 创建虚拟终端会话 |
| 终端关闭后 | 进程继续运行 | 进程被杀掉 | 进程继续运行 |
| 能否回看输出 | 查看 nohup.out | 不能（除非重定向） | 可以（重新连接会话） |
| 适用场景 | 简单后台运行 | 临时后台任务 | 长时间交互式任务 |

### 12.2 kill vs kill -9 vs killall

| 维度 | kill PID | kill -9 PID | killall 进程名 |
|------|----------|-------------|---------------|
| 信号 | SIGTERM(15) | SIGKILL(9) | 默认 SIGTERM |
| 行为 | 优雅终止，进程可清理 | 强制终止，立即结束 | 按名称杀所有匹配进程 |
| 风险 | 低（推荐先用） | 中（资源可能泄露） | 中（可能误杀同名进程） |

### 12.3 systemctl reload vs restart

| 维度 | reload | restart |
|------|--------|---------|
| 行为 | 重新加载配置文件 | 先停止再启动 |
| 中断 | 不中断服务 | 有短暂中断 |
| 适用 | 修改配置文件后 | 更新程序或配置大改后 |
| 推荐 | 优先使用 | reload 不生效时使用 |

### 12.4 cat vs more vs less vs tail

| 维度 | cat | more | less | tail |
|------|-----|------|------|------|
| 显示方式 | 一次性全部输出 | 分页向下 | 分页上下翻 | 显示末尾几行 |
| 大文件 | 不适合（刷屏） | 适合 | 适合（推荐） | 适合查看日志 |
| 实时追踪 | 不能 | 不能 | 不能（less +F 可以） | tail -f 可以 |
| 适用场景 | 小文件快速查看 | 大文件顺序查看 | 大文件随意浏览 | 日志实时监控 |

### 12.5 firewalld --permanent vs 不加 --permanent

| 维度 | 加 --permanent | 不加 --permanent |
|------|---------------|-----------------|
| 生效时机 | 需要 --reload 后生效 | 立即生效 |
| 持久性 | 重启后仍有效 | 重启后失效 |
| 使用场景 | 生产环境永久规则 | 临时测试规则 |

### 12.6 yum install vs rpm -ivh

| 维度 | yum install | rpm -ivh |
|------|------------|----------|
| 依赖处理 | 自动解决依赖 | 不处理依赖 |
| 来源 | 在线仓库 | 本地 rpm 文件 |
| 适用 | 在线安装（推荐） | 离线安装 |

### 12.7 软链接 vs 硬链接

| 维度 | 软链接 (ln -s) | 硬链接 (ln) |
|------|---------------|------------|
| 本质 | 快捷方式（指向路径） | 同一个 inode 的不同名字 |
| 跨文件系统 | 可以 | 不可以 |
| 删除源文件 | 软链接失效 | 硬链接仍可访问 |
| 目录 | 可以链接目录 | 不能链接目录 |
| 常用场景 | 简化路径、版本切换 | 文件备份 |

---

## 13. 部署命令速查卡

| 部署场景 | 核心命令 |
|---------|---------|
| 安装 JDK | `yum install -y java-1.8.0-openjdk` + 配置 `/etc/profile` |
| 部署 jar 包 | `nohup java -jar app.jar > app.log 2>&1 &` |
| 部署 war 包 | 拷入 `tomcat/webapps/` → `startup.sh` |
| 开放端口 | `firewall-cmd --permanent --add-port=8080/tcp` + `--reload` |
| 查看日志 | `tail -f app.log` |
| 查看进程 | `ps aux \| grep java` |
| 查看端口 | `netstat -tlnp \| grep 8080` |
| 重启服务 | `systemctl restart nginx` |
| 开机自启 | `systemctl enable mysqld` |
| 上传文件 | `scp file user@ip:/path/` 或 `rz` |
| 下载文件 | `scp user@ip:/path/file .` 或 `sz file` |
| 压缩备份 | `tar -zcvf backup.tar.gz dir/` |
| 解压部署 | `tar -zxvf app.tar.gz -C /opt/` |
| 杀进程 | `kill -9 PID` |
| 查看磁盘 | `df -h` |
| 查看内存 | `free -h` |
| 编辑配置 | `vim /etc/nginx/nginx.conf` |
| 定时任务 | `crontab -e` |

---

## 14. 学习路径建议

1. 先掌握 Linux 基础命令（ls/cd/mkdir/rm/cp/mv），形成文件操作肌肉记忆
2. 重点练习 vim 编辑器，部署时修改配置文件全靠它
3. 理解文件权限机制（rwx/数字法），学会 chmod/chown
4. 掌握进程管理（ps/kill/nohup），能独立部署 jar 应用
5. 学习服务管理（systemctl/firewalld），理解端口开放和开机自启
6. 实战：JDK 安装 → MySQL 部署 → jar 包部署 → Nginx 反向代理，完成完整部署链路
