# 編寫事件處理器

事件處理器讓插件可以在伺服器觸發事件時執行操作，改變伺服器的行為。
下面以 `PlayerJoinEvent`
和 `PlayerLeaveEvent` 為例，介紹如何編寫處理器。

## 實現事件

每個事件處理器都是一個實現了 `EventHandler<E>` trait 的結構，其中 `E` 表示具體的事件類型，例如 `PlayerJoinEvent`。

### 什麼是阻塞事件？

Pumpkin 支援阻塞和非阻塞兩種事件處理方式：

#### 阻塞事件

```diff
優點：
+ 可以修改事件（例如編輯加入訊息）
+ 可以取消事件
+ 具有優先順序系統
缺點：
- 按順序執行
- 如果實現不當，可能會降低伺服器速度
```

#### 非阻塞事件

```diff
優點：
+ 併發執行
+ 在所有阻塞事件完成後執行
+ 可以讀取事件並執行傳送訊息等操作
缺點：
- 無法修改或取消事件
- 沒有優先順序系統
- 對事件的控制較少
```

### 編寫處理器

要修改玩家加入伺服器時看到的歡迎訊息，
請註冊一個優先順序為普通的阻塞處理器。

在[基礎插件](./basic-logic)中替換匯入語句，並在 `struct HelloPlugin;` 前新增下列處理器。

```rust [src/lib.rs]
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    events::{EventHandler, EventPriority, EventRef, PlayerJoinEvent},
    text::TextComponent,
};
use tracing::*;

struct MyJoinHandler;
impl EventHandler<PlayerJoinEvent> for MyJoinHandler {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        if let Err(err) = event.update(|join| {
            join.join_message = TextComponent::text("Hello, world!");
        }) {
            warn!("Could not update join message: {err}");
        }
    }
}
```

`handle` 透過 `EventRef` 借用當前事件，借用僅在回調期間有效。`get` 讀取資料，`set` 寫回資料，`update` 使用同步閉包完成讀寫。只有阻塞處理器可以寫入，非阻塞處理器寫入時會返回 `EventAccessError`。

### 註冊處理器

替換 `impl Plugin for HelloPlugin` 中的 `on_load`。最後一個參數啟用阻塞模式。註冊時會立即返回處理器 ID。

```rust [src/lib.rs]
async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
    info!("Hello from the example plugin!");
    context.register_event_handler(MyJoinHandler, EventPriority::Normal, true);
    Ok(())
}
```

重新構建插件並加入伺服器。你應該會看到歡迎訊息「Hello, world!」。

## 新增離開事件

作為練習，試著為 PlayerLeaveEvent 新增一個處理器。
