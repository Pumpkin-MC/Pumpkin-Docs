# Creating Your First Command

This example extends the [C# Quick Start](./quick-start). C# generates the command settings at build time. The [C command handler](../c/first-command) registers the permission and sends a different response to players and the console at runtime through WIT 0.2.

## Define the Command

Add the following statements before `static string Define` in `Config/Program.cs`.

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

Append the record at the end of that file.

```csharp
record Command(string Name, string Alias, string Permission,
               string PlayerReply, string ConsoleReply);
```

## Register and Execute

Keep the headers and `get_meta` from the Quick Start, add `#include "command.h"`, and replace the rest of `main.c` with the [C command example](../c/first-command). Change these three parts.

Pumpkin requires the permission prefix to match the plugin name in the metadata. If you rename the plugin, update `my-csharp-plugin:hello` as well.

1. Set the permission node in `on_load`.

```c
plugin_string_set(&permission.node, COMMAND_PERMISSION);
```

2. Set the command name and alias.

```c
plugin_string_set(&names[0], COMMAND_NAME);
plugin_string_set(&names[1], COMMAND_ALIAS);
```

3. Inside `handle_command`, replace the line that sets the greeting. Keep the call to `send_message` immediately after it.

```c
bool player = pumpkin_plugin_command_method_command_sender_is_player(
    pumpkin_plugin_command_borrow_command_sender(sender));
plugin_string_set(&message, player ? PLAYER_REPLY : CONSOLE_REPLY);
```

## Build and Test

```bash
dotnet run --project Config
wasm32-wasip1-clang -Oz -mexec-model=reactor -Ipumpkin-api/include \
    main.c pumpkin-api/lib/libpumpkin-api.a -o plugin.core.wasm
wasm-tools component new plugin.core.wasm -o my_plugin.wasm
wasm-tools component targets -w plugin pumpkin-api-c/wit/v0.2 my_plugin.wasm
wasm-tools component wit my_plugin.wasm
```

Deploy `my_plugin.wasm` as in the Quick Start. Both `/hello` and `/hi` require `my-csharp-plugin:hello`. A player receives `Hello, player!` and the console receives `Hello, console!`.

<img src="/assets/first_command_preview.png" alt="Command completion in Minecraft" width="500"/>
