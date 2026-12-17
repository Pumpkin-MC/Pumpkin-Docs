# 快速入門

[Go SDK 的 `20fed75` 版本](https://github.com/Pumpkin-MC/pumpkin-api-go/blob/20fed75879af3f3201951c0516c08334087d6321/pkg/wit_exports/wit_exports.go) 仍匯出 WIT 0.1.0。本指南使用 TinyGo 編譯 Go 函式，透過 [C SDK](../c/quick-start) 提供 Pumpkin 0.3 所需的 `pumpkin:plugin@0.2.0` 匯入和匯出。兩部分程式碼在同一 WebAssembly 元件中執行。

## 準備工具

- 安裝 [Go](https://go.dev/doc/install) 和 [TinyGo 0.45.0](https://github.com/tinygo-org/tinygo/releases/tag/v0.45.0)。
- 安裝 [wasi-sdk 35](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-35) 和 `wasm-tools`。
- 按照 [C 快速入門](../c/quick-start) 建置 SDK。請同時保留建置產生的 `pumpkin-api` 目錄及複製的 `pumpkin-api-c` 儲存庫。

## 專案結構

按照[基本邏輯](./basic-logic)中的範例建立兩個原始檔。

```text
├── plugin.go
├── main.c
├── pumpkin-api-c/
│   └── wit/v0.2/
└── pumpkin-api/
    ├── include/
    └── lib/
```

這種方法適合處理靜態資料的小函式。請避免在這些範例中使用 Go 包初始化函式、goroutine 和 Go 執行時服務。
