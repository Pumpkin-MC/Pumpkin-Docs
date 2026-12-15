# 从 Bukkit 迁移事件

在 Bukkit 中，事件通过创建实现 `Listener` 的类并使用 `@EventHandler` 注解方法来处理。

在 Pumpkin 中，事件处理器是通过 `context.register_event_handler(...)` 显式注册的结构体或对象。Pumpkin 还区分**阻塞**和**非阻塞**事件，以最大限度提高服务器并发性。

---

## 主要区别

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **监听器声明** | 方法上的 `@EventHandler` 注解 | 实现 `EventHandler<E>` trait / 接口 |
| **注册** | `pm.registerEvents(listener, plugin)` | `context.register_event_handler(handler, priority, is_blocking)` |
| **执行模型** | 主线程执行（`EventPriority`） | 可选择**阻塞**（顺序执行/可取消）或**非阻塞**（并发执行） |
| **取消** | `event.setCancelled(true)` | 在阻塞处理器中通过 `event.update(...)` 设置 `cancelled = true` |

---

## Pumpkin 中的阻塞与非阻塞事件

Bukkit 的所有事件处理器都在服务器主线程上顺序执行，而 Pumpkin 允许您指定事件处理器是否为**阻塞**处理器：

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
            join.join_message = TextComponent::text("Welcome to the Pumpkin server!");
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
        // 注册具有普通优先级的阻塞事件处理器
        context.register_event_handler(JoinHandler, EventPriority::Normal, true);
        Ok(())
    }
}
```

```python [Python]
from pumpkin_api import (
    Plugin, PluginMetadata, register_plugin,
    event, server, context
)

class MyPlugin(Plugin):
    def metadata(self) -> PluginMetadata:
        return PluginMetadata(name="join_plugin", version="1.0.0", authors=["Dev"], description="Join event")

    def on_load(self, ctx: context.Context) -> None:
        self.register_event(ctx, event.EventType.PLAYER_JOIN_EVENT, self.on_player_join)

    def on_player_join(self, srv: server.Server, evt: event.PlayerJoinEventData) -> event.PlayerJoinEventData:
        print(f"Player joined!")
        return evt

register_plugin(MyPlugin)
```

:::
