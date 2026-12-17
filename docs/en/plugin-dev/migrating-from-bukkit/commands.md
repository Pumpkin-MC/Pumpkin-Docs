# Migrating Commands from Bukkit

In Bukkit, commands are defined in `plugin.yml` and handled through `CommandExecutor` classes or the Brigadier library. 

In Pumpkin, commands are built using a **Brigadier-inspired command tree** and registered programmatically via `context.register_command`. No YAML configuration files are used.

---

## Key Differences

| Feature | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **Declaration** | Declared in `plugin.yml` under `commands:` | Constructed in code using `Command::new(...)` |
| **Permissions** | Linked in `plugin.yml` or checked via `player.hasPermission()` | Explicit permission node bound during `register_command()` |
| **Tab Completion** | Manual string matching in `TabCompleter` | Automatic tree-based client-side tab completion |
| **Subcommands** | Manual `if (args[0].equalsIgnoreCase("..."))` | Nested `Command` tree nodes |

---

## Code Comparison: Simple Command

Compare registering a `/feed` command in Bukkit vs. Pumpkin:

### 1. Bukkit Implementation (Java)

```java [FeedCommand.java]
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

// 1. Registered in plugin.yml:
// commands:
//   feed:
//     description: Feeds the player
//     permission: myplugin.feed

public class FeedCommand implements CommandExecutor {
    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (!(sender instanceof Player)) {
            sender.sendMessage("Only players can execute this command!");
            return true;
        }
        Player player = (Player) sender;
        if (!player.hasPermission("myplugin.feed")) {
            player.sendMessage("No permission!");
            return true;
        }
        player.setFoodLevel(20);
        player.sendMessage("Your hunger has been satisfied!");
        return true;
    }
}
```

### 2. Pumpkin Implementations

Choose one implementation. All three register `/feed` and its alias `/eat`, check the sender, and wait for `player.set-food-level` before confirming success. For Kotlin, set `pluginClass` to `example.FeedPlugin`.

::: code-group

```rust [Rust]
use pumpkin_plugin_api::{
    command::{Command, CommandError, CommandSender, ConsumedArgs},
    commands::CommandHandler,
    permission::{Permission, PermissionDefault},
    text::TextComponent,
    Context, Plugin, PluginMetadata, Server,
};

struct FeedExecutor;

impl CommandHandler for FeedExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        let Some(player) = sender.as_player() else {
            sender.send_message(TextComponent::text("Only players can execute this command!"));
            return Ok(0);
        };
        player.set_food_level(20).await;
        sender.send_message(TextComponent::text("Your hunger has been satisfied!"));
        Ok(1)
    }
}

pub struct MyPlugin;

impl Plugin for MyPlugin {
    fn new() -> Self { MyPlugin }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "feed_plugin".into(),
            version: "1.0.0".into(),
            authors: vec!["Developer".into()],
            description: "Feed command plugin".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        // 1. Register permission node (Replaces plugin.yml permission)
        context.register_permission(&Permission {
            node: "feed_plugin:feed".to_string(),
            description: "Allows executing /feed".to_string(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        })?;

        // 2. Build command tree
        let command = Command::new(&["feed".to_string(), "eat".to_string()], "Feeds the player")
            .execute(FeedExecutor);

        // 3. Register with context
        context.register_command(command, "feed_plugin:feed".to_string()).await;

        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(MyPlugin);
```

```python [Python]
from pumpkin_api import (
    Plugin, command, context, metadata, permission, register_plugin, server, text,
)

PluginMetadata = metadata.PluginMetadata


class FeedPlugin(Plugin):
    def metadata(self) -> PluginMetadata:
        return PluginMetadata(
            name="feed_plugin", version="1.0.0", authors=["Dev"],
            description="Feed command", dependencies=[], permissions=[],
        )

    async def on_load(self, ctx: context.Context) -> None:
        ctx.register_permission(permission.Permission(
            node="feed_plugin:feed",
            description="Allows executing /feed",
            default=permission.PermissionDefault_Allow(),
            children=[],
        ))
        cmd = command.Command(["feed", "eat"], "Feeds the player")
        await self.register_command(ctx, cmd, self.feed, permission="feed_plugin:feed")

    async def feed(
        self, sender: command.CommandSender, srv: server.Server, args: command.ConsumedArgs
    ) -> int:
        player = sender.as_player()
        if player is None:
            sender.send_message(text.TextComponent.text("Only players can execute this command!"))
            return 0
        await player.set_food_level(20)
        sender.send_message(text.TextComponent.text("Your hunger has been satisfied!"))
        return 1


register_plugin(FeedPlugin)
```

```kotlin [Kotlin]
package example

import org.pumpkinmc.plugin.PluginContext
import org.pumpkinmc.api.Permission
import org.pumpkinmc.api.Text
import org.pumpkinmc.plugin.PluginMetadata
import org.pumpkinmc.plugin.PumpkinPlugin

class FeedPlugin : PumpkinPlugin() {
    override fun metadata() = PluginMetadata(
        name = "feed_plugin",
        version = "1.0.0",
        authors = listOf("Dev"),
        description = "Feed command",
        dependencies = emptyList(),
        permissions = emptyList(),
    )

    override fun onLoad(context: PluginContext): Result<Unit> = runCatching {
        context.registerPermission(
            Permission.Permission(
                node = "feed_plugin:feed",
                description = "Allows executing /feed",
                default = Permission.PermissionDefault.Allow,
                children = emptyList(),
            )
        ).getOrThrow()

        commands.register(context, listOf("feed", "eat"), "Feeds the player", "feed_plugin:feed") {
            executes { sender, _, _ ->
                val player = sender.asPlayer()
                if (player == null) {
                    sender.sendMessage(Text.TextComponent.text("Only players can execute this command!"))
                    Result.success(0)
                } else {
                    player.use { it.setFoodLevel(20u) }
                    sender.sendMessage(Text.TextComponent.text("Your hunger has been satisfied!"))
                    Result.success(1)
                }
            }
        }
    }
}
```

:::
