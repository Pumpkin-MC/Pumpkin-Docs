# Bedrock Edition 認証

Minecraft: Bedrock Edition は、Microsoft / Xbox Live のルート公開鍵に暗号学的に紐付けられた JSON Web Token（JWT）に基づく証明書チェーン認証プロトコルを実装しています。

認証処理は [`pumpkin-auth`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-auth) クレートによって提供され、`crates/pumpkin/src/net/bedrock/login/` の Bedrock ログインハンドシェイク中に処理されます。

---

## ハンドシェイクのフロー

Bedrock クライアントが接続を開始すると、クライアントのプロトコルバージョン、**Identity Chain**、**Client Data** を含む `SLogin` パケットを送信します:

1. **トークンの取得**: Bedrock クライアントは Xbox Live にサインインし、Microsoft の CA によって署名された連鎖した JSON Web Token（JWT）証明書を取得します。
2. **ログインの送信**: クライアントはこの ID チェーンを、別個の `ClientData` JWT とともに `SLogin` にパッケージして送信します。
3. **チェーンの検証**: Pumpkin は証明書チェーンをたどり、各トークンの署名を Mojang の公開ルート鍵に対して検証し、プレイヤーの Xbox ユーザー ID（XUID）、ゲーマータグ、一時的なセッション公開鍵を抽出します。
4. **ハードウェアの検証**: Pumpkin はクライアントの一時公開鍵を使用して `ClientData` ペイロードを検証し、ジオメトリ、スキン、デバイス OS のテレメトリを抽出します。
5. **セッションの認可**: 検証が完了すると、Pumpkin は `CPlayStatus`（Login Success）を発行し、リソースパックのネゴシエーションへ進みます。

---

## トークンペイロード

### 1. Identity Chain（`Chain`）
途切れない信頼の連鎖を形成する JWT トークンの配列:
- **ルートトークン**: Mojang の公式公開ルート認証局によって暗号学的に署名されています。
- **中間トークン**: Xbox Live サービスによって発行され、プレイヤーの Xbox Live ユーザー ID（**XUID**）とゲーマータグを検証し、セッション用の一時的な ECDSA 公開鍵を生成します。
- **クレーム**: `displayName`、`identity`（UUID）、`XUID`、`titleId` を含む `extraData` を含みます。

### 2. Client Data（`ClientData`）
ID チェーン内の公開鍵に対応する、クライアントの一時的な秘密鍵で署名された別個の JWT:
- **ハードウェアと環境**: `DeviceOS`、`DeviceModel`、`CurrentInputMode`、`DefaultInputMode`、`ClientRandomId`。
- **ゲームバージョン**: `GameVersion` 文字列。
- **プレイヤーの外見**: スキンのテクスチャビットマップ全体、ケープデータ、ジオメトリ名、ペルソナ定義。

---

## `pumpkin-auth` での検証

Pumpkin は **NIST P-384 ECDSA** 暗号技術を使用してトークン署名を検証します:

```rust
// In crates/pumpkin/src/net/bedrock/login/mod.rs
match AuthPayload::verify(&jwt_payload) {
    Ok(profile) => {
        // Successfully verified against Mojang public keys
        info!("Authenticated Bedrock player: {} (XUID: {})", profile.name, profile.xuid);
    }
    Err(LoginError::ChainValidationFailed(err)) => {
        warn!("Bedrock JWT chain validation failed: {err}");
        self.try_kick(DisconnectReason::Kicked, "Authentication failed".into());
    }
    Err(LoginError::SelfSignedNotAllowed) => {
        warn!("Rejected unauthenticated self-signed Bedrock client");
        self.try_kick(DisconnectReason::Kicked, "Server enforces Xbox Live authentication".into());
    }
}
```

### オンラインモードとオフラインモード
- **オンラインモード**（`pumpkin.toml` の `online_mode = true`）: チェーンは Mojang の公開鍵に対して正常に検証される必要があります。自己署名または未署名のトークンは即座に拒否されます。
- **オフラインモード**（`online_mode = false`）: Pumpkin は自己署名のクライアントチェーンを受け入れ、オフライン UUID を生成しつつ、外見スキンとデバイスメタデータを抽出します。
