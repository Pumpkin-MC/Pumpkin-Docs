# テレメトリ

Pumpkin には任意の匿名テレメトリと、オプトイン式の公開サーバーディレクトリが含まれています。テレメトリ設定は `pumpkin.toml` の `[telemetry]` で設定します。

## 設定

:::code-group

```toml [pumpkin.toml]
[telemetry]
enabled = true
endpoint = "https://telemetry.pumpkinmc.org/v1/heartbeat"
interval_secs = 300
public = false
# server_name = "My Pumpkin Server"
```

:::

### 設定オプション

- **`enabled`**: 匿名テレメトリを有効にするかどうか (デフォルト: `true`)。
- **`endpoint`**: テレメトリバックエンドの受信エンドポイント URL (デフォルト: `"https://telemetry.pumpkinmc.org/v1/heartbeat"`)。
- **`interval_secs`**: ハートビート間隔 (秒) (デフォルト: `300` 秒 / 5 分、最小 `60` 秒)。
- **`public`**: このサーバーを公開コミュニティディレクトリに表示することをオプトインするかどうか (デフォルト: `false`)。
- **`server_name`**: (任意) `public` が `true` のときにアナリティクスダッシュボードに表示される公開サーバー名。
