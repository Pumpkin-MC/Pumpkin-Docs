# Java Edition 認証

認証は、Pumpkin に接続するプレイヤーの ID を検証し、ユーザー名のなりすましやアカウントの詐称を防ぎます。

Pumpkin は [`pumpkin-auth`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-auth) クレートで認証を処理し、`crates/pumpkin/src/net/java/login/` の `Login` 状態中にそれを統括します。

---

## 認証が重要な理由

オフライン（未認証）アカウントは、オフラインのユーザー名文字列（`UUID::new_v3(...)`）のみに基づいてプレイヤー UUID を生成します。検証がなければ、任意のユーザーがオペレーターや管理者のユーザー名で参加し、特権アクセスを獲得できます。

オンラインモード（`pumpkin.toml` の `online_mode = true`）では、Pumpkin は接続するクライアントが要求したアカウントを所有していることを Mojang のセッションサーバーで暗号学的に検証します。

---

## Yggdrasil 認証の仕組み

クライアント、Pumpkin、Mojang の Yggdrasil サーバー間の認証交換は次の手順で行われます:

1. **開始**: クライアントは希望するユーザー名と任意のオフライン UUID を宣言する `SLoginStart` を送信します。
2. **鍵交換**: Pumpkin はランダムな 4 バイトの検証トークン、サーバー ID 文字列、Pumpkin の 1024 ビット RSA 公開鍵を提供する `CEncryptionBegin` で応答します。
3. **セッション参加**: クライアントはランダムな 16 バイトの共有シークレット（`AES-128`）を生成し、SHA-1 のサーバーハッシュを計算し、認証済みの Microsoft アクセストークンを使用して Mojang のセッションサーバー（`POST /session/minecraft/join`）を呼び出します。
4. **検証**: クライアントは RSA で暗号化された共有シークレットと暗号化された検証トークンを含む `SEncryptionResponse` を送信します。Pumpkin は RSA 秘密鍵でトークンを復号し、SHA-1 ダイジェストを再計算し、Mojang に問い合わせます（`GET /session/minecraft/hasJoined`）。
5. **プロファイルの取得**: Mojang はクライアントとサーバーのハッシュが一致することを検証し、認証済みプレイヤーの UUID、ユーザー名、署名済みのスキン/ケープテクスチャプロパティ（`GameProfile`）を返します。
6. **暗号化の有効化**: Pumpkin はストリーム全体の対称暗号化（`AES-128/CFB8`）を有効にし、`CLoginSuccess` を送信してログインシーケンスを完了します。

---

## ゲームプロファイルの構造

Mojang の `hasJoined` エンドポイントがセッションを検証すると、認証済みプレイヤーの UUID、ユーザー名、署名済みのテクスチャプロパティを含む `GameProfile` を返します:

```rust
pub struct GameProfile {
    pub id: Uuid,
    pub name: String,
    pub properties: Vec<Property>,
    pub profile_actions: Option<Vec<ProfileAction>>,
}

pub struct Property {
    pub name: String,
    pub value: String, // Base64 encoded texture data
    pub signature: Option<String>, // Cryptographic signature verifying authenticity
}
```

Pumpkin は、スキンとケープの署名が Mojang の公開鍵で暗号学的に署名されていることを検証し、クライアントが悪意のあるペイロードや不正なテクスチャを注入するのを防ぎます。

---

## カスタム認証エンドポイント

プライベートネットワークや、カスタムの Yggdrasil 互換認証サーバーを運用するエンタープライズ環境では、`pumpkin.toml` でエンドポイントをカスタマイズできます:

```toml
[networking.java.authentication]
enabled = true
fallbacks = []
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
```

---

## プロキシ認証転送

Pumpkin をプロキシの背後で運用する場合、クライアント接続はプロキシで終端されます。Pumpkin は 3 つの主要なプロキシ転送標準をサポートしています:

- **Velocity のモダン転送**: HMAC-SHA256 シークレットトークンで転送されたプレイヤーデータを検証します（`[networking.proxy.velocity]`）。
- **BungeeGuard**: BungeeCord 構成向けの、トークンベースの認証ヘッダー検証。
- **レガシー BungeeCord**: サーバーホスト文字列に IP、UUID、プロパティを追加するハンドシェイク転送。
