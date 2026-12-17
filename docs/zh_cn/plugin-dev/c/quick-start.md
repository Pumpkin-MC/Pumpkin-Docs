# 快速入门

使用 [C SDK v0.2.0](https://github.com/Pumpkin-MC/pumpkin-api-c/tree/v0.2.0) 为 Pumpkin 0.3 编写插件。此版本附带 [`pumpkin:plugin@0.2.0`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit)。

## 配置项目

将提供 `wasm32-wasip1-clang` 的 [wasi-sdk 35](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-35) 和 [wasm-tools](https://github.com/bytecodealliance/wasm-tools/releases) 加入 `PATH`。在空项目目录中使用 Git、Make 和 [wit-bindgen 0.64.1](https://github.com/bytecodealliance/wit-bindgen/releases/tag/v0.64.1) 构建 SDK。

```bash
git clone --branch v0.2.0 --recurse-submodules https://github.com/Pumpkin-MC/pumpkin-api-c.git
make -C pumpkin-api-c CC_WASI=wasm32-wasip1-clang build/libpumpkin-api.a
mkdir -p pumpkin-api/include pumpkin-api/lib
cp pumpkin-api-c/pumpkin_api.h pumpkin-api-c/gen/c/plugin.h pumpkin-api/include/
cp pumpkin-api-c/build/libpumpkin-api.a pumpkin-api/lib/
```

`pumpkin-api/include` 和 `pumpkin-api/lib` 必须来自同一次构建。下文使用的是这个版本生成的类型名和函数名。请保留 `pumpkin-api-c/wit/v0.2` 目录，后面的 `wasm-tools component targets` 命令需要用它验证组件。

## 创建插件

在 `pumpkin-api` 所在的目录中创建 `main.c`。读取元数据时不要调用宿主接口，启动日志应在 `on_load` 中输出。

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

WIT 导出函数 `on-load` 是异步的。即使工作立即完成，也要先通过 `exports_plugin_on_load_return` 返回 `result<_, string>`，再返回 `PLUGIN_CALLBACK_CODE_EXIT`。较长的结果类型名称由 `wit-bindgen` 生成。

## 构建并加载

用 `wasm32-wasip1-clang` 编译 SDK 和插件。这样就不需要启用 wasi-sdk 35 的 Preview 3 启动代码所依赖的组件线程功能。示例通过 Pumpkin 宿主接口进行输入输出，核心模块不导入 Preview 1 函数。用 `wasm-tools component new` 封装后，只部署最终组件。

```bash
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

`component targets` 会按照 SDK 的 `plugin` world 检查组件。检查通过时不会输出消息。

确认导出中含有 `pumpkin:plugin/metadata@0.2.0`。将 `my_plugin.wasm` 放入服务器的 `plugins/` 目录，启动 Pumpkin 后查看日志中的 `C plugin loaded!`。接下来可以[注册命令](./first-command)。
