# Events

Events allow your plugin to respond to actions occurring on the server, such as players joining or messages being sent.

## Registering an Event

In the [quick start](./quick-start) plugin, add `text` to the imports from `pumpkin_api`. Replace `on_load` and `on_player_join` with the following methods to customize the join message.

```python
def on_load(self, ctx: context.Context) -> None:
    self.register_event(
        ctx, event.EventType.PLAYER_JOIN, self.on_player_join, blocking=True
    )
```

## Event Handlers

The handler borrows an `event.Event` for the duration of the callback. Read the join data with `get_player_join()` and write it back with `set_player_join(data)`. Only blocking handlers may write changes. A handler returns `None`.

```python
def on_player_join(self, srv: server.Server, evt: event.Event) -> None:
    data = evt.get_player_join()
    data.join_message = text.TextComponent.text(f"Welcome, {data.player.get_name()}!")
    evt.set_player_join(data)
```

## Event Types

The `event.EventType` enum contains all available events. Some common events include:

- `PLAYER_JOIN`
- `PLAYER_LEAVE`
- `PLAYER_CHAT`
