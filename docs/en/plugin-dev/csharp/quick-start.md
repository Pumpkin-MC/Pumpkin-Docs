# Quick Start

::: warning C# SDK compatibility
The [generated C# bindings at `7c5389a`](https://github.com/Pumpkin-MC/pumpkin-api-cs/blob/7c5389af4018b095cca9b518d86cda31ddb9129a/src/gen/PluginWorld_component_type.wit) target WIT 0.1.0. Changing the C# namespace leaves the old component contract in place.
:::

This example uses C# **at build time** to define the metadata and startup message. A small C plugin uses those values at runtime through Pumpkin 0.3's `pumpkin:plugin@0.2.0` bindings. Running C# callbacks inside the server requires a compatible .NET SDK and bindings for the asynchronous WIT exports.

## Create the project

Install [.NET 10](https://dotnet.microsoft.com/download/dotnet/10.0) and follow the [C Quick Start](../c/quick-start) through the SDK build. Create a console project alongside the resulting `pumpkin-api` directory.

```bash
dotnet new console -n Config
```

## Define the plugin in C#

Replace `Config/Program.cs` with the following code. `Define` encodes the strings as UTF-8 byte escapes, so quotes or backslashes in a message cannot change the generated C code.

```csharp [Config/Program.cs]
using System.Text;

var plugin = new Plugin("my-csharp-plugin", "0.1.0", "Hello from C#!");
File.WriteAllLines("config.h", [
    Define("PLUGIN_NAME", plugin.Name),
    Define("PLUGIN_VERSION", plugin.Version),
    Define("LOAD_MESSAGE", plugin.LoadMessage)
]);

static string Define(string key, string value)
{
    if (value.Contains('\0')) throw new ArgumentException("NUL in C string");
    var bytes = Encoding.UTF8.GetBytes(value);
    return $"#define {key} \"{string.Concat(bytes.Select(b => $"\\x{b:X2}"))}\"";
}

record Plugin(string Name, string Version, string LoadMessage);
```

## Connect the C SDK

Create `main.c` alongside `Config/`. The SDK calls `get_meta` without host access and passes the context to `on_load` for setup.

```c [main.c]
#include "pumpkin_api.h"
#include "config.h"

static pumpkin_metadata_t get_meta(void) {
    static const char *authors[] = {"You"};
    return (pumpkin_metadata_t){
        .name = PLUGIN_NAME,
        .version = PLUGIN_VERSION,
        .authors = authors,
        .authors_count = 1,
        .description = "A Pumpkin plugin configured with C#",
    };
}

static plugin_callback_code_t on_load(plugin_own_context_t ctx) {
    plugin_string_t message;
    plugin_string_set(&message, LOAD_MESSAGE);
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

Run these commands from the directory containing `main.c`. Each time you change the C# configuration, regenerate `config.h` before recompiling.

```bash
dotnet run --project Config
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

Verify the export `pumpkin:plugin/metadata@0.2.0`. Copy only `my_plugin.wasm` to the server's `plugins/` directory. Look for `Hello from C#!` on startup. Continue with [your first command](./first-command).
