# イベントハンドラーの記述

イベントハンドラーはプラグインの主要な機能の 1 つです。プラグインがサーバーの内部動作に介入し、
動作を変更して別の処理を行えるようにします。簡単な例として、
`PlayerJoinEvent` と `PlayerLeaveEvent` のハンドラーを実装します。

## イベントの実装

個々のイベントハンドラーは、`EventHandler<E>` トレイトを実装する単なる構造体です（`E` は `PlayerJoinEvent` のような特定のイベント）。

### ブロッキングイベントとは？

Pumpkin のプラグインイベントシステムは、ブロッキングと非ブロッキングの 2 種類のイベントを区別します。それぞれに利点があります:

#### ブロッキングイベント

```diff
Pros:
+ Can modify the event (like editing the join message)
+ Can cancel the event
+ Have a priority system
Cons:
- Are executed in sequence
- Can slow down the server if not implemented well
```

#### 非ブロッキングイベント

```diff
Pros:
+ Are executed concurrently
+ Are executed after all blocking events finish
+ Can still read the event and act on it (like sending the player a message)
Cons:
- Cannot modify or cancel the event
- Have no priority system
- Allow for less control over the event
```

### ハンドラーの記述

ここでの主な目的は、プレイヤーがサーバーに参加したときに表示されるウェルカムメッセージを変更することなので、
通常の優先度を持つブロッキングイベントを選びます。

:::code-group

```rust [lib.rs]
// [!code ++:13]
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    events::{EventHandler, EventPriority, EventRef, PlayerJoinEvent},
    text::TextComponent,
};
use tracing::*;

struct MyJoinHandler;
impl EventHandler<PlayerJoinEvent> for MyJoinHandler {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        let _ = event.update(|join| join.join_message = TextComponent::text("Hello, world!"));
    }
}
```

:::

**説明**:

- `struct MyJoinHandler;`: イベントハンドラー用の構造体です
- `handle` は `async` で、何も返しません。`EventRef` を使うとライブイベントにアクセスできます。`get` は読み取り、`set` は置き換え、`update` は読み取ってクロージャを適用してから書き戻します。
- イベントを変更できるのはブロッキングハンドラーのみです。非ブロッキングハンドラーでは、`set` と `update` は `EventAccessError` を返します。このハンドラーはブロッキングとして登録するので、更新は反映されます。

### ハンドラーの登録

イベントハンドラーを書いたので、プラグインにそれを使うよう伝える必要があります。`on_load` メソッドに 1 行追加するだけです:
:::code-group

```rust [lib.rs]
struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        // ...
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Hello from the example plugin!");
        context.register_event_handler(MyJoinHandler, EventPriority::Normal, true);
        Ok(())
    }

    async fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Example plugin unloaded. Goodbye!");
        Ok(())
    }
}
```

:::
プラグインをビルドしてサーバーに参加すると、「Hello, World!」というメッセージが表示されるはずです！

## 退出イベントの追加

読者の演習として、PlayerLeaveEvent を追加してみてください
