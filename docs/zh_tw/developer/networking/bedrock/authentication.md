# 基岩版身分驗證

Pumpkin 0.3 在 [`login.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/bedrock/login/login.rs) 中呼叫 `BedrockClient::authenticate_connection_request` 處理基岩版登入。伺服器用 OpenID Connect（OIDC）權杖驗證玩家身分，用戶端資料則由單獨的 JWT 攜帶。

## 握手流程

1. `SLogin` 包含 `protocol_version`、`jwt` 和 `raw_token`。
2. Pumpkin 將 `jwt` 解析為 `AuthPayload`。完整線上登入時，`verify_oidc_token_path` 透過 `pumpkin_auth::jwt` 使用設定的簽發者和 JSON Web 金鑰集（JWKS）驗證權杖。
3. Pumpkin 將 `raw_token` 的負載解析為 `ClientData`，並用身分宣告中的 UUID 建構 `GameProfile`。
4. 對主玩家，如果存在 NetherNet 公鑰，Pumpkin 會檢查登入金鑰是否與其一致。成功後傳送 `CPlayStatus::LoginSuccess` 並進入資源包協商。

## 權杖負載

`AuthPayload` 包含 `AuthenticationType` 和 `Token` 兩個欄位。獨立的 `ClientData` 記錄描述裝置、遊戲版本和皮膚。玩家身分來自身分權杖中的宣告。

## 在 `pumpkin-auth` 中驗證

```rust
let auth_payload: AuthPayload = serde_json::from_slice(jwt)?;
let player_data = if server.advanced_config.networking.bedrock.online_mode {
    match auth_payload.authentication_type {
        AuthenticationType::Full => {
            verify_oidc_token_path(server, &auth_payload.token, false).await?
        }
        AuthenticationType::SelfSigned => {
            if server
                .advanced_config
                .networking
                .bedrock
                .authentication
                .enabled
            {
                return Err(LoginError::SelfSignedNotAllowed);
            }

            verify_oidc_token_path(server, &auth_payload.token, true).await?
        }
        AuthenticationType::Guest => {
            return Err(LoginError::GuestUnimplemented);
        }
    }
} else {
    pumpkin_auth::jwt::extract_oidc_token_player_claims(&auth_payload.token)?
};
```

線上模式拒絕訪客登入，僅在 `networking.bedrock.authentication.enabled` 為 `false` 時允許自簽名權杖。離線模式直接提取宣告，跳過線上驗證。這些宣告無法證明賬號所有權。
