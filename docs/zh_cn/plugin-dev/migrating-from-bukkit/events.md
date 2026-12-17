# 从 Bukkit 迁移事件

在 Bukkit 中，你需要编写一个实现 `Listener` 的类，再用 `@EventHandler` 标注处理事件的方法。

在 Pumpkin 中，你需要调用 `context.register_event_handler(...)`，将结构体或对象注册为事件处理器。为提高服务器的并发能力，Pumpkin 区分**阻塞**和**非阻塞**两种处理方式。

---

## 主要区别

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **监听器声明** | 方法上的 `@EventHandler` 注解 | 实现 `EventHandler<E>` trait / 接口 |
| **注册** | `pm.registerEvents(listener, plugin)` | `context.register_event_handler(handler, priority, is_blocking)` |
| **执行模型** | 主线程执行（`EventPriority`） | 可选择**阻塞**（顺序执行/可取消）或**非阻塞**（并发执行） |
| **取消** | `event.setCancelled(true)` | 在阻塞处理器中用 `event.update(...)` 设置 `cancelled = true` |

---

## Pumpkin 中的阻塞与非阻塞事件

Bukkit 在服务器主线程上依次执行事件处理器。使用 Pumpkin 时，你可以指定处理器是否**阻塞**：

```rust
// Rust 中的注册签名：
context.register_event_handler(handler, priority, is_blocking);
```

- **阻塞（`is_blocking = true`）**：按优先级顺序依次执行。可以修改事件数据（例如编辑加入消息）或取消事件。
- **非阻塞（`is_blocking = false`）**：在工作线程上并发执行。非常适合日志记录、指标收集或无需取消事件的外部通知。

---

## 代码对比：玩家加入事件

### 1. Bukkit 实现（Java）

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

### 2. Pumpkin 实现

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
