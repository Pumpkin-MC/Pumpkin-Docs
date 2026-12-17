# Pumpkin 插件開發

::: warning 警告
Pumpkin 插件 API 仍處於開發初期，可能隨時調整。
如有疑問，請透過 [Matrix 空間](https://matrix.to/#/#pumpkin:pumpkinmc.org) 或 [Discord 伺服器](https://discord.gg/aaNuD6rFEe)聯絡我們。
:::

## 目標版本

本系列範例使用 [Pumpkin 0.3.0](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993)（`0.3.0+26.4-26.70`）隨附的 WIT 0.2 插件 API。完整的套件名稱為 [`pumpkin:plugin@0.2.0`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-plugin-wit/v0.2/plugin.wit)。

安裝組件前，先用 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) 檢查它的接口。

```sh
wasm-tools component wit my-plugin.wasm
```

確認輸出中包含 `export pumpkin:plugin/metadata@0.2.0`。SDK 的版本號、插件自身的 `metadata.version` 和接口版本各自獨立。

部分範例使用相同的插件名稱或指令名稱，請逐一測試。將組件複製到 `plugins/`，重新啟動 Pumpkin，然後在控制台執行 `plugins`。如果清單中沒有該插件，請查看啟動日誌。

註冊指令權限時，權限節點必須以 `metadata.name` 加上 `:` 開頭。例如，名為 `my_plugin` 的插件可以註冊 `my_plugin:hello`。註冊指令時請使用相同的權限節點。Pumpkin 會在載入插件時檢查前綴。

## 各語言開發指南

Rust、C、Python、TypeScript 和 Zig 提供了 WIT 0.2 綁定。[Kotlin 教學](./kotlin/quick-start)使用相同的 WIT 檔案生成綁定。Go 和 D 範例會連結 C SDK。C# 範例在構建時生成設定，執行時由插件中的 C 程式碼處理回調。

- [Rust](./rust/creating-project)
- [Python](./python/quick-start)
- [C#](./csharp/quick-start)
- [Go](./go/quick-start)
- [C](./c/quick-start)
- [Kotlin](./kotlin/quick-start)
- [D](./d/quick-start)
- [Zig](./zig/quick-start)
- [TypeScript](./typescript/quick-start)
