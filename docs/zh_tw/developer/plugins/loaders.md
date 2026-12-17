# 新增插件載入器

Pumpkin 透過統一的 [`PluginLoader`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/plugin/loader/mod.rs) trait 載入插件。無論插件使用 WebAssembly、原生共享庫還是其他執行環境，都可以實作這個介面來接入伺服器。

本指南介紹 `PluginLoader` 的工作原理，並以 Lua、JavaScript/Boa 和 GraalVM 等執行環境為例，說明如何為指令碼執行時或虛擬機器編寫自訂載入器。

---

## `PluginLoader` Trait

所有插件載入器都會實現位於 `crates/pumpkin-core/src/plugin/loader/mod.rs` 的 `PluginLoader` trait：

```rust
use std::{any::Any, path::Path, pin::Pin, sync::Arc};
use crate::plugin::{PluginMetadata, api::Plugin};

pub type PluginLoadFuture<'a> = Pin<
    Box<
        dyn Future<
                Output = Result<
                    (Arc<dyn Plugin>, PluginMetadata, Box<dyn Any + Send + Sync>),
                    LoaderError,
                >,
            > + Send
            + 'a,
    >,
>;

pub type PluginUnloadFuture<'a> =
    Pin<Box<dyn Future<Output = Result<(), LoaderError>> + Send + 'a>>;

pub trait PluginLoader: Send + Sync {
    /// 判斷此載入器是否處理目標檔案。
    fn can_load(&self, path: &Path) -> bool;

    /// 非同步載入、解析並初始化插件實例。
    fn load<'a>(&'a self, path: &'a Path) -> PluginLoadFuture<'a>;

    /// 卸載插件並回收相關資源。
    fn unload(&self, data: Box<dyn Any + Send + Sync>) -> PluginUnloadFuture<'_>;

    /// 表示執行階段是否支援無記憶體洩漏的安全卸載。
    fn can_unload(&self) -> bool;

    fn is_signed(&self, _path: &Path) -> bool { true }
    fn on_tick(&self, _server: &Arc<crate::server::Server>) {}
    fn binding_language(&self, _data: &(dyn Any + Send + Sync)) -> Option<String> {
        None
    }
}
```

---

## Pumpkin 中的現有載入器

獨立伺服器為 `pumpkin:plugin@0.2.0` 註冊了 [`pumpkin-wasm-host`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-wasm-host/src/lib.rs) 中的兩個載入器。

1. `WasmPluginLoader` 透過 Wasmtime 執行 `.wasm` 元件，支援卸載、[簽名驗證](./wasm-signing)和任務排程。
2. `NativeWitPluginLoader` 識別原生動態庫（`.so`、`.dll`、`.dylib`）中的 WIT 匯出。它與 Wasm 載入器共享重入策略，並在 Windows 上保留已載入的動態庫。

`PluginManager::new` 在所有傳入的載入器之後新增舊版 Rust ABI 載入器 `NativePluginLoader` 作為後備。

---

## 分步：新增自訂插件載入器

下面說明如何建立自訂載入器（例如用於指令碼執行環境）：

### 第 1 步：定義載入器結構

在 `crates/pumpkin-core/src/plugin/loader/my_loader.rs` 中建立新檔案：

```rust
use std::{any::Any, path::Path, sync::Arc};
use crate::plugin::loader::{LoaderError, PluginLoadFuture, PluginLoader, PluginUnloadFuture};
use crate::plugin::{Context, Plugin, PluginFuture, PluginMetadata};

pub struct MyCustomLoader;
struct ScriptPlugin(String);

impl Plugin for ScriptPlugin {
    fn on_load(&self, _context: Arc<Context>) -> PluginFuture<'_, Result<(), String>> {
        Box::pin(async move {
            tracing::info!("{}", self.0);
            Ok(())
        })
    }
}
```

這個最小執行時會在啟動時將每個 `.script` 檔案的內容寫入日誌。將下面三段程式碼合併到同一個 `impl PluginLoader` 塊中。

### 第 2 步：實現檔案識別（`can_load`）

檢查副檔名或檔案頭位元組：

```rust
impl PluginLoader for MyCustomLoader {
    fn can_load(&self, path: &Path) -> bool {
        path.extension()
            .and_then(|ext| ext.to_str())
            .is_some_and(|ext| ext.eq_ignore_ascii_case("script"))
    }
```

### 第 3 步：實現非同步載入（`load`）

載入器讀取檔案並返回三個值。

1. `Arc<dyn Plugin>`：通用插件控制代碼。
2. `PluginMetadata` 包含名稱、版本、作者、描述、依賴和許可權。
3. `Box<dyn Any + Send + Sync>`：載入器專用的上下文（例如虛擬機器狀態），保留至卸載插件時使用。

```rust
    fn load<'a>(&'a self, path: &'a Path) -> PluginLoadFuture<'a> {
        Box::pin(async move {
            let source = tokio::fs::read_to_string(path).await
                .map_err(|err| LoaderError::InitializationFailed(err.to_string()))?;
            let name = path.file_stem().and_then(|s| s.to_str())
                .ok_or(LoaderError::MetadataMissing)?;
            let metadata = PluginMetadata {
                name: name.to_owned(),
                version: "1.0.0".into(),
                authors: vec!["Author".into()],
                description: "Logs a message on load".into(),
                dependencies: vec![],
                permissions: vec![],
            };
            let plugin: Arc<dyn Plugin> = Arc::new(ScriptPlugin(source));
            let state: Box<dyn Any + Send + Sync> = Box::new(());
            Ok((plugin, metadata, state))
        })
    }

    fn is_signed(&self, _path: &Path) -> bool {
        false
    }
```

### 第 4 步：實現乾淨卸載（`unload` 和 `can_unload`）

如果你的執行階段可以乾淨地終止且不洩漏資源：

```rust
    fn can_unload(&self) -> bool {
        true
    }

    fn unload(&self, data: Box<dyn Any + Send + Sync>) -> PluginUnloadFuture<'_> {
        Box::pin(async move {
            // 釋放執行階段狀態並斷開事件監聽器
            drop(data);
            Ok(())
        })
    }
}
```

### 第 5 步：在 `dedicated_server.rs` 中註冊載入器

在 `crates/pumpkin-core/src/plugin/loader/mod.rs` 中加入 `pub mod my_loader;`，然後在 `crates/pumpkin/src/dedicated_server.rs` 中將新載入器加入傳給 `PumpkinServer::new` 的列表。

```rust
use pumpkin_core::plugin::loader::my_loader::MyCustomLoader;

let wasm_loader = Arc::new(WasmPluginLoader::new(
    config.advanced.plugins.verify_signatures,
));
let native_wit_loader = Arc::new(wasm_loader.native_wit_loader());
let plugin_loaders: Vec<Arc<dyn PluginLoader>> = vec![
    wasm_loader,
    native_wit_loader,
    Arc::new(MyCustomLoader),
];
```

伺服器啟動期間掃描 `plugins/` 資料夾時，Pumpkin 會按順序遍歷所有已註冊載入器，並把每個檔案分派給第一個 `can_load` 返回 `true` 的載入器。

在允許未簽名插件的測試伺服器上，可以往 `plugins/hello.script` 寫入一行文字來測試。載入器將這些檔案標記為未簽名，伺服器會按 `allow_unsigned` 配置決定是否載入。
