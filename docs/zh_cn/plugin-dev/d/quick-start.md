# 快速入门

下面的 Pumpkin 0.3 插件使用 D 提供插件名和启动消息。[D SDK 的 `636eb58` 版本](https://github.com/Pumpkin-MC/pumpkin-api-d/blob/636eb589e92f6c77a48fd42f247d01963f97d81c/src/pumpkin/register.d) 仍导出 WIT 0.1.0。为使用 `pumpkin:plugin@0.2.0`，请将 D 函数编译为 WebAssembly 目标文件，再与 C SDK 链接。两种语言的代码在同一个组件内运行。

## 准备项目

安装 [LDC 1.43](https://github.com/ldc-developers/ldc/releases/tag/v1.43.0)，然后按照 [C 快速入门](../c/quick-start) 构建 SDK。生成 `pumpkin-api/include` 和 `pumpkin-api/lib` 后，在 `pumpkin-api` 目录旁创建以下两个文件。

## 编写 D 函数

```d [plugin.d]
module plugin;

extern(C) const(char)* plugin_name() {
    return "my-d-plugin".ptr;
}

extern(C) const(char)* startup_message() {
    return "Hello from D!".ptr;
}
```

`extern(C)` 指定与 C 兼容的函数签名。字符串字面量具有静态存储期，并以零结尾，因此返回的指针保持有效。请使用与 `-betterC` 兼容的代码，该模式不包含 D 运行时和垃圾回收器。

## 连接 WIT 绑定

Pumpkin 请求插件元数据或加载插件时，C 入口函数会调用相应的 D 函数。不要在 `get_meta` 中调用宿主接口。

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

## 构建并加载

```bash
ldc2 -mtriple=wasm32-unknown-unknown -betterC -wasm-enable-eh -O -c plugin.d -of=plugin.o
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c plugin.o pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my-d-plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my-d-plugin.wasm
wasm-tools component wit my-d-plugin.wasm
```

确认导出中包含 `pumpkin:plugin/metadata@0.2.0`，将 `my-d-plugin.wasm` 复制到服务器的 `plugins/` 目录。启动服务器后，日志中应出现 `Hello from D!`。
