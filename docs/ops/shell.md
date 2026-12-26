# Shell 脚本编程知识总结 - 2026-09-05

> 关联：[运维模块首页](/ops/) · [Linux & Shell 面试真题](/ops/linux-interview)

---

## Wiki-Link 连接表

| 源文件 | 关联 |
|--------|------|
| [大数据阶段一](/bigdata/) | MOC 枢纽页 |
| [Linux 命令分类总结](/ops/linux) | 前置：Linux 基础命令（文件/进程/网络/权限） |
| [Linux 命令速查表](/ops/linux-ref) | 前置：Linux 命令一页速查 |
| [Linux 常用指令知识总结](/java/linux) | 同级：Linux 部署实操（环境变量/服务/免密） |

> 来源：Shell.pdf（60 页，第 1~8 章）；环境：CentOS 7 / bash

---

## 1. Shell 概述与第一个脚本 ★★★

> 来源：Shell.pdf 第 1~5 章

| 术语 | 含义 |
|------|------|
| Shell | 应用程序 / 命令解释器（壳），架在用户与内核之间的“代理”，本身不是内核的一部分 |
| Kernel | 操作系统内核，直接控制 CPU/内存等硬件，关键代码存放在受保护的内存区域 |
| bash | Bourne Again SHell，GNU 官方 Shell 解释器，兼容 sh/csh 特性并遵循 POSIX，多数 .sh 脚本可直接运行 |
| 脚本 | 一组按顺序执行的命令，用于自动完成任务，约定存为 .sh 文件 |

查看本机解释器：`cat /etc/shells`（列出 /bin/sh、/bin/bash 等）、`which bash sh`。
常用 Shell 内置变量：`${BASH}`、`${BASH_VERSION}`、`$OSTYPE`、`$USERNAME`、`$HOME`、`$PWD`。

### 1.1 She Bang 与第一个脚本

```bash
#!/bin/bash          # 第一行指定解释器，内核按此路径调用
echo "Hello World!"  # echo 将文本输出到标准输出 stdout
```

> 注意事项：`#!` 必须位于脚本第一行；`#!` 与解释器路径之间不能有空格；`#` 同时是注释符，解释器自动忽略本行。扩展名 `.sh` 只是约定，不影响执行。

### 1.2 五种执行方式与区别

| 执行方式 | 格式 | 特点 |
|---------|------|------|
| 相对/绝对路径 | `./hello.sh`、`/root/hello.sh` | 要求脚本有 x 权限（先 `chmod +x`），内核按 `#!` 找解释器 |
| bash / sh | `bash hello.sh`、`sh hello.sh` | **新开子 bash** 执行，不需要 x 权限 |
| source / . | `source hello.sh`、`. hello.sh` | **在当前 bash** 中执行，可共享变量 |

```bash
bash hello.sh      # 子进程里没有父进程定义的变量 name
. hello.sh         # 当前进程执行，能读到 name
export name=value  # 导出为环境变量后，子进程也能读到
```

> 注意事项：`bash`/`sh` 与 `source`/`.` 的本质区别是“是否新开子进程”。子进程默认拿不到父进程变量，需 `export` 传递，因此 `/etc/profile` 中配置环境变量时前面必须加 `export`。
---

## 2. Shell 基础语法 ★★

> 来源：Shell.pdf 第 6 章（6.1~6.5）

### 2.1 注释

```bash
# 单行注释

<< EOF            # 多行注释方式一（EOF 可换成任意名称，如 COMMENT）
我是注释
我是注释
EOF

: '
我是注释          # 多行注释方式二
'
```

### 2.2 变量

| 规则 | 说明 |
|------|------|
| 命名 | 字母/数字/下划线组成；只能以字母或下划线开头；区分大小写；不能用关键字 |
| 赋值 | `变量=值`，等号两侧不能有空格；值含空白时必须加引号 |
| 取值 | `$var` 或 `${var}`，推荐写 `{}` 帮助识别变量边界 |
| 只读/删除 | `readonly url` 设为只读；`unset name` 删除变量 |
| 命令结果赋值 | `info=$(ls /usr/)`（推荐）；反引号形式易与单引号混淆，不推荐 |

```bash
name="zhangsan"
echo $name                 # 引用变量要加 $
skill="Shell"
echo "I am good at ${skill}Script"   # 不加 {} 会把 $skillScript 整体当变量名
```

变量类型：**局部变量**（当前 Shell 实例有效，其他会话/子进程访问不到）、**环境变量**（所有程序可访问）、**Shell 变量**（Shell 程序内置的特殊变量，如 `$PWD`、`$HOME`）。

### 2.3 引号

```bash
name="zhangsan"
echo 'My name is ${name}'   # 单引号：原样输出  My name is ${name}
echo "My name is ${name}"   # 双引号：解析变量  My name is zhangsan
```

> 注意事项：单引号内变量、命令一律不解析，单引号内不能再出现单引号（转义也不行）；双引号会先解析变量与命令；不用引号的值不能含空格，否则空格后的内容会被当成别的变量/命令。

### 2.4 位置参数与特殊变量

| 特殊变量 | 含义 |
|---------|------|
| `$0` | 当前脚本的文件名 |
| `$1`~`$9`、`${10}` | 第 n 个位置参数；达到 10 个以上必须写 `{}` |
| `$#` | 参数个数 |
| `$@` | 所有参数；被双引号包围时每个参数仍独立 |
| `$*` | 所有参数；被双引号包围时所有参数合并为一个整体 |
| `$?` | 上一条命令的退出状态 / 上一个函数的返回值 |
| `$$` | 当前 Shell 进程 ID |

```bash
echo "Process ID: $$"
echo "name: $1, age: $2, total: $#"
for var in "$@"; do echo ${var}; done   # Linux 和 Shell 分两行输出
for var in "$*"; do echo ${var}; done   # 输出一行 "Linux Shell"
```
---

## 3. 字符串与数组

> 来源：Shell.pdf 第 6 章（6.6~6.7）

### 3.1 字符串

字符串可用单引号、双引号或不用引号定义，规则同 2.3；Shell 中除数字外最主要的类型就是字符串。

- 长度：`echo ${#name}`（如 mrhelloworld → 12）
- 拼接：两个字符串并排即可，不需要运算符

```bash
name="zhangsan"
age=18
str1=$name$age            # 中间不能有空格 → zhangsan18
str2="$name $age"        # 双引号内可以有空格
str5="${name}同学：${age}岁"   # 变量紧贴中文/其他字符时务必加 {}
```

截取字符串四类写法（name=mrhelloworld、url=https://www.mrhelloworld.com）：

| 格式 | 含义 | 示例 |
|------|------|------|
| `${string:start:length}` | 左起第 start 个（0 开始）向右截取 length | `${name:2:5}` → hello |
| `${string:start}` | 左起截到末尾 | `${name:2}` → helloworld |
| `${string:0-start:length}` | 右起第 start 个向左截取 length（`0-` 是固定写法） | `${name:0-5}` → world；`${name:0-10:5}` → hello |
| `${string#*chars}` | 掐头：删到第一次出现的 chars，保留右边 | `${url#*://}` → www.mrhelloworld.com |
| `${string##*chars}` | 掐头：删到最后一次出现的 chars，保留右边 | `${url##*.}` → com |
| `${string%chars*}` | 去尾：删到最靠右（最后一次）出现的 chars，保留左边 | `${url%.*}` → https://www.mrhelloworld |
| `${string%%chars*}` | 去尾：删到最靠左（第一次）出现的 chars，保留左边 | `${url%%.*}` → https://www |

> 注意事项：`#`/`##` 掐头保留右边，`%`/`%%` 去尾保留左边。记忆口诀：单个符号少删多留（`#` 删到第一次出现、`%` 删到最靠右的出现），双符号多删少留（`##` 删到最后一次出现、`%%` 删到最靠左的出现）。

### 3.2 数组（Bash 仅支持一维数组）

```bash
arr=(20 56 "mrhelloworld")    # 圆括号定义，元素用空格分隔
arr[3]=88                     # 追加元素
ages=([3]=24 [5]=19 [10]=12)  # 只给指定下标赋值（长度=3）
echo ${arr[2]}                # 取单个元素 → mrhelloworld
echo ${arr[*]} 或 ${arr[@]}   # 取全部元素
echo ${#arr[@]}               # 数组长度（元素个数）→ 3
echo ${#arr[2]}               # 某字符串元素的长度 → 12
array_new=(${array1[@]} ${array2[*]})   # 拼接：展开后再合并
unset arr[1]                  # 删除下标元素
unset arr                     # 删除整个数组
```
---

## 4. Shell 高级语法 ★★

> 来源：Shell.pdf 第 7 章

### 4.1 内置命令与 alias / read

**内置命令**：由 Bash 自身提供、文件系统中没有对应可执行文件，执行快（不 fork 子进程、不触发磁盘 IO）。用 `type` 区分：`type cd` → shell builtin；`type ip` → /usr/sbin/ip。

常用内置：`echo cd pwd export readonly unset alias unalias read test set shift local return exit break continue source . type let printf trap eval exec wait jobs kill`。

```bash
alias shdn='shutdown -h now'   # 别名只对当前 Shell 进程有效
unalias shdn                   # 删除指定别名；unalias -a 删除全部
# 永久生效：写入 ~/.bashrc 或 /etc/bashrc
```

**read 常用选项**：`-p` 提示语、`-n num` 只读 n 个字符、`-s` 静默（密码不回显）、`-t 秒` 超时（返回非 0）、`-r` 原样读取不解释反斜杠、`-a array` 存入数组；不写变量名时存入 `REPLY`。

```bash
read -p "Enter some information > " name age   # 多个变量必须同一行输入
read -t 20 -sp "Enter password > " pass1        # 20 秒超时 + 静默输入
```

### 4.2 条件测试：test / [] / [[]]

```bash
test expression     # 成立返回退出状态 0，不成立返回非 0
[ expression ]      # test 的简写，[] 与表达式之间的空格必须保留
[[ expression ]]    # 内置关键字（不是命令），[] 的升级版：支持 && || 和正则
```

`[[ ]]` 功能更强、可完全替代 `test`/`[]`；`[]` 的优势是兼容性更好。

### 4.3 运算符

**算术运算符**：`+ - * / %`、`**`（幂）、`++ --`、`! && ||`、`< <= > >=`、`== != =`、`<< >>`、`~ | & ^`、`= += -= *= /= %=`。

**数学计算命令**（Shell 不能直接做算术，必须借助命令）：

| 命令 | 说明 |
|------|------|
| `(( ))` | 整数运算，效率高，推荐；内部变量可省略 `$` |
| `let` | 类似 `(( ))` |
| `$[]` | 整数运算，不如 `(())` 灵活 |
| `expr` | 可整数/字符串，细节多，不推荐 |
| `bc` | 外部计算器，支持小数；`echo "scale=5;10/3" | bc` |
| `declare -i` | 声明整型变量，只支持最基本运算 |

```bash
echo 2+8                  # 输出 2+8：默认当字符串拼接，不是算术
echo $((1+1))             # 2
i=5; ((i*=2)); echo $i    # 10
echo "1+1" | bc           # 2
result=$(echo "scale=5;10/3" | bc)   # scale 控制小数点位数 → 3.33333
```

**关系运算符**（只支持数字，除非字符串内容是数字）：`-eq` 等于、`-ne` 不等于、`-gt` 大于、`-lt` 小于、`-ge` 大于等于、`-le` 小于等于；`(())`/`[[]]` 中可用符号写法。

> 注意事项：`>=`、`<=` 在 `[ ]` 中不支持，应写成 `(( $a >= $b ))` 形式。

**逻辑运算符**：`!` 非；`[ ]` 中用 `-a`（与）、`-o`（或）；`[[]]`/`(())` 中用 `&&`、`||`。

**字符串运算符**：`=` 相等、`!=` 不等、`-z` 长度是否为 0、`-n` 长度是否非 0、直接 `[ $a ]` 判断非空。

**文件测试运算符**：`-b` 块设备、`-c` 字符设备、`-d` 目录、`-f` 普通文件、`-g` SGID、`-k` 粘滞位、`-p` 管道、`-u` SUID、`-r` 可读、`-w` 可写、`-x` 可执行、`-s` 非空、`-e` 存在；补充：`-S` Socket、`-L` 符号链接。
### 4.4 流程控制

**if 的本质是判断退出状态**：条件成立 = 命令退出状态为 0（与 C/Java 中 0 为假的习惯相反），语句以 `fi` 闭合；`if` 与 `then` 同行时中间的分号必须写。

```bash
if (( $a == $b )); then
    echo "a 等于 b"
elif (( $a >= 100 )); then    # 多分支：每个 elif 后面都要跟 then
    echo "a 大于等于 100"
else
    echo "其它"
fi
```

**退出状态**：每条命令/函数结束都返回一个小整数，`0`=成功、非 `0`=失败，用 `$?` 获取。例外：diff 对“无差别”返回 0、“有差别”返回 1。

**case in**（多分支开关；`;;` 相当于其他语言的 break，`*)` 相当于 default，可省略；除最后一个分支外 `;;` 必须写）：

```bash
case $1 in
    start)  echo "启动..." ;;
    stop)   echo "停止..." ;;
    *)      echo "用法: $0 start|stop" ;;
esac
```

**while 与 until**：

```bash
# while：条件成立才循环
i=1; sum=0
while ((i <= 100)); do ((sum += i)); ((i++)); done

# until：条件不成立才循环，成立即停止（使用场景少，了解即可）
i=1; sum=0
until ((i > 100)); do ((sum += i)); ((i++)); done

# 典型用法：配合 read 读取输入，Ctrl+D（EOF）时 read 返回非 0，循环结束
while read n; do ((sum += n)); done
```

**for 两种风格**：

```bash
# C 语言风格：exp1 初始化 / exp2 条件 / exp3 自增
for ((i=1; i<=100; i++)); do ((sum += i)); done

# Python 风格 for-in：从 value_list 逐个取值
for n in 1 2 3 4 5 6; do echo $n; done
for n in {1..100}; do ((sum += n)); done        # 范围用两点 {start..end}
for n in $(seq 2 2 100); do ((sum += n)); done  # seq 起始 步长 结束
for f in $(ls *.sh); do echo $f; done          # 命令执行结果
for f in *.sh; do echo $f; done                 # Shell 通配符直接展开
for str in $@; do echo $str; done               # 特殊变量作为列表
for str; do echo $str; done                     # 省略 in 列表 ≡ in $@
```

**select in**（Shell 独有的交互菜单，显示编号供用户选择；提示符是变量 `PS3`（默认 `#?`）；它是死循环，无效输入赋空值并重显菜单，只有 `break` 或 Ctrl+D 才能退出；通常与 `case in` 搭配）：

```bash
PS3="请选择操作系统: "
select name in Linux Windows MacOS
do
    case $name in
        Linux)   echo "Linux 开源免费"; break ;;
        *)       echo "输入错误，请重新选择" ;;
    esac
done
```

**break / continue 可跳出多层循环**（后跟数字 n）：

| 关键字 | 作用 |
|--------|------|
| `break [n]` | 结束（跳出）n 层循环，循环不再有机会执行 |
| `continue [n]` | 跳过本次循环进入下一次，对 n 层循环同时生效 |

```bash
# 九九乘法表 j>5 时跳出两层
if ((j > 5)); then echo; break 2; fi   # 或 continue 2
```

### 4.5 函数

三种定义等价：`function name() {...}`、`name() {...}`、`function name {...}`（有 function 可省略小括号）。调用时不加括号：`name` 或 `name param1 param2`；**定义时不能声明形参，调用时传什么收什么**。

| 项 | 说明 |
|----|------|
| 参数 | 函数内用 `$1`~`$n`、`$#`、`$@`/`$*` 接收（位置参数语义复用） |
| return | 返回的是**退出状态码**（0~255）：0 成功、非 0 失败，不是数据 |
| 无 return | 默认返回函数中最后一条命令的退出状态 |
| $? | 取上一个函数/命令的退出状态 |
| local | 在函数内声明局部变量 |
| 获取处理结果 | 方法一：写入全局变量；方法二：函数内 `echo` 输出，外部用 `$()` 捕获（推荐） |

```bash
function getsum() {
    local sum=0
    for n in $@; do ((sum += n)); done
    echo $sum        # echo 输出 = 处理结果
    return $?        # 严谨写法：返回上一条命令的退出状态
}
total=$(getsum 10 20 30)   # $() 捕获函数内 echo 的输出
echo $total                # 60
```

> 注意事项：`return $sum` 想“返回数据”是错误用法——return 只表示 0~255 的退出状态，且会被 if/while 当作真假判断。返回数据处理结果要用 echo + `$()`。

### 4.6 读写文件

```bash
value=$(cat read_file.txt)   # 读文件赋给变量
value=$(<read_file.txt)      # 等价写法，更简洁
ls /usr/local > out.txt      # >  覆盖写：不存在则创建，存在则清空（echo > 文件可清空文件）
ls /usr/local >> out.txt     # >> 追加写，保留原内容

# 常用逐行处理模式：read 失败（到 EOF）时结束
while read line; do
    echo "$line"
done < read_file.txt
```
---

## 5. 大数据集群 Shell 实战

> 来源：Shell.pdf 第 8 章（node01~node03 = 192.168.100.101~103）

### 5.1 脚本通用套路

- 彩色进度提示：`echo -e "\e[1;44m 【步骤说明】 \e[0m"`；`\e[1m` 高亮、`\e[5m` 闪烁、`30~37` 文字色、`40~47` 背景色、`\e[0m` 还原
- 参数个数校验：`if [ $# -lt 1 ]; then echo "必须传参"; exit; fi`
- 取文件名与父目录：`file_name=$(basename $p)`；`parent_dir=$(cd -P $(dirname $p); pwd)`（`-P` 让符号链接指向真实目录）
- 循环远程执行：`for i in node01 node02 node03; do ssh $user@$i "命令"; done`
- 脚本放 `/usr/local/bin` 后按需 `chmod 754 / 755 / 750`

### 5.2 虚拟机初始化脚本 init.sh 要点

创建目录（/opt/yjx、/var/yjx、/usr/local/scripts）→ 关闭 firewalld 并禁用 → `sed -i` 关闭 SELinux 与 SSH UseDNS → 备份 yum 源并换成阿里源（`curl -o` 下载 + `yum clean all && yum makecache`）→ 安装常用依赖（net-tools、ntp、lrzsz、zip、unzip、vim、rsync 等）→ 时区 Asia/Shanghai + ntpdate 时间同步，生成 initdate.sh 写入 /etc/rc.d/rc.local 开机自启 → /etc/hosts 追加 3 节点映射 → rpm 安装 JDK 并把 `export JAVA_HOME/PATH` 追加到 /etc/profile → 解压 Tomcat → 先 `rpm -e --nodeps` 卸载自带 mariadb，再按依赖顺序 rpm 安装 MySQL 8 捆绑包 → 从日志提取临时密码（`grep "A temporary password" /var/log/mysqld.log | awk '{print $NF}'`），用 `mysql << EOF` heredoc 执行改密 SQL → 删除安装包 → shutdown 关机拍快照。

> 注意事项：Windows/Mac 编辑过的脚本是 dos/mac 格式，Linux 下会报错；vim 底行模式用 `:set ff=unix`（或 `:set fileformat=unix`）转换后保存。

### 5.3 SSH 三机互免密

```bash
ssh-keygen -t rsa -P '' -f ~/.ssh/id_rsa   # 生成密钥对（-P '' 免交互）
# /etc/ssh/ssh_config 的 Host * 节点下：
#   StrictHostKeyChecking no      （跳过首次连接确认，避免 known_hosts 提示）
# 若不想生成 known_hosts，可 UserKnownHostsFile /dev/null，再在 ~/.ssh/config 写 LogLevel quiet 消除警告
ssh-copy-id -i ~/.ssh/id_rsa.pub root@node01   # 三台机器互相拷贝公钥到 authorized_keys
scp 文件 root@node02:~    # 测试免密
ssh root@node02
```

### 5.4 集群启停脚本（case + for + ssh）

```bash
#!/bin/bash
user=$(whoami)
case $1 in
    start)
        for i in node01 node02 node03; do
            ssh $user@$i "/opt/yjx/apache-tomcat-9.0.72/bin/startup.sh"
        done
        ;;
    shutdown)
        for i in node01 node02 node03; do
            ssh $user@$i "/opt/yjx/apache-tomcat-9.0.72/bin/shutdown.sh"
        done
        ;;
esac
# chmod 754 /usr/local/bin/tomcat
```

### 5.5 jpsall 与文件分发 yjxrsync

```bash
# jpsall：无参数全节点执行 jps；有参数则拼成 "jps -参数" 远程执行
user=$(whoami)
if [ $# -lt 1 ]; then
    for i in node01 node02 node03; do
        ssh $user@$i jps
    done
    exit
fi
for i in node01 node02 node03; do
    params=""
    for p in $@; do params+="$p "; done
    ssh $user@$i "jps $params"
done
```

```bash
# yjxrsync：把任意文件/目录增量同步到三台节点（rsync 断点续传 + --delete 对齐）
if [ $# -lt 1 ]; then
    echo -e "\e[1;31m必须传入文件名参数\e[0m"
    exit
fi
user=$(whoami)
for p in $@; do
    file_name=$(basename $p)
    parent_dir=$(cd -P $(dirname $p); pwd)
    for i in node01 node02 node03; do
        rsync -av --delete $parent_dir/$file_name $user@$i:$parent_dir
    done
done
```
---

## 6. 易错/薄弱点

> 来源：Shell.pdf 综合（脚本执行 / 变量引号 / 运算符 / 流程控制 / 函数）

### 6.1 变量与引号

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| 变量赋值等号空格 | `name="zhangsan"` | `name = "zhangsan"` | Shell 按空格分词，会误把 name 当命令执行 |
| 变量边界 | `echo "${skill}Script"` | `echo "$skillScript"` | 不加 `{}` 时 `$skillScript` 被当成一个变量名，取值为空 |
| 单引号解析 | 原样输出用 `'...'`，取值用 `"..."` | 在单引号里写 `$name` 期望输出值 | 单引号内一切不解析，双引号内才解析变量和命令 |
| 命令替换写法 | `info=$(ls /usr/)` | 滥用反引号 | 反引号与单引号视觉相似易混，`$()` 层次更清晰 |
| 多行注释 | `<< EOF ... EOF` 或 `: ' ... '` | 分隔符不成对 | 多行注释必须成对出现分隔符，名称可自定义 |

### 6.2 条件与退出状态

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| `[ ]` 两侧空格 | `[ $a -eq $b ]` | `[$a -eq $b]` | `[` 是命令/关键字，参数间必须有空格分隔 |
| 数字 vs 字符串比较 | 数字用 `-eq/-gt/-lt`，字符串用 `= !=` | 数字比较写 `[ $a > $b ]` | `>` 在 `[ ]` 里会被当成重定向；比较建议交给 `(())`/`[[]]` |
| `>=`/`<=` 的写法 | `(( $a >= $b ))` | 在 `[ ]` 中写 `>=` | `[ ]` 不支持 `>=`/`<=` 符号形式 |
| 字符串测试变量加引号 | `[ -n "$a" ]` | `[ -n $a ]` | 变量为空时可能被展开消失导致测试结果错误 |
| 退出状态语义 | 0=成功、非0=失败 | 按 C 语言思维把 0 当假 | Shell 中 if/while 判断的正是命令退出状态，方向与 C 相反 |
| `$?` 使用时机 | 紧跟被检查命令取 `$?` | 中间插 echo 后再取 | `$?` 只保存“上一条”命令的结果，会被其他命令覆盖 |

### 6.3 循环与函数

| 易错点 | 正确 | 错误 | 原因分析 |
|--------|------|------|---------|
| for 范围语法 | `{1..100}` 两个点 | `{1...100}` 三个点 | `{start..end}` 是固定两点语法，写错会当成普通字符串 |
| while 结束条件 | 循环体内让条件趋近“不成立” | 忘记更新计数变量 | 条件永远成立会变成死循环 |
| 函数 return | return 只返回 0~255 退出码 | `return $sum` 期望返回求和结果 | 返回值会被 if/while 当真假判断，超出 255 会溢出 |
| 函数结果获取 | 函数内 `echo` + 外部 `$()` 捕获 | 直接依赖 return 拿数据 | 数据处理结果必须经 stdout 传出，return 只表示成功失败 |
| read 多变量 | 同一行输入全部值 | 换行分多次输入 | 换行后只有第一个变量拿到值，其余赋值失败 |
| `$@` vs `$*` | 遍历用 `"$@"` | 遍历用 `"$*"` | 加引号时 `"$*"` 把所有参数合成一个整体，`"$@"` 保持独立 |
| select 退出 | 循环内 `break` 或用 Ctrl+D | 期待输入空回车能退出 | select 是死循环，无效输入只赋空值并重显菜单 |

---

## 7. 知识点辨析

### 7.1 单引号 vs 双引号

| 维度 | 单引号 `'...'` | 双引号 `"..."` |
|------|--------------|----------------|
| 变量解析 | 不解析，原样输出 | 解析变量值 |
| 命令替换 | 不执行 | 执行（反引号/`$()`） |
| 内部引号 | 不能再出现单引号 | 可转义出现 `\"` |
| 适用场景 | 纯文本、不希望解析 | 字符串中带变量/命令并要解析 |

### 7.2 `$@` vs `$*`

| 维度 | `$@` | `$*` |
|------|-------|------|
| 无引号 | 每个参数独立 | 每个参数独立（无区别） |
| `"..."` 包裹 | 每个参数仍独立（推荐遍历用） | 所有参数合并为一个整体 |
| 典型用途 | `for var in "$@"` 逐项处理 | 把参数拼成一句传给其他命令 |

### 7.3 `[ ]` vs `[[ ]]` vs `(( ))`

| 维度 | `[ ]`（test） | `[[ ]]` | `(( ))` |
|------|-------------|---------|---------|
| 性质 | 命令（等价 test） | 内置关键字 | 数学计算命令 |
| 逻辑运算 | 只能 `-a -o !` | 支持 `&& || !` 和正则 | 支持 `&& || !` 与关系运算 |
| 擅长内容 | 数值/字符串/文件测试 | 全面升级版 | 数学表达式、`>=`/`<=` |
| 兼容性 | 最好（POSIX） | 更强但依赖 bash | bash 专用 |

### 7.4 while vs until

| 维度 | while | until |
|------|-------|-------|
| 进入条件 | 条件**成立**才循环 | 条件**不成立**才循环 |
| 退出条件 | 条件不成立退出 | 条件成立即退出 |
| 使用频率 | 最常用 | 很少用（了解即可） |

### 7.5 break vs continue

| 维度 | break | continue |
|------|-------|----------|
| 作用 | 结束整个（n 层）循环 | 跳过本次迭代进入下一轮 |
| 带 n | `break 2` 直接跳出两层 | `continue 2` 内外两层同时跳过本次 |
| 类比 | 其他语言的 break | 其他语言的 continue（且 Shell 支持跨层） |

### 7.6 return vs echo（函数取结果）

| 维度 | return | echo + `$()` |
|------|--------|--------------|
| 含义 | 返回退出状态（0~255） | 输出处理结果到 stdout |
| 用途 | 告诉调用方成功/失败 | 返回真正的数据 |
| 获取方式 | `$?` | `result=$(func)` |
| 推荐 | 状态判断用 | 数据返回用 |
