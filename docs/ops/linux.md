# Linux 命令分类总结

> 关联：[运维模块首页](/ops/) · [Linux & Shell 面试真题](/ops/linux-interview)

---

> 来源：《GNU/Linux（CentOS-7.9.2009）》教学文档
> 环境：CentOS 7 minimal，root 用户，提示符 [root@localhost ~]#

---

## 一、基础与系统信息命令

| 命令 | 功能 | 常用示例 / 选项 |
| --- | --- | --- |
| `who` | 查看当前在线用户 | `who` |
| `whoami` | 查看当前用户 | `whoami` |
| `pwd` | 显示当前所在目录 | `pwd` |
| `uname` | 查看内核信息 | `uname -a` 显示完整内核信息 |
| `echo` | 打印语句 / 调用变量 | `echo $PATH`、`num=100; echo $num` |
| `clear` | 清屏 | `clear` |
| `history` | 查看历史命令 | `history 10` 最近10条；`history -c` 清空 |
| `help` / `man` | 查询命令帮助 | `help cd`、`man clear` |
| `whereis` | 查询命令文件位置 | `whereis ls` |
| `file` | 查看文件类型 | `file /usr/bin/ls` |
| `free` | 显示内存使用情况 | `free -h`；选项 `-b -k -m -g -s -t -h` |
| `hostname` | 查看/临时设置主机名 | `hostname node01`；永久修改 `vi /etc/hostname` |

**特殊字符**
- `.`：当前目录；`..`：父目录；以 `.` 开头的文件/目录为隐藏文件
- `$`：调用变量，如 `$PATH`、`$num`
- `*`：通配符，如 `ls /etc/a*f`
- `~`：家目录（root 为 `/root`，普通用户为 `/home/用户名`）
- `/`：根目录
- `-` / `--`：短格式选项 / 长格式选项

**命令基本格式**：`命令 [选项] [参数]`；命令、选项、参数之间用空格隔开；严格区分大小写。

---

## 二、关机与重启（第2章）

| 命令 | 说明 |
| --- | --- |
| `halt` | 停机不断电；`halt -p` 停机并断电；`halt --reboot` 重启 |
| `poweroff` | 停机并断电（等价 `halt -p`）；`poweroff --halt` 仅停机 |
| `shutdown` | 安全优雅关机（生产首选）；`shutdown -h now` 立刻关机；`shutdown -h +10 "提示语"` 延时关机并广播；`shutdown -H` 停机；`shutdown -P` 断电 |
| `reboot` | 重启；`reboot --halt` 停机；`reboot -p` 停机断电 |

---

## 三、文件与目录操作（4.5）

| 命令 | 功能 | 常用选项 |
| --- | --- | --- |
| `cd` | 切换目录 | `cd -` 返回上次目录；`cd -P` 走软链接真实地址；`cd -L` 走软链接本身 |
| `ls` | 列出文件 | `-l` 详细信息（ll）；`-a` 显示隐藏文件；支持多目录 `ls /usr/ /opt/` |
| `stat` | 查看文件元信息 | 显示 Inode、atime（访问）、mtime（内容修改）、ctime（状态修改） |
| `touch` | 创建空文件 / 修改时间 | `-d` 指定日期（`touch -d '2022-01-01 01:01:01'`）；`-t` 指定时间（YYMMDDhhmm）；`-a` 只改 atime；`-m` 只改 mtime；`-c` 文件不存在不新建 |
| `mkdir` | 创建目录 | `-p` 递归创建多级目录；`-m` 指定权限（如 `mkdir -m 711 test`）；支持 `mkdir test{1..9}` |
| `rmdir` | 删除空目录 | `-p` 递归删除空目录；非空目录会报错 |
| `cp` | 复制文件/目录 | `-r` 复制目录；`-p` 保留属性；`-a` = -d -p -r；`-i` 覆盖询问；`-l` 建硬链接；`-s` 建软链接；`-u` 增量更新 |
| `mv` | 移动/重命名 | `-f` 强制覆盖；`-i` 询问（默认）；`-n` 不覆盖；`-v` 显示过程；`-u` 更新；同目录移动即重命名，移动目录不需要 `-r` |
| `rm` | 删除文件/目录 | `-f` 强制删除；`-i` 删除前询问；`-r` 递归删除目录；`rm -rf` 慎用，删除不可恢复 |
| `ln` | 创建链接 | 硬链接：多个文件名指向同一 inode（`ln 源 目标`）；软链接：类似快捷方式（`ln -s 源 目标`）；`-f` 强制创建 |

**ls -l 输出 7 列含义**：权限/文件类型 → 引用计数 → 所有者 → 所属组 → 大小（字节）→ 修改时间 → 文件名。
文件类型：`-` 普通文件、`d` 目录、`l` 软链接。

---

## 四、查看文件内容（4.7）

| 命令 | 功能 | 常用选项 |
| --- | --- | --- |
| `cat` | 显示文件内容（适合小文件），可合并文件 | `-n` 显示行号；`-b` 非空行编号；`-A` 显示隐藏符号（=vET）；`-s` 合并连续空行；合并：`cat 1.txt 2.txt > 3.txt` |
| `tac` | 反向显示文件内容 | `tac 文件` |
| `more` | 分页查看（只能向后翻） | `+n` 从第n行开始；`-n` 每次显示n行；交互：空格翻页、回车下行、q 退出、/搜索 |
| `less` | 分页查看（可前后翻页，功能更强） | `-N` 显示行号；`-S` 超长截断；交互：/向下搜索、?向上搜索、n/N 上/下一个、g/G 首/尾行、q 退出 |
| `head` | 查看文件开头 | 默认前10行；`head -n 20` 或 `head -20` |
| `tail` | 查看文件末尾 / 监听 | `tail -n 3`；`-f` 监听 inode 变化；`-F` 监听文件名变化（文件被删重建可继续） |
| `basename` | 取文件名（剔除目录） | `basename /etc/rc.d/rc.local` → `rc.local` |
| `dirname` | 取目录名（剔除文件名） | `dirname /etc/rc.d/rc.local` → `/etc/rc.d` |
| `find` | 按条件查找文件 | `-name` 名称；`-perm` 权限；`-user` 所有者；`-type` 类型(b/d/c/p/l/f)；`-size +50KB`；`-mtime -7` 7天内修改；`-exec ... {} \;` 对结果执行命令 |

**find 示例**
```bash
find / -name *.conf          # 全盘搜 *.conf
find /etc -size +1M          # 找大于1M的文件
find /home -user zhang       # 找某用户文件
find . -mtime -7             # 近7天修改的文件
find / -name '*.mp4' -exec rm -rf {} \;
```

---

## 五、Vi / Vim 编辑器（4.6）

- 安装：`yum -y install vim`
- 三种模式：
  - **命令模式**：打开文件默认进入；移动光标、`dd` 删行、`yy` 复制、`p` 粘贴、`/` 查找（`n` 下一个、`N` 上一个）
  - **编辑模式**：按 `i`（光标前插入）、`a`（光标后插入）、`o`（下方新行）进入；`Esc` 返回命令模式
  - **底行模式**：命令模式下输入 `:` 进入；`w` 保存、`q` 退出、`wq` 保存退出、`q!` 强制退出不保存、`set nu` 显示行号

---

## 六、文件传输（4.8）

### Windows ↔ Linux
- Xftp 图形化工具
- lrzsz 插件：`yum -y install lrzsz`；`rz` 从 Windows 上传；`sz 文件名` 下载到 Windows

### Linux ↔ Linux
**scp（安全复制，基于 SSH）**
```bash
scp 源地址 目标地址
scp -Crp -l 1 test/ root@192.168.100.100:~   # 本机→远端
scp root@192.168.100.100:/etc/profile ~       # 远端→本机
```
- `-C` 压缩；`-r` 递归目录；`-p` 保留时间/权限；`-P` 指定 SSH 端口；`-l` 限制带宽 KB/s；`-v` 调试
- 首次连接需输入 `yes`，主机记录在 `~/.ssh/known_hosts`

**rsync（同步/增量备份）**
- 常用选项：`-r` 递归；`-v` 详细信息；`-z` 压缩；`--exclude` 排除；`--bwlimit` 限带宽；`--partial`/`--progress`/`-P` 断点续传；`--delete` 删除目标端多余文件
- 区别：scp 全量复制、简单；rsync 只传变化部分、支持断点续传、适合重复同步和大文件

---

## 七、归档与压缩（4.9）

**tar（打包/解包/压缩）**
```bash
tar -cvf test.tar t1          # 打包
tar -xvf test.tar             # 解包
tar -zcvf test.tar.gz t1/     # 打包并压缩 gzip (-z)
tar -zxvf test.tar.gz -C /opt # 解压到指定目录
tar -jcvf test.tar.bz2 t1/    # bzip2 压缩 (-j)
```
- 选项：`-c` 打包、`-x` 解包、`-v` 显示过程、`-f` 指定包名、`-z` gzip、`-j` bzip2、`-C` 指定解压目录

**zip / unzip（Windows/Linux 通用）**
```bash
yum -y install zip unzip      # 先安装
zip anaconda-ks.cfg.zip 文件   # 压缩
zip -r test.zip t1/           # 递归压缩目录
unzip test.zip                # 解压到当前目录
unzip -d /opt/ test.zip       # 解压到指定目录
unzip -n test.zip             # 不覆盖已存在文件
unzip -l test.zip             # 只查看文件列表
unzip -t test.zip             # 检查压缩包是否损坏
unzip -o test.zip             # 覆盖式解压
```
- zip 选项：`-r` 递归；`-m` 压缩后删原文件；`-v` 显示过程；`-q` 静默；`-1~-9` 压缩级别；`-u` 更新

---

## 八、磁盘与文件大小（4.10）

| 命令 | 功能 | 常用选项 |
| --- | --- | --- |
| `df` | 查看磁盘分区使用量（Disk Free） | `-h` 易读显示；`-a` 所有文件系统；`-i` inode 信息；`-T` 显示文件系统类型；`df -h /boot` 指定分区 |
| `du` | 查看文件/目录占用空间（Disk Usage） | `-h` 易读；`-s` 仅显示总计；`-a` 显示所有文件；`-k/-m/-g` 单位；`du -h --max-depth=1 /usr/` |

---

## 九、网络命令（第5章）

| 命令 | 功能 | 常用示例 |
| --- | --- | --- |
| `hostname` | 临时改主机名 | `hostname node01`；永久改 `vi /etc/hostname` |
| `vi /etc/hosts` | 配置 IP↔域名映射 | `192.168.100.101 node01`（所有服务器都要配） |
| `ifconfig` | 查看/配置网卡 | `yum -y install net-tools`；无则用 `ip addr` |
| `ip addr` | 查看 IP 地址（替代 ifconfig） | `ip addr` |
| `netstat` | 查看网络连接/端口 | `netstat -a` 所有连接；`-at` TCP；`-au` UDP；`-lntp` 监听端口+进程（l监听 n数字 t TCP p进程） |
| `ping` | 测试网络连通性（ICMP） | `ping -c 5 baidu.com` 连续5次；`-c 3 -i 2` 3次间隔2秒 |
| `telnet` | 测试远端端口连通 | `yum -y install telnet`；`telnet IP 22` |
| `curl` | 基于 URL 的文件传输工具 | `-o 文件` 保存到指定文件；`-O` 保留远程文件名；`-u 用户名` 带认证 |
| `firewall-cmd` | 防火墙端口/服务管理 | 见下方 |

**firewall-cmd 常用命令**
```bash
systemctl status firewalld        # 查看防火墙状态
systemctl stop firewalld          # 临时关闭
systemctl disable firewalld       # 禁用开机自启
firewall-cmd --state              # 查看运行状态
firewall-cmd --reload             # 重载配置
firewall-cmd --add-service=ftp --permanent          # 永久开放 ftp 服务
firewall-cmd --zone=public --add-port=80/tcp --permanent   # 永久开放 80 端口
firewall-cmd --zone=public --query-port=80/tcp      # 查看端口是否开放
firewall-cmd --zone=public --remove-port=80/tcp --permanent # 移除端口
```

**SSH 免密登录（非对称加密）**
```bash
ssh-keygen -t rsa -P '' -f ~/.ssh/id_rsa   # 生成密钥对（-t 类型 -P 私钥密码 -f 保存路径）
ssh-copy-id -i ~/.ssh/id_rsa.pub root@192.168.100.102   # 拷贝公钥到目标机
ssh root@node02                             # 免密登录
```
- 原理：公钥写入对方 `~/.ssh/authorized_keys`；免密是单向的，反向需要再操作一次
- 首次连接会提示信任主机，记录于 `~/.ssh/known_hosts`；可用 `~/.ssh/config` 写入 `LogLevel=quiet` 等忽略校验

---

## 十、日期与时间（第6章）

| 命令 | 功能 | 常用示例 |
| --- | --- | --- |
| `date` | 显示/设置日期时间 | `date` 当前时间；`date -s 06:06:06` 设时间；`date -s 2022-06-06` 设日期；`date -s '2022-06-06 06:06:06'`；`-d` 显示指定时间；`-u` 格林威治时间 |
| `cal` | 显示日历 | `cal` 当月；`cal -3` 近三个月；`cal 2 2020` 指定年月；`-y` 全年；`-j` 当年第几天 |
| `ntpdate` | 同步时间 | `yum -y install ntp`；`ntpdate cn.ntp.org.cn` 同步中央服务器；`ntpdate 192.168.100.101` 同步本地 NTP 服务器 |
| 时区设置 | 查看/修改时区 | `ll /etc/localtime` 查看；`ln -sf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime` 设置上海时区 |
| `systemctl start ntpd` | 启动 NTP 服务 | 配合 `/etc/ntp.conf` 配置 restrict/server/driftfile |

---

## 十一、用户、组与权限（第7章）

### 用户管理
| 命令 | 功能 | 常用选项/示例 |
| --- | --- | --- |
| `useradd` | 创建用户 | `-d` 家目录；`-e` 过期时间；`-f` 过期后停权天数；`-g` 指定组；`-G` 附属组；`-m` 自动建家目录；`-u` 指定 UID；`useradd zhangsan` 默认创建同名组和家目录 |
| `passwd` | 设置/修改密码 | `passwd zhangsan` |
| `id` | 查看用户信息 | `id zhangsan` 显示 uid/gid/groups |
| `usermod` | 修改用户 | `usermod -l 新名 旧名` 改名；`-L` 锁定；`-U` 解锁；`-g 组` 改主组；`-G 组1,组2` 改附属组 |
| `userdel` | 删除用户 | `userdel -r zs`（默认删除组和家目录） |
| `su` | 切换用户 | `su - lisi`（带 `-` 才会同时切换环境变量，否则 PATH/MAIL 不切换） |

### 组管理
| 命令 | 功能 | 示例 |
| --- | --- | --- |
| `groupadd` | 创建组 | `groupadd java` |
| `groupmod` | 修改组 | `groupmod -n bigdata java` |
| `groupdel` | 删除组 | `groupdel python` |
| `groups` | 查看用户所属组 | `groups`、`groups zhangsan` |

### 权限管理
- 权限位：`r` 读(4)、`w` 写(2)、`x` 执行(1)；分为 所有者(U) / 所属组(G) / 其他(O) 三组
- `chown 用户:组 文件名`：修改文件所属；`chown -R 用户:组 目录/` 递归修改
- `chmod` UGO 模型：`chmod u+x 文件`、`chmod go+wx 文件`、`chmod ugo-wx 文件`
- `chmod` 数字模型（777 模型）：`chmod 644 文件`（rw-r--r--）；对应关系 0=--- 1=--x 2=-w- 3=-wx 4=r-- 5=r-x 6=rw- 7=rwx
- 赋予普通用户管理员权限：`visudo` 编辑 `/etc/sudoers`，添加配置后使用 `sudo 命令` 执行

**用户相关文件**：`/etc/passwd`（用户信息）、`/etc/shadow`（密码信息）

---

## 十二、管道与重定向（第8章）

### 管道
- `|`：将前一个命令的输出作为后一个命令的输入
```bash
ping -c 1 baidu.com | grep from | cut -d ' ' -f 4   # 提取 IP
head -10 anaconda-ks.cfg | tail -3
```

### 重定向
| 符号 | 作用 |
| --- | --- |
| `>` | 输出重定向（覆盖写入；文件不存在则创建，如 `echo > .bash_history` 清空文件） |
| `>>` | 输出重定向（追加写入） |
| `2>` | 错误输出重定向（`ls /ete 2> error.txt`） |
| `2>&1` | 正确+错误都重定向（`ls /etc /ete > test.txt 2>&1`） |
| `/dev/null` | 黑洞（丢弃输出，`ls /abc > /dev/null 2>&1`） |
| `<` | 输入重定向（`grep root < /etc/passwd`） |
| `<< EOF` | 以 EOF 标记的多行输入（`cat > 文件 << EOF ... EOF`） |

标准文件描述符：STDIN=0（键盘）、STDOUT=1（屏幕）、STDERR=2（屏幕）。

---

## 十三、系统进程管理（第9章）

| 命令 | 功能 | 示例 |
| --- | --- | --- |
| `ps` | 查看进程状态 | `ps -ef` 全部进程详细信息（UID PID PPID C STIME TTY TIME CMD）；`ps -u root` 指定用户进程；配合 `ps -ef | grep ssh` 过滤 |
| `top` | 动态查看系统资源/进程 | `top`（内存使用率、CPU 等） |
| `&` | 后台执行 | `ping www.baidu.com >> baidu.txt &` |
| `jobs` | 查看当前用户后台进程 | `jobs -l` |
| `nohup` | 后台不挂断运行 | `nohup ping www.baidu.com >> baidu.txt 2>&1 &`（需配合 `2>&1`） |
| `kill` | 杀死进程 | `kill -15 PID`（SIGTERM 优雅停止，可能被阻塞）；`kill -9 PID`（SIGKILL 强制杀死） |

---

## 十四、软件安装（第10章）

### 安装方式总览
1. 安装包：CentOS 用 `rpm`；Debian/Ubuntu 用 `deb`；Windows `.exe/.msi`；macOS `dmg`
2. 绿色版压缩包：解压即用
3. `yum` 在线安装（自动解决依赖）
4. 源码编译安装：`./configure && make && make install`

### rpm（红帽软件包管理器）
```bash
rpm -ivh 包名.rpm          # 安装并显示过程
rpm -qa | grep jdk         # 查询已安装的包
rpm -ql 包名               # 查询安装路径/文件列表
rpm -evh 包名              # 卸载
rpm -Uvh 包名.rpm          # 升级
rpm -e --nodeps 包名       # 忽略依赖卸载
```
- 其他选项：`-a` 所有包；`-f` 查询文件属于哪个包；`-p` 查询未安装包；`-R` 依赖关系；`-v/-vv` 详细过程

### yum（基于 RPM 的包管理器）
```bash
yum -y install 包名        # 安装（-y 全自动 yes）
yum -y remove 包名         # 卸载
yum -y update 包名         # 升级
yum check-update           # 检查可更新包
yum list / search / info   # 查询包信息
yum clean all              # 清理缓存
yum makecache              # 生成缓存
yum -y install 本地.rpm    # 安装本地 rpm（自动补依赖）
```
- 替换国内源：备份 `mv /etc/yum.repos.d/CentOS-Base.repo /etc/yum.repos.d/CentOS-Base.repo.backup`，再用 `curl -o /etc/yum.repos.d/CentOS-Base.repo http://mirrors.aliyun.com/repo/Centos-7.repo` 下载阿里源

### 压缩包安装（如 Tomcat）
```bash
tar -zxf apache-tomcat-9.0.72.tar.gz -C /opt/yjx/   # 解压即用
# 然后配置环境变量 /etc/profile
export TOMCAT_HOME=/opt/yjx/apache-tomcat-9.0.72
export PATH=$TOMCAT_HOME/bin:$PATH
source /etc/profile        # 重新加载生效
```

### rpm / 压缩包 / yum 三种方式对比

**rpm（本地安装包方式）**
- 特点：先下载 `.rpm` 安装包再本地安装；包信息登记进 rpm 数据库，统一管理；免编译
- 优点：可离线安装（下载好包后不依赖网络）；安装快、管理规范，能 `rpm -qa / -ql` 精确查询；来源可控（官方或镜像站下载）
- 缺点：**不自动解决依赖**，缺依赖要手动一个个装，易出现“装 A 缺 B、装 B 缺 C”的连锁问题；下载时需匹配系统版本和架构（el7、x86_64 等）
- 注意：`-ivh` 首次安装、`-Uvh` 升级；`rpm -e` 报依赖失败属正常，`--nodeps` 强制卸载可能破坏系统，慎用

**压缩包（绿色版，解压即用）**
- 特点：软件以 `tar.gz / zip` 打包发布，解压即用；不写 rpm 数据库，无安装过程，相当于“绿色版”
- 优点：灵活——可解压到任意目录（如 `/opt/`），便于目录规范、多版本共存；自带依赖、无连锁依赖问题；删目录即“卸载”；适合离线分发部署（Tomcat、JDK 等）
- 缺点：不会自动注册系统服务/开机自启；不会自动配置环境变量；无统一卸载管理，删除易留残留；启动/管理脚本要自己维护
- 注意：解压到指定目录加 `-C`；配完 `/etc/profile` 要 `source` 生效；需开机自启时手写 systemd 单元文件

**yum（在线仓库方式，基于 rpm）**
- 特点：联网从 yum 源（软件仓库）下载安装，底层仍是 rpm；核心优势是**自动解决依赖**，依赖包一起装好
- 优点：一条命令完成安装/卸载/升级；无需手工处理依赖链；可换阿里等国内镜像源加速；适合批量安装基础软件（vim、net-tools、telnet、ntp 等）
- 缺点：依赖网络和源可用性；只能安装仓库中有的版本，版本通常偏旧、拿不到最新
- 注意：`yum -y install 本地.rpm` 可让 yum 自动补依赖；换源先备份 `/etc/yum.repos.d/` 原文件；`clean all` / `makecache` 清缓存、重建缓存

| 方式 | 是否需联网 | 是否自动解决依赖 | 卸载/管理 | 典型场景 |
| --- | --- | --- | --- | --- |
| rpm | 仅下载时需要 | 否 | 规范（`rpm -e`） | 官方提供 rpm 包、离线安装、版本固定 |
| 压缩包 | 仅下载时需要 | 自带依赖 | 删目录即卸载 | Tomcat/JDK 等目录可控、多版本部署 |
| yum | 是（在线仓库） | 是 | 规范（`remove`） | 装基础软件、批量部署、依赖复杂场景 |

- 选择建议：默认优先 `yum`（省事）；仓库没有或要固定版本、离线装 → `rpm`；要指定目录/多版本共存/离线分发绿色版 → 压缩包

### 源码编译安装（如 Nginx）
```bash
wget https://nginx.org/download/nginx-1.24.0.tar.gz   # 下载源码
yum -y install gcc gcc-c++ pcre pcre-devel zlib zlib-devel openssl-devel  # 装依赖
tar -zxvf nginx-1.24.0.tar.gz                          # 解压
cd nginx-1.24.0
./configure --prefix=/opt/yjx/nginx/                   # 配置安装目录
make && make install                                   # 编译并安装
# Nginx 常用命令
sbin/nginx -t -c 配置文件   # 检测配置语法
sbin/nginx -c 配置文件      # 启动
sbin/nginx -s reload        # 平滑重启
sbin/nginx -s quit / stop   # 停止
```

```
安装步骤：
1. 检查系统环境是否有缺失依赖  ./configure
2. 安装缺失依赖
3. 用户是否需要进行安装目录配置、插件配置等  ./configure --prefix=/opt/yjx/nginx/
4. 编译成可安装文件 make
5. 安装 make install
4 和 5 可以合并一条命令执行：make && make install

```
### 环境变量
- 常见环境变量：`PATH`（命令搜索路径）、`HOME`、`MAIL`、`SHELL`、`HISTSIZE`、`LOGNAME`、`HOSTNAME`、`LANG`
- 配置位置：
  - `/etc/profile`：系统级，所有用户所有 Shell；改后 `source /etc/profile`
  - `/etc/profile.d/*.sh`：自定义环境变量脚本目录（推荐开发机使用）
  - `~/.bashrc`：用户级，每次启动 Shell 读取；改后 `source ~/.bashrc`
  - `~/.bash_profile`：用户级，单个用户生效
- 写法：`export JAVA_HOME=/usr/java/jdk1.8.0_351-amd64`、`export PATH=$JAVA_HOME/bin:$PATH`
- Windows 路径分隔符是 `;`，Linux 是 `:`

---

## 十五、系统服务 systemd（10.3）

CentOS 7 起由 systemd 取代 init；systemd 是 PID 为 1 的第一个用户进程。管理的资源称为 Unit。

### 常用命令
```bash
systemctl start 服务名       # 启动服务
systemctl stop 服务名        # 停止服务
systemctl restart 服务名     # 重启服务
systemctl reload 服务名      # 重载配置
systemctl status 服务名      # 查看状态
systemctl enable 服务名      # 设置开机自启
systemctl disable 服务名     # 取消开机自启
systemctl daemon-reload      # 修改配置文件后重载
```

### 服务目录
- `/etc/systemd/system/*`：系统管理员安装的单元（优先级高）
- `/run/systemd/system/*`：运行时动态创建
- `/usr/lib/systemd/system/*`：系统/软件安装时的配置

### 配置文件结构（.service，三个部分）
- `[Unit]`：Description（描述）、After/Before（启动顺序）、Requires/Wants（依赖）、Conflicts（冲突）
- `[Service]`：Type（simple/forking/oneshot/dbus/notify）、ExecStart（启动命令）、ExecStop、ExecReload、ExecStartPre/Post、User/Group、Restart（no/always/on-failure 等）、RestartSec、PIDFile、Environment、EnvironmentFile、PrivateTmp
- `[Install]`：WantedBy=multi-user.target（开机自启挂载目标）

```bash
# 自定义服务示例（Nginx）
cat > /usr/lib/systemd/system/nginx.service << EOF
[Unit]
Description=Nginx
After=network.target
[Service]
Type=forking
PIDFile=/opt/yjx/nginx/logs/nginx.pid
ExecStart=/opt/yjx/nginx/sbin/nginx
ExecReload=/opt/yjx/nginx/sbin/nginx -s reload
ExecStop=/opt/yjx/nginx/sbin/nginx -s quit
[Install]
WantedBy=multi-user.target
EOF
```

### 日志管理
```bash
journalctl        # 查看 systemd 服务日志（由 journald 管理）
```
- 运行级别对应 target：0 poweroff（关机）、1 rescue（救援）、3 multi-user（无图形多用户）、5 graphical（图形）、6 reboot（重启）

---

## 十六、文本处理三剑客（第11章）

### 普通剑客
| 命令 | 功能 | 常用选项 |
| --- | --- | --- |
| `cut` | 按列提取内容 | `-d 分隔符`（默认 Tab）；`-f 字段`；`-c 字符范围`（`cut -c 1-3`）；`-b` 字节；`--complement` 取反 |
| `sort` | 排序 | `-r` 倒序；`-n` 按数值；`-k 列` 指定排序列；`-t 分隔符`；`-u` 去重；`-o 文件` 结果写入文件 |
| `wc` | 统计 | `-l` 行数；`-w` 字数；`-c` 字节数；`-m` 字符数；`-L` 最长行长度 |
| `uniq` | 去重相邻行 | `uniq 文件`（一般配合 sort 使用） |

```bash
cut -d ' ' -f 2 student.txt          # 取第2列
sort -rk 3 student.txt               # 按第3列倒序
sort -t ' ' -uk 4 student.txt        # 按第4列去重排序
wc -l student.txt                    # 统计行数
```

### 剑客1号 grep（搜索）
```bash
grep [选项] 模式 文件
grep zhangsan /etc/passwd
ps -ef | grep nginx                  # 配合管道查进程
grep -E "[1-9]+" /etc/passwd         # 正则表达式
```
- 常用选项：`-i` 忽略大小写；`-c` 只输出匹配行数；`-n` 显示行号；`-v` 显示不匹配的行；`-w` 整词匹配；`-x` 整行匹配；`-r` 递归；`-E` 扩展正则；`-F` 固定字符串；`-l` 只列文件名

### 剑客2号 sed（流编辑器）
```bash
sed [选项] '脚本命令' 文件
sed -i '/^SELINUX=/c SELINUX=disabled' /etc/selinux/config   # 直接改文件
sed -n '/90/p' student.txt           # 打印匹配行
nl letters.txt | sed '2d'            # 删除第2行
nl letters.txt | sed '2a Hello\nWorld'  # 第2行后追加
nl letters.txt | sed '2,3c No 2-3 number'  # 替换第2~3行
nl letters.txt | sed '2,3s/abc/ABC/g'     # 替换文本
```
- 常用选项：`-e` 脚本命令；`-f` 脚本文件；`-n` 屏蔽默认输出；`-i` 直接修改源文件（慎用）
- 行选择：`2` 第2行、`m,n` 第m到n行、`m,+n`、`m~n`、`m,$`、`/模式/` 匹配行

### 剑客3号 awk（文本处理语言）
```bash
awk [选项] '模式{动作}' 文件
awk -F ":" 'NR>=2 && NR<=6{print NR,$1}' /etc/passwd   # 第2~6行输出行号和第一列
awk -F ":" 'NR==1{print NR,$1}NR==2{print NR,$NF}' /etc/passwd  # 多模式动作
awk -F ":" '{print NR,$1}' /etc/passwd   # 处理每一行
grep "A temporary password" /var/log/mysqld.log | awk '{print $NF}'  # 取最后一列
```
- 常用选项：`-F` 指定分隔符（默认空格/Tab）；`-v var=val` 自定义变量；`-f` 从脚本文件读取
- 内置变量：`NR` 行号、`$1` 第一列、`$NF` 最后一列
- 只有模式无动作 → 默认输出整行；只有动作无模式 → 处理每一行

---

## 十七、定时任务 crontab（第12章）

```bash
crontab -e          # 编辑当前用户定时任务
crontab -l          # 列出定时任务
crontab -r          # 删除所有定时任务
crontab -u 用户      # 指定用户（仅 root）
```

**格式**：`分 时 日 月 星期 命令`（5 个时间字段 + 1 个命令）
- `*` 每个时刻；`,` 分隔多个值；`-` 范围；`/n` 每隔 n 个单位

**示例**
```bash
* * * * * command                 # 每分钟执行
3,15 * * * * command              # 每小时第3、15分钟
3,15 8-11 * * * command           # 8~11点的第3、15分钟
30 21 * * * /etc/init.d/xxx restart   # 每晚21:30
10 1 * * 6,0 /etc/init.d/xxx restart  # 每周六、周日1:10
0 23 * * 6 /etc/init.d/xxx restart    # 每周六23:00
0 */1 * * * /etc/init.d/xxx restart   # 每小时
0 11 6 * mon-wed /etc/init.d/xxx restart  # 每月6号且周一~周三11:00
```

---

## 十八、系统启动管理（第13章）

### rc.local（开机自动执行）
```bash
vim /usr/local/scripts/initdate.sh    # 编写启动脚本
chmod +x /usr/local/scripts/initdate.sh
echo "source /usr/local/scripts/initdate.sh" >> /etc/rc.d/rc.local
chmod +x /etc/rc.d/rc.local           # 必须赋予执行权限
```

### systemd 开机自启（推荐）
```bash
cat > /usr/lib/systemd/system/autodate.service << EOF
[Unit]
Description=Use ntp to automatically synchronize time
After=network.target
[Service]
Type=oneshot
ExecStart=/usr/local/scripts/initdate.sh
Restart=no
RemainAfterExit=yes
[Install]
WantedBy=multi-user.target
EOF
systemctl enable autodate.service
```
