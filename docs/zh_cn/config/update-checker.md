# 更新检查器

Pumpkin 可在启动时检查 GitHub 上是否有新的 Pumpkin 版本，并通知管理员。相关设置位于 `pumpkin.toml` 的 `[update_checker]` 下。

## 配置

:::code-group

```toml [pumpkin.toml]
[update_checker]
enabled = true
notify_ops_on_join = true
connect_timeout = 5000
read_timeout = 5000
```

:::

### 配置选项

- **`enabled`**：是否在服务器启动时运行后台更新检查（默认：`true`）。该检查会向 GitHub API 请求最新版本，因此服务器需要能够通过 HTTPS 访问 `api.github.com`。
- **`notify_ops_on_join`**：当发现新版本时，管理员加入服务器是否会在聊天中收到带下载链接的通知（默认：`true`）。需要 `enabled = true`。
- **`connect_timeout`**：GitHub API 请求的连接超时时间，单位为毫秒（默认：`5000`）。
- **`read_timeout`**：GitHub API 请求的读取超时时间，单位为毫秒（默认：`5000`）。
