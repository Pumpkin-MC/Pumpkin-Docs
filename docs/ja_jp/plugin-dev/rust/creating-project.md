# 新しいプロジェクトの作成

Pumpkin プラグインは [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html) ビルドシステムを使用します。

このプラグインの完全なコードは、[GitHub のテンプレート](https://github.com/BjornTheProgrammer/Hello-Pumpkin-Wasm) として公開されています。

## ツールチェーンのインストール

プラグインをコンパイルする前に、`wasm32-wasip3` ターゲットをインストールする必要があります。次のコマンドでインストールできます:

```bash
rustup target add wasm32-wasip3
```

## 新しいクレートの初期化

まず新しいプロジェクトフォルダーを作成します。作成したフォルダーで次のコマンドを実行してください:

```bash
cargo new <project-name> --lib
```

次に、`.cargo` という新しいディレクトリを作成し、その中に次の内容で `config.toml` ファイルを追加します

```toml [config.toml]
[build]
target = "wasm32-wasip3"
```

全体として、新しいフォルダー構成は次のようになります:

```bash
├── .cargo/
│   └── config.toml
├── src/
│   └── lib.rs
├── Cargo.toml
└── Cargo.lock
```

## クレートの設定

Pumpkin プラグインは実行時に動的ライブラリとして読み込まれるため、このクレートをそのようにビルドするよう Cargo に指示する必要があります。
:::code-group

```toml [Cargo.toml]
[package]
name = "hello-pumpkin-wasm"
version = "0.1.0"
edition = "2024"

[lib] // [!code ++:2]
crate-type = ["cdylib"]

[dependencies]
```

:::

次に、[crates.io](https://crates.io) から基本的な依存関係をいくつか追加します:
:::code-group

```toml [Cargo.toml]
[package]
name = "hello-pumpkin"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
// [!code ++:3]
# This is the api crate that makes creating plugins easier, and has wit definitions
pumpkin-plugin-api = "0.3.0+26.4-26.70"
tracing = "0.1"
```

:::

パフォーマンスの向上とファイルサイズの縮小のため、リンク時最適化 (LTO) を有効にすることをおすすめします。
ただし、コンパイル時間が長くなる点に注意してください。
:::code-group

```toml [Cargo.toml]
[profile.release] // [!code ++:2]
lto = true
```

:::
<small>LTO はリリースビルドのみで有効になります。</small>
