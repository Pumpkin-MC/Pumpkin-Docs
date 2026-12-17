# 编写事件处理器

事件处理器让插件可以在服务器触发事件时执行操作，改变服务器的行为。
下面以 `PlayerJoinEvent`
和 `PlayerLeaveEvent` 为例，介绍如何编写处理器。

## 实现事件

每个事件处理器都是一个实现了 `EventHandler<E>` trait 的结构体，其中 `E` 表示具体的事件类型，例如 `PlayerJoinEvent`。

### 什么是阻塞事件？

Pumpkin 支持阻塞和非阻塞两种事件处理方式：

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
+ 可以读取事件并执行发送消息等操作
缺点：
- 无法修改或取消事件
- 没有优先级系统
- 对事件的控制较少
```

### 编写处理器

要修改玩家加入服务器时看到的欢迎消息，
请注册一个优先级为普通的阻塞处理器。

在[基础插件](./basic-logic)中替换导入语句，并在 `struct HelloPlugin;` 前添加下列处理器。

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

`handle` 通过 `EventRef` 借用当前事件，借用仅在回调期间有效。`get` 读取数据，`set` 写回数据，`update` 使用同步闭包完成读写。只有阻塞处理器可以写入，非阻塞处理器写入时会返回 `EventAccessError`。

### 注册处理器

替换 `impl Plugin for HelloPlugin` 中的 `on_load`。最后一个参数启用阻塞模式。注册时会立即返回处理器 ID。

```rust [src/lib.rs]
async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
    info!("Hello from the example plugin!");
    context.register_event_handler(MyJoinHandler, EventPriority::Normal, true);
    Ok(())
}
```

重新构建插件并加入服务器。你应该会看到欢迎消息“Hello, world!”。

## 添加离开事件

作为练习，试着为 PlayerLeaveEvent 添加一个处理器。
