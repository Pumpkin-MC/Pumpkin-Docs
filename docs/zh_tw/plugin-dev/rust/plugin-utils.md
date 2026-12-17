# 許可與更新（`pumpkin-plugin-utils`）

Pumpkin 0.3 由宿主驗證[插件市場](https://market.pumpkinmc.org)的簽名，並透過 WIT 0.2 提供經過驗證的元資料。Rust 插件可以用 `pumpkin-plugin-utils` 快取這些元資料，供後續使用。

## 在 Wasm 中讀取市場元資料

在 [Rust 專案](./creating-project) 中將兩個 crate 固定到同一 Git 提交，並關閉 `pumpkin-plugin-utils` 的預設功能。這個版本中的 `license`、`updater` 和 `crashlytics` 功能會引入阻塞式 HTTP 用戶端，其 Tokio 依賴無法為 `wasm32-wasip3` 目標編譯。

```toml [Cargo.toml]
[dependencies]
pumpkin-plugin-api = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993" }
pumpkin-plugin-utils = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993", default-features = false }
tracing = "0.1"
```

`Plugin::metadata` 向伺服器描述插件，不能在其中呼叫宿主介面。`on_load` 中的 `init(&context)` 呼叫 `context.get_marketplace_metadata()`，快取結果和資料目錄。此範例可載入未簽名的本機版本。對於已簽名的插件，它會顯示版本號。如果插件要求簽名，請將 `LicenseError::UnsignedPlugin` 作為載入錯誤返回。

```rust [src/lib.rs]
use pumpkin_plugin_api::{Context, Plugin, PluginMetadata};
use pumpkin_plugin_utils::LicenseError;
use tracing::info;

struct MarketPlugin;

impl Plugin for MarketPlugin {
    fn new() -> Self {
        Self
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "market-plugin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Developer".into()],
            description: "Read marketplace metadata".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        match pumpkin_plugin_utils::init(&context) {
            Ok(meta) => info!("Loaded {} v{} by {}", meta.plugin_name, meta.version, meta.dev_name),
            Err(LicenseError::UnsignedPlugin) => info!("No signed marketplace metadata"),
            Err(err) => return Err(err.to_string()),
        }
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(MarketPlugin);
```

其他回呼可以用 `pumpkin_plugin_utils::get_metadata()` 存取快取。初始化成功前，該函式返回 `None`。需要處理錯誤時，可使用返回 `Result` 的 `pumpkin_plugin_utils::metadata()`。請勿將授權金鑰或買家資訊寫入日誌。

### `PumpkinMetadata` 欄位

| 欄位 | 型別 | 描述 |
| :--- | :--- | :--- |
| `plugin_name` | `String` | 插件在市集上的規範名稱。 |
| `version` | `String` | 插件二進位檔案的 SemVer 版本字串。 |
| `plugin_id` | `i64` | 插件在市集上的唯一識別符號。 |
| `dev_id` | `i64` | 開發者帳號 ID。 |
| `dev_name` | `String` | 開發者顯示名稱。 |
| `is_paid` | `bool` | 如果這是付費/商業插件，則為 `true`。 |
| `user_id` | `i64` | 買家/被許可人的使用者 ID（免費插件為 `0`）。 |
| `license_key` | `Option<String>` | 簽發給被許可人的唯一授權金鑰。 |
| `marketplace_url` | `String` | 市集基礎 URL（`https://market.pumpkinmc.org`）。 |
| `issued_at` | `String` | 二進位檔案/許可簽發時的 ISO-8601 時間戳。 |
| `wasm_signature_hex` | `Option<String>` | 用於驗證報告來源的可選簽名。 |

## 在原生工具中檢查授權和更新

在 Wasm 專案外建立獨立的 Rust 函式庫，使用本機目標編譯以下阻塞呼叫。下方函式接收可信呼叫方提供的已驗證 `PumpkinMetadata`。原生程式與 Wasm 插件各自維護獨立快取。

```toml [Cargo.toml]
[dependencies]
pumpkin-plugin-utils = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993", default-features = false, features = ["license", "updater"] }
```

### 檢查新版本

將當前名稱、版本和市場 URL 傳給 `UpdateChecker`，檢查返回結果中的 `update_available` 和 `latest_version`。

```rust [src/lib.rs]
use pumpkin_plugin_utils::{
    CheckUpdateResponse, LicenseChecker, LicenseStatus, PumpkinMetadata, UpdateChecker, UpdateError,
};
use std::path::Path;

pub fn check_update(meta: &PumpkinMetadata) -> Result<CheckUpdateResponse, UpdateError> {
    UpdateChecker::new().check_for_updates(
        &meta.plugin_name,
        &meta.version,
        &meta.marketplace_url,
    )
}
```

### 線上檢查授權

將下方函式追加到同一個檔案。傳入 `None` 使用內嵌的授權金鑰，傳入 `Some(key)` 指定其他金鑰。授權有效時，SDK 會嘗試在 `license_lease.json` 中快取七天的租約，也可能快取拒絕結果。快取與偵錯記錄可能包含授權金鑰，請限制資料目錄的存取權限，並避免為授權請求啟用偵錯記錄。

```rust [src/lib.rs]
pub fn check_license(
    meta: &PumpkinMetadata,
    data_dir: &Path,
    key: Option<&str>,
) -> Result<bool, String> {
    if !meta.is_paid {
        return Ok(true);
    }
    let checker = LicenseChecker::new(data_dir);
    let reply = checker.check_license_online(meta, key)
        .map_err(|_| "Could not check the license online".to_string())?;
    Ok(reply.valid)
}
```

### 檢視快取租約

此版本的 `evaluate_license` 在沒有快取租約時可能回傳 `Valid`，即使線上檢查明確拒絕也可能回傳 `GracePeriod`。付費插件缺少金鑰時會回傳 `Invalid`。列舉另有 `Unsigned`，但此方法不會回傳該值。快取狀態僅供診斷。判斷付費存取權限時請檢查線上結果，並區分 `Ok(false)` 與請求失敗。

```rust [src/lib.rs]
pub fn inspect_lease(meta: &PumpkinMetadata, data_dir: &Path) -> LicenseStatus {
    LicenseChecker::new(data_dir).evaluate_license(meta, 7)
}
```

如果原生工具的每個處理程序只處理一個插件，可將已驗證的記錄和資料目錄傳給 `init_with_metadata`，初始化一次。隨後 `check_for_updates()`、`check_license_online(None)` 和 `evaluate_license(7)` 都會使用該處理程序的全域快取。
