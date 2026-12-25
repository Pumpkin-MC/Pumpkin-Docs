# Java Edition

Java Edition networking is configured under `[networking.java]` in `pumpkin.toml`. Packet compression, authentication, and packet rate limiting are configured in their own sections and documented on separate pages.

## Configuration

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

### Java Edition Options

- **`enabled`**: Whether the server accepts Java Edition connections (default: `true`). When `false`, the Java listener is not bound.
- **`address`**: Address and port the Java listener binds to (default: `"0.0.0.0:25565"`).
- **`encryption`**: Whether packet encryption is enabled (default: `true`). Encryption must be enabled when `online_mode` is `true`.
- **`online_mode`**: Whether Java clients must authenticate with Mojang (default: `true`). See [Authentication](./authentication).
- **`max_players`**: Maximum number of concurrent Java players; `0` disables the limit (default: `1000`).
- **`view_distance`**: Maximum chunk view distance, from `2` to `64` (default: `16`).
- **`simulation_distance`**: Maximum tick simulation distance (default: `16`).
- **`keep_alive_time`**: Time in seconds between keep-alive packets to Java clients; must be greater than `0` (default: `15`). Also accepts `keep-alive-time`, `keep_alive_interval`, and `keep-alive-interval`.
- **`motd`**: Message of the Day displayed in the Java Edition server list (default: `"A blazingly fast Pumpkin server!"`).

Packet compression, authentication, and rate limiting are documented under [Compression](./compression), [Authentication](./authentication), and [Packet Limiter](./packet-limiter).

### Book Size Limits

Controls the byte budget for books edited by clients, preventing oversized book packets:

- **`enabled`**: Whether book edits are checked against the byte budget (default: `true`).
- **`page_max`**: Byte budget for a full page; shorter pages receive a proportionally smaller budget (default: `2560`). Also accepts `page-max`.
- **`total_multiplier`**: Multiplier applied to each page's budget after it is clamped to `0.3`–`1.0` (default: `0.98`). Also accepts `total-multiplier`.
