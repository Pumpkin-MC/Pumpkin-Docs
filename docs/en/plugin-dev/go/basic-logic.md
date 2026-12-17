# Writing the basic logic

After the [Quick Start](./quick-start), create `plugin.go`. These functions return pointers to zero-terminated string literals. The C code only reads them. Avoid returning pointers into temporary Go buffers.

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

## Connect the WIT callbacks

Create `main.c`. The C SDK forwards the metadata request and load callback to your code. Keep host calls out of `get_meta`. The asynchronous `on-load` export sends its result before exiting.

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

## Build and load

TinyGo provides the `_initialize` entry point. Link the Go object with `-nostartfiles` to avoid a second definition from the C startup code. The [C Quick Start](../c/quick-start) explains why the core module uses the Preview 1 compiler.

```bash
tinygo build -target=wasm-unknown -no-debug -o guest.o plugin.go
wasm32-wasip1-clang -Oz -nostartfiles -Wl,--entry=_initialize -Ipumpkin-api/include \
    main.c guest.o pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

Verify the final component exports `pumpkin:plugin/metadata@0.2.0` and has no Preview 1 or Preview 2 imports. Copy `my_plugin.wasm` to the server's `plugins/` directory. Check for `Hello from Go!` on startup, then try [adding a command](./first-command).
