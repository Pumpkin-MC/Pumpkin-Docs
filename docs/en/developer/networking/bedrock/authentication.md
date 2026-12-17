# Bedrock Edition Authentication

In Pumpkin 0.3, `BedrockClient::authenticate_connection_request` handles Bedrock login in [`login.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/bedrock/login/login.rs). It separates the OpenID Connect (OIDC) identity token from the client data JWT.

## The Handshake Flow

1. `SLogin` carries `protocol_version`, `jwt` and `raw_token`.
2. Pumpkin decodes `jwt` as `AuthPayload`. For a full online login, `verify_oidc_token_path` verifies the token with the configured issuer and JSON Web Key Set (JWKS) through `pumpkin_auth::jwt`.
3. Pumpkin decodes the payload of `raw_token` as `ClientData` and builds the `GameProfile` using the UUID in the identity claims.
4. For the primary player, Pumpkin compares the login key to the NetherNet public key when present. A successful login proceeds to `CPlayStatus::LoginSuccess` and resource pack negotiation.

## Token Payloads

`AuthPayload` has two fields, `AuthenticationType` and `Token`. The separate `ClientData` record describes the device, game version and skin. Use the identity token’s claims for player identity.

## Verification in `pumpkin-auth`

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

Online mode rejects guest logins and only accepts self-signed tokens when `networking.bedrock.authentication.enabled` is false. Offline mode extracts claims without the online verification step. Do not treat those claims as verified account ownership.
