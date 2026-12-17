# Adding a Plugin Loader

Pumpkin's plugin architecture is runtime-agnostic. The server does not assume all plugins run in WebAssembly or native shared libraries; instead, all execution runtimes implement the unified [`PluginLoader`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/plugin/loader/mod.rs) trait.

This guide explains how `PluginLoader` operates and demonstrates how to implement a custom loader for new script runtimes or virtual machines (such as Lua, JavaScript/Boa, or GraalVM).

---

## The `PluginLoader` Trait

All plugin loaders implement the `PluginLoader` trait located in `crates/pumpkin-core/src/plugin/loader/mod.rs`:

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
    /// Determines whether this loader handles the target file.
    fn can_load(&self, path: &Path) -> bool;

    /// Loads, parses, and initializes a plugin instance asynchronously.
    fn load<'a>(&'a self, path: &'a Path) -> PluginLoadFuture<'a>;

    /// Unloads the plugin and reclaims associated resources.
    fn unload(&self, data: Box<dyn Any + Send + Sync>) -> PluginUnloadFuture<'_>;

    /// Indicates whether the runtime supports safe unloading without memory leaks.
    fn can_unload(&self) -> bool;

    fn is_signed(&self, _path: &Path) -> bool { true }
    fn on_tick(&self, _server: &Arc<crate::server::Server>) {}
    fn binding_language(&self, _data: &(dyn Any + Send + Sync)) -> Option<String> {
        None
    }
}
```

---

## Existing Loaders in Pumpkin

The dedicated server installs two loaders from [`pumpkin-wasm-host`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-wasm-host/src/lib.rs) for the `pumpkin:plugin@0.2.0` world.

1. `WasmPluginLoader` runs `.wasm` components in Wasmtime. It supports unloading, [signature verification](./wasm-signing) and scheduled tasks.
2. `NativeWitPluginLoader` recognizes WIT exports in native libraries (`.so`, `.dll`, `.dylib`). It shares the Wasm loader's reentry policy and keeps the library loaded on Windows.

`PluginManager::new` appends the legacy Rust ABI loader (`NativePluginLoader`) as a fallback after all supplied loaders.

---

## Step-by-Step: Adding a Custom Plugin Loader

Here is how to create a custom loader (e.g., for a scripting runtime):

### Step 1: Define the Loader Struct
Create a new file in `crates/pumpkin-core/src/plugin/loader/my_loader.rs`:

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

This minimal runtime treats the contents of each `.script` file as a message to log at startup. Join the next three snippets into one `impl PluginLoader` block.

### Step 2: Implement File Recognition (`can_load`)
Check the file extension or inspect header bytes:

```rust
impl PluginLoader for MyCustomLoader {
    fn can_load(&self, path: &Path) -> bool {
        path.extension()
            .and_then(|ext| ext.to_str())
            .is_some_and(|ext| ext.eq_ignore_ascii_case("script"))
    }
```

### Step 3: Implement Asynchronous Loading (`load`)
The loader reads the file and returns three values.
1. `Arc<dyn Plugin>`: The generic plugin handle.
2. `PluginMetadata` includes the name, version, authors, description, dependencies and permissions.
3. `Box<dyn Any + Send + Sync>`: Loader-specific context (e.g., VM state) retained for unloading.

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

### Step 4: Implement Clean Unloading (`unload` & `can_unload`)
If your runtime can cleanly terminate without leaking resources:

```rust
    fn can_unload(&self) -> bool {
        true
    }

    fn unload(&self, data: Box<dyn Any + Send + Sync>) -> PluginUnloadFuture<'_> {
        Box::pin(async move {
            // Drop runtime state and disconnect event listeners
            drop(data);
            Ok(())
        })
    }
}
```

### Step 5: Register the Loader in `dedicated_server.rs`

Add `pub mod my_loader;` to `crates/pumpkin-core/src/plugin/loader/mod.rs`. In `crates/pumpkin/src/dedicated_server.rs`, include the new loader in the list passed to `PumpkinServer::new`.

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

During server startup, Pumpkin iterates through all registered loaders in sequence when scanning the `plugins/` folder, dispatching each file to the first loader whose `can_load` returns `true`.

To try it, place a line of text in `plugins/hello.script` on a test server that allows unsigned plugins. The loader reports these files as unsigned, so the server can enforce its `allow_unsigned` policy.
