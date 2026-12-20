# 將 Pumpkin 作為 systemd 服務執行

在 Linux 伺服器上，你通常希望 Pumpkin 開機自啟、崩潰後自動重啟，並在你登出後繼續執行。在使用 systemd 的發行版（Debian、Ubuntu、Fedora、Arch、openSUSE 以及大多數其他發行版）上，一個*單元檔案*就能完成上述所有工作。本頁將帶你為 Pumpkin 伺服器編寫一個最小化、經過安全加固的單元檔案。

::: tip NixOS
NixOS 用戶無需手動編寫單元檔案：[快速開始](../#nixos-module)頁面中所述的 `services.pumpkin-mc` 模組已經將 Pumpkin 作為 systemd 服務執行。
:::

## 1. 建立用戶和目錄

Pumpkin 會在其工作目錄中讀寫 `pumpkin.toml`、`world/`、`plugins/` 和 `latest.log`，因此請為它分配一個專屬目錄，以及擁有該目錄的系統用戶：

```bash
sudo useradd --system --user-group --home-dir /opt/pumpkin --shell /usr/sbin/nologin pumpkin
sudo mkdir -p /opt/pumpkin
sudo chown pumpkin:pumpkin /opt/pumpkin
```

## 2. 安裝二進制檔案

從[下載頁面](https://pumpkinmc.org/download)下載適用於你的架構的 Linux 二進制檔案（或按照[從原始碼構建](../#build-from-source-rust)中的說明自行構建），然後將其放入該目錄並賦予可執行權限：

```bash
sudo mv pumpkin /opt/pumpkin/pumpkin
sudo chown pumpkin:pumpkin /opt/pumpkin/pumpkin
sudo chmod 755 /opt/pumpkin/pumpkin
```

## 3. 停用互動式控制台

systemd 會在沒有終端機的情況下執行伺服器。請保持控制台指令可用，但在 `pumpkin.toml` 中關閉 TTY 行編輯（該檔案會在首次啟動時生成；你也可以提前建立它）：

```toml
[commands]
use_console = true
use_tty = false

[logging]
enabled = true
color = false # journald 會儲存原始文字；ANSI 控制碼只會增加噪音
```

## 4. 編寫單元檔案

建立 `/etc/systemd/system/pumpkin.service`：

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

# Pumpkin 會在收到 SIGTERM 時儲存世界並乾淨地關閉。
KillSignal=SIGTERM
TimeoutStopSec=90

# 崩潰後重啟，但從控制台執行乾淨的 `stop` 後不重啟。
Restart=on-failure
RestartSec=5

# 可選：伺服器沒有像 JVM 那樣的固定堆記憶體，因此可以在此設定上限。
# MemoryMax=4G

# 安全加固。Pumpkin 只需要在自己的目錄內寫入。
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

重要設定行的作用：

| 設定行 | 作用 |
| :--- | :--- |
| `WorkingDirectory=/opt/pumpkin` | Pumpkin 會在目前目錄中查找 `pumpkin.toml`、`world/` 和 `plugins/`。 |
| `KillSignal=SIGTERM` / `TimeoutStopSec=90` | `systemctl stop` 會傳送 `SIGTERM`；Pumpkin 會儲存並退出。超時為大型世界留出儲存時間，避免 systemd 過早以 `SIGKILL` 終止它。 |
| `Restart=on-failure` | 崩潰後伺服器會在 5 秒後重新啟動；乾淨退出（例如執行 `stop` 指令）則不會。如果你希望執行 `stop` 後也能重新啟動，請使用 `Restart=always`。 |
| `ProtectSystem=strict` + `ReadWritePaths=` | 除伺服器目錄外，整個檔案系統對該服務均為唯讀。 |
| `MemoryMax=` | Pumpkin 會動態分配記憶體，沒有 `-Xmx`。如果你需要硬性上限，請在此設定。 |

::: warning 插件權限提示
當 `[plugins]` 下的 `ask_permission_confirmation = true` 時，請求新權能的插件會在控制台中等待回答，而 systemd 下無法使用控制台。請提前透過 `allowed_permissions` 批准所需權能，或在 `pumpkin.toml` 中設定 `ask_permission_confirmation = false`（參見[插件設定](../config/plugins)）。
:::

## 5. 啟用並啟動

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now pumpkin.service
```

檢查它是否已啟動（就緒日誌行為 `Server is now running`）：

```bash
systemctl status pumpkin.service
journalctl -u pumpkin.service -f
```

## 日常指令

| 任務 | 指令 |
| :--- | :--- |
| 啟動 / 停止 / 重啟 | `sudo systemctl start pumpkin`、`sudo systemctl stop pumpkin`、`sudo systemctl restart pumpkin` |
| 開機自啟（開啟 / 關閉） | `sudo systemctl enable pumpkin` / `sudo systemctl disable pumpkin` |
| 追蹤日誌 | `journalctl -u pumpkin -f` |
| 查看上次啟動以來的日誌 | `journalctl -u pumpkin -b` |
| 套用變更後的單元檔案 | `sudo systemctl daemon-reload && sudo systemctl restart pumpkin` |

## 傳送控制台指令

該服務沒有附加終端機，因此無法直接在伺服器控制台中輸入。有以下兩種方式：

- **管理協定（推薦）：** 在 `pumpkin.toml` 中啟用 `[networking.management]`，並使用 WebSocket [MSMP](../config/management) 介面；它還可讓你從另一台機器執行指令。
- **用於 stdin 的具名管道：** 如果必須使用 stdin，請在單元外部建立 FIFO。systemd 會先開啟
  `StandardInput=`，然後才執行 `ExecStartPre=`，因此在全新安裝環境中，從單元內部建立管道為時已晚。改為讓 `systemd-tmpfiles` 建立它——將以下內容放入 `/etc/tmpfiles.d/pumpkin.conf`：

  ```
  p /opt/pumpkin/console.fifo 0600 pumpkin pumpkin -
  ```

  使用 `sudo systemd-tmpfiles --create` 套用一次，然後在 `[Service]` 區段中新增 `StandardInput=file:/opt/pumpkin/console.fifo`。之後即可透過 `echo "say hello" > /opt/pumpkin/console.fifo` 傳送指令。這比 MSMP 更脆弱，而且停止伺服器並不需要它，因為 `systemctl stop` 已經透過 `SIGTERM` 處理停止操作。

## 在一台機器上執行多個伺服器

使用名為 `pumpkin@.service` 的[範本單元](https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html#Description)，設定 `WorkingDirectory=/opt/pumpkin/%i` 和 `ExecStart=/opt/pumpkin/pumpkin`（或每個目錄放置一個二進制檔案），然後執行 `systemctl enable --now pumpkin@survival pumpkin@creative`。每個實例都保留各自的 `pumpkin.toml`，因此請為每個實例分配獨立的監聽端口：面向 Java 客戶端的 `networking.java.address`（預設 `0.0.0.0:25565`），以及——由於基岩版和 NetherNet 預設啟用——為每個額外實例設定 `networking.bedrock.enabled = false`，或設定一個不同的 `networking.bedrock.nethernet.address`（預設 `0.0.0.0:19132`）。
