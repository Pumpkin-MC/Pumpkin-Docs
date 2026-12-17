# 基本邏輯

## 插件基礎

編寫插件時，不必手動處理所有底層細節。
下面用 `pumpkin-plugin-api` crate 建立一個空插件。

:::code-group

```rust:line-numbers [lib.rs]
use pumpkin_plugin_api::{Context, Plugin, PluginMetadata};
use tracing::*;

struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "Hello Plugin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Bjorn".into()],
            description: "A simple example plugin".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Hello from the example plugin!");
        Ok(())
    }

    async fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Example plugin unloaded. Goodbye!");
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(HelloPlugin);
```

:::

這個空插件實現了 Pumpkin 載入插件所需的全部方法。

`new` 和 `metadata` 是普通函式。`on_load` 和 `on_unload` 使用 `async` 宣告，可以用 `.await` 等待註冊指令等宿主呼叫完成。`metadata` 不能呼叫宿主介面或執行 I/O。

在專案目錄中執行以下指令，首次編譯插件：

```bash
cargo build --release
```

release 模式並非必要，但能顯著減小 Wasm 插件的體積，
縮短啟動時間。

編譯成功後，你會看到類似以下的輸出：

```log
╰─ cargo build --release
   Compiling hello-pumpkin-wasm v0.1.0 (/home/bjorn/Documents/GitHub/Hello-Pumpkin-Wasm)
    Finished `release` profile [optimized] target(s) in 0.05s
```

編譯好的插件位於 `./target/wasm32-wasip3/release` 目錄。如果沒有使用 `--release`，
請到 `./target/wasm32-wasip3/debug` 目錄尋找。檔名類似下面這樣：

```
hello_pumpkin_wasm.wasm
```

::: info 注意
如果你在 `Cargo.toml` 中指定了其他專案名，請尋找包含該名稱的檔案。
:::

你可以重新命名檔案，但要保留副檔名（`.wasm`）。

若已安裝 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools)，可檢查元件中是否包含 `export pumpkin:plugin/metadata@0.2.0;`。

```bash
wasm-tools component wit target/wasm32-wasip3/release/hello_pumpkin_wasm.wasm
```

## 測試插件

接下來，在 Pumpkin 伺服器上測試插件。
將剛編譯好的插件檔案放入伺服器的 `plugins/` 目錄。

啟動伺服器並執行 `/plugins`，你會看到類似以下的輸出：

```text
Plugins (1):  Hello Plugin
```

## `Context` 物件上實現的方法

從下面的方法簽名可以看出，哪些呼叫需要等待，哪些會傳回結果或處理器 ID。

```rust
fn get_server(&self) -> Server
```

傳回伺服器實例。

```rust
async fn register_command(&self, command: Command, permission: String)
```

註冊指令及其權限節點。傳入擁有所有權的 `String`，並使用 `.await` 等待註冊完成。

```rust
fn register_permission(&self, permission: &Permission) -> Result<(), String>
```

註冊權限節點。使用 `?` 傳遞錯誤。

```rust
fn register_event_handler<E, H>(&self, handler: H, event_priority: EventPriority, blocking: bool) -> u32
```

註冊事件處理器並直接返回其數字 ID。泛型限制為 `E: EventKind + 'static` 和 `H: EventHandler<E>`。
