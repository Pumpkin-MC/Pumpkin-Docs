# Velocity のモダン転送

[Velocity](https://papermc.io/software/velocity) は PaperMC が開発した高性能なプロキシです。`Login` 状態中のモダンなプラグインメッセージを使用して、**HMAC-SHA256** メッセージ認証コードでプレイヤーデータを安全に送信します。

Pumpkin は [`crates/pumpkin/src/net/proxy/velocity.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/net/proxy/velocity.rs) に Velocity のモダン転送を実装しています。

---

## Velocity 転送の仕組み

ハンドシェイク文字列に認証されていないデータを注入する BungeeCord とは異なり、Velocity は**ログイン**状態中に専用のプラグインチャネル上で動作します:

1. **ハンドシェイクとログイン**: プレイヤーは Velocity で認証します。Velocity は Pumpkin への標準的な TCP 接続を開始し、`SHandshake` と `SLoginStart` を送信します。
2. **チャネルクエリ**: Velocity のモダン転送が有効であることを認識すると、Pumpkin はログインシーケンスを一時停止し、チャネル `velocity:player_info` で `CLoginPluginRequest` をディスパッチします。
3. **ペイロードの生成**: Velocity はプレイヤーのリモートアドレス、UUID、ユーザー名、スキンテクスチャをまとめます。共有シークレットを使用して、このペイロード全体の 32 バイトの HMAC-SHA256 署名を計算します。
4. **署名の検証**: Velocity は `SLoginPluginResponse` を送信します。Pumpkin は設定されたシークレットに対して HMAC-SHA256 ダイジェストを検証します。有効であれば、Pumpkin は接続のネットワークアドレスと GameProfile を上書きし、`Config` / `Play` に遷移します。

---

## ワイヤペイロードの構造

`SLoginPluginResponse` のペイロードは次のように構成されます:

```text
┌─────────────────────────────────────────────────────────────┐
│ 32-byte HMAC-SHA256 Signature                               │
├─────────────────────────────────────────────────────────────┤
│ Forwarding Protocol Version (VarInt: 1 - 4)                 │
├─────────────────────────────────────────────────────────────┤
│ Client Remote IP Address (String / IPv4 / IPv6)             │
├─────────────────────────────────────────────────────────────┤
│ Player UUID (128-bit / UUID)                                │
├─────────────────────────────────────────────────────────────┤
│ Player Username (String)                                    │
├─────────────────────────────────────────────────────────────┤
│ Profile Properties Count (VarInt)                           │
│  ├─ Property Name (String)                                  │
│  ├─ Property Value (String)                                 │
│  └─ Optional Signature (String)                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Pumpkin での暗号学的検証

`crates/pumpkin/src/net/proxy/velocity.rs` 内:

```rust
use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;

type HmacSha256 = Hmac<Sha256>;

// Extract signature and payload
let (signature, data_to_verify) = data.split_at(32);

// Initialize HMAC with secret from pumpkin.toml
let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
    .map_err(|_| VelocityError::FailedVerifyIntegrity)?;

mac.update(data_to_verify);

// Constant-time verification prevents timing attacks
mac.verify_slice(signature)
    .map_err(|_| VelocityError::FailedVerifyIntegrity)?;
```

署名が一致しない場合（例: 攻撃者がシークレットを知らずにバックエンドへ直接接続しようとした場合）、Pumpkin は接続を即座に切断します。

---

## `pumpkin.toml` での設定

1. Velocity プロキシの `velocity.toml` を開き、次を設定します:
   ```toml
   player-info-forwarding-mode = "modern"
   forwarding-secret-file = "forwarding.secret"
   ```
2. 生成されたシークレット文字列を `forwarding.secret` から `pumpkin.toml` にコピーします:
   ```toml
   [networking.proxy]
   enabled = true

   [networking.proxy.velocity]
   enabled = true
   secret = "YOUR_VELOCITY_FORWARDING_SECRET_HERE"
   ```
