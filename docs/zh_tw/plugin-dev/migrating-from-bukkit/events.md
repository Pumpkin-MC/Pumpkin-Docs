# 從 Bukkit 遷移事件

在 Bukkit 中，你需要編寫一個實作 `Listener` 的類別，再用 `@EventHandler` 標註處理事件的方法。

在 Pumpkin 中，你需要呼叫 `context.register_event_handler(...)`，將結構體或物件註冊為事件處理器。為提高伺服器的併發能力，Pumpkin 區分**阻塞**和**非阻塞**兩種處理方式。

---

## 主要區別

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **監聽器宣告** | 方法上的 `@EventHandler` 註解 | 實現 `EventHandler<E>` trait / 介面 |
| **註冊** | `pm.registerEvents(listener, plugin)` | `context.register_event_handler(handler, priority, is_blocking)` |
| **執行模型** | 主執行緒執行（`EventPriority`） | 可選擇**阻塞**（順序執行/可取消）或**非阻塞**（併發執行） |
| **取消** | `event.setCancelled(true)` | 在阻塞處理器中用 `event.update(...)` 設定 `cancelled = true` |

---

## Pumpkin 中的阻塞與非阻塞事件

Bukkit 在伺服器主執行緒上依次執行事件處理器。使用 Pumpkin 時，你可以指定處理器是否**阻塞**：

```rust
// Rust 中的註冊簽名：
context.register_event_handler(handler, priority, is_blocking);
```

- **阻塞（`is_blocking = true`）**：按優先順序依序執行。可以修改事件資料（例如編輯加入訊息）或取消事件。
- **非阻塞（`is_blocking = false`）**：在工作執行緒上併發執行。非常適合日誌記錄、指標收集或無需取消事件的外部通知。

---

## 程式碼對比：玩家加入事件

### 1. Bukkit 實現（Java）

```java [JoinListener.java]
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.player.PlayerJoinEvent;

public class JoinListener implements Listener {
    @EventHandler(priority = EventPriority.NORMAL)
    public void onPlayerJoin(PlayerJoinEvent event) {
        Player player = event.getPlayer();
        event.setJoinMessage("Welcome " + player.getName() + " to the server!");
    }
}

// 在 JavaPlugin 中：
// getServer().getPluginManager().registerEvents(new JoinListener(), this);
```

### 2. Pumpkin 實現

::: code-group

```rust [Rust]
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    events::{EventHandler, EventPriority, EventRef, PlayerJoinEvent},
    text::TextComponent,
};

struct JoinHandler;

impl EventHandler<PlayerJoinEvent> for JoinHandler {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        let _ = event.update(|join| {
            let name = join.player.get_name();
            join.join_message = TextComponent::text(&format!("Welcome {name} to the server!"));
        });
    }
}

pub struct MyPlugin;

impl Plugin for MyPlugin {
    fn new() -> Self { MyPlugin }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "join_plugin".into(),
            version: "1.0.0".into(),
            authors: vec!["Developer".into()],
            description: "Join event handler".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        context.register_event_handler(JoinHandler, EventPriority::Normal, true);
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(MyPlugin);
```

```python [Python]
from pumpkin_api import Plugin, context, event, metadata, register_plugin, server, text

PluginMetadata = metadata.PluginMetadata


class MyPlugin(Plugin):
    def metadata(self) -> PluginMetadata:
        return PluginMetadata(
            name="join_plugin", version="1.0.0", authors=["Dev"],
            description="Join event", dependencies=[], permissions=[],
        )

    def on_load(self, ctx: context.Context) -> None:
        self.register_event(
            ctx, event.EventType.PLAYER_JOIN, self.on_player_join, blocking=True
        )

    def on_player_join(self, srv: server.Server, evt: event.Event) -> None:
        data = evt.get_player_join()
        name = data.player.get_name()
        data.join_message = text.TextComponent.text(f"Welcome {name} to the server!")
        evt.set_player_join(data)


register_plugin(MyPlugin)
```

:::
