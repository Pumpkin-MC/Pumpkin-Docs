# 快速入门

[Go SDK 的 `20fed75` 版本](https://github.com/Pumpkin-MC/pumpkin-api-go/blob/20fed75879af3f3201951c0516c08334087d6321/pkg/wit_exports/wit_exports.go) 仍导出 WIT 0.1.0。本指南使用 TinyGo 编译 Go 函数，通过 [C SDK](../c/quick-start) 提供 Pumpkin 0.3 所需的 `pumpkin:plugin@0.2.0` 导入和导出。两部分代码在同一 WebAssembly 组件中运行。

## 准备工具

- 安装 [Go](https://go.dev/doc/install) 和 [TinyGo 0.45.0](https://github.com/tinygo-org/tinygo/releases/tag/v0.45.0)。
- 安装 [wasi-sdk 35](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-35) 和 `wasm-tools`。
- 按照 [C 快速入门](../c/quick-start) 构建 SDK。请同时保留构建生成的 `pumpkin-api` 目录和克隆的 `pumpkin-api-c` 仓库。

## 项目结构

按照[基本逻辑](./basic-logic)中的示例创建两个源文件。

```text
├── plugin.go
├── main.c
├── pumpkin-api-c/
│   └── wit/v0.2/
└── pumpkin-api/
    ├── include/
    └── lib/
```

这种方法适合处理静态数据的小函数。请避免在这些示例中使用 Go 包初始化函数、goroutine 和 Go 运行时服务。
