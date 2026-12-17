# Basic Logic

## Plugin Base

Use the `pumpkin-plugin-api` crate to create an empty plugin. The crate handles the boilerplate that even a minimal plugin requires.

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

This example implements the methods Pumpkin needs to load the plugin.

`new` and `metadata` are plain functions, while `on_load` and `on_unload` are `async`. This lets them `.await`
host calls, such as registering a command. Keep `metadata` free of host calls and I/O.

To compile the plugin, run this command in the project directory.

```bash
cargo build --release
```

Release mode is optional. It reduces the size of the Wasm plugin and shortens startup time.

A successful build produces output similar to the following.

```log
╰─ cargo build --release
   Compiling hello-pumpkin-wasm v0.1.0 (/home/bjorn/Documents/GitHub/Hello-Pumpkin-Wasm)
    Finished `release` profile [optimized] target(s) in 0.05s
```

Look for your plugin binary in `./target/wasm32-wasip3/release`, or in `./target/wasm32-wasip3/debug` if you built without `--release`. The filename should resemble the example below.

```
hello_pumpkin_wasm.wasm
```

::: info NOTE
If you used a different project name in the `Cargo.toml` file, look for a file which contains your project name.
:::

You can rename the file, but keep the `.wasm` extension.

If you have [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) installed, inspect the component and check for `export pumpkin:plugin/metadata@0.2.0;`.

```bash
wasm-tools component wit target/wasm32-wasip3/release/hello_pumpkin_wasm.wasm
```

## Testing the Plugin

To install and test your plugin, copy the binary to the `plugins/` folder on your Pumpkin server.

Start the server and run `/plugins`. Check for output similar to the following.

```text
Plugins (1):  Hello Plugin
```

## Methods Implemented on the `Context` Object

The following signatures show which calls to await and which return a result or a handler ID.

```rust
fn get_server(&self) -> Server
```

Returns the server instance.

```rust
async fn register_command(&self, command: Command, permission: String)
```

Registers a command and its permission node. Pass an owned `String` and wait for the registration with `.await`.

```rust
fn register_permission(&self, permission: &Permission) -> Result<(), String>
```

Registers a permission node. Propagate any error with `?`.

```rust
fn register_event_handler<E, H>(&self, handler: H, event_priority: EventPriority, blocking: bool) -> u32
```

Registers an event handler and returns its numeric ID directly. The generic bounds are `E: EventKind + 'static` and `H: EventHandler<E>`.
