# 基本邏輯

完成[快速入門](./quick-start)後建立 `plugin.go`。下面的函式返回指向以零結尾的字串字面量的指標，C 程式碼只會讀取這些字串。請勿返回指向臨時 Go 緩衝區的指標。

```go [plugin.go]
package main

import "unsafe"

//export plugin_name
func pluginName() *byte {
	return unsafe.StringData("my-go-plugin\x00")
}

//export startup_message
func startupMessage() *byte {
	return unsafe.StringData("Hello from Go!\x00")
}

func main() {}
```

## 串接 WIT 回呼

建立 `main.c`。C SDK 會將後設資料請求和載入回呼轉交給你的程式碼。不要在 `get_meta` 中呼叫宿主介面。非同步匯出函式 `on-load` 退出前需要先返回結果。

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
        .description = "A Pumpkin plugin in Go",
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

TinyGo 提供 `_initialize` 入口。連結 Go 目標檔案時使用 `-nostartfiles`，避免 C 啟動程式碼重複定義入口。[C 快速入門](../c/quick-start)說明了核心模組使用 Preview 1 編譯器的原因。

```bash
tinygo build -target=wasm-unknown -no-debug -o guest.o plugin.go
wasm32-wasip1-clang -Oz -nostartfiles -Wl,--entry=_initialize -Ipumpkin-api/include \
    main.c guest.o pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

檢查最終元件是否匯出了 `pumpkin:plugin/metadata@0.2.0`，並確認沒有 Preview 1 或 Preview 2 匯入。將 `my_plugin.wasm` 複製到伺服器的 `plugins/` 目錄，啟動後檢查記錄檔中是否出現 `Hello from Go!`，然後嘗試[新增指令](./first-command)。
