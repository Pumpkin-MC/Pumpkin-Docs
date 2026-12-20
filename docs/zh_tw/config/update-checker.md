# 更新檢查器

Pumpkin 可在啟動時檢查 GitHub 上是否有新的 Pumpkin 版本，並通知管理員。相關設定位於 `pumpkin.toml` 的 `[update_checker]` 下。

## 設定

:::code-group

```toml [pumpkin.toml]
[update_checker]
enabled = true
notify_ops_on_join = true
connect_timeout = 5000
read_timeout = 5000
```

:::

### 設定選項

- **`enabled`**：是否在伺服器啟動時執行背景更新檢查（預設：`true`）。此檢查會向 GitHub API 請求最新版本，因此伺服器需要能夠透過 HTTPS 存取 `api.github.com`。
- **`notify_ops_on_join`**：發現新版本時，管理員加入伺服器是否會在聊天中收到附下載連結的通知（預設：`true`）。需要 `enabled = true`。
- **`connect_timeout`**：GitHub API 請求的連線逾時時間，單位為毫秒（預設：`5000`）。
- **`read_timeout`**：GitHub API 請求的讀取逾時時間，單位為毫秒（預設：`5000`）。
