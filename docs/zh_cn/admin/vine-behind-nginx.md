# 在 nginx 后方运行 Vine

本指南介绍如何将 [nginx](https://nginx.org/) 部署在 [Vine](https://github.com/Pumpkin-MC/Vine) 前方。它从最简单的安全配置（所有组件都运行在一台机器上）开始，最后介绍一些可选扩展。

你不需要理解所有细节。请按顺序执行以下步骤，并在最后阅读**不得违反的规则**一节。

## 你将构建什么

```text
Players
   |
   v
nginx            public, port 25565        (only passes bytes along)
   |
   v
Vine             private, 127.0.0.1:25577  (routing, login, forwarding)
   |
   v
Your servers     private, 127.0.0.1:25566  (Pumpkin, Paper, ...)
```

只有 nginx 可从互联网访问。Vine 和你的服务器则不可从互联网直接访问。

为什么需要 nginx？它是一扇经过加固的前门：它可以吸收垃圾连接、将玩家分散到多台 Vine 机器上，并且可以在不踢出任何玩家的情况下重新加载。

## 开始之前

你需要：

- 一台具有 root（sudo）权限的 Linux 机器。
- 带有 `stream` 模块的 nginx。使用以下命令检查：

```bash
nginx -V 2>&1 | grep -o with-stream
```

如果没有任何输出，请安装你所使用发行版的 stream 软件包（例如 Debian/Ubuntu 上的 `libnginx-mod-stream`）。

- 正在运行的 Vine 以及至少一个后端服务器（参见 Vine 的 README）。

## 第 1 步：配置 Vine

打开 `vine.toml` 并设置以下值：

```toml
[server]
# 仅在本机监听。玩家永远不会直接连接到这里。
bind_address = "127.0.0.1:25577"

[network]
# nginx 会在一个很小的头部中发送真实玩家地址（PROXY 协议）。
proxy_protocol = true
```

为什么要用 `proxy_protocol`？如果不启用它，每位玩家看起来都来自 127.0.0.1（nginx）。这样连接速率限制会把所有玩家当作同一个人，而你的服务器看到的每个玩家 IP 地址都是错误的。

更改 `bind_address` 后请重启 Vine。

## 第 2 步：配置 nginx

编辑 `/etc/nginx/nginx.conf`。`stream` 块应位于顶层，而**不是**放在 `http` 内：

```nginx
worker_processes auto;
worker_rlimit_nofile 65535;

events {
    worker_connections 16384;
}

stream {
    server {
        listen 25565 so_keepalive=on;
        listen [::]:25565 so_keepalive=on ipv6only=on;

        proxy_pass 127.0.0.1:25577;
        proxy_protocol on;             # 必须与 Vine 中的 proxy_protocol = true 一致
        proxy_connect_timeout 5s;
    }
}
```

测试并应用：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

重新加载前，`nginx -t` 必须显示 “syntax is ok”。

## 第 3 步：关闭除 nginx 之外的所有入口

这一步用于保护你的安全。请不要跳过。

在 Ubuntu/Debian 上使用 ufw（请先允许 SSH，否则会把自己锁在外面）：

```bash
sudo ufw allow OpenSSH
sudo ufw allow 25565/tcp
sudo ufw enable
```

**不要**开放 25577（Vine）或 25566（你的服务器）。因为它们监听 127.0.0.1，所以只能从同一台机器访问。

如果你在 Docker 中运行这些组件：发布的端口会绕过 ufw。请仅发布到 localhost，例如 `127.0.0.1:25577:25565`。

## 第 4 步：测试

1. 以调试日志启动 Vine 进行一轮测试：

```bash
RUST_LOG=debug ./vine
```

2. 从另一台计算机（而不是服务器本身）使用 Minecraft 客户端加入。
3. 在 Vine 日志中，查找类似 `PROXY protocol resolved client IP: <your public IP>` 的一行。

如果你看到自己的真实 IP，说明配置已生效。如果你看到 127.0.0.1，说明 nginx 与 Vine 对 PROXY 协议的设置不一致（参见故障排除）。

## 可选：多个域名

nginx 会原样透传 Minecraft 握手，因此 Vine 可以将每个域名发送到不同的服务器：

```toml
[routing]
default_server = "lobby"

[routing.forced_hosts]
"survival.example.com" = "survival"
"minigames.example.com" = "minigames"
```

对于 Minecraft，nginx 本身无法按域名选择服务器。请让 Vine 来完成这件事。

## 可选：基岩版

如果你只托管 Java 版玩家，可以跳过这一节。基岩版在 19132 端口上同时使用 TCP 和 UDP，并且测试程度不如 Java 版。

在 `vine.toml` 中设置：

```toml
[bedrock]
enabled = true
bind_address = "127.0.0.1:19132"
external_ip = "YOUR.PUBLIC.IP"      # 这台机器的公网 IP
backend_address = "127.0.0.1:19133"
```

添加到 `stream` 块中，并在两行 `listen` 中使用你的真实公网 IP（简单的 `listen 19132` 会与同一端口上的 Vine 冲突）：

```nginx
    server {
        listen YOUR.PUBLIC.IP:19132;
        proxy_pass 127.0.0.1:19132;
    }
    server {
        listen YOUR.PUBLIC.IP:19132 udp;
        proxy_pass 127.0.0.1:19132;
        proxy_timeout 120s;
    }
```

不要在这里添加 `proxy_protocol on;`。基岩版不使用它。

为两种协议都开放端口：

```bash
sudo ufw allow 19132/tcp
sudo ufw allow 19132/udp
```

请保持公网端口与 Vine 的基岩版端口相同（两处都使用 19132）。基岩版客户端会被告知 Vine 自己的端口，因此使用不同的公网端口会导致无法加入。

## 可选：多台 Vine 机器

将单个 `proxy_pass` 替换为一个组，这样 nginx 可以分散玩家并跳过故障机器：

```nginx
stream {
    upstream vine_java {
        hash $remote_addr consistent;
        server 10.0.0.11:25577 max_fails=3 fail_timeout=10s;
        server 10.0.0.12:25577 max_fails=3 fail_timeout=10s;
    }

    server {
        listen 25565 so_keepalive=on;
        proxy_pass vine_java;
        proxy_protocol on;
        proxy_connect_timeout 5s;
        proxy_next_upstream on;
        proxy_next_upstream_tries 2;
    }
}
```

现在 Vine 必须监听私有网络地址（例如 10.0.0.11:25577），而不是 127.0.0.1。请配置防火墙，使只有 nginx 机器可以连接：

```bash
sudo ufw allow from 10.0.0.5 to any port 25577 proto tcp
```

（本示例中 10.0.0.5 是 nginx 机器。）

在每台 Vine 机器上使用相同的 `vine.toml`。对于基岩版，请为 TCP 和 UDP 组使用相同的服务器列表和 `hash` 规则。

## 后续修改

| 你要修改的内容 | 需要做什么 | 玩家会被踢出吗？ |
| :--- | :--- | :--- |
| `vine.toml` 中的服务器、域名、MOTD、速率限制 | 运行 `/vine reload` | 不会 |
| `vine.toml` 中的 `bind_address` | 重启 Vine | 会 |
| nginx 配置 | 先执行 `sudo nginx -t`，再执行 `sudo systemctl reload nginx` | 不会 |

多次重新加载 nginx 后，只要还有玩家连接，旧的 nginx worker 就可能继续存活。将以下内容放在 `nginx.conf` 的顶层，以便最终清理这些 worker：

```nginx
worker_shutdown_timeout 10m;
```

## 不得违反的规则

1. **两端的 PROXY 协议必须匹配。** 要么 nginx 设置 `proxy_protocol on;` 且 Vine 设置 `proxy_protocol = true`，要么两边都关闭。如果只有一端使用它，所有玩家都将无法连接。
2. **永远不要将 Vine 或你的后端服务器暴露到互联网。** 将它们绑定到 127.0.0.1 或私有地址，并在防火墙中只允许 nginx 所需的端口。
3. **后端必须只接受来自 Vine 的连接。** 如果玩家可以直接访问后端，他们就能绕过登录检查并以任意名称加入。请在后端启用转发（带密钥的 Velocity 或 Vine 模式）并保持其私有。
4. **不要为 Minecraft 使用 `http` 块。** 只有 `stream` 块有效。
5. **提高文件限制。** 每位玩家在 nginx 中占用两个连接，在 Vine 中也占用两个连接。请保持上面设置的 `worker_rlimit_nofile` 和 `worker_connections`，并在使用 systemd 时为 Vine 设置 `LimitNOFILE=65535`。否则在负载下会出现 “Too many open files”。
6. **重新加载前检查配置。** 始终先运行 `sudo nginx -t`。配置损坏时 nginx 不会重新加载。
7. **保持时钟同步**（使用 NTP）：如果使用 Vine 转发，请在所有机器上保持时钟同步，因为它会检查时间戳。
8. **不要更改公网基岩版端口**，除非同时更改 Vine 的基岩版端口。

## 故障排除

| 症状 | 可能原因 | 解决方法 |
| :--- | :--- | :--- |
| 所有加入都失败，Vine 日志显示 “PROXY protocol error” | nginx 未发送 PROXY 协议，但 Vine 期望它 | 在 nginx 的 server 块中添加 `proxy_protocol on;` |
| 所有加入都失败，Vine 日志出现解码错误或握手超时 | nginx 发送了 PROXY 协议，但 Vine 不期望它 | 在 `vine.toml` 中设置 `proxy_protocol = true` 并执行 `/vine reload` |
| 繁忙时段玩家收到 “Connection throttled” 或连接断开 | Vine 只能看到 nginx 的 IP | 在两端启用 PROXY 协议（规则 1） |
| 服务器列表正常但加入超时 | Vine 无法访问后端 | 检查 `[servers]` 中的服务器地址和后端防火墙 |
| `nginx -t` 报错提示 `stream` | 未安装 Stream 模块 | 安装你所使用发行版的 nginx stream 模块 |
| 基岩版玩家无法加入，Java 版正常 | `external_ip` 或端口错误，或 UDP 被关闭 | 检查基岩版一节以及 `ufw allow 19132/udp` |
| 日志中出现 “Too many open files” | 文件限制过低 | 参见规则 5 |

## 相关页面

- [Pumpkin 后端的代理配置](../config/proxy)
- [Vine 现代转发](/zh_cn/developer/networking/proxy/vine)
