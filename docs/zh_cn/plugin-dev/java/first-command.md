# 创建你的第一个命令

本指南在[快速入门](./quick-start)所创建插件的基础上，使用 Brigadier 风格的链式调用注册一个 `/hello` 命令（以及一个 `/hello world` 子命令）。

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

1. **权限注册**：权限节点必须以插件的 `metadata().name` 作为命名空间（例如 `my-java-plugin:command.hello`）。设置 `Permission.PermissionDefault.allow()` 可让玩家和控制台默认能够运行 `/hello`。
2. **Brigadier 风格链式调用**：`Command.Command_`、`Command.CommandNode` 和 `Text.TextComponent` 生成了支持链式调用的方法，因此可以直接在 WIT 类型上链式调用 `.then(...)`、`.colorNamed(...)` 和 `.bold(...)`。
3. **Lambda 处理器**：`execute(...)`（以及用于参数补全的 `suggest(...)`）会自动分配处理器 ID，并在 `PumpkinPlugin.handleCommand(...)` 中分派传入的调用，因此无需手动管理处理器 ID 或重写 `handleCommand`。

使用 `./gradlew build` 构建插件，将 `build/my-java-plugin.wasm` 复制到 Pumpkin 服务器的 `plugins/` 文件夹，然后在服务器控制台中运行 `hello` 或 `hello world`（或在游戏内运行 `/hello`）。
