# Vine のモダン転送

**Vine** は Rust で書かれた次世代の高性能な Minecraft プロキシです。超低レイテンシー、マルチスレッド、エンタープライズグレードのセキュリティ向けに設計され、**Ed25519 非対称署名**と**リプレイ攻撃防御**に基づくモダンな暗号学的転送を導入しています。

Pumpkin は [`crates/pumpkin/src/net/proxy/vine.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/net/proxy/vine.rs) に Vine 転送をネイティブにサポートしています。

---

## なぜ Vine 転送なのか？

Velocity の HMAC-SHA256 転送はレガシーな BungeeCord より改善されていますが、**対称共有シークレット**に依存しています。ネットワーク内の 1 台のバックエンドサーバーが侵害されると、攻撃者は共有シークレットを入手し、サーバークラスター全体で認証済みのプレイヤーログインを偽造できます。

Vine は次の方法でこれを解決します:
1. **非対称公開鍵暗号（Ed25519）**: プロキシは秘密鍵でプレイヤーデータに署名します。バックエンドサーバーはプロキシの**公開鍵**（`public_key`）のみを保存します。バックエンドサーバーが侵害されても、攻撃者は他のサーバー向けの ID を偽造できません。
2. **リプレイ攻撃防御（16 バイトのチャレンジナンス）**: Pumpkin は接続ごとに暗号学的にランダムな 16 バイトのナンスを生成します。プロキシはこのナンスに署名して返す必要があります。キャプチャしたログインパケットをリプレイすることは不可能です。
3. **タイムスタンプのドリフトウィンドウ**: Unix タイムスタンプを送信し、バックエンドのシステムクロックから ±30 秒以内である必要があります（`MAX_TIMESTAMP_DRIFT_SECS = 30`）。

---

## ハンドシェイクのシーケンス

1. **接続**: プレイヤーが接続し、Vine で認証します。Vine は Pumpkin へのバックエンド接続を開き、`SHandshake` と `SLoginStart` を送信します。
2. **チャレンジクエリ**: Pumpkin は暗号学的にランダムな 16 バイトのナンスを生成し、`vine:player_info` チャネルで `CLoginPluginRequest` を送信します。
3. **非対称署名**: Vine はバージョン、タイムスタンプ、返却された 16 バイトのナンス、クライアントの IP アドレス、プレイヤーの GameProfile をシリアライズします。このバイトストリームを Ed25519 秘密鍵で署名します。
4. **三者検証**: Vine は `SLoginPluginResponse` で応答します。Pumpkin は次を検証します:
   - **クロックのずれ**: 埋め込まれたタイムスタンプが UTC 時刻から ±30 秒以内であること。
   - **ナンスのチェック**: 署名されたナンスがステップ 2 で生成された 16 バイトのチャレンジと完全に一致すること。
   - **Ed25519 署名**: 署名が設定された `public_key` に対して暗号学的に有効であること。
5. **セッション成功**: 3 つのチェックがすべて通れば、Pumpkin は検証済みの ID を適用し、`CLoginSuccess` を発行します。

---

## ワイヤペイロードの構造

`SLoginPluginResponse` のデータレイアウト:

```text
┌─────────────────────────────────────────────────────────────┐
│ 64-byte Ed25519 Digital Signature                           │
├─────────────────────────────────────────────────────────────┤
│ Forwarding Protocol Version (i32: 1)                        │
├─────────────────────────────────────────────────────────────┤
│ Unix Timestamp in Seconds (i64)                             │
├─────────────────────────────────────────────────────────────┤
│ 16-byte Challenge Nonce                                     │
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

## Pumpkin での検証

`crates/pumpkin/src/net/proxy/vine.rs` 内:

```rust
use ed25519_dalek::{Signature, Verifier, VerifyingKey};

// 1. Validate payload length (64-byte signature + 25-byte headers minimum)
if data.len() < 89 {
    return Err(VineError::DataTooShort);
}

// 2. Extract signature and signed payload
let (sig_bytes, signed_data) = data.split_at(64);
let signature = Signature::from_slice(sig_bytes)
    .map_err(|_| VineError::InvalidSignature)?;

// 3. Verify timestamp skew (30 second maximum drift)
let skew = (server_now - timestamp).abs();
if skew > MAX_TIMESTAMP_DRIFT_SECS {
    return Err(VineError::TimestampExpired(skew, MAX_TIMESTAMP_DRIFT_SECS));
}

// 4. Verify challenge nonce matches connection state
if received_nonce != expected_nonce {
    return Err(VineError::ChallengeMismatch);
}

// 5. Verify Ed25519 signature with proxy's public key
verifying_key.verify(signed_data, &signature)
    .map_err(|_| VineError::InvalidSignature)?;
```

---

## `pumpkin.toml` での設定

`pumpkin.toml` で Vine 転送を設定します:

```toml
[networking.proxy]
enabled = true

[networking.proxy.vine]
enabled = true
# 64-character hex-encoded Ed25519 public key of the Vine proxy
public_key = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"

# Alternatively, if secret is supplied, the public key is derived automatically
secret = ""
```
