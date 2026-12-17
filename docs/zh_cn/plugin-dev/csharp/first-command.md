# 创建你的第一个命令

本例以 [C# 快速入门](./quick-start) 为基础。C# 在构建时生成命令配置。运行时，[C 命令处理器](../c/first-command) 通过 WIT 0.2 注册权限，并分别向玩家和控制台发送不同的回复。

## 定义命令

在 `Config/Program.cs` 的 `static string Define` 之前加入以下语句。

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

在同一文件末尾追加以下记录类型。

```csharp
record Command(string Name, string Alias, string Permission,
               string PlayerReply, string ConsoleReply);
```

## 注册并执行

保留快速入门中的头文件引用和 `get_meta`，添加 `#include "command.h"`。用 [C 命令示例](../c/first-command) 替换 `main.c` 剩余的内容，并修改以下三处。

Pumpkin 要求权限前缀与元数据中的插件名一致。更改插件名时，也要更新 `my-csharp-plugin:hello`。

1. 在 `on_load` 中设置权限节点。

```c
plugin_string_set(&permission.node, COMMAND_PERMISSION);
```

2. 设置命令名称和别名。

```c
plugin_string_set(&names[0], COMMAND_NAME);
plugin_string_set(&names[1], COMMAND_ALIAS);
```

3. 在 `handle_command` 中，用下方代码替换设置问候语的那一行。保留紧随其后的 `send_message` 调用。

```c
bool player = pumpkin_plugin_command_method_command_sender_is_player(
    pumpkin_plugin_command_borrow_command_sender(sender));
plugin_string_set(&message, player ? PLAYER_REPLY : CONSOLE_REPLY);
```

## 构建并测试

```bash
dotnet run --project Config
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

按照快速入门部署 `my_plugin.wasm`。`/hello` 和 `/hi` 均需要 `my-csharp-plugin:hello` 权限。玩家会收到 `Hello, player!`，控制台会收到 `Hello, console!`。

<img src="/assets/first_command_preview.png" alt="游戏内命令补全" width="500"/>
