# 快速入门

::: warning C# SDK 兼容性
[`7c5389a` 版本的 C# 绑定](https://github.com/Pumpkin-MC/pumpkin-api-cs/blob/7c5389af4018b095cca9b518d86cda31ddb9129a/src/gen/PluginWorld_component_type.wit) 仍使用 WIT 0.1.0。只更改 C# 命名空间不会改变组件接口。
:::

本例在**构建时**使用 C# 定义插件元数据和启动消息。运行时，C 插件通过 Pumpkin 0.3 的 `pumpkin:plugin@0.2.0` 绑定读取这些值。如需直接在服务器中执行 C# 回调，还需要支持异步 WIT 导出的 .NET SDK 和绑定。

## 创建项目

安装 [.NET 10](https://dotnet.microsoft.com/download/dotnet/10.0)，并按照 [C 快速入门](../c/quick-start) 构建 SDK。在生成的 `pumpkin-api` 目录旁创建一个控制台项目。

```bash
dotnet new console -n Config
```

## 使用 C# 定义插件

用以下代码替换 `Config/Program.cs`。`Define` 将字符串转换为 UTF-8 字节转义序列，确保消息中的引号和反斜杠不会改变生成的 C 代码。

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

## 连接 C SDK

在 `Config/` 目录旁创建 `main.c`。SDK 调用 `get_meta` 时，插件不能访问宿主接口。加载时，SDK 会将上下文传给 `on_load` 进行初始化。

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

## 构建并加载

在 `main.c` 所在的目录运行以下命令。每次更改 C# 配置后，请先重新生成 `config.h`，再编译插件。

```bash
dotnet run --project Config
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

确认导出包含 `pumpkin:plugin/metadata@0.2.0`。只需将 `my_plugin.wasm` 复制到服务器的 `plugins/` 目录。启动后，在日志中查找 `Hello from C#!`。接下来可[创建你的第一个命令](./first-command)。
