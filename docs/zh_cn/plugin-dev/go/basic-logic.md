# 基本逻辑

完成[快速入门](./quick-start)后创建 `plugin.go`。下面的函数返回指向以零结尾的字符串字面量的指针，供 C 代码只读访问。请勿返回指向临时 Go 缓冲区的指针。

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

## 连接 WIT 回调

创建 `main.c`。C SDK 会将元数据请求和加载回调转交给你的代码。不要在 `get_meta` 中调用宿主接口。异步导出函数 `on-load` 退出前需要先返回结果。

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

## 构建并加载

TinyGo 提供 `_initialize` 入口。链接 Go 目标文件时使用 `-nostartfiles`，避免 C 启动代码重复定义入口。[C 快速入门](../c/quick-start)解释了核心模块使用 Preview 1 编译器的原因。

```bash
tinygo build -target=wasm-unknown -no-debug -o guest.o plugin.go
wasm32-wasip1-clang -Oz -nostartfiles -Wl,--entry=_initialize -Ipumpkin-api/include \
    main.c guest.o pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

检查最终组件是否导出了 `pumpkin:plugin/metadata@0.2.0`，并确认没有 Preview 1 或 Preview 2 导入。将 `my_plugin.wasm` 复制到服务器的 `plugins/` 目录，启动后检查日志中是否出现 `Hello from Go!`，然后尝试[添加命令](./first-command)。
