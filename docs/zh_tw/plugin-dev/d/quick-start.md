# 快速入門

下面的 Pumpkin 0.3 插件使用 D 提供插件名和啟動訊息。[D SDK 的 `636eb58` 版本](https://github.com/Pumpkin-MC/pumpkin-api-d/blob/636eb589e92f6c77a48fd42f247d01963f97d81c/src/pumpkin/register.d) 仍匯出 WIT 0.1.0。為使用 `pumpkin:plugin@0.2.0`，請將 D 函式編譯為 WebAssembly 目標檔案，再與 C SDK 連結。兩種語言的程式碼在同一個元件內執行。

## 準備專案

安裝 [LDC 1.43](https://github.com/ldc-developers/ldc/releases/tag/v1.43.0)，然後按照 [C 快速入門](../c/quick-start) 建置 SDK。生成 `pumpkin-api/include` 和 `pumpkin-api/lib` 後，在 `pumpkin-api` 目錄旁建立以下兩個檔案。

## 編寫 D 函式

```d [plugin.d]
module plugin;

extern(C) const(char)* plugin_name() {
    return "my-d-plugin".ptr;
}

extern(C) const(char)* startup_message() {
    return "Hello from D!".ptr;
}
```

`extern(C)` 指定與 C 相容的函式簽名。字串字面量具有靜態儲存期，並以零結尾，因此返回的指標保持有效。請使用與 `-betterC` 相容的程式碼，此模式不包含 D 執行階段環境和垃圾回收器。

## 串接 WIT 綁定

Pumpkin 請求插件後設資料或載入插件時，C 入口函式會呼叫相應的 D 函式。不要在 `get_meta` 中呼叫宿主介面。

```c [main.c]
#include "pumpkin_api.h"
extern const char *plugin_name(void);
extern const char *startup_message(void);

static pumpkin_metadata_t get_meta(void) {
    static const char *authors[] = {"You"};
    return (pumpkin_metadata_t){
        .name = plugin_name(),
        .version = "0.1.0",
        .authors = authors,
        .authors_count = 1,
        .description = "A Pumpkin plugin in D",
    };
}

static plugin_callback_code_t on_load(plugin_own_context_t ctx) {
    plugin_string_t message;
    plugin_string_set(&message, startup_message());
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

## 建置並載入

```bash
ldc2 -mtriple=wasm32-unknown-unknown -betterC -wasm-enable-eh -O -c plugin.d -of=plugin.o
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c plugin.o pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my-d-plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my-d-plugin.wasm
wasm-tools component wit my-d-plugin.wasm
```

確認匯出中包含 `pumpkin:plugin/metadata@0.2.0`，將 `my-d-plugin.wasm` 複製到伺服器的 `plugins/` 目錄。啟動伺服器後，記錄檔中應出現 `Hello from D!`。
