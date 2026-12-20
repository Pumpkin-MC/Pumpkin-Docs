# ライセンスとアップデート (`pumpkin-plugin-utils`)

`pumpkin-plugin-utils` は Pumpkin の Rust プラグイン向けの公式ユーティリティクレートです。**ライセンスチェック**、**暗号署名検証**、[Pumpkin Marketplace](https://market.pumpkinmc.org) に対する**アップデートチェック**のための組み込みツールを提供します。

## 機能

- **オフライン Ed25519 署名検証**: 起動時に `< 1ms` でプラグインの整合性と埋め込みのマーケットプレイスメタデータを検証し、サーバーをブロックしません。
- **グローバルメタデータキャッシュ**: プラグインの `on_load` ライフサイクルメソッドで `init(&context)` を一度呼び出すと、検証済みメタデータがグローバルにキャッシュされます。
- **オンラインライセンス検証**: マーケットプレイスの `/api/v1/rest/check-license` エンドポイントにクエリし、7 日間のリースを自動でキャッシュします (`license_lease.json`)。
- **オフライン猶予期間**: 障害に強いオフラインリース評価により、マーケットプレイスのメンテナンス中やネットワーク障害中もプラグインが動作し続けます。
- **引数なしのアップデートチェック**: マーケットプレイスに新しいプラグインリリースがあるかを簡単に確認できます。
- **動的な公開鍵の解決**: 鍵をハードコードせずに、ホストの WIT インポートまたは HTTPS フォールバックを通じてマーケットプレイスの公開鍵を動的に解決します。

---

## 依存関係の追加

プラグインの `Cargo.toml` で、`pumpkin-plugin-api` とあわせて `pumpkin-plugin-utils` を追加します:

:::code-group

```toml [Cargo.toml]
[package]
name = "my-plugin"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
pumpkin-plugin-api = "0.2.1+26.3-26.51"
pumpkin-plugin-utils = "0.1.0-dev+26.2-26.45"
tracing = "0.1"
```

:::

---

## 初期化

ライセンスチェックやアップデートチェックを行う前に、プラグインの `on_load` メソッド内でプラグインの `Context` を使ってユーティリティクレートを初期化します:

```rust
use pumpkin_plugin_api::{Context, Plugin, PluginMetadata};
use tracing::{info, warn};

struct MyPlugin;

impl Plugin for MyPlugin {
    fn new() -> Self {
        Self
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "MyPlugin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Author".into()],
            description: "Plugin with license and update checks".into(),
        }
    }

    fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        // Initialize pumpkin-plugin-utils (verifies signature & caches metadata)
        let metadata = pumpkin_plugin_utils::init(&context)
            .map_err(|e| format!("Initialization failed: {e}"))?;

        info!(
            "Loaded plugin '{}' v{} (Dev: {})",
            metadata.plugin_name, metadata.version, metadata.dev_name
        );

        Ok(())
    }
}
```

::: info `init` 中に何が起きる？
1. サーバーディレクトリ内でプラグインの `.wasm` バイナリを特定します。
2. `pumpkin.metadata` と `wasm_signature` のカスタムセクションを抽出します。
3. WASM バイナリとメタデータ上の Ed25519 署名を暗号学的に検証します。
4. 検証済みの `PumpkinMetadata` を、後続の呼び出しのためにグローバルにキャッシュします。
:::

---

## アップデートの確認

`pumpkin-plugin-utils` は、引数なしの自動チェックとカスタムの手動チェックの両方を提供します。

### 1. 自動アップデートチェック（推奨）

初期化したら、引数なしで `pumpkin_plugin_utils::check_for_updates()` を呼び出します。キャッシュされたプラグイン名、現在のバージョン、マーケットプレイスのエンドポイントを自動的に使用します:

```rust
use tracing::{info, warn};

fn check_updates() {
    match pumpkin_plugin_utils::check_for_updates() {
        Ok(update) => {
            if update.update_available {
                info!(
                    "A new update is available: {}!",
                    update.latest_version.as_deref().unwrap_or("unknown")
                );
            } else {
                info!("Plugin is up to date.");
            }
        }
        Err(err) => {
            warn!("Failed to check for updates: {err}");
        }
    }
}
```

### 2. 手動アップデートチェック (`UpdateChecker`)

プラグイン名、バージョン、またはカスタムのマーケットプレイス URL を手動で指定したい場合は、`UpdateChecker` を使用します:

```rust
use pumpkin_plugin_utils::UpdateChecker;

let checker = UpdateChecker::new();
let response = checker.check_for_updates(
    "my-plugin",
    "1.0.0",
    "https://market.pumpkinmc.org",
)?;

if response.update_available {
    println!("Update found: {:?}", response.latest_version);
}
```

### アップデート応答の構造

アップデートチェックは `CheckUpdateResponse` を返します:

```rust
pub struct CheckUpdateResponse {
    /// Whether a newer stable release exists on the marketplace.
    pub update_available: bool,
    /// The latest stable version string, if available.
    pub latest_version: Option<String>,
}
```

---

## ライセンスの確認と検証

`pumpkin-plugin-utils` は、マーケットプレイス API に対するオンライン検証と、設定可能な猶予期間を備えたオフラインリース管理をサポートします。

### 1. オンラインライセンスチェック

マーケットプレイスに対してライセンスを検証するには (`GET /api/v1/rest/check-license`):

```rust
// Pass `None` to use the embedded license key from metadata
let response = pumpkin_plugin_utils::check_license_online(None)
    .map_err(|e| format!("License verification failed: {e}"))?;

if response.valid {
    info!("License is valid (status: {})", response.status);
} else {
    warn!("License is invalid: {}", response.status);
    return Err(format!("Invalid license status: {}", response.status).into());
}
```

#### カスタムライセンスキーの上書きを指定する
プラグインでサーバー管理者が `config.toml` ファイルにライセンスキーを設定できるようにする場合は、`Some(&key)` を渡します:

```rust
let config_key = "LIC-CUSTOM-KEY-12345";
let response = pumpkin_plugin_utils::check_license_online(Some(config_key))?;
```

::: tip 7 日間のリースキャッシュ
オンラインチェックが成功すると、検証済みのリースファイル (`license_lease.json`) がプラグインのデータフォルダーに 7 日の有効期限付きで自動保存されます。
:::

### 2. 猶予期間付きでライセンスを評価する

サーバーがオフラインの場合やマーケットプレイスに到達できない場合でも有料プラグインを動作させ続けるには、`evaluate_license` を使用します:

```rust
use pumpkin_plugin_utils::LicenseStatus;
use tracing::{info, warn};

// Specify grace period duration in days (e.g., 7 days)
let grace_period_days = 7;

match pumpkin_plugin_utils::evaluate_license(grace_period_days) {
    LicenseStatus::Valid(meta) => {
        info!("License valid for buyer (User ID: {})", meta.user_id);
    }
    LicenseStatus::GracePeriod { metadata, days_remaining, reason } => {
        warn!(
            "Running in offline grace period ({} days remaining). Reason: {}",
            days_remaining, reason
        );
    }
    LicenseStatus::Invalid(reason) => {
        return Err(format!("Plugin license invalid or tampered: {reason}").into());
    }
    LicenseStatus::Unsigned => {
        info!("Plugin is running in unsigned / development mode.");
    }
}
```

### `LicenseStatus` 列挙型

| バリアント | 説明 |
| :--- | :--- |
| `LicenseStatus::Valid(PumpkinMetadata)` | ライセンスが有効もしくは検証済み、またはプラグインが無料 / オープンソースです。 |
| `LicenseStatus::GracePeriod { metadata, days_remaining, reason }` | 以前に検証済みのリースが許容される猶予期間内にある状態で、オフラインで動作しています。 |
| `LicenseStatus::Invalid(String)` | 署名が無効、期限切れ、取り消し済み、またはメタデータが改ざんされています。 |
| `LicenseStatus::Unsigned` | バイナリにマーケットプレイスのメタデータ/署名が含まれていません（ローカル開発中に便利です）。 |

---

## プラグインメタデータへのアクセス

`get_metadata` または `metadata()` を使うと、コードベースのどこからでも検証済みのプラグインメタデータにアクセスできます:

```rust
if let Some(meta) = pumpkin_plugin_utils::get_metadata() {
    println!("Plugin Name: {}", meta.plugin_name);
    println!("Plugin Version: {}", meta.version);
    println!("Is Paid: {}", meta.is_paid);
    println!("License Key: {:?}", meta.license_key);
    println!("Buyer User ID: {}", meta.user_id);
    println!("Developer: {} (ID: {})", meta.dev_name, meta.dev_id);
    println!("Marketplace URL: {}", meta.marketplace_url);
    println!("Issued At: {}", meta.issued_at);
}
```

### `PumpkinMetadata` のフィールド

| フィールド | 型 | 説明 |
| :--- | :--- | :--- |
| `plugin_name` | `String` | マーケットプレイスでの正規のプラグイン名。 |
| `version` | `String` | プラグインバイナリの SemVer バージョン文字列。 |
| `plugin_id` | `i64` | マーケットプレイスでの一意のプラグイン識別子。 |
| `dev_id` | `i64` | 開発者アカウント ID。 |
| `dev_name` | `String` | 開発者の表示名。 |
| `is_paid` | `bool` | プレミアム/商用プラグインの場合は `true`。 |
| `user_id` | `i64` | 購入者 / ライセンス保持者のユーザー ID（無料プラグインは `0`）。 |
| `license_key` | `Option<String>` | ライセンス保持者に発行された固有のライセンスキー。 |
| `marketplace_url` | `String` | マーケットプレイスのベース URL (`https://market.pumpkinmc.org`)。 |
| `issued_at` | `String` | バイナリ/ライセンスが発行された日時の ISO-8601 タイムスタンプ。 |

---

## 完全な例

初期化、オンラインライセンスチェック、オフライン猶予期間、アップデートチェックを組み合わせた完全なプラグイン実装を次に示します:

:::code-group

```rust:line-numbers [src/lib.rs]
use pumpkin_plugin_api::{Context, Plugin, PluginMetadata};
use pumpkin_plugin_utils::LicenseStatus;
use tracing::{error, info, warn};

struct CommercialPlugin;

impl Plugin for CommercialPlugin {
    fn new() -> Self {
        Self
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "CommercialPlugin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Developer".into()],
            description: "A commercial Pumpkin plugin".into(),
        }
    }

    fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        // 1. Initialize plugin-utils (verifies Ed25519 signature & caches metadata)
        let meta = pumpkin_plugin_utils::init(&context).map_err(|err| {
            error!("Signature verification failed: {err}");
            format!("Security verification error: {err}")
        })?;

        info!("Loaded {} v{}", meta.plugin_name, meta.version);

        // 2. Validate license (offline evaluation + online check)
        match pumpkin_plugin_utils::evaluate_license(7) {
            LicenseStatus::Valid(_) => {
                info!("Local license status: Valid");
            }
            LicenseStatus::GracePeriod { days_remaining, .. } => {
                warn!("Local license in grace period: {days_remaining} days remaining");
            }
            LicenseStatus::Unsigned => {
                info!("Running in development mode (unsigned binary)");
            }
            LicenseStatus::Invalid(reason) => {
                error!("Invalid license: {reason}");
                return Err(format!("License verification failed: {reason}").into());
            }
        }

        // 3. Online license check if paid
        if meta.is_paid {
            if let Ok(check) = pumpkin_plugin_utils::check_license_online(None) {
                if !check.valid {
                    return Err(format!("Online license rejected: {}", check.status).into());
                }
                info!("Online license check confirmed: {}", check.status);
            } else {
                warn!("Online license verification unreachable, falling back to local lease");
            }
        }

        // 4. Check for updates
        if let Ok(update) = pumpkin_plugin_utils::check_for_updates() {
            if update.update_available {
                info!(
                    "A new version is available on the marketplace: {}",
                    update.latest_version.as_deref().unwrap_or("unknown")
                );
            }
        }

        Ok(())
    }

    fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("CommercialPlugin unloaded.");
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(CommercialPlugin);
```

:::
