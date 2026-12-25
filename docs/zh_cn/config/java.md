# Java 版

Java 版的网络设置位于 `pumpkin.toml` 的 `[networking.java]` 下。数据包压缩、身份验证和数据包速率限制各有独立配置项，并在单独页面中说明。

## 配置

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

### Java 版选项

- **`enabled`**：服务器是否接受 Java 版连接（默认：`true`）。设为 `false` 时不会绑定 Java 监听器。
- **`address`**：Java 监听器绑定的地址和端口（默认：`"0.0.0.0:25565"`）。
- **`encryption`**：是否启用数据包加密（默认：`true`）。当 `online_mode = true` 时必须启用加密。
- **`online_mode`**：是否要求 Java 版客户端通过 Mojang 进行身份验证（默认：`true`）。参见[身份验证](./authentication)。
- **`max_players`**：Java 版最大并发玩家数；`0` 表示不限制（默认：`1000`）。
- **`view_distance`**：最大区块视距，范围为 `2` 到 `64`（默认：`16`）。
- **`simulation_distance`**：最大 Tick 模拟距离（默认：`16`）。
- **`keep_alive_time`**：向 Java 版客户端发送保活数据包的时间间隔，单位为秒；必须大于 `0`（默认：`15`）。也接受 `keep-alive-time`、`keep_alive_interval` 和 `keep-alive-interval`。
- **`motd`**：在 Java 版服务器列表中显示的每日消息（MOTD，默认：`"A blazingly fast Pumpkin server!"`）。

数据包压缩、身份验证和速率限制分别参见[压缩](./compression)、[身份验证](./authentication)和[数据包限制器](./packet-limiter)。

### 书籍大小限制

控制客户端编辑书籍时的字节预算，防止过大的书籍数据包：

- **`enabled`**：是否检查书籍编辑的字节预算（默认：`true`）。
- **`page_max`**：单个完整页面的字节预算；较短页面的预算会按比例减少（默认：`2560`）。也接受 `page-max`。
- **`total_multiplier`**：每个页面预算所乘的系数，限制在 `0.3`–`1.0`（默认：`0.98`）。也接受 `total-multiplier`。
