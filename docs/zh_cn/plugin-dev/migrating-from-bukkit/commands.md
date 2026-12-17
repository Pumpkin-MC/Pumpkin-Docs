# 从 Bukkit 迁移命令

在 Bukkit 中，你需要在 `plugin.yml` 中定义命令，再用 `CommandExecutor` 类或 Brigadier 库处理命令。

在 Pumpkin 中，你用**受 Brigadier 启发的命令树**定义命令，再调用 `context.register_command` 注册，无需编写 YAML 配置文件。

---

## 主要区别

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **声明** | 在 `plugin.yml` 的 `commands:` 下声明 | 在代码中使用 `Command::new(...)` 构建 |
| **权限** | 在 `plugin.yml` 中关联，或通过 `player.hasPermission()` 检查 | 在 `register_command()` 期间显式绑定权限节点 |
| **Tab 补全** | 在 `TabCompleter` 中手动匹配字符串 | 基于命令树自动进行客户端 Tab 补全 |
| **子命令** | 手动编写 `if (args[0].equalsIgnoreCase("..."))` | 嵌套的 `Command` 树节点 |

---

## 代码对比：简单命令

对比在 Bukkit 与 Pumpkin 中注册 `/feed` 命令的方式：

### 1. Bukkit 实现（Java）

```java [FeedCommand.java]
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

// 1. 在 plugin.yml 中注册：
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

### 2. Pumpkin 实现

任选一种实现。三个示例都会注册 `/feed` 和别名 `/eat`，检查发送者是否为玩家，等待 `player.set-food-level` 完成后再发送成功消息。Kotlin 示例需要将 `pluginClass` 设为 `example.FeedPlugin`。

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
        // 1. 注册权限节点（替换 plugin.yml 权限）
        context.register_permission(&Permission {
            node: "feed_plugin:feed".to_string(),
            description: "Allows executing /feed".to_string(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        })?;

        // 2. 构建命令树
        let command = Command::new(&["feed".to_string(), "eat".to_string()], "Feeds the player")
            .execute(FeedExecutor);

        // 3. 通过 context 注册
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
