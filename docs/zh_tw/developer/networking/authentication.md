# 身分驗證

## 為什麼需要身分驗證？

使用離線帳戶時，伺服器直接根據玩家提供的使用者名稱生成帳戶，無需聯絡授權或身分驗證伺服器。玩家可以任意填寫使用者名稱。如果沒有額外的插件提供保護，任何人都能冒充其他玩家，甚至冒充管理員。

## 離線伺服器

預設情況下，設定中會啟用 `online_mode`（`[networking.java]` / `[networking.bedrock]`）。這會啟用身分驗證並停用離線帳號。如果希望允許離線帳號，可以在 `pumpkin.toml` 中停用 `online_mode`。

## Yggdrasil 身分驗證的工作原理

1. 用戶端從啟動器獲取身分驗證權杖和 UUID。
2. 用戶端在載入過程中，使用身分驗證權杖從授權/身分驗證伺服器獲取資料，例如各種簽名金鑰和被封禁伺服器的列表。
3. 用戶端加入伺服器時，會向授權/身分驗證伺服器傳送加入請求。如果帳號已被封禁，Mojang 伺服器可以拒絕此請求。
4. 用戶端透過封包向伺服器傳送其身分標識。
5. 伺服器根據此身分標識，向授權/身分驗證伺服器傳送 `hasJoined` 請求。請求成功後，伺服器會獲取玩家資訊，例如皮膚。

## 自訂身分驗證伺服器

Pumpkin 支援自訂身分驗證伺服器和回退伺服器，可在 `pumpkin.toml` 的 `[networking.java.authentication]` 下設定。

### Pumpkin 身分驗證的工作原理

1. **GET 請求**：Pumpkin 向指定的身分驗證 URL 傳送 GET 請求。
2. **狀態碼 200**：如果身分驗證成功，伺服器會返回狀態碼 200。
3. **解析 JSON 玩家個人資料**：Pumpkin 解析回應中返回的 JSON 玩家個人資料。

### 玩家個人資料

以下型別分別定義在 `pumpkin_core::net`、`pumpkin_protocol` 和 `pumpkin_util` 中。反序列化函式 `from_vec` 將屬性列表包裝為 `ArcSwap`。使用 `profile.properties.load()` 讀取當前快照。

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

#### 屬性

```rust
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
pub struct Property {
    pub name: Box<str>,
    pub value: Box<str>,
    pub signature: Option<Box<str>>,
}
```

#### 個人資料操作

```rust
#[derive(Deserialize, Serialize, Clone, Debug, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ProfileAction {
    ForcedNameChange,
    UsingBannedSkin,
}
```
