# 管理サーバー (MSMP)

Pumpkin は [Minecraft Server Management Protocol (MSMP)](https://minecraft.wiki/w/Minecraft_Server_Management_Protocol) を WebSocket 上で実装しており、従来の RCON に代わってリモート管理、ステータス監視、JSON-RPC コマンドを提供します。設定は `pumpkin.toml` の `[networking.management]` で行います。

## 設定

:::code-group

```toml [pumpkin.toml]
[networking.management]
enabled = false
address = "127.0.0.1:25585"
secret = ""
allowed_origins = []
status_heartbeat_interval = 0
```

:::

### 設定オプション

- **`enabled`**: Minecraft Server Management Protocol (MSMP) WebSocket サービスを有効にするマスタースイッチ (デフォルト: `false`)。
- **`address`**: 管理サーバーが WebSocket 接続を待ち受ける IP アドレスとポート (デフォルト: `"127.0.0.1:25585"`)。
- **`secret`**: 管理クライアントの認証に必要な 40 文字の英数字シークレット。起動時に空 (`""`) のままにすると、ランダムな 40 文字のシークレットが自動生成されます。
- **`allowed_origins`**: `Origin` HTTP ヘッダーで検証される、Web ブラウザー接続用に許可されたオリジンのリスト (デフォルト: `[]`)。
- **`status_heartbeat_interval`**: サーバー状態のハートビートを自動ブロードキャストする間隔 (秒) (`0` でハートビートを無効化、デフォルト: `0`)。
