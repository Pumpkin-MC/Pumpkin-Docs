# 基岩版身份验证

Pumpkin 0.3 在 [`login.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/bedrock/login/login.rs) 中调用 `BedrockClient::authenticate_connection_request` 处理基岩版登录。服务器用 OpenID Connect（OIDC）令牌验证玩家身份，客户端数据则由单独的 JWT 携带。

## 握手流程

1. `SLogin` 包含 `protocol_version`、`jwt` 和 `raw_token`。
2. Pumpkin 将 `jwt` 解析为 `AuthPayload`。完整在线登录时，`verify_oidc_token_path` 通过 `pumpkin_auth::jwt` 使用配置的签发者和 JSON Web 密钥集（JWKS）验证令牌。
3. Pumpkin 将 `raw_token` 的负载解析为 `ClientData`，并用身份声明中的 UUID 构建 `GameProfile`。
4. 对主玩家，如果存在 NetherNet 公钥，Pumpkin 会检查登录密钥是否与其一致。成功后发送 `CPlayStatus::LoginSuccess` 并进入资源包协商。

## 令牌负载

`AuthPayload` 包含 `AuthenticationType` 和 `Token` 两个字段。独立的 `ClientData` 记录描述设备、游戏版本和皮肤。玩家身份来自身份令牌中的声明。

## 在 `pumpkin-auth` 中验证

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

在线模式拒绝访客登录，仅在 `networking.bedrock.authentication.enabled` 为 `false` 时允许自签名令牌。离线模式直接提取声明，跳过在线验证。这些声明无法证明账号所有权。
