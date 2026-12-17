# 添加插件加载器

Pumpkin 通过统一的 [`PluginLoader`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/plugin/loader/mod.rs) trait 加载插件。无论插件使用 WebAssembly、原生共享库还是其他运行时，都可以实现这个接口来接入服务器。

本指南介绍 `PluginLoader` 的工作原理，并以 Lua、JavaScript/Boa 和 GraalVM 等运行环境为例，说明如何为脚本运行时或虚拟机编写自定义加载器。

---

## `PluginLoader` Trait

所有插件加载器都会实现位于 `crates/pumpkin-core/src/plugin/loader/mod.rs` 的 `PluginLoader` trait：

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
    /// 判断此加载器是否处理目标文件。
    fn can_load(&self, path: &Path) -> bool;

    /// 异步加载、解析并初始化插件实例。
    fn load<'a>(&'a self, path: &'a Path) -> PluginLoadFuture<'a>;

    /// 卸载插件并回收相关资源。
    fn unload(&self, data: Box<dyn Any + Send + Sync>) -> PluginUnloadFuture<'_>;

    /// 表示运行时是否支持无内存泄漏的安全卸载。
    fn can_unload(&self) -> bool;

    fn is_signed(&self, _path: &Path) -> bool { true }
    fn on_tick(&self, _server: &Arc<crate::server::Server>) {}
    fn binding_language(&self, _data: &(dyn Any + Send + Sync)) -> Option<String> {
        None
    }
}
```

---

## Pumpkin 中的现有加载器

独立服务器为 `pumpkin:plugin@0.2.0` 注册了 [`pumpkin-wasm-host`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-wasm-host/src/lib.rs) 中的两个加载器。

1. `WasmPluginLoader` 通过 Wasmtime 运行 `.wasm` 组件，支持卸载、[签名验证](./wasm-signing)和任务调度。
2. `NativeWitPluginLoader` 识别原生动态库（`.so`、`.dll`、`.dylib`）中的 WIT 导出。它与 Wasm 加载器共享重入策略，并在 Windows 上保留已加载的动态库。

`PluginManager::new` 在所有传入的加载器之后添加旧版 Rust ABI 加载器 `NativePluginLoader` 作为后备。

---

## 分步：添加自定义插件加载器

下面说明如何创建自定义加载器（例如用于脚本运行时）：

### 第 1 步：定义加载器结构体

在 `crates/pumpkin-core/src/plugin/loader/my_loader.rs` 中创建新文件：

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

这个最小运行时会在启动时将每个 `.script` 文件的内容写入日志。将下面三段代码合并到同一个 `impl PluginLoader` 块中。

### 第 2 步：实现文件识别（`can_load`）

检查文件扩展名或文件头字节：

```rust
impl PluginLoader for MyCustomLoader {
    fn can_load(&self, path: &Path) -> bool {
        path.extension()
            .and_then(|ext| ext.to_str())
            .is_some_and(|ext| ext.eq_ignore_ascii_case("script"))
    }
```

### 第 3 步：实现异步加载（`load`）

加载器读取文件并返回三个值。

1. `Arc<dyn Plugin>`：通用插件句柄。
2. `PluginMetadata` 包含名称、版本、作者、描述、依赖和权限。
3. `Box<dyn Any + Send + Sync>`：加载器专用的上下文（例如虚拟机状态），保留到卸载插件时使用。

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

### 第 4 步：实现干净卸载（`unload` 和 `can_unload`）

如果你的运行时可以干净地终止且不泄漏资源：

```rust
    fn can_unload(&self) -> bool {
        true
    }

    fn unload(&self, data: Box<dyn Any + Send + Sync>) -> PluginUnloadFuture<'_> {
        Box::pin(async move {
            // 释放运行时状态并断开事件监听器
            drop(data);
            Ok(())
        })
    }
}
```

### 第 5 步：在 `dedicated_server.rs` 中注册加载器

在 `crates/pumpkin-core/src/plugin/loader/mod.rs` 中加入 `pub mod my_loader;`，然后在 `crates/pumpkin/src/dedicated_server.rs` 中将新加载器加入传给 `PumpkinServer::new` 的列表。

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

服务器启动期间扫描 `plugins/` 文件夹时，Pumpkin 会按顺序遍历所有已注册加载器，并把每个文件分派给第一个 `can_load` 返回 `true` 的加载器。

在允许未签名插件的测试服务器上，可以往 `plugins/hello.script` 写入一行文字来测试。加载器将这些文件标记为未签名，服务器会按 `allow_unsigned` 配置决定是否加载。
