# Licensing & Updates (`pumpkin-plugin-utils`)

In Pumpkin 0.3, the host verifies the [marketplace](https://market.pumpkinmc.org) signature and exposes the signed metadata through WIT 0.2. The Rust crate `pumpkin-plugin-utils` can cache this metadata for the rest of the plugin.

## Reading Marketplace Metadata in Wasm

In the [Rust project](./creating-project), use the same Git revision for both crates. Disable default features on `pumpkin-plugin-utils`. In this revision the `license`, `updater` and `crashlytics` features pull in a blocking HTTP client whose Tokio dependencies fail to compile for `wasm32-wasip3`.

```toml [Cargo.toml]
[dependencies]
pumpkin-plugin-api = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993" }
pumpkin-plugin-utils = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993", default-features = false }
tracing = "0.1"
```

`Plugin::metadata` describes your plugin to the server. Keep it free of host calls. During `on_load`, `init(&context)` reads `context.get_marketplace_metadata()` and caches the result and data directory. This example permits unsigned local builds and displays the version for signed downloads. For a plugin that requires a signature, propagate `LicenseError::UnsignedPlugin` as a load error.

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

Later callbacks can use `pumpkin_plugin_utils::get_metadata()`, which returns `None` until initialization succeeds. `pumpkin_plugin_utils::metadata()` returns a `Result` instead. Keep license keys and buyer details out of logs.

### `PumpkinMetadata` Fields

| Field | Type | Description |
| :--- | :--- | :--- |
| `plugin_name` | `String` | Canonical plugin name on the marketplace. |
| `version` | `String` | SemVer version string of the plugin binary. |
| `plugin_id` | `i64` | Unique plugin identifier on the marketplace. |
| `dev_id` | `i64` | Developer account ID. |
| `dev_name` | `String` | Developer display name. |
| `is_paid` | `bool` | `true` if this is a premium/commercial plugin. |
| `user_id` | `i64` | Buyer / licensee user ID (`0` for free plugins). |
| `license_key` | `Option<String>` | Unique license key issued to the licensee. |
| `marketplace_url` | `String` | Base marketplace URL (`https://market.pumpkinmc.org`). |
| `issued_at` | `String` | ISO-8601 timestamp when the binary/license was issued. |
| `wasm_signature_hex` | `Option<String>` | Optional signature for authenticated reporting. |

## Checking Licenses and Updates in a Native Tool

Use a separate Rust library outside the Wasm project for these blocking calls. Build it for the native target. The functions below take verified `PumpkinMetadata` from a trusted caller. A native program and a Wasm plugin have separate caches.

```toml [Cargo.toml]
[dependencies]
pumpkin-plugin-utils = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993", default-features = false, features = ["license", "updater"] }
```

### Look for a New Version

Pass the current name, version and marketplace URL to `UpdateChecker`. Inspect `update_available` and `latest_version` on the response.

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

### Check a License Online

Append the functions below to the same file. Pass `None` to use the embedded license key or `Some(key)` to override it. The SDK tries to cache a seven-day lease in `license_lease.json` for a valid license. It can also cache a rejection. The cache and debug logs can contain the license key. Restrict access to the data directory and avoid debug logging for license requests.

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

### Inspect the Cached Lease

In this SDK, `evaluate_license` can return `Valid` without a cached lease or `GracePeriod` after an explicit rejection. `Invalid` indicates a missing key for a paid plugin. The enum also defines `Unsigned`, but this method never returns it. Use the cached status only for diagnostics. For paid access, check the online response and handle `Ok(false)` separately from a request error.

```rust [src/lib.rs]
pub fn inspect_lease(meta: &PumpkinMetadata, data_dir: &Path) -> LicenseStatus {
    LicenseChecker::new(data_dir).evaluate_license(meta, 7)
}
```

If a native tool uses one plugin per process, it can call `init_with_metadata` once with the verified record and data directory. The convenience functions `check_for_updates()`, `check_license_online(None)` and `evaluate_license(7)` then use that process-wide cache.
