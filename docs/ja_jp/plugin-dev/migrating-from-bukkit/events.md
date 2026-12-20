# Bukkit からのイベント移行

Bukkit では、イベントは `Listener` を実装するクラスを作成し、メソッドに `@EventHandler` を付けて処理します。

Pumpkin では、イベントハンドラーは `context.register_event_handler(...)` で明示的に登録する構造体またはオブジェクトです。Pumpkin はまた、サーバーの並行性を最大化するために **ブロッキング**イベントと**非ブロッキング**イベントを区別します。

---

## 主な違い

| 機能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **リスナーの宣言** | メソッドへの `@EventHandler` アノテーション | `EventHandler<E>` トレイト / インターフェースの実装 |
| **登録** | `pm.registerEvents(listener, plugin)` | `context.register_event_handler(handler, priority, is_blocking)` |
| **実行モデル** | メインスレッドでの実行 (`EventPriority`) | **ブロッキング**（順次 / キャンセル可能）と**非ブロッキング**（並行）の選択 |
| **キャンセル** | `event.setCancelled(true)` | ブロッキングハンドラー内で `event.update(...)` を使って `cancelled = true` を設定 |

---

## Pumpkin におけるブロッキングイベントと非ブロッキングイベント

すべてのイベントハンドラーがサーバーのメインスレッドで順番に実行される Bukkit とは異なり、Pumpkin ではイベントハンドラーが**ブロッキング**かどうかを指定できます:

```rust
// Registration signature in Rust:
context.register_event_handler(handler, priority, is_blocking);
```

- **ブロッキング (`is_blocking = true`)**: 優先度順に順次実行されます。イベントデータを変更したり（例: 参加メッセージの編集）、イベントをキャンセルしたりできます。
- **非ブロッキング (`is_blocking = false`)**: ワーカースレッドをまたいで並行に実行されます。キャンセルが不要なログ、メトリクス、外部への通知などに適しています。

---

## コード比較: プレイヤー参加イベント

### 1. Bukkit での実装 (Java)

```java [JoinListener.java]
public class JoinListener implements Listener {
    @EventHandler(priority = EventPriority.NORMAL)
    public void onPlayerJoin(PlayerJoinEvent event) {
        Player player = event.getPlayer();
        event.setJoinMessage("Welcome " + player.getName() + " to the server!");
    }
}

// In JavaPlugin:
// getServer().getPluginManager().registerEvents(new JoinListener(), this);
```

### 2. Pumpkin での実装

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
        // Register blocking event handler with Normal priority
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
