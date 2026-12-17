# 從 Bukkit 遷移指令

在 Bukkit 中，你需要在 `plugin.yml` 中定義指令，再用 `CommandExecutor` 類別或 Brigadier 函式庫處理指令。

在 Pumpkin 中，你用**受 Brigadier 啟發的指令樹**定義指令，再呼叫 `context.register_command` 註冊，不必編寫 YAML 設定檔。

---

## 主要區別

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **宣告** | 在 `plugin.yml` 的 `commands:` 下宣告 | 在程式碼中使用 `Command::new(...)` 建構 |
| **權限** | 在 `plugin.yml` 中關聯，或透過 `player.hasPermission()` 檢查 | 在 `register_command()` 期間顯式綁定權限節點 |
| **Tab 自動完成** | 在 `TabCompleter` 中手動匹配字串 | 基於指令樹自動進行用戶端 Tab 自動完成 |
| **子指令** | 手動編寫 `if (args[0].equalsIgnoreCase("..."))` | 巢狀的 `Command` 樹節點 |

---

## 程式碼對比：簡單指令

對比在 Bukkit 與 Pumpkin 中註冊 `/feed` 指令的方式：

### 1. Bukkit 實現（Java）

```java [FeedCommand.java]
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

// 1. 在 plugin.yml 中註冊：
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

### 2. Pumpkin 實現

任選一種實現。三個範例都會註冊 `/feed` 和別名 `/eat`，檢查傳送者是否為玩家，等待 `player.set-food-level` 完成後再傳送成功訊息。Kotlin 範例需要將 `pluginClass` 設為 `example.FeedPlugin`。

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
        // 1. 註冊權限節點（替換 plugin.yml 權限）
        context.register_permission(&Permission {
            node: "feed_plugin:feed".to_string(),
            description: "Allows executing /feed".to_string(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        })?;

        // 2. 建構指令樹
        let command = Command::new(&["feed".to_string(), "eat".to_string()], "Feeds the player")
            .execute(FeedExecutor);

        // 3. 透過 context 註冊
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
