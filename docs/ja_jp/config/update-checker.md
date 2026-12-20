# アップデートチェッカー

Pumpkin は起動時に GitHub で新しい Pumpkin リリースを確認し、オペレーターに通知できます。`pumpkin.toml` の `[update_checker]` で設定します。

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

### 設定オプション

- **`enabled`**: サーバー起動時にバックグラウンドのアップデートチェックを実行するかどうか (デフォルト: `true`)。GitHub API に最新リリースを問い合わせるため、サーバーは `api.github.com` へのアウトバウンド HTTPS アクセスを必要とします。
- **`notify_ops_on_join`**: 新しいリリースが見つかった場合、オペレーターの参加時にチャットでダウンロードリンクの通知を受け取るかどうか (デフォルト: `true`)。`enabled = true` が必要です。
- **`connect_timeout`**: GitHub API リクエストの接続タイムアウト (ミリ秒、デフォルト: `5000`)。
- **`read_timeout`**: GitHub API リクエストの読み取りタイムアウト (ミリ秒、デフォルト: `5000`)。
