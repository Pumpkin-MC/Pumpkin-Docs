# プラグインローダーの追加

Pumpkin のプラグインアーキテクチャはランタイムに依存しません。サーバーはすべてのプラグインが WebAssembly やネイティブ共有ライブラリで動作するとは仮定せず、代わりにすべての実行ランタイムが統一された [`PluginLoader`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/plugin/loader/mod.rs) トレイトを実装します。

このガイドでは `PluginLoader` の動作方法を説明し、新しいスクリプトラインタイムや仮想マシン（Lua、JavaScript/Boa、GraalVM など）向けにカスタムローダーを実装する方法を示します。

---

## `PluginLoader` トレイト

すべてのプラグインローダーは `crates/pumpkin/src/plugin/loader/mod.rs` にある `PluginLoader` トレイトを実装します:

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
}
```

---

## Pumpkin の既存ローダー

Pumpkin は現在 2 つの公式ローダーを提供しています:

1. **`NativePluginLoader`（`loader/native.rs`）**:
   - 動的ライブラリファイル（Linux の `.so`、Windows の `.dll`、macOS の `.dylib`）に一致します。
   - [`libloading`](https://docs.rs/libloading/) を使用してライブラリを動的にリンクします。
   - 外部エントリポイント関数（`pumpkin_plugin_init`）を見つけて呼び出します。
   - OS レベルの共有ライブラリアンロードの危険性があるため、`can_unload()` は `false` を返します。
2. **`WasmPluginLoader`（`loader/wasm/mod.rs`）**:
   - `.wasm` ファイルに一致します。
   - 暗号学的署名を検証します（[WASM 署名](/developer/plugins/wasm-signing)を参照）。
   - [Wasmtime](https://wasmtime.dev/) を使用して WebAssembly コンポーネントを JIT コンパイルします。
   - ホスト WIT エクスポート（`pumpkin-host-bindings`）をリンクします。
   - Wasmtime がゲストメモリを安全に破棄するため、`can_unload()` は `true` を返します。

---

## ステップバイステップ: カスタムプラグインローダーの追加

カスタムローダー（例: スクリプトランタイム向け）を作成する方法は次のとおりです:

### ステップ 1: ローダー構造体の定義
`crates/pumpkin/src/plugin/loader/my_loader.rs` に新しいファイルを作成します:

```rust
use std::{any::Any, path::Path, sync::Arc};
use crate::plugin::loader::{LoaderError, PluginLoadFuture, PluginLoader, PluginUnloadFuture};
use crate::plugin::{PluginMetadata, api::Plugin};

pub struct MyCustomLoader;

impl MyCustomLoader {
    #[must_use]
    pub fn new() -> Self {
        Self
    }
}
```

### ステップ 2: ファイル認識の実装（`can_load`）
ファイル拡張子を確認するか、ヘッダーバイトを検査します:

```rust
impl PluginLoader for MyCustomLoader {
    fn can_load(&self, path: &Path) -> bool {
        path.extension()
            .and_then(|ext| ext.to_str())
            .is_some_and(|ext| ext.eq_ignore_ascii_case("script"))
    }
```

### ステップ 3: 非同期ロードの実装（`load`）
`load` メソッドはスクリプトを読み込み、VM を初期化し、サーバーホストのコールバックを登録し、次の要素を含むタプルを返します:
1. `Arc<dyn Plugin>`: 汎用プラグインハンドル。
2. `PluginMetadata`: 名前、作者、バージョン、説明。
3. `Box<dyn Any + Send + Sync>`: アンロード用に保持される、ローダー固有のコンテキスト（例: VM の状態）。

```rust
    fn load<'a>(&'a self, path: &'a Path) -> PluginLoadFuture<'a> {
        Box::pin(async move {
            let script_content = tokio::fs::read_to_string(path).await
                .map_err(|e| LoaderError::InitializationFailed(e.to_string()))?;

            // 1. Parse plugin metadata from header or accompanying manifest
            let metadata = PluginMetadata {
                name: "ExampleScript".into(),
                version: "1.0.0".into(),
                authors: vec!["Author".into()],
                description: Some("Custom script plugin".into()),
            };

            // 2. Initialize runtime instance
            let plugin_instance = Arc::new(MyScriptPluginWrapper::new(script_content));
            let runtime_state: Box<dyn Any + Send + Sync> = Box::new(());

            Ok((plugin_instance, metadata, runtime_state))
        })
    }
```

### ステップ 4: クリーンなアンロードの実装（`unload` と `can_unload`）
ランタイムがリソースをリークせずにクリーンに終了できる場合:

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

### ステップ 5: `PluginManager` へのローダー登録

`crates/pumpkin/src/plugin/mod.rs` を開き、`PluginManager::new()` でローダーを登録します:

```rust
// In crates/pumpkin/src/plugin/mod.rs
let mut loaders: Vec<Box<dyn PluginLoader>> = Vec::new();

loaders.push(Box::new(NativePluginLoader::new()));
loaders.push(Box::new(WasmPluginLoader::new()));
loaders.push(Box::new(MyCustomLoader::new())); // Add custom loader
```

サーバー起動時、Pumpkin は `plugins/` フォルダーをスキャンする際に登録されたすべてのローダーを順に反復し、各ファイルを `can_load` が `true` を返す最初のローダーにディスパッチします。
