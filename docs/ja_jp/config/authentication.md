# 認証

Pumpkin は Mojang のセッションサーバーを使用してアカウントを検証し、プレイヤーが正規のアカウントを使用していることを確認します。認証設定は `pumpkin.toml` の `[networking.java.authentication]` と `[networking.bedrock.authentication]` で行います。

## Java Edition 認証

:::code-group

```toml [pumpkin.toml]
[networking.java.authentication]
enabled = true
fallbacks = []
profile_by_name_fallbacks = []
profile_by_uuid_fallbacks = []
connect_timeout = 5000
read_timeout = 5000
prevent_proxy_connections = false

[networking.java.authentication.player_profile]
allow_banned_players = false
allowed_actions = ["FORCED_NAME_CHANGE", "USING_BANNED_SKIN"]

[networking.java.authentication.textures]
enabled = true
allowed_url_schemes = ["http", "https"]
allowed_url_domains = [".minecraft.net", ".mojang.com"]

[networking.java.authentication.textures.types]
skin = true
cape = true
elytra = true
```

:::

### 設定オプション

- **`enabled`**: Java クライアントのオンライン認証を有効にします (デフォルト: `true`)。
- **`url`**: (任意) 参加リクエストを検証するためのカスタム認証 URL (Drasl などのカスタム認証サーバー向け)。`{username}` と `{server_hash}` パラメータをサポートします。
- **`fallbacks`**: プライマリ/公式セッションサーバーに到達できない場合にアクセスされるフォールバック認証 URL のリスト。
- **`profile_by_name_url`**: (任意) ユーザー名でプレイヤープロファイルを取得するためのカスタム URL テンプレート (`{username}`)。
- **`profile_by_name_fallbacks`**: ユーザー名でプレイヤープロファイルを検索するためのフォールバック URL。
- **`profile_by_uuid_url`**: (任意) UUID でプレイヤープロファイルを取得するためのカスタム URL テンプレート (`{uuid}`)。
- **`profile_by_uuid_fallbacks`**: UUID でプレイヤープロファイルを検索するためのフォールバック URL。
- **`connect_timeout`**: 認証サーバーに接続する際の接続タイムアウト (ミリ秒、デフォルト: `5000`)。
- **`read_timeout`**: 認証サーバーに接続する際の読み取りタイムアウト (ミリ秒、デフォルト: `5000`)。
- **`prevent_proxy_connections`**: Mojang 認証時にプロキシまたは VPN からの接続をブロックするかどうか (デフォルト: `false`)。
- **`prevent_proxy_connection_auth_url`**: (任意) プロキシ接続防止が有効な場合に専用で使用されるカスタム認証エンドポイント。
- **`services_url`**: (任意) 公開 Minecraft サービス URL (プレイヤーの証明書と鍵に使用)。

### プレイヤープロファイル設定

- **`allow_banned_players`**: Mojang によってフラグ付けまたは BAN されたプレイヤーの接続を許可するかどうか (デフォルト: `false`)。
- **`allowed_actions`**: フラグ付けされたプレイヤーが接続するときに許可されるプロファイルアクション (例: `["FORCED_NAME_CHANGE", "USING_BANNED_SKIN"]`)。

### テクスチャ設定

- **`enabled`**: プレイヤーのスキン、マント、エリトラのテクスチャの取得と検証を有効にします (デフォルト: `true`)。
- **`allowed_url_schemes`**: テクスチャのダウンロードで許可される URL スキーム (デフォルト: `["http", "https"]`)。
- **`allowed_url_domains`**: テクスチャのダウンロードで許可されるドメイン (デフォルト: `[".minecraft.net", ".mojang.com"]`)。
- **`types.skin`**: カスタムプレイヤースキンを有効にします (デフォルト: `true`)。
- **`types.cape`**: プレイヤーのマントを有効にします (デフォルト: `true`)。
- **`types.elytra`**: プレイヤーのエリトラテクスチャを有効にします (デフォルト: `true`)。

## Bedrock Edition 認証

:::code-group

```toml [pumpkin.toml]
[networking.bedrock.authentication]
enabled = true
connect_timeout = 5000
read_timeout = 5000
```

:::

### 設定オプション

- **`enabled`**: Bedrock クライアントに Xbox Live 認証を必須にするかどうか (デフォルト: `true`)。
- **`url`**: (任意) カスタム認証またはディスカバリのエンドポイント URL。
- **`connect_timeout`**: 接続タイムアウト (ミリ秒、デフォルト: `5000`)。
- **`read_timeout`**: 読み取りタイムアウト (ミリ秒、デフォルト: `5000`)。
