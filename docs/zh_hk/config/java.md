# Java 版

Java 版的網路設定位於 `pumpkin.toml` 的 `[networking.java]` 下。封包壓縮、身份驗證與封包速率限制各有獨立設定，並在個別頁面中說明。

## 設定

:::code-group

```toml [pumpkin.toml]
[networking.java]
enabled = true
address = "0.0.0.0:25565"
encryption = true
online_mode = true
max_players = 1000
view_distance = 16
simulation_distance = 16
keep_alive_time = 15
motd = "A blazingly fast Pumpkin server!"

[networking.java.book_size]
enabled = true
page_max = 2560
total_multiplier = 0.98
```

:::

### Java 版選項

- **`enabled`**：伺服器是否接受 Java 版連線（預設：`true`）。設為 `false` 時不會綁定 Java 監聽器。
- **`address`**：Java 監聽器綁定的位址與端口（預設：`"0.0.0.0:25565"`）。
- **`encryption`**：是否啟用封包加密（預設：`true`）。當 `online_mode = true` 時必須啟用加密。
- **`online_mode`**：是否要求 Java 版客戶端透過 Mojang 進行身份驗證（預設：`true`）。參見[身份驗證](./authentication)。
- **`max_players`**：Java 版最大同時上線玩家數；`0` 表示不限制（預設：`1000`）。
- **`view_distance`**：最大區塊視距，範圍為 `2` 到 `64`（預設：`16`）。
- **`simulation_distance`**：最大 tick 模擬距離（預設：`16`）。
- **`keep_alive_time`**：向 Java 版客戶端傳送 keep-alive 封包的時間間隔，單位為秒；必須大於 `0`（預設：`15`）。也接受 `keep-alive-time`、`keep_alive_interval` 與 `keep-alive-interval`。
- **`motd`**：Java 版伺服器列表中顯示的每日訊息（MOTD，預設：`"A blazingly fast Pumpkin server!"`）。

封包壓縮、身份驗證與速率限制分別參見[壓縮](./compression)、[身份驗證](./authentication)與[封包限制器](./packet-limiter)。

### 書本大小限制

控制客戶端編輯書本時的位元組預算，防止過大的書本封包：

- **`enabled`**：是否檢查書本編輯的位元組預算（預設：`true`）。
- **`page_max`**：單一完整頁面的位元組預算；較短頁面的預算會依比例減少（預設：`2560`）。也接受 `page-max`。
- **`total_multiplier`**：每頁預算所乘的係數，限制在 `0.3`–`1.0`（預設：`0.98`）。也接受 `total-multiplier`。
