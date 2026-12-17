# Writing an Event Handler

Event handlers are one of the main functions of plugins. They allow a plugin to tap into the
internal workings of the server and alter its behavior to perform some other action. For a
simple example, we will implement a handler for the `PlayerJoinEvent` and the `PlayerLeaveEvent`.

## Implementing an Event

Individual event handlers are just structs which implement the `EventHandler<E>` trait (where `E` is a specific event, such as `PlayerJoinEvent`).

### What are blocking events?

The Pumpkin plugin event system differentiates between two types of events: blocking and non-blocking. Each have their benefits:

#### Blocking events

```diff
Pros:
+ Can modify the event (like editing the join message)
+ Can cancel the event
+ Have a priority system
Cons:
- Are executed in sequence
- Can slow down the server if not implemented well
```

#### Non-blocking events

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

### Writing a handler

Since our main aim here is to change the welcome message that the player sees when they join a server, we will be choosing the blocking event type with a normal priority.

In [the basic plugin](./basic-logic), replace the imports and add the following handler above `struct HelloPlugin;`.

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

`handle` borrows the live event through `EventRef` for the duration of the callback. `get` reads the data, `set` writes it, and `update` does both with a synchronous closure. Only a blocking handler can write. Attempts to write in a non-blocking handler return `EventAccessError`.

### Registering the handler

Replace `on_load` in `impl Plugin for HelloPlugin`. The last argument enables blocking mode. Registration returns a handler ID immediately.

```rust [src/lib.rs]
async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
    info!("Hello from the example plugin!");
    context.register_event_handler(MyJoinHandler, EventPriority::Normal, true);
    Ok(())
}
```

Rebuild the plugin and join the server. The join message should read “Hello, world!”.

## Adding a leave event

As an exercise for the reader, try adding a PlayerLeaveEvent
