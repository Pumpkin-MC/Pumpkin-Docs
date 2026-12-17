# 建立新專案

用 [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html) 建置 Pumpkin 插件。

本系列範例使用 Pumpkin 0.3 和 WIT 0.2（`pumpkin:plugin@0.2.0`）。請使用 [Pumpkin 0.3.0 發布時的同一份原始碼](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993)建構伺服器和 Rust SDK。

## 安裝工具鏈

編譯插件前，先執行以下指令安裝 `wasm32-wasip3` 目標：

```bash
rustup target add wasm32-wasip3
```

## 初始化新的 crate

建立一個函式庫 crate，然後進入它的目錄。

```bash
cargo new hello-pumpkin-wasm --lib
cd hello-pumpkin-wasm
```

在 `.cargo/config.toml` 中設定預設建構目標。

```toml [config.toml]
[build]
target = "wasm32-wasip3"
```

專案目錄結構如下：

```bash
├── .cargo/
│   └── config.toml
├── src/
│   └── lib.rs
└── Cargo.toml
```

## 設定 crate

用 `cdylib` 為上面指定的目標建構 Wasm 元件。將 `pumpkin-plugin-api` 固定到包含對應 WIT 定義的提交。下方的套件版本指插件本身的版本。

```toml [Cargo.toml]
[package]
name = "hello-pumpkin-wasm"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
pumpkin-plugin-api = { git = "https://github.com/Pumpkin-MC/Pumpkin.git", rev = "6f6321a824462476d958f854b29c11bf005e6993" }
tracing = "0.1"
```

如果想減小發布檔案的體積，可以啟用連結時最佳化，但編譯時間會更長。

```toml [Cargo.toml]
[profile.release]
lto = true
```
