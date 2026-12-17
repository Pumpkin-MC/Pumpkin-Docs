# Quick Start

The [Go SDK at `20fed75`](https://github.com/Pumpkin-MC/pumpkin-api-go/blob/20fed75879af3f3201951c0516c08334087d6321/pkg/wit_exports/wit_exports.go) still exports WIT 0.1.0. This guide uses TinyGo to compile Go functions and the [C SDK](../c/quick-start) to provide the `pumpkin:plugin@0.2.0` imports and exports for Pumpkin 0.3. They run in a single WebAssembly component.

## Prepare the Tools

- Install [Go](https://go.dev/doc/install) and [TinyGo 0.45.0](https://github.com/tinygo-org/tinygo/releases/tag/v0.45.0).
- Install [wasi-sdk 35](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-35) and `wasm-tools`.
- Follow the [C Quick Start](../c/quick-start) through the SDK build. Keep both the `pumpkin-api` build output and the `pumpkin-api-c` checkout.

## Project Structure

Create the two source files from [Basic Logic](./basic-logic).

```text
├── plugin.go
├── main.c
├── pumpkin-api-c/
│   └── wit/v0.2/
└── pumpkin-api/
    ├── include/
    └── lib/
```

This approach is for small functions that work with static data. Avoid Go package initializers, goroutines and Go runtime services in these examples.
