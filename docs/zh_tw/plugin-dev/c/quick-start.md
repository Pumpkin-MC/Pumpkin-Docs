# 快速入門

使用 [C SDK v0.2.0](https://github.com/Pumpkin-MC/pumpkin-api-c/tree/v0.2.0) 為 Pumpkin 0.3 編寫插件。此版本附帶 [`pumpkin:plugin@0.2.0`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit)。

## 設定專案

將提供 `wasm32-wasip1-clang` 的 [wasi-sdk 35](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-35) 和 [wasm-tools](https://github.com/bytecodealliance/wasm-tools/releases) 加入 `PATH`。在空專案目錄中使用 Git、Make 和 [wit-bindgen 0.64.1](https://github.com/bytecodealliance/wit-bindgen/releases/tag/v0.64.1) 建置 SDK。

```bash
git clone --branch v0.2.0 --recurse-submodules https://github.com/Pumpkin-MC/pumpkin-api-c.git
make -C pumpkin-api-c CC_WASI=wasm32-wasip1-clang build/libpumpkin-api.a
mkdir -p pumpkin-api/include pumpkin-api/lib
cp pumpkin-api-c/pumpkin_api.h pumpkin-api-c/gen/c/plugin.h pumpkin-api/include/
cp pumpkin-api-c/build/libpumpkin-api.a pumpkin-api/lib/
```

`pumpkin-api/include` 和 `pumpkin-api/lib` 必須來自同一次建置。下文使用的是這個版本產生的型別名稱和函式名稱。請保留 `pumpkin-api-c/wit/v0.2` 目錄，後續的 `wasm-tools component targets` 指令需要用它驗證元件。

## 建立插件

在 `pumpkin-api` 所在的目錄中建立 `main.c`。讀取後設資料時不要呼叫宿主介面，啟動日誌應在 `on_load` 中輸出。

```c [main.c]
#include "pumpkin_api.h"

static pumpkin_metadata_t get_meta(void) {
    static const char *authors[] = {"You"};
    return (pumpkin_metadata_t){
        .name = "my-c-plugin",
        .version = "0.1.0",
        .authors = authors,
        .authors_count = 1,
        .description = "A Pumpkin plugin in C",
    };
}

static plugin_callback_code_t on_load(plugin_own_context_t ctx) {
    plugin_string_t message;
    plugin_string_set(&message, "C plugin loaded!");
    pumpkin_plugin_logging_log(PUMPKIN_PLUGIN_LOGGING_LEVEL_INFO, &message);
    pumpkin_plugin_context_context_drop_own(ctx);

    pumpkin_plugin_enchantments_result_void_string_t result = {0};
    exports_plugin_on_load_return(result);
    return PLUGIN_CALLBACK_CODE_EXIT;
}

REGISTER_PUMPKIN_PLUGIN(((pumpkin_plugin_t){
    .get_metadata = get_meta,
    .on_load = on_load,
}))
```

WIT 匯出函式 `on-load` 是非同步的。即使工作立即完成，也要先透過 `exports_plugin_on_load_return` 返回 `result<_, string>`，再返回 `PLUGIN_CALLBACK_CODE_EXIT`。較長的結果型別名稱由 `wit-bindgen` 生成。

## 建置並載入

用 `wasm32-wasip1-clang` 編譯 SDK 和插件。這樣就不需要啟用 wasi-sdk 35 的 Preview 3 啟動程式碼所依賴的元件執行緒功能。範例透過 Pumpkin 宿主介面進行輸入輸出，核心模組不匯入 Preview 1 函式。用 `wasm-tools component new` 封裝後，只部署最終元件。

```bash
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

`component targets` 會依據 SDK 的 `plugin` world 檢查元件。檢查成功時不會輸出訊息。

確認匯出中含有 `pumpkin:plugin/metadata@0.2.0`。將 `my_plugin.wasm` 放入伺服器的 `plugins/` 目錄，啟動 Pumpkin 後檢視記錄檔中的 `C plugin loaded!`。接下來可以[註冊指令](./first-command)。
