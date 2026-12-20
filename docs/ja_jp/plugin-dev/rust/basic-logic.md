# 基本ロジックの記述

## プラグインのベース

基本的なプラグインでも内部では多くの処理が行われています。プラグイン開発を大きく簡素化するため、
`pumpkin-plugin-api` クレートを使って基本的な空のプラグインを作成します。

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

これにより、空のプラグインが作成され、Pumpkin に読み込まれるために必要なすべてのメソッドが実装されます。

`new` と `metadata` は通常の関数ですが、`on_load` と `on_unload` は `async` です。これにより、コマンドの登録などのホスト呼び出しを `.await` できます。

それでは、初めてプラグインをコンパイルしてみます。プロジェクトフォルダーで次のコマンドを実行してください:

```bash
cargo build --release
```

リリースモードでビルドする必要はありませんが、WASM プラグインのサイズを大幅に縮小し、起動時間を短縮できます。

問題なく進めば、次のようなメッセージが表示されます:

```log
╰─ cargo build --release
   Compiling hello-pumpkin-wasm v0.1.0 (/home/bjorn/Documents/GitHub/Hello-Pumpkin-Wasm)
    Finished `release` profile [optimized] target(s) in 0.05s
```

`./target/wasm32-wasip3/release` フォルダー（`--release` を使わなかった場合は `./target/wasm32-wasip3/debug`）に移動し、プラグインバイナリを見つけます。ファイル名は次のようになります。

```
hello_pumpkin_wasm.wasm
```

::: info 注意
`Cargo.toml` ファイルで別のプロジェクト名を使用した場合は、そのプロジェクト名を含むファイルを探してください。
:::

このファイルは好きな名前に変更できますが、ファイル拡張子 (`.wasm`) は必ず同じにしてください。

## プラグインのテスト

プラグインバイナリができたので、Pumpkin サーバーでテストしてみましょう。プラグインのインストールは、
ビルドしたプラグインバイナリを Pumpkin サーバーの `plugins/` フォルダーに置くだけです！

サーバーを起動して `/plugins` コマンドを実行すると、次のような出力が表示されます:

```text
Plugins (1):  Hello Plugin
```

## `Context` オブジェクトに実装されたメソッド

```rust
fn get_server(&self) -> Server
```

サーバーのインスタンスを返します。

```rust
async fn register_command(&self, command: Command, permission: String)
```

コマンド用の権限を指定して、新しいコマンドハンドラーを登録します。

```rust
fn register_permission(&self, permission: &Permission) -> Result<(), String>
```

サーバーに新しい権限ノードを登録します。

```rust
fn register_event_handler<E, H>(&self, handler: H, event_priority: EventPriority, blocking: bool) -> u32
```

優先度とブロッキングかどうかを指定して新しいイベントハンドラーを登録し、ハンドラーの ID を返します。
