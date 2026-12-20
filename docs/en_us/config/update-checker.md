# Update Checker

Pumpkin can check GitHub for a newer Pumpkin release on startup and notify operators. It is configured under `[update_checker]` in `pumpkin.toml`.

## Configuration

:::code-group

```toml [pumpkin.toml]
[update_checker]
enabled = true
notify_ops_on_join = true
connect_timeout = 5000
read_timeout = 5000
```

:::

### Configuration Options

- **`enabled`**: Whether the background update check runs on server startup (default: `true`). It requests the latest release from the GitHub API, so the server needs outbound HTTPS access to `api.github.com`.
- **`notify_ops_on_join`**: Whether operators receive a chat notification with a download link when they join and a newer release was found (default: `true`). Requires `enabled = true`.
- **`connect_timeout`**: Connection timeout in milliseconds for the GitHub API request (default: `5000`).
- **`read_timeout`**: Read timeout in milliseconds for the GitHub API request (default: `5000`).
