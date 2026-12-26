# Linux 命令速查表（一页版）

> 关联：[运维模块首页](/ops/) · [Linux & Shell 面试真题](/ops/linux-interview)

---

> 来源：《GNU/Linux（CentOS-7.9.2009）》

## 基础 & 系统信息
- `who` 在线用户 · `whoami` 当前用户 · `pwd` 当前目录 · `clear` 清屏
- `uname -a` 内核信息 · `hostname` 主机名 · `free -h` 内存 · `date` 时间
- `echo $PATH` 打印/变量 · `history` 历史命令 · `help cd` / `man clear` 帮助
- 特殊字符：`.` 当前目录 `..` 父目录 `~` 家目录 `/` 根目录 `*` 通配符 `$` 变量 `-`/`--` 选项

## 关机重启
- `shutdown -h now` 安全关机 · `shutdown -h +10 "提示"` 延时关机
- `poweroff` 断电 · `halt` 停机不断电 · `reboot` 重启

## 文件与目录
- `cd 路径` 切换（`-` 回上次） · `ls -l` 详情 / `-a` 隐藏
- `stat 文件` 元信息（inode/atime/mtime/ctime） · `touch 文件` 建文件/改时间
- `mkdir -p a/b/c` 递归建目录 · `rmdir` 删空目录
- `cp -r 源 目标` 复制 · `mv 源 目标` 移动/改名 · `rm -rf` 强制递归删（慎用！）
- `ln 源 目标` 硬链接 · `ln -s 源 目标` 软链接
- `ls -l` 7 列：权限/类型 · 引用计数 · 所有者 · 所属组 · 大小 · 修改时间 · 文件名（`-`文件 `d`目录 `l`链接）

## 查看文件
- `cat 文件` 小文件 · `tac` 反序 · `more/less` 分页（less 可前后翻，`/`搜索 `q`退出）
- `head -20` 前20行 · `tail -3` 后3行 / `tail -f` 实时监听 · `tail -F` 按文件名监听
- `basename 路径` 取文件名 · `dirname 路径` 取目录
- `find 路径 -name '*.conf'` / `-type f` / `-size +1M` / `-mtime -7` / `-exec rm {} \;`

## Vi/Vim
- 命令模式（默认）→ `i/a/o` 进编辑模式 → `Esc` 回命令模式 → `:` 进底行模式
- `:w` 保存 `:q` 退出 `:wq` 保存退出 `:q!` 不保存强退 · `set nu` 行号
- 命令模式：`dd` 删行 `yy` 复制 `p` 粘贴 `/` 查找（n 下一个 N 上一个）

## 文件传输
- `scp 源 目标` 安全复制（`-r` 目录 `-P` 端口 `-l 1` 限速1KB/s）
- `rsync -avz 源 目标` 增量同步（`-P` 断点续传 `--delete` 同步删除）
- `rz` 上传 / `sz 文件` 下载（需 `yum -y install lrzsz`）

## 归档压缩
- `tar -zcvf a.tar.gz 目录` 打包压缩 · `tar -zxvf a.tar.gz -C /opt` 解压（`-j` 换 bz2）
- `zip -r a.zip 目录` · `unzip a.zip -d /opt`（`-l` 查看 `-t` 校验）

## 磁盘
- `df -h` 分区用量 · `du -sh 目录` 目录占用

## 网络
- `ifconfig` / `ip addr` 查 IP（需 `yum install net-tools`）
- `netstat -lntp` 监听端口+进程 · `ping -c 5 域名` 连通性 · `telnet IP 端口` 测端口
- `curl -o 文件 URL` 下载（`-O` 保留文件名 `-u 用户` 认证）
- 防火墙：`systemctl stop/disable firewalld` 关/禁 · `firewall-cmd --add-port=80/tcp --permanent` 放行端口 → `--reload`
- SSH 免密：`ssh-keygen -t rsa -P '' -f ~/.ssh/id_rsa` 生成 → `ssh-copy-id -i ~/.ssh/id_rsa.pub root@IP` 拷贝 → `ssh root@node02` 登录

## 日期时间
- `date` / `date -s '2022-06-06 06:06:06'` 查看/设置
- `cal -3` 近3月日历 · `ntpdate cn.ntp.org.cn` 时间同步（装 `yum install ntp`）

## 用户·组·权限
- `useradd 用户` 建用户（默认建同名组/家目录）→ `passwd 用户` 设密码
- `usermod -l 新 旧` 改名 / `-L` 锁 / `-U` 解锁 · `userdel -r 用户` 删除
- `su - 用户` 切换（带 `-` 才切环境变量）
- `groupadd/groupmod -n/groupdel` 组管理 · `groups 用户` 查看所属组
- `chown 用户:组 文件` 改所属（`-R` 递归） · `chmod u+x` / `chmod 644` 改权限
- 权限值：r=4 w=2 x=1（UGO 三组，7=rwx 5=rx 4=r 6=rw 0=---）
- `visudo` 配 sudoers → 普通用户用 `sudo 命令`

## 管道 & 重定向
- `|` 传给下一条命令：`ps -ef | grep ssh`
- `>` 覆盖写入 · `>>` 追加 · `2>` 错误输出 · `2>&1` 全都要 · `/dev/null` 黑洞 · `<` 输入重定向 · `<< EOF` 多行输入

## 进程
- `ps -ef` 全部进程 · `top` 动态资源 · `jobs -l` 后台任务
- `命令 &` 后台运行 · `nohup 命令 >> log 2>&1 &` 不挂断后台
- `kill -15 PID` 优雅停（可能被阻塞） · `kill -9 PID` 强制杀

## 软件安装
- `rpm -ivh 包` 装 / `-qa | grep` 查 / `-ql` 查路径 / `-e` 卸 / `-Uvh` 升级
- `yum -y install 包` 装 / `remove` 卸 / `update` 升级 / `clean all` 清缓存 / `makecache` 建缓存
- 换国内源：备份 `CentOS-Base.repo` → `curl -o /etc/yum.repos.d/CentOS-Base.repo http://mirrors.aliyun.com/repo/Centos-7.repo`
- 源码装：`./configure --prefix=路径` → `make && make install`
- 环境变量：写 `/etc/profile`（系统级）或 `~/.bashrc`（用户级）→ `source` 生效；`export PATH=$JAVA_HOME/bin:$PATH`

## systemd 服务
- `systemctl start/stop/restart/reload/status/enable/disable 服务` · `daemon-reload` 重载配置
- 配置：`/usr/lib/systemd/system/xxx.service`（[Unit] [Service] [Install]，`WantedBy=multi-user.target` 开机自启）
- 日志：`journalctl`

## 文本三剑客
- `grep -in '模式' 文件` 搜索（`-v` 反选 `-E` 正则 `-r` 递归）
- `sed -i 's/旧/新/g' 文件` 替换（`-n '2,3p'` 打印 `'2d'` 删除 `'2a 文本'` 追加）
- `awk -F ':' '{print NR,$1}' 文件` 取列（`$NF` 最后一列）
- 辅助：`cut -d ' ' -f 2` 切列 · `sort -k 3 -r` 排序 · `wc -l` 计数 · `uniq` 去重

## 定时任务
- `crontab -e` 编辑 / `-l` 查看 / `-r` 删除 / `-u 用户` 指定用户
- 格式：`分 时 日 月 周 命令`（`*` 每刻 `,` 列举 `-` 范围 `/n` 间隔）
- 例：`30 21 * * * 命令` 每晚21:30 · `*/5 * * * * 命令` 每5分钟

## 开机自启
- rc.local：脚本写入 `/etc/rc.d/rc.local` + `chmod +x`
- 推荐 systemd：写 `.service` 后 `systemctl enable 服务`
