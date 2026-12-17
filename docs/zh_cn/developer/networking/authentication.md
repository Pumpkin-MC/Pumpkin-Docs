# 身份验证

## 为什么需要身份验证？

使用离线账户时，服务器直接根据玩家提供的用户名生成账户，无需联系授权或身份验证服务器。玩家可以任意填写用户名。如果没有额外的插件提供保护，任何人都能冒充其他玩家，甚至冒充管理员。

## 离线服务器

默认情况下，配置中会启用 `online_mode`（`[networking.java]` / `[networking.bedrock]`）。这会启用身份验证并禁用离线账户。如果希望允许离线账户，可以在 `pumpkin.toml` 中禁用 `online_mode`。

## Yggdrasil 身份验证的工作原理

1. 客户端从启动器获取身份验证令牌和 UUID。
2. 客户端在加载过程中，使用身份验证令牌从授权/身份验证服务器获取数据，例如各种签名密钥和被封禁服务器的列表。
3. 客户端加入服务器时，会向授权/身份验证服务器发送加入请求。如果账户已被封禁，Mojang 服务器可以拒绝此请求。
4. 客户端通过数据包向服务器发送其身份标识。
5. 服务器根据此身份标识，向授权/身份验证服务器发送 `hasJoined` 请求。请求成功后，服务器会获取玩家信息，例如皮肤。

## 自定义身份验证服务器

Pumpkin 支持自定义身份验证服务器和回退服务器，可在 `pumpkin.toml` 的 `[networking.java.authentication]` 下配置。

### Pumpkin 身份验证的工作原理

1. **GET 请求**：Pumpkin 向指定的身份验证 URL 发送 GET 请求。
2. **状态码 200**：如果身份验证成功，服务器会返回状态码 200。
3. **解析 JSON 游戏档案**：Pumpkin 解析响应中返回的 JSON 游戏档案。

### 游戏档案

以下类型分别定义在 `pumpkin_core::net`、`pumpkin_protocol` 和 `pumpkin_util` 中。反序列化函数 `from_vec` 将属性列表包装为 `ArcSwap`。使用 `profile.properties.load()` 读取当前快照。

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
```

#### 属性

```rust
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
pub struct Property {
    pub name: Box<str>,
    pub value: Box<str>,
    pub signature: Option<Box<str>>,
}
```

#### 档案操作

```rust
#[derive(Deserialize, Serialize, Clone, Debug, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ProfileAction {
    ForcedNameChange,
    UsingBannedSkin,
}
```
