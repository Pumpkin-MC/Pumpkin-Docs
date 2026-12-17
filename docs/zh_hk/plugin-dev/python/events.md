# 事件

你可以讓插件回應玩家加入伺服器、傳送訊息等事件。

## 註冊事件

在[快速入門](./quick-start)的插件中，從 `pumpkin_api` 額外匯入 `text`，並使用以下方法替換 `on_load` 和 `on_player_join`，即可自訂玩家加入時的訊息。

```python
def on_load(self, ctx: context.Context) -> None:
    self.register_event(
        ctx, event.EventType.PLAYER_JOIN, self.on_player_join, blocking=True
    )
```

## 事件處理器

處理器只能在本次回調中借用 `event.Event`。使用 `get_player_join()` 讀取資料，再用 `set_player_join(data)` 寫回。只有阻塞處理器可以修改事件。處理器返回 `None`。

```python
def on_player_join(self, srv: server.Server, evt: event.Event) -> None:
    data = evt.get_player_join()
    data.join_message = text.TextComponent.text(f"Welcome, {data.player.get_name()}!")
    evt.set_player_join(data)
```

## 事件類型

`event.EventType` 列舉列出了所有可用事件。以下是一些常見事件：

- `PLAYER_JOIN`
- `PLAYER_LEAVE`
- `PLAYER_CHAT`
