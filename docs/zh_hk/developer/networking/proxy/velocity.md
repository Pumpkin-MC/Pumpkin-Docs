# Velocity 現代轉發

[Velocity](https://papermc.io/software/velocity) 是 PaperMC 建立的高效能代理。它在 `Login` 狀態期間使用現代插件訊息，透過 **HMAC-SHA256** 訊息認證碼安全地傳輸玩家資料。

Pumpkin 在 [`crates/pumpkin-core/src/net/proxy/velocity.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/proxy/velocity.rs) 中實現了 Velocity 現代轉發。

---

## Velocity 轉發的工作方式

BungeeCord 將未經驗證的資料寫入握手字串。Velocity 則在**登入**階段透過專門的插件通道轉發資料：

1. **握手與登入**：玩家透過 Velocity 進行身份驗證。Velocity 發起與 Pumpkin 的標準 TCP 連線，並傳輸 `SHandShake` 和 `SLoginStart`。
2. **通道查詢**：識別到 Velocity 現代轉發已啟用後，Pumpkin 暫停登入序列，並在 `velocity:player_info` 通道上分發 `CLoginPluginRequest`。
3. **生成負載**：Velocity 打包玩家的遠端位址、UUID、用戶名稱和皮膚紋理，並使用共享金鑰計算此負載的 32 位元組 HMAC-SHA256 簽名。
4. **簽名驗證**：Velocity 傳送 `SLoginPluginResponse`。Pumpkin 根據設定的金鑰驗證 HMAC-SHA256 摘要。如果有效，Pumpkin 會覆蓋連線的網絡位址和 GameProfile，並轉換到 `Config` / `Play`。

---

## 線路負載結構

`SLoginPluginResponse` 中的負載結構如下：

```text
┌─────────────────────────────────────────────────────────────┐
│ 32 位元組 HMAC-SHA256 簽名                                  │
├─────────────────────────────────────────────────────────────┤
│ 轉發協定版本（VarInt：1 - 4）                               │
├─────────────────────────────────────────────────────────────┤
│ 客戶端遠端 IP 位址（String / IPv4 / IPv6）                  │
├─────────────────────────────────────────────────────────────┤
│ 玩家 UUID（128 位 / UUID）                                  │
├─────────────────────────────────────────────────────────────┤
│ 玩家使用者名稱（String）                                    │
├─────────────────────────────────────────────────────────────┤
│ 個人資料屬性數量（VarInt）                                  │
│  ├─ 屬性名稱（String）                                      │
│  ├─ 屬性值（String）                                        │
│  └─ 可選簽名（String）                                      │
└─────────────────────────────────────────────────────────────┘
```

---

## Pumpkin 中的加密驗證

位於 `crates/pumpkin-core/src/net/proxy/velocity.rs`：

`receive_velocity_plugin_response` 取出並清除預期的訊息 ID，檢查資料長度至少為 32 位元組，再將簽名和剩餘負載傳給以下函數。

```rust
use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;

type HmacSha256 = Hmac<Sha256>;

pub fn check_integrity(data: (&[u8], &[u8]), secret: &str) -> bool {
    if secret.is_empty() {
        return false;
    }
    let (signature, data_without_signature) = data;
    let Ok(mut mac) = HmacSha256::new_from_slice(secret.as_bytes()) else {
        return false;
    };
    mac.update(data_without_signature);
    mac.verify_slice(signature).is_ok()
}
```

如果簽名不匹配（例如攻擊者不知道金鑰並試圖直接連線後端），Pumpkin 會立即斷開連線。

---

## 在 `pumpkin.toml` 中設定

1. 開啟 Velocity 代理上的 `velocity.toml` 並設定：
   ```toml
   player-info-forwarding-mode = "modern"
   forwarding-secret-file = "forwarding.secret"
   ```
2. 將 `forwarding.secret` 中生成的金鑰字符串複製到 `pumpkin.toml`：
   ```toml
   [networking.proxy]
   enabled = true

   [networking.proxy.velocity]
   enabled = true
   secret = "YOUR_VELOCITY_FORWARDING_SECRET_HERE"
   ```
