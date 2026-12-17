# BungeeCord 轉發

Pumpkin 原生支持 BungeeCord 和 Waterfall 代理，也能驗證 **BungeeGuard** 身份令牌。

實現位於 [`crates/pumpkin-core/src/net/proxy/bungeecord.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/proxy/bungeecord.rs)。

---

## BungeeCord 轉發的工作方式

現代協定使用專門的登入通道。BungeeCord 則把客戶端元資料直接寫入首個 `SHandShake` 封包的 `server_address` 欄位。

該字符串使用空字符（`\0`）作為分隔符：

```text
[original_host]\0[player_ip]\0[player_uuid]\0[properties_json]
```

1. **`original_host`**：玩家最初在客戶端中輸入的域名。
2. **`player_ip`** 是客戶端的 IPv4 或 IPv6 地址，不含端口。
3. **`player_uuid`**：玩家的 Mojang UUID（不帶連字符的 32 個十六進制制字符，或帶連字符的 36 個字符）。
4. **`properties_json`**：包含皮膚紋理、披風紋理和 Mojang 數碼簽名的 JSON 數組。

---

## 安全風險：繞過代理

由於 BungeeCord 的握手字符串是未經驗證的明文，攻擊者可以直接連線到暴露的後端端口，注入任意 UUID 和管理員用戶名稱，從而完全控制伺服器。

傳統上，這需要嚴格的 Linux 防火牆規則（`iptables` / `ufw`），將端口存取權限僅限制給代理 IP。

---

## BungeeGuard 防護

為了在不完全依賴網絡防火牆的情況下杜絕繞過代理，Pumpkin 集成了 **BungeeGuard** 令牌驗證：

1. BungeeCord 代理以 `bungeeguard-token` 為鍵，將共享金鑰注入玩家的個人資料屬性中。
2. 當 Pumpkin 在 `bungeecord_login` 中處理握手時：
   - 檢查 `pumpkin.toml` 中是否設定了 `secret`。
   - 檢查轉發的屬性中是否存在 `bungeeguard-token`。
   - 如果令牌匹配，Pumpkin 會從玩家個人資料中**移除該金鑰屬性**（使其他插件無法讀取它），然後完成登入。
   - 如果令牌缺失或不正確，Pumpkin 會以 `BungeeCordError::MissingToken` 或 `BungeeCordError::InvalidToken` 拒絕連線。

設定金鑰時，`bungeecord_login` 要求恰好一個匹配的令牌。它使用 `crate::net::management::auth::is_valid_secret` 檢查令牌，並拒絕重複令牌。

```rust
if !secret.is_empty() {
    let token_props: Vec<&Property> = properties
        .iter()
        .filter(|p| p.name.as_ref() == BUNGEEGUARD_TOKEN_PROPERTY)
        .collect();

    match token_props.as_slice() {
        [token] if is_valid_secret(token.value.as_ref(), secret) => {
            properties.retain(|p| p.name.as_ref() != BUNGEEGUARD_TOKEN_PROPERTY);
        }
        [] => return Err(BungeeCordError::MissingToken),
        _ => return Err(BungeeCordError::InvalidToken),
    }
}
```

---

## 在 `pumpkin.toml` 中設定

啟用帶 BungeeGuard 的 BungeeCord 轉發：

```toml
[networking.proxy]
enabled = true

[networking.proxy.bungeecord]
enabled = true
# 可選：設定 BungeeGuard 共享金鑰以阻止直接連線
secret = "YOUR_BUNGEEGUARD_SECRET_HERE"
```
