# Events

Events let your plugin respond when something happens on the server. To try
these examples, use the script plugin from the [Quick Start](./quick-start)
and replace its `main.py`.

## Listening for an event

Call `listen` in `on_load`. The SDK can infer the event from the function
name: `on_player_join` listens for `EventType.PLAYER_JOIN`.

```python [main.py]
from pumpkin_api.simple import listen


def on_load():
    listen(on_player_join)


def on_player_join(event):
    event.join_message = f"Welcome, {event.player.name}!"
```

The listener takes one argument. Read fields such as `event.player`, or use
`event.server` to access the server. An `async def` listener can also
`await` server operations.

## Choosing and changing an event

Pass an `EventType` explicitly when the callback has a different name.
This example handles `!ping` without broadcasting it as chat:

```python [main.py]
from pumpkin_api.simple import EventType, listen


def on_load():
    listen(EventType.PLAYER_CHAT, reply_to_ping)


def reply_to_ping(event):
    if event.message == "!ping":
        event.cancel()
        event.player.send_message("Pong!")
```

Listeners are blocking by default. Assign fields directly or call
`event.cancel()` to stop a cancellable event. The SDK passes edits back to
Pumpkin when the callback finishes. Not every event can be cancelled:
check for a `cancelled` field in its event record. You do not need to return the event.
Pumpkin determines which edits take effect. For a listener that only
observes the event, pass `blocking=False`. Use `priority=` with a `Priority`
value to change its priority from `Priority.NORMAL`.

Use the event and its resources within the callback. For low-level fields
or variants, `event.raw` exposes the generated binding. Use its getter and
setter directly when editing raw data; avoid mixing raw and wrapper edits.

## Protecting blocks

Replace `main.py` with this example to prevent all block breaks handled by
the listener:

```python [main.py]
from pumpkin_api.simple import listen


def on_load():
    listen(on_block_break)


def on_block_break(event):
    event.cancel()
```

To protect just part of a world, check `event.target_world` and
`event.block_pos` before calling `cancel()`.

## Finding event names and fields

| Listener name | Common fields |
| --- | --- |
| `on_player_join` | `player`, `join_message` |
| `on_player_chat` | `player`, `message`, `recipients`, `cancelled` |
| `on_block_break` | `target_world`, `block_pos`, `player` (can be `None`), `cancelled` |
| `on_inventory_click` | `window_type`, `slot`, `clicked_item`, `cancelled` |
| `on_inventory_close` | `player`, `window_type` (no `cancelled` field) |

For the full list, see the `event-type` enum and the corresponding
`*-event` records in [the SDK's WIT event definitions](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/432e61d3891e5d9845d92c3df173c2c1e28c3277/event.wit).
WIT names use hyphens; Python uses underscores, for example `block-pos`
becomes `event.block_pos`.

## Class-based plugins

In a [class-based plugin](./basic-logic#class-based-plugins), register a
listener with `self.register_event(ctx, event.EventType.PLAYER_JOIN, handler)`.
The handler receives the raw server and event resources. To change the
event, read its record with `get_player_join()` and pass the edited record
to `set_player_join()`.
