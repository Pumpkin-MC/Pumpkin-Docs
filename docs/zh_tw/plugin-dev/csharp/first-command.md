# 建立你的第一個指令

本例以 [C# 快速入門](./quick-start) 為基礎。C# 在建置時生成指令設定。執行時，[C 指令處理器](../c/first-command) 透過 WIT 0.2 註冊權限，並分別向玩家和主控台傳送不同的回覆。

## 定義指令

在 `Config/Program.cs` 的 `static string Define` 之前加入以下語句。

```csharp
var command = new Command("hello", "hi", "my-csharp-plugin:hello",
                          "Hello, player!", "Hello, console!");
File.WriteAllLines("command.h", [
    Define("COMMAND_NAME", command.Name),
    Define("COMMAND_ALIAS", command.Alias),
    Define("COMMAND_PERMISSION", command.Permission),
    Define("PLAYER_REPLY", command.PlayerReply),
    Define("CONSOLE_REPLY", command.ConsoleReply)
]);
```

在同一檔案末尾追加以下記錄型別。

```csharp
record Command(string Name, string Alias, string Permission,
               string PlayerReply, string ConsoleReply);
```

## 註冊並執行

保留快速入門中的標頭檔案引用和 `get_meta`，新增 `#include "command.h"`。用 [C 指令範例](../c/first-command) 替換 `main.c` 剩餘的內容，並修改以下三處。

Pumpkin 要求權限前綴與後設資料中的插件名稱一致。變更插件名稱時，請一併更新 `my-csharp-plugin:hello`。

1. 在 `on_load` 中設定權限節點。

```c
plugin_string_set(&permission.node, COMMAND_PERMISSION);
```

2. 設定指令名稱和別名。

```c
plugin_string_set(&names[0], COMMAND_NAME);
plugin_string_set(&names[1], COMMAND_ALIAS);
```

3. 在 `handle_command` 中，用下方程式碼替換設定問候語的那一行。保留緊隨其後的 `send_message` 呼叫。

```c
bool player = pumpkin_plugin_command_method_command_sender_is_player(
    pumpkin_plugin_command_borrow_command_sender(sender));
plugin_string_set(&message, player ? PLAYER_REPLY : CONSOLE_REPLY);
```

## 建置並測試

```bash
dotnet run --project Config
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

按照快速入門部署 `my_plugin.wasm`。`/hello` 和 `/hi` 均需要 `my-csharp-plugin:hello` 權限。玩家會收到 `Hello, player!`，主控台會收到 `Hello, console!`。

<img src="/assets/first_command_preview.png" alt="遊戲內指令補全" width="500"/>
