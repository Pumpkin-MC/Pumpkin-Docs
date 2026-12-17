# 创建新项目

用 [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html) 构建 Pumpkin 插件。

本系列示例使用 Pumpkin 0.3 和 WIT 0.2（`pumpkin:plugin@0.2.0`）。请使用 [Pumpkin 0.3.0 发布时的同一份源码](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993)构建服务器和 Rust SDK。

## 安装工具链

编译插件前，先运行以下命令安装 `wasm32-wasip3` 目标：

```bash
rustup target add wasm32-wasip3
```

## 初始化新的 crate

创建一个库 crate，然后进入它的目录。

```bash
cargo new hello-pumpkin-wasm --lib
cd hello-pumpkin-wasm
```

在 `.cargo/config.toml` 中设置默认构建目标。

```toml [config.toml]
[build]
target = "wasm32-wasip3"
```

项目目录结构如下：

```bash
├── .cargo/
│   └── config.toml
├── src/
│   └── lib.rs
└── Cargo.toml
```

## 配置 crate

用 `cdylib` 为上面指定的目标构建 Wasm 组件。将 `pumpkin-plugin-api` 固定到包含对应 WIT 定义的提交。下方的包版本指插件自身的版本。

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

如果想减小发布文件的体积，可以启用链接时优化，但编译时间会更长。

```toml [Cargo.toml]
[profile.release]
lto = true
```
