# 在 nginx 後方執行 Vine

本指南說明如何將 [nginx](https://nginx.org/) 部署在 [Vine](https://github.com/Pumpkin-MC/Vine) 前方。它從最簡單的安全設定（所有元件都執行在同一台機器上）開始，最後介紹一些可選的額外功能。

你不需要理解每個細節。請依序遵循以下步驟，並在最後閱讀**不得違反的規則**一節。

## 你將建構什麼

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

只有 nginx 可從網際網路存取。Vine 和你的伺服器則無法從網際網路直接存取。

為什麼需要 nginx？它是一道經過強化的前門：它可以吸收垃圾連線、將玩家分散到多台 Vine 機器上，並可在不踢出任何玩家的情況下重新載入。

## 開始之前

你需要：

- 一台具有 root（sudo）權限的 Linux 機器。
- 具備 `stream` 模組的 nginx。使用以下指令檢查：

```bash
nginx -V 2>&1 | grep -o with-stream
```

如果沒有輸出任何內容，請安裝你所使用發行版的 stream 軟體包（例如 Debian/Ubuntu 上的 `libnginx-mod-stream`）。

- 正在執行的 Vine 以及至少一個後端伺服器（參見 Vine 的 README）。

## 第 1 步：設定 Vine

打開 `vine.toml` 並設定以下值：

```toml
[server]
# Listen on this machine only. Players never connect here directly.
bind_address = "127.0.0.1:25577"

[network]
# nginx will send the real player address in a small header (PROXY protocol).
proxy_protocol = true
```

為什麼要用 `proxy_protocol`？如果不啟用它，每位玩家看起來都來自 127.0.0.1（nginx）。如此一來，連線速率限制會將所有玩家視為同一個人，而你的伺服器看到的每個玩家 IP 位址都會是錯的。

變更 `bind_address` 後請重新啟動 Vine。

## 第 2 步：設定 nginx

編輯 `/etc/nginx/nginx.conf`。`stream` 區塊應位於頂層，而不是放在 `http` 內：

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
        proxy_protocol on;             # must match proxy_protocol = true in Vine
        proxy_connect_timeout 5s;
    }
}
```

測試並套用：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

重新載入前，`nginx -t` 必須顯示 "syntax is ok"。

## 第 3 步：關閉除 nginx 之外的所有入口

這一步用來保護你。請不要跳過。

在 Ubuntu/Debian 上使用 ufw（請先允許 SSH，否則會把自己鎖在外面）：

```bash
sudo ufw allow OpenSSH
sudo ufw allow 25565/tcp
sudo ufw enable
```

不要開放 25577（Vine）或 25566（你的伺服器）。因為它們監聽 127.0.0.1，所以只能從同一台機器存取。

如果你在 Docker 中執行這些元件：發布的連接埠會繞過 ufw。請僅發布至 localhost，例如 `127.0.0.1:25577:25565`。

## 第 4 步：測試

1. 以除錯日誌啟動 Vine 進行一輪測試：

```bash
RUST_LOG=debug ./vine
```

2. 從另一台電腦（而非伺服器本身）使用 Minecraft 用戶端加入。
3. 在 Vine 日誌中，尋找類似 `PROXY protocol resolved client IP: <your public IP>` 的一行。

如果你看到自己的真實 IP，表示設定已生效。如果你看到 127.0.0.1，表示 nginx 與 Vine 對 PROXY 協定的設定不一致（參見故障排除）。

## 可選：多個網域

nginx 會原樣傳遞 Minecraft 握手，因此 Vine 可以將每個網域傳送到不同的伺服器：

```toml
[routing]
default_server = "lobby"

[routing.forced_hosts]
"survival.example.com" = "survival"
"minigames.example.com" = "minigames"
```

對於 Minecraft，nginx 本身無法依網域選擇伺服器。請讓 Vine 來處理。

## 可選：基岩版

如果你只託管 Java 版玩家，可以跳過本節。基岩版在 19132 連接埠上同時使用 TCP 和 UDP，且測試程度不如 Java 版。

在 `vine.toml` 中設定：

```toml
[bedrock]
enabled = true
bind_address = "127.0.0.1:19132"
external_ip = "YOUR.PUBLIC.IP"      # the public IP of this machine
backend_address = "127.0.0.1:19133"
```

新增到 `stream` 區塊中，並在兩行 `listen` 中使用你真實的公網 IP（單純的 `listen 19132` 會與同一連接埠上的 Vine 衝突）：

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

不要在此新增 `proxy_protocol on;`。基岩版不使用它。

為兩種協定開放連接埠：

```bash
sudo ufw allow 19132/tcp
sudo ufw allow 19132/udp
```

請保持公網連接埠與 Vine 的基岩版連接埠相同（兩處都使用 19132）。基岩版用戶端會被通知 Vine 自己的連接埠，因此使用不同的公網連接埠會導致無法加入。

## 可選：多台 Vine 機器

將單一 `proxy_pass` 替換為群組，讓 nginx 分散玩家並略過故障機器：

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

現在 Vine 必須監聽私有網路位址（例如 10.0.0.11:25577），而非 127.0.0.1。請設定防火牆，使只有 nginx 機器可以連線：

```bash
sudo ufw allow from 10.0.0.5 to any port 25577 proto tcp
```

（本範例中 10.0.0.5 是 nginx 機器。）

在每台 Vine 機器上使用相同的 `vine.toml`。對於基岩版，請為 TCP 和 UDP 群組使用相同的伺服器清單和 `hash` 規則。

## 後續變更

| 你要變更的內容 | 需要做什麼 | 玩家會被踢出嗎？ |
| :--- | :--- | :--- |
| `vine.toml` 中的伺服器、網域、MOTD、速率限制 | 執行 `/vine reload` | 不會 |
| `vine.toml` 中的 `bind_address` | 重新啟動 Vine | 會 |
| nginx 設定 | 先執行 `sudo nginx -t`，再執行 `sudo systemctl reload nginx` | 不會 |

在多次重新載入 nginx 後，只要仍有玩家連線，舊的 nginx worker 就可能繼續存活。請將以下內容放在 `nginx.conf` 的頂層，以便最終清理這些 worker：

```nginx
worker_shutdown_timeout 10m;
```

## 不得違反的規則

1. **兩端的 PROXY 協定必須相符。** 一邊是 nginx 的 `proxy_protocol on;` 與 Vine 的 `proxy_protocol = true`，或兩邊都關閉。如果只有一邊使用，所有玩家都會連線失敗。
2. **絕不要將 Vine 或你的後端伺服器暴露到網際網路。** 將它們綁定到 127.0.0.1 或私有位址，並在防火牆中僅允許 nginx 所需的連接埠。
3. **後端必須只接受來自 Vine 的連線。** 如果玩家可以直接存取後端，他們就能繞過登入檢查並以任意名稱加入。請在後端啟用轉發（帶密鑰的 Velocity 或 Vine 模式）並保持其私有。
4. **不要為 Minecraft 使用 `http` 區塊。** 只有 `stream` 區塊有效。
5. **提高檔案限制。** 每位玩家在 nginx 中佔用兩個連線，在 Vine 中也佔用兩個連線。請保持上述的 `worker_rlimit_nofile` 和 `worker_connections`，並在使用 systemd 時為 Vine 設定 `LimitNOFILE=65535`。否則在高負載下會出現 "Too many open files"。
6. **重新載入前檢查設定。** 一律先執行 `sudo nginx -t`。設定損壞時 nginx 不會重新載入。
7. **保持時鐘同步**（使用 NTP）：如果使用 Vine 轉發，請在所有機器上保持時鐘同步，因為它會檢查時間戳記。
8. **不要變更公網基岩版連接埠**，除非同時變更 Vine 的基岩版連接埠。

## 故障排除

| 症狀 | 可能原因 | 修正方式 |
| :--- | :--- | :--- |
| 所有加入都失敗，Vine 日誌顯示 "PROXY protocol error" | nginx 未傳送 PROXY 協定，但 Vine 預期它 | 在 nginx 的 server 區塊中新增 `proxy_protocol on;` |
| 所有加入都失敗，Vine 日誌出現解碼錯誤或握手逾時 | nginx 傳送了 PROXY 協定，但 Vine 不預期它 | 在 `vine.toml` 中設定 `proxy_protocol = true` 並執行 `/vine reload` |
| 尖峰時段玩家收到 "Connection throttled" 或連線中斷 | Vine 只看得到 nginx 的 IP | 在兩端啟用 PROXY 協定（規則 1） |
| 伺服器清單正常但加入逾時 | Vine 無法連線至後端 | 檢查 `[servers]` 中的伺服器位址與後端防火牆 |
| `nginx -t` 抱怨 `stream` | 未安裝 Stream 模組 | 安裝你所使用發行版的 nginx stream 模組 |
| 基岩版玩家無法加入，Java 版正常 | `external_ip` 或連接埠錯誤，或 UDP 已關閉 | 檢查基岩版一節以及 `ufw allow 19132/udp` |
| 日誌中出現 "Too many open files" | 檔案限制過低 | 參見規則 5 |

## 相關頁面

- [Pumpkin 後端的代理設定](../config/proxy)
- [Vine 現代轉發](/zh_tw/developer/networking/proxy/vine)
