# 事件

你可以让插件响应玩家加入服务器、发送消息等事件。

## 注册事件

在[快速入门](./quick-start)的插件中，从 `pumpkin_api` 额外导入 `text`，并使用以下方法替换 `on_load` 和 `on_player_join`，即可自定义玩家加入时的消息。

```python
def on_load(self, ctx: context.Context) -> None:
    self.register_event(
        ctx, event.EventType.PLAYER_JOIN, self.on_player_join, blocking=True
    )
```

## 事件处理器

处理器只能在本次回调中借用 `event.Event`。使用 `get_player_join()` 读取数据，再用 `set_player_join(data)` 写回。只有阻塞处理器可以修改事件。处理器返回 `None`。

```python
def on_player_join(self, srv: server.Server, evt: event.Event) -> None:
    data = evt.get_player_join()
    data.join_message = text.TextComponent.text(f"Welcome, {data.player.get_name()}!")
    evt.set_player_join(data)
```

## 事件类型

`event.EventType` 枚举列出了所有可用事件。以下是一些常见事件：

- `PLAYER_JOIN`
- `PLAYER_LEAVE`
- `PLAYER_CHAT`
