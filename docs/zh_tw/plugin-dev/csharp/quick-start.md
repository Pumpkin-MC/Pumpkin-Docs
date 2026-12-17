# 快速入門

::: warning C# SDK 相容性
[`7c5389a` 版本的 C# 綁定](https://github.com/Pumpkin-MC/pumpkin-api-cs/blob/7c5389af4018b095cca9b518d86cda31ddb9129a/src/gen/PluginWorld_component_type.wit) 仍使用 WIT 0.1.0。只更改 C# 名稱空間不會改變元件介面。
:::

本例在**建置時**使用 C# 定義插件後設資料和啟動訊息。執行時，C 插件透過 Pumpkin 0.3 的 `pumpkin:plugin@0.2.0` 綁定讀取這些值。如需直接在伺服器中執行 C# 回呼，還需要支援非同步 WIT 匯出的 .NET SDK 和綁定。

## 建立專案

安裝 [.NET 10](https://dotnet.microsoft.com/download/dotnet/10.0)，並按照 [C 快速入門](../c/quick-start) 建置 SDK。在產生的 `pumpkin-api` 目錄旁建立一個主控台專案。

```bash
dotnet new console -n Config
```

## 使用 C# 定義插件

用以下程式碼替換 `Config/Program.cs`。`Define` 將字串轉換為 UTF-8 位元組轉義序列，確保訊息中的引號和反斜槓不會改變生成的 C 程式碼。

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

## 串接 C SDK

在 `Config/` 目錄旁建立 `main.c`。SDK 呼叫 `get_meta` 時，插件不能存取宿主介面。載入時，SDK 會將上下文傳給 `on_load` 進行初始化。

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

## 建置並載入

在 `main.c` 所在的目錄執行以下指令。每次更改 C# 設定後，請先重新生成 `config.h`，再編譯插件。

```bash
dotnet run --project Config
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

確認匯出包含 `pumpkin:plugin/metadata@0.2.0`。只需將 `my_plugin.wasm` 複製到伺服器的 `plugins/` 目錄。啟動後，在記錄檔中查詢 `Hello from C#!`。接下來可[建立你的第一個指令](./first-command)。
