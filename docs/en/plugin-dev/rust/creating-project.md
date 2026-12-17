# Creating a new project

Pumpkin plugins use the [Cargo](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html) build system.

These examples use Pumpkin 0.3 and WIT 0.2 (`pumpkin:plugin@0.2.0`). Build the server and Rust SDK from the [same Pumpkin 0.3.0 release](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993).

## Installing the toolchain

Before we can compile a plugin, we have to have the `wasm32-wasip3` target installed. You can install the target
by running:

```bash
rustup target add wasm32-wasip3
```

## Initializing a new crate

Create a library crate and enter its directory.

```bash
cargo new hello-pumpkin-wasm --lib
cd hello-pumpkin-wasm
```

Set the default build target in `.cargo/config.toml`.

```toml [config.toml]
[build]
target = "wasm32-wasip3"
```

Altogether your new folder structure should look like this:

```bash
├── .cargo/
│   └── config.toml
├── src/
│   └── lib.rs
└── Cargo.toml
```

## Configuring the crate

Use `cdylib` to build the Wasm component for the target configured above. Pin `pumpkin-plugin-api` to the revision that includes the WIT definitions. The package version below belongs to your plugin.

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

To reduce the release binary size, optionally enable link-time optimization. This increases build time.

```toml [Cargo.toml]
[profile.release]
lto = true
```
