# Java 版身份验证

玩家连接 Pumpkin 时，服务器会核实玩家身份，防止他人伪造用户名或冒用账户。

Pumpkin 在 [`pumpkin-auth`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-auth) crate 中处理身份验证，并在 `crates/pumpkin-core/src/net/java/login/` 中的 `Login` 状态期间协调该过程。

---

## 身份验证为何重要

离线模式下，服务器仅根据用户名生成玩家 UUID（`offline_uuid(username)`）。如果不验证身份，任何人都可能用管理员或操作员的用户名加入服务器，获得相应权限。

在在线模式下（`pumpkin.toml` 中的 `online_mode = true`），Pumpkin 会通过 Mojang 的会话服务器进行加密验证，确认连接的客户端拥有其请求的账户。

---

## Yggdrasil 身份验证的工作原理

客户端、Pumpkin 和 Mojang 的 Yggdrasil 服务器之间的身份验证交换遵循以下步骤：

1. **发起**：客户端发送 `SLoginStart`，声明其希望使用的用户名和可选的离线 UUID。
2. **密钥交换**：Pumpkin 以 `CEncryptionRequest` 回复，提供随机的 4 字节验证令牌、服务器 ID 字符串和 Pumpkin 的 1024 位 RSA 公钥。
3. **加入会话**：客户端生成随机的 16 字节共享密钥（`AES-128`），计算 SHA-1 服务器哈希，并使用其经过身份验证的 Microsoft 访问令牌调用 Mojang 的会话服务器（`POST /session/minecraft/join`）。
4. **验证**：客户端发送 `SEncryptionResponse`，其中包含经 RSA 加密的共享密钥和加密后的验证令牌。Pumpkin 使用其 RSA 私钥解密令牌，重新计算 SHA-1 摘要，并查询 Mojang（`GET /session/minecraft/hasJoined`）。
5. **获取档案**：Mojang 验证客户端和服务器哈希是否匹配，然后返回经过身份验证的玩家 UUID、用户名以及带签名的皮肤/披风纹理属性（`GameProfile`）。
6. **激活加密**：Pumpkin 激活全流对称加密（`AES-128/CFB8`），并通过发送 `CLoginSuccess` 完成登录序列。

---

## 游戏档案结构

当 Mojang 的 `hasJoined` 端点验证会话后，会返回一个 `GameProfile`，其中包含玩家经过身份验证的 UUID、用户名和带签名的纹理属性：

```rust
#[derive(Deserialize, Debug)]
pub struct GameProfile {
    pub id: Uuid,
    pub name: String,
    #[serde(deserialize_with = "from_vec")]
    pub properties: ArcSwap<Vec<Property>>,
    #[serde(rename = "profileActions")]
    pub profile_actions: Option<Vec<ProfileAction>>,
}

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
pub struct Property {
    pub name: Box<str>,
    pub value: Box<str>,
    pub signature: Option<Box<str>>,
}
```

以上摘录来自 `crates/pumpkin-core/src/net/mod.rs` 和 `crates/pumpkin-protocol/src/lib.rs`。`from_vec` 将 JSON 数组转换为 `ArcSwap<Vec<Property>>`。调用 `profile.properties.load()` 获取当前快照。

---

## 自定义身份验证端点

对于运行自定义 Yggdrasil 兼容身份验证服务器的私有网络或企业环境，可以在 `pumpkin.toml` 中自定义端点：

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

## 代理身份验证转发

当 Pumpkin 在代理后运行时，客户端连接会终止于代理。Pumpkin 支持三种主要的代理转发标准：

- **Velocity 现代转发**：验证通过 HMAC-SHA256 密钥令牌转发的玩家数据（`[networking.proxy.velocity]`）。
- **BungeeGuard**：针对 BungeeCord 配置的基于令牌的身份验证标头验证。
- **旧版 BungeeCord**：通过握手转发，将 IP、UUID 和属性附加到服务器主机字符串中。
