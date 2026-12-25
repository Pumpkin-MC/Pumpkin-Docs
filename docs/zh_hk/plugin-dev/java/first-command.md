# 建立你的第一個指令

本指南在[快速入門](./quick-start)所建立插件的基礎上，使用 Brigadier 風格的鏈式呼叫註冊一個 `/hello` 指令（以及一個 `/hello world` 子指令）。

```java [src/main/java/example/ExamplePlugin.java]
package example;

import java.util.ArrayList;
import java.util.List;
import org.pumpkinmc.api.PumpkinPlugin;
import wit.exports.pumpkin.plugin.Metadata;
import wit.imports.pumpkin.plugin.Command;
import wit.imports.pumpkin.plugin.Common;
import wit.imports.pumpkin.plugin.Context;
import wit.imports.pumpkin.plugin.Logging;
import wit.imports.pumpkin.plugin.Permission;
import wit.imports.pumpkin.plugin.Text;
import wit.worlds.Plugin;

public class ExamplePlugin extends PumpkinPlugin {
    private static final String HELLO_PERMISSION = "my-java-plugin:command.hello";

    @Override
    public Metadata.PluginMetadata metadata() {
        return new Metadata.PluginMetadata(
            "my-java-plugin",
            "0.2.0",
            new ArrayList<>(List.of("Your name")),
            "A Java plugin with a /hello command",
            new ArrayList<>(),
            new ArrayList<>()
        );
    }

    @Override
    public Plugin.Result<Plugin.Tuple0, String> onLoad(Context.Context_ context) {
        Plugin.Result<Plugin.Tuple0, String> permResult = context.registerPermission(
            new Permission.Permission_(
                HELLO_PERMISSION,
                "Allows running the /hello command",
                Permission.PermissionDefault.allow(),
                new ArrayList<>()
            )
        );
        if (permResult.tag == Plugin.Result.ERR) {
            return err("Failed to register permission: " + permResult.getErr());
        }

        Command.Command_ command = execute(
            Command.Command_.constructor(new ArrayList<>(List.of("hello")), "Says hello from Java")
                .then(execute(
                    Command.CommandNode.literal("world"),
                    (sender, server, args) -> {
                        sender.sendMessage(
                            Text.TextComponent.text("Hello World from Java!")
                                .colorNamed(Common.NamedColor.GREEN)
                                .bold(true)
                        );
                        return Plugin.Result.ok(1);
                    }
                )),
            (sender, server, args) -> {
                sender.sendMessage(Text.TextComponent.text("Hello from Java, " + sender.getName() + "!"));
                return Plugin.Result.ok(1);
            }
        );
        context.registerCommand(command, HELLO_PERMISSION);

        Logging.log(Logging.Level.INFO, "Registered /hello command!");
        return ok();
    }
}
```

## 工作原理

1. **權限註冊**：權限節點必須以插件的 `metadata().name` 作為命名空間（例如 `my-java-plugin:command.hello`）。設定 `Permission.PermissionDefault.allow()` 可讓玩家和控制台預設能夠執行 `/hello`。
2. **Brigadier 風格鏈式呼叫**：`Command.Command_`、`Command.CommandNode` 和 `Text.TextComponent` 生成了支援鏈式呼叫的方法，因此可以直接在 WIT 類型上鏈式呼叫 `.then(...)`、`.colorNamed(...)` 和 `.bold(...)`。
3. **Lambda 處理器**：`execute(...)`（以及用於參數補全的 `suggest(...)`）會自動分配處理器 ID，並在 `PumpkinPlugin.handleCommand(...)` 中分派傳入的呼叫，因此無需手動管理處理器 ID 或重寫 `handleCommand`。

使用 `./gradlew build` 建構插件，將 `build/my-java-plugin.wasm` 複製到 Pumpkin 伺服器的 `plugins/` 資料夾，然後在伺服器控制台中執行 `hello` 或 `hello world`（或在遊戲內執行 `/hello`）。
