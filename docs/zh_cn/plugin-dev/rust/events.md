# 编写事件处理器

事件处理器是插件的主要功能之一。它们允许插件接入服务器的内部运作，
改变服务器行为以执行其他操作。作为一个简单示例，我们将为 `PlayerJoinEvent`
和 `PlayerLeaveEvent` 实现处理器。

## 实现事件

单个事件处理器只是实现了 `EventHandler<E>` trait 的结构体（其中 `E` 是具体的事件，例如 `PlayerJoinEvent`）。

### 什么是阻塞事件？

Pumpkin 插件事件系统区分两种事件：阻塞事件和非阻塞事件。两者各有优势：

#### 阻塞事件

```diff
优点：
+ 可以修改事件（例如编辑加入消息）
+ 可以取消事件
+ 具有优先级系统
缺点：
- 按顺序执行
- 如果实现不当，可能会降低服务器速度
```

#### 非阻塞事件

```diff
优点：
+ 并发执行
+ 在所有阻塞事件完成后执行
+ 仍可读取事件并据此行动（例如向玩家发送消息）
缺点：
- 无法修改或取消事件
- 没有优先级系统
- 对事件的控制较少
```

### 编写处理器

由于我们的主要目标是更改玩家加入服务器时看到的欢迎消息，
我们将选择具有普通优先级的阻塞事件类型。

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

**说明**：

- `struct MyJoinHandler;`：事件处理器的结构体。
- `handle` 是 `async` 函数，没有返回值。`EventRef` 提供对当前事件的访问：`get` 读取事件，`set` 替换事件，`update` 读取事件、应用闭包后再写回。
- 只有阻塞处理器可以修改事件。在非阻塞处理器中，`set` 和 `update` 会返回 `EventAccessError`。我们会将这个处理器注册为阻塞处理器，因此更新会生效。

### 注册处理器

编写好事件处理器后，我们需要让插件使用它。只需在 `on_load` 方法中添加一行代码即可：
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
现在，如果我们构建插件并加入服务器，应该会看到“Hello, World!”消息！

## 添加离开事件

作为留给读者的练习，请尝试添加 PlayerLeaveEvent。
