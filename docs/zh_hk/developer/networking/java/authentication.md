# Java 版身份驗證

玩家連線 Pumpkin 時，伺服器會核實玩家身份，防止他人偽造用戶名稱或冒用帳戶。

Pumpkin 在 [`pumpkin-auth`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-auth) crate 中處理身份驗證，並在 `crates/pumpkin-core/src/net/java/login/` 中的 `Login` 狀態期間協調該過程。

---

## 身份驗證為何重要

離線模式下，伺服器僅根據用戶名稱生成玩家 UUID（`offline_uuid(username)`）。如果不驗證身份，任何人都可能用管理員或操作員的用戶名稱加入伺服器，獲得相應權限。

線上上模式下（`pumpkin.toml` 中的 `online_mode = true`），Pumpkin 會透過 Mojang 的會話伺服器進行加密驗證，確認連線的客戶端擁有其請求的帳號。

---

## Yggdrasil 身份驗證的工作原理

客戶端、Pumpkin 和 Mojang 的 Yggdrasil 伺服器之間的身份驗證交換遵循以下步驟：

1. **發起**：客戶端傳送 `SLoginStart`，宣告其希望使用的用戶名稱和可選的離線 UUID。
2. **金鑰交換**：Pumpkin 以 `CEncryptionRequest` 回覆，提供隨機的 4 位元組驗證令牌、伺服器 ID 字符串和 Pumpkin 的 1024 位 RSA 公鑰。
3. **加入會話**：客戶端生成隨機的 16 位元組共享金鑰（`AES-128`），計算 SHA-1 伺服器哈希，並使用其經過身份驗證的 Microsoft 存取令牌調用 Mojang 的會話伺服器（`POST /session/minecraft/join`）。
4. **驗證**：客戶端傳送 `SEncryptionResponse`，其中包含經 RSA 加密的共享金鑰和加密後的驗證令牌。Pumpkin 使用其 RSA 私鑰解密令牌，重新計算 SHA-1 摘要，並查詢 Mojang（`GET /session/minecraft/hasJoined`）。
5. **取得個人資料**：Mojang 驗證客戶端和伺服器哈希是否匹配，然後返回經過身份驗證的玩家 UUID、用戶名稱以及帶簽名的皮膚/披風紋理屬性（`GameProfile`）。
6. **啟用加密**：Pumpkin 啟用全流對稱加密（`AES-128/CFB8`），並透過傳送 `CLoginSuccess` 完成登入序列。

---

## 玩家個人資料結構

當 Mojang 的 `hasJoined` 端點驗證會話後，會返回一個 `GameProfile`，其中包含玩家經過身份驗證的 UUID、用戶名稱和帶簽名的紋理屬性：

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

以上摘錄來自 `crates/pumpkin-core/src/net/mod.rs` 和 `crates/pumpkin-protocol/src/lib.rs`。`from_vec` 將 JSON 陣列轉換為 `ArcSwap<Vec<Property>>`。調用 `profile.properties.load()` 獲取當前快照。

---

## 自訂身份驗證端點

對於執行自訂 Yggdrasil 相容身份驗證伺服器的私有網絡或企業環境，可以在 `pumpkin.toml` 中自訂端點：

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

## 代理身份驗證轉發

當 Pumpkin 在代理後執行時，客戶端連線會終止於代理。Pumpkin 支援三種主要的代理轉發標準：

- **Velocity 現代轉發**：驗證透過 HMAC-SHA256 金鑰令牌轉發的玩家資料（`[networking.proxy.velocity]`）。
- **BungeeGuard**：針對 BungeeCord 設定的基於令牌的身份驗證標頭驗證。
- **舊版 BungeeCord**：透過握手轉發，將 IP、UUID 和屬性附加到伺服器主機字符串中。
