# 许可与更新（`pumpkin-plugin-utils`）

Pumpkin 0.3 由宿主验证[插件市场](https://market.pumpkinmc.org)的签名，并通过 WIT 0.2 提供经过验证的元数据。Rust 插件可以用 `pumpkin-plugin-utils` 缓存这些元数据，供后续使用。

## 在 Wasm 中读取市场元数据

在 [Rust 项目](./creating-project) 中将两个 crate 固定到同一 Git 提交，并关闭 `pumpkin-plugin-utils` 的默认功能。这个版本中的 `license`、`updater` 和 `crashlytics` 功能会引入阻塞式 HTTP 客户端，其 Tokio 依赖无法为 `wasm32-wasip3` 目标编译。

```toml [Cargo.toml]
[dependencies]
pumpkin-plugin-api = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993" }
pumpkin-plugin-utils = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993", default-features = false }
tracing = "0.1"
```

`Plugin::metadata` 向服务器描述插件，不能在其中调用宿主接口。`on_load` 中的 `init(&context)` 调用 `context.get_marketplace_metadata()`，缓存结果和数据目录。本示例可加载未签名的本地版本。对于已签名的插件，它会显示版本号。如果插件要求签名，请将 `LicenseError::UnsignedPlugin` 作为加载错误返回。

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

其他回调可以用 `pumpkin_plugin_utils::get_metadata()` 访问缓存。初始化成功前，该函数返回 `None`。需要处理错误时，可使用返回 `Result` 的 `pumpkin_plugin_utils::metadata()`。请勿将许可密钥或买家信息写入日志。

### `PumpkinMetadata` 字段

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `plugin_name` | `String` | 插件在市场上的规范名称。 |
| `version` | `String` | 插件二进制文件的 SemVer 版本字符串。 |
| `plugin_id` | `i64` | 插件在市场上的唯一标识符。 |
| `dev_id` | `i64` | 开发者账户 ID。 |
| `dev_name` | `String` | 开发者显示名称。 |
| `is_paid` | `bool` | 如果这是付费/商业插件，则为 `true`。 |
| `user_id` | `i64` | 买家/被许可人的用户 ID（免费插件为 `0`）。 |
| `license_key` | `Option<String>` | 签发给被许可人的唯一许可密钥。 |
| `marketplace_url` | `String` | 市场基础 URL（`https://market.pumpkinmc.org`）。 |
| `issued_at` | `String` | 二进制文件/许可签发时的 ISO-8601 时间戳。 |
| `wasm_signature_hex` | `Option<String>` | 用于验证报告来源的可选签名。 |

## 在原生工具中检查许可和更新

在 Wasm 项目外创建独立的 Rust 库，使用本机目标编译以下阻塞调用。下方函数接收可信调用方提供的已验证 `PumpkinMetadata`。原生程序与 Wasm 插件各自维护独立缓存。

```toml [Cargo.toml]
[dependencies]
pumpkin-plugin-utils = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993", default-features = false, features = ["license", "updater"] }
```

### 检查新版本

将当前名称、版本和市场 URL 传给 `UpdateChecker`，检查返回结果中的 `update_available` 和 `latest_version`。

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

### 在线检查许可

将下方函数追加到同一个文件。传入 `None` 使用内嵌的许可密钥，传入 `Some(key)` 指定其他密钥。许可有效时，SDK 会尝试在 `license_lease.json` 中缓存七天的租约。拒绝结果也可能被缓存。缓存和调试日志可能包含许可密钥，请限制数据目录的访问权限，并避免为许可请求启用调试日志。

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

### 查看缓存租约

这个版本的 `evaluate_license` 在没有缓存租约时可能返回 `Valid`，即使在线检查明确拒绝也可能返回 `GracePeriod`。付费插件缺少密钥时会返回 `Invalid`。枚举还定义了 `Unsigned`，但该方法不会返回它。缓存状态仅供诊断。判断付费访问权限时请检查在线结果，并区分 `Ok(false)` 和请求失败。

```rust [src/lib.rs]
pub fn inspect_lease(meta: &PumpkinMetadata, data_dir: &Path) -> LicenseStatus {
    LicenseChecker::new(data_dir).evaluate_license(meta, 7)
}
```

如果原生工具的每个进程只处理一个插件，可将已验证的记录和数据目录传给 `init_with_metadata`，初始化一次。随后 `check_for_updates()`、`check_license_online(None)` 和 `evaluate_license(7)` 都会使用该进程的全局缓存。
