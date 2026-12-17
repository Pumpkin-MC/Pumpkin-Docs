# Quick Start

Build a Pumpkin 0.3 plugin that uses D for its name and startup message. The [D SDK at `636eb58`](https://github.com/Pumpkin-MC/pumpkin-api-d/blob/636eb589e92f6c77a48fd42f247d01963f97d81c/src/pumpkin/register.d) still exports WIT 0.1.0. For `pumpkin:plugin@0.2.0`, compile the D functions to a WebAssembly object and link them with the C SDK. Both languages run inside the same component.

## Prepare the project

Install [LDC 1.43](https://github.com/ldc-developers/ldc/releases/tag/v1.43.0). Follow the [C Quick Start](../c/quick-start) through the SDK build. Once `pumpkin-api/include` and `pumpkin-api/lib` exist, create the following two files next to `pumpkin-api`.

## Write the D functions

```d [plugin.d]
module plugin;

extern(C) const(char)* plugin_name() {
    return "my-d-plugin".ptr;
}

extern(C) const(char)* startup_message() {
    return "Hello from D!".ptr;
}
```

`extern(C)` gives each function a C-compatible signature. String literals have static storage and a trailing zero, so the returned pointers remain valid. Keep this code compatible with `-betterC`, which omits the D runtime and garbage collector.

## Connect the WIT bindings

The C entry point calls D when Pumpkin requests metadata and when it loads the plugin. Keep host calls out of `get_meta`.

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

## Build and load

```bash
ldc2 -mtriple=wasm32-unknown-unknown -betterC -wasm-enable-eh -O -c plugin.d -of=plugin.o
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c plugin.o pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my-d-plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my-d-plugin.wasm
wasm-tools component wit my-d-plugin.wasm
```

Check for the export `pumpkin:plugin/metadata@0.2.0`. Copy `my-d-plugin.wasm` into the server's `plugins/` directory. Starting the server should log `Hello from D!`.
