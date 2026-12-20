# Creating Your First Command

This guide extends the plugin from the [Quick Start](./quick-start) by registering a `/hello` command (with a `/hello world` subcommand) using Brigadier-style chaining.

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

## How it works

1. **Permission registration**: Permission nodes must use your plugin's `metadata().name` as their namespace (for example, `my-java-plugin:command.hello`). Setting `Permission.PermissionDefault.allow()` allows players and the console to run `/hello` by default.
2. **Brigadier-style chaining**: `Command.Command_`, `Command.CommandNode`, and `Text.TextComponent` are generated with chainable methods, so `.then(...)`, `.colorNamed(...)`, and `.bold(...)` can be chained directly on the WIT types.
3. **Lambda handlers**: `execute(...)` (and `suggest(...)` for argument completions) allocates a handler ID automatically and dispatches incoming calls in `PumpkinPlugin.handleCommand(...)`, so you do not need to manage handler IDs or override `handleCommand` manually.

Build the plugin with `./gradlew build`, copy `build/my-java-plugin.wasm` into your Pumpkin server's `plugins/` folder, and run `hello` or `hello world` in the server console (or `/hello` in-game).
