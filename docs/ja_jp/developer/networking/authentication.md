# 認証

## 認証が必要な理由

オフラインアカウント、つまり認可サーバーや認証サーバーに問い合わせずにプレイヤーのユーザー名から生成されるアカウントは、任意のニックネームを使用できます。追加のプラグインがない場合、これはプレイヤーが他のプレイヤー（オペレーター権限を持つプレイヤーを含む）になりすませることを意味します。

## オフラインサーバー

デフォルトでは、設定（`[networking.java.online_mode]` / `[networking.bedrock.online_mode]`）で `online_mode` が有効になっています。これにより認証が有効になり、オフラインアカウントは無効になります。オフラインアカウントを許可する場合は、`pumpkin.toml` で `online_mode` を無効にできます。

## Yggdrasil 認証の仕組み

1. クライアントはランチャーから認証トークンと UUID を取得します。
2. クライアントは読み込み中に、認証トークンを使用して認可/認証サーバーから各種署名鍵やブロックされたサーバーのリストなどのデータを取得します。
3. クライアントはサーバーに参加する際、認可/認証サーバーに参加リクエストを送信します。アカウントが BAN されている場合、Mojang のサーバーはこのリクエストを拒否できます。
4. クライアントはパケットで自身の識別情報をサーバーに送信します。
5. サーバーはこの識別情報に基づき、認可/認証サーバーに `hasJoined` リクエストを送信します。成功すると、スキンなどのプレイヤー情報を取得します。

## カスタム認証サーバー

Pumpkin は `pumpkin.toml` の `[networking.java.authentication]` で設定されたカスタム認証サーバーとフォールバックをサポートしています。

### Pumpkin の認証の仕組み

1. **GET リクエスト:** Pumpkin は指定された認証 URL に GET リクエストを送信します。
2. **ステータスコード 200:** 認証に成功すると、サーバーはステータスコード 200 を返します。
3. **JSON ゲームプロファイルの解析:** Pumpkin はレスポンスで返された JSON ゲームプロファイルを解析します。

### ゲームプロファイル

```rust
struct GameProfile {
    id: UUID,
    name: String,
    properties: Vec<Property>,
    profile_actions: Option<Vec<ProfileAction>>, // Optional, only present when actions are applied
}
```

#### プロパティ

```rust
struct Property {
    name: String,
    value: String, // Base64 encoded
    signature: Option<String>, // Optional, Base64 encoded
}
```

#### プロファイルアクション

```rust
enum ProfileAction {
    FORCED_NAME_CHANGE,
    USING_BANNED_SKIN,
}
```
