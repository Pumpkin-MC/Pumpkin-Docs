# 基本逻辑

## 插件基础

编写插件时，不必手动处理所有底层细节。
下面用 `pumpkin-plugin-api` crate 创建一个空插件。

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

这个空插件实现了 Pumpkin 加载插件所需的全部方法。

`new` 和 `metadata` 是普通函数。`on_load` 和 `on_unload` 使用 `async` 声明，可以用 `.await` 等待注册命令等宿主调用完成。`metadata` 不能调用宿主接口或执行 I/O。

在项目目录中运行以下命令，首次编译插件：

```bash
cargo build --release
```

release 模式不是必需的，但能显著减小 Wasm 插件的体积，
缩短启动时间。

编译成功后，你会看到类似以下的输出：

```log
╰─ cargo build --release
   Compiling hello-pumpkin-wasm v0.1.0 (/home/bjorn/Documents/GitHub/Hello-Pumpkin-Wasm)
    Finished `release` profile [optimized] target(s) in 0.05s
```

编译好的插件位于 `./target/wasm32-wasip3/release` 目录。如果没有使用 `--release`，
请到 `./target/wasm32-wasip3/debug` 目录查找。文件名类似下面这样：

```
hello_pumpkin_wasm.wasm
```

::: info 注意
如果你在 `Cargo.toml` 中指定了其他项目名，请查找包含该名称的文件。
:::

你可以重命名文件，但要保留扩展名（`.wasm`）。

如果已安装 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools)，可检查组件中是否包含 `export pumpkin:plugin/metadata@0.2.0;`。

```bash
wasm-tools component wit target/wasm32-wasip3/release/hello_pumpkin_wasm.wasm
```

## 测试插件

接下来，在 Pumpkin 服务器上测试插件。
将刚编译好的插件文件放入服务器的 `plugins/` 目录。

启动服务器并运行 `/plugins`，你会看到类似以下的输出：

```text
Plugins (1):  Hello Plugin
```

## `Context` 对象上实现的方法

从下面的方法签名可以看出，哪些调用需要等待，哪些会返回结果或处理器 ID。

```rust
fn get_server(&self) -> Server
```

返回服务器实例。

```rust
async fn register_command(&self, command: Command, permission: String)
```

注册命令及其权限节点。传入拥有所有权的 `String`，并使用 `.await` 等待注册完成。

```rust
fn register_permission(&self, permission: &Permission) -> Result<(), String>
```

注册权限节点。使用 `?` 传递错误。

```rust
fn register_event_handler<E, H>(&self, handler: H, event_priority: EventPriority, blocking: bool) -> u32
```

注册事件处理器并直接返回其数字 ID。泛型约束为 `E: EventKind + 'static` 和 `H: EventHandler<E>`。
