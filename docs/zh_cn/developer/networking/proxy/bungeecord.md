# BungeeCord 转发

Pumpkin 原生支持 BungeeCord 和 Waterfall 代理，也能验证 **BungeeGuard** 身份令牌。

实现位于 [`crates/pumpkin-core/src/net/proxy/bungeecord.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/proxy/bungeecord.rs)。

---

## BungeeCord 转发的工作方式

现代协议使用专门的登录通道。BungeeCord 则把客户端元数据直接写入首个 `SHandShake` 数据包的 `server_address` 字段。

该字符串使用空字符（`\0`）作为分隔符：

```text
[original_host]\0[player_ip]\0[player_uuid]\0[properties_json]
```

1. **`original_host`**：玩家最初在客户端中输入的域名。
2. **`player_ip`** 是客户端的 IPv4 或 IPv6 地址，不含端口。
3. **`player_uuid`**：玩家的 Mojang UUID（不带连字符的 32 个十六进制字符，或带连字符的 36 个字符）。
4. **`properties_json`**：包含皮肤纹理、披风纹理和 Mojang 数字签名的 JSON 数组。

---

## 安全风险：绕过代理

由于 BungeeCord 的握手字符串是未经验证的明文，攻击者可以直接连接到暴露的后端端口，注入任意 UUID 和管理员用户名，从而完全控制服务器。

传统上，这需要严格的 Linux 防火墙规则（`iptables` / `ufw`），将端口访问权限仅限制给代理 IP。

---

## BungeeGuard 防护

为了在不完全依赖网络防火墙的情况下杜绝绕过代理，Pumpkin 集成了 **BungeeGuard** 令牌验证：

1. BungeeCord 代理以 `bungeeguard-token` 为键，将共享密钥注入玩家的档案属性中。
2. 当 Pumpkin 在 `bungeecord_login` 中处理握手时：
   - 检查 `pumpkin.toml` 中是否配置了 `secret`。
   - 检查转发的属性中是否存在 `bungeeguard-token`。
   - 如果令牌匹配，Pumpkin 会从玩家档案中**移除该密钥属性**（使其他插件无法读取它），然后完成登录。
   - 如果令牌缺失或不正确，Pumpkin 会以 `BungeeCordError::MissingToken` 或 `BungeeCordError::InvalidToken` 拒绝连接。

配置密钥时，`bungeecord_login` 要求恰好一个匹配的令牌。它使用 `crate::net::management::auth::is_valid_secret` 检查令牌，并拒绝重复令牌。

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

## 在 `pumpkin.toml` 中配置

启用带 BungeeGuard 的 BungeeCord 转发：

```toml
[networking.proxy]
enabled = true

[networking.proxy.bungeecord]
enabled = true
# 可选：配置 BungeeGuard 共享密钥以阻止直接连接
secret = "YOUR_BUNGEEGUARD_SECRET_HERE"
```
