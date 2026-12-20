# 将 Pumpkin 作为 systemd 服务运行

在 Linux 服务器上，你通常希望 Pumpkin 开机自启、崩溃后自动重启，并在你退出登录后继续运行。在使用 systemd 的发行版（Debian、Ubuntu、Fedora、Arch、openSUSE 以及大多数其他发行版）上，一个*单元文件*就能完成上述所有工作。本页将带你为一个 Pumpkin 服务器编写一个最小化的、经过安全加固的单元文件。

::: tip NixOS
NixOS 用户无需手动编写单元文件：[快速开始](../#nixos-module)页面中描述的 `services.pumpkin-mc` 模块已经将 Pumpkin 作为 systemd 服务运行。
:::

## 1. 创建用户和目录

Pumpkin 会在其工作目录中读写 `pumpkin.toml`、`world/`、`plugins/` 和 `latest.log`，因此请为它分配一个专属目录，以及拥有该目录的系统用户：

```bash
sudo useradd --system --user-group --home-dir /opt/pumpkin --shell /usr/sbin/nologin pumpkin
sudo mkdir -p /opt/pumpkin
sudo chown pumpkin:pumpkin /opt/pumpkin
```

## 2. 安装二进制文件

从[下载页面](https://pumpkinmc.org/download)下载适用于你的架构的 Linux 二进制文件（或按照[从源码构建](../#build-from-source-rust)中的说明自行构建），然后将其放入该目录并赋予可执行权限：

```bash
sudo mv pumpkin /opt/pumpkin/pumpkin
sudo chown pumpkin:pumpkin /opt/pumpkin/pumpkin
sudo chmod 755 /opt/pumpkin/pumpkin
```

## 3. 禁用交互式控制台

systemd 在没有终端的情况下运行服务器。请保持控制台命令可用，但在 `pumpkin.toml` 中关闭 TTY 行编辑（该文件会在首次启动时生成；你也可以提前创建它）：

```toml
[commands]
use_console = true
use_tty = false

[logging]
enabled = true
color = false # journald 存储原始文本；ANSI 控制码只会增加噪声
```

## 4. 编写单元文件

创建 `/etc/systemd/system/pumpkin.service`：

```ini
[Unit]
Description=Pumpkin Minecraft server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=pumpkin
Group=pumpkin
WorkingDirectory=/opt/pumpkin
ExecStart=/opt/pumpkin/pumpkin

# Pumpkin 会在收到 SIGTERM 时保存世界并干净地关闭。
KillSignal=SIGTERM
TimeoutStopSec=90

# 崩溃后重启，但从控制台执行干净的 `stop` 后不重启。
Restart=on-failure
RestartSec=5

# 可选：服务器不像 JVM 那样有固定堆内存，因此可以在这里设置上限。
# MemoryMax=4G

# 安全加固。Pumpkin 只需要在自己目录内写入。
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
ReadWritePaths=/opt/pumpkin

[Install]
WantedBy=multi-user.target
```

重要配置行的作用：

| 配置行 | 作用 |
| :--- | :--- |
| `WorkingDirectory=/opt/pumpkin` | Pumpkin 会在当前目录中查找 `pumpkin.toml`、`world/` 和 `plugins/`。 |
| `KillSignal=SIGTERM` / `TimeoutStopSec=90` | `systemctl stop` 会发送 `SIGTERM`；Pumpkin 会保存并退出。超时为大型世界留出保存时间，避免 systemd 过早用 `SIGKILL` 终止它。 |
| `Restart=on-failure` | 崩溃后服务器会在 5 秒后重新启动；干净退出（例如执行 `stop` 命令）则不会。如果你希望执行 `stop` 后也能重新启动，请使用 `Restart=always`。 |
| `ProtectSystem=strict` + `ReadWritePaths=` | 除服务器目录外，整个文件系统对该服务均为只读。 |
| `MemoryMax=` | Pumpkin 会动态分配内存，没有 `-Xmx`。如果你需要硬性上限，请在此设置。 |

::: warning 插件权限提示
当 `[plugins]` 下的 `ask_permission_confirmation = true` 时，请求新权能的插件会在控制台中等待回答，而 systemd 下无法使用控制台。请提前通过 `allowed_permissions` 批准所需权能，或在 `pumpkin.toml` 中设置 `ask_permission_confirmation = false`（参见[插件配置](../config/plugins)）。
:::

## 5. 启用并启动

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now pumpkin.service
```

检查它是否已启动（就绪日志行为 `Server is now running`）：

```bash
systemctl status pumpkin.service
journalctl -u pumpkin.service -f
```

## 日常命令

| 任务 | 命令 |
| :--- | :--- |
| 启动 / 停止 / 重启 | `sudo systemctl start pumpkin`、`sudo systemctl stop pumpkin`、`sudo systemctl restart pumpkin` |
| 开机自启（开启 / 关闭） | `sudo systemctl enable pumpkin` / `sudo systemctl disable pumpkin` |
| 跟踪日志 | `journalctl -u pumpkin -f` |
| 查看上次启动以来的日志 | `journalctl -u pumpkin -b` |
| 应用更改后的单元文件 | `sudo systemctl daemon-reload && sudo systemctl restart pumpkin` |

## 发送控制台命令

该服务没有附加终端，因此无法直接在服务器控制台中输入。有两种方式：

- **管理协议（推荐）：** 在 `pumpkin.toml` 中启用 `[networking.management]`，并使用 WebSocket [MSMP](../config/management) 接口；它还可以让你从另一台机器执行命令。
- **用于 stdin 的命名管道：** 如果必须使用 stdin，请在单元外部创建 FIFO。systemd 会先打开
  `StandardInput=`，然后才运行 `ExecStartPre=`，因此在全新安装环境中，从单元内部创建管道为时已晚。改为让 `systemd-tmpfiles` 来创建它——将以下内容放入 `/etc/tmpfiles.d/pumpkin.conf`：

  ```
  p /opt/pumpkin/console.fifo 0600 pumpkin pumpkin -
  ```

  使用 `sudo systemd-tmpfiles --create` 应用一次，然后在 `[Service]` 段中添加 `StandardInput=file:/opt/pumpkin/console.fifo`。之后即可通过 `echo "say hello" > /opt/pumpkin/console.fifo` 发送命令。这比 MSMP 更脆弱，而且停止服务器并不需要它，因为 `systemctl stop` 已经通过 `SIGTERM` 处理了停止操作。

## 在一台机器上运行多个服务器

使用名为 `pumpkin@.service` 的[模板单元](https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html#Description)，配置 `WorkingDirectory=/opt/pumpkin/%i` 和 `ExecStart=/opt/pumpkin/pumpkin`（或每个目录放置一个二进制文件），然后运行 `systemctl enable --now pumpkin@survival pumpkin@creative`。每个实例都保留各自的 `pumpkin.toml`，因此请为每个实例分配独立的监听端口：面向 Java 客户端的 `networking.java.address`（默认 `0.0.0.0:25565`），以及——由于基岩版和 NetherNet 默认启用——为每个额外实例设置 `networking.bedrock.enabled = false`，或设置一个不同的 `networking.bedrock.nethernet.address`（默认 `0.0.0.0:19132`）。
