# Events

The server fires an event for most of what happens in the game: a player joins, chats, breaks a block, dies. A plugin can listen to any of them, look at the event, change it, or cancel it.

## Listening to events

Events are listed in `pub const events`, with the event's name on the left and the handler on the right:

<!-- #region example -->
```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
    };

    pub const events = .{
        .player_join = onJoin,
        .player_chat = onChat,
        .block_break = onBreak,
    };

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        std.log.info("{s} joined", .{ev.player.getName()});
    }

    fn onChat(_: pumpkin.Server, ev: *pumpkin.EventData(.player_chat)) void {
        if (std.mem.find(u8, ev.message, "spoiler") != null) ev.cancelled = true;
    }

    fn onBreak(_: pumpkin.Server, ev: *pumpkin.EventData(.block_break)) void {
        ev.should_drop = false;
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

Each handler receives the server and a pointer to the event. `pumpkin.EventData(.player_chat)` is the type of that event's data, so the compiler knows which fields it has, and a misspelled event name doesn't compile. The events and their fields are generated into `pumpkin.event`, and completion on `pumpkin.EventData(.` is a quick way to look through them.

## Changing and cancelling events

By default the SDK reads a local event record, then writes the whole record back when your handler returns. [Non-blocking handlers](./runtime#events) skip this step. Most events have a `cancelled` field. Setting it stops the event from happening: the chat message above is never sent, and a cancelled block break leaves the block where it was. Other fields work the same way. The `onBreak` handler above lets the block break but stops it from dropping anything, and `player_join` has a `join_message` you can replace.

## Priority and blocking

A handler can be given options by pairing it with `pumpkin.EventOptions`:

```zig
pub const events = .{
    .player_chat = .{ onChat, pumpkin.EventOptions{ .priority = .high } },
    .player_join = .{ onJoin, pumpkin.EventOptions{ .blocking = false } },
};
```

`priority` is one of `.highest`, `.high`, `.normal`, `.low` and `.lowest`, with `.normal` as the default.

`blocking` decides whether the server waits for the handler. By default it does, which is what allows a handler to change or cancel the event. A non-blocking handler doesn't hold the server up, but any changes it makes are thrown away, so it only suits handlers that just watch, like logging or statistics.

## Registering handlers at runtime

The handlers in `pub const events` are registered before `onLoad` runs. To register one later, or only under some condition, call `pumpkin.on` with the plugin's context:

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.on(ctx, .player_death, onDeath, .{});
}

fn onDeath(_: pumpkin.Server, ev: *pumpkin.EventData(.player_death)) void {
    std.log.info("{s} died", .{ev.player.getName()});
}
```

The last argument takes the same `EventOptions`.

`examples/hello.zig` listens to events and changes the join message.

## Events used by helpers

Initialize helpers in `onLoad` as well as declaring your own events:

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.menu.listen(ctx);
    try pumpkin.prompt.listen(ctx, .{});
}
```

`menu.listen` handles inventory clicks, menu closes and players leaving. `prompt.listen` handles chat and leaving, and registers the command behind clickable choices. They do not replace the handlers in `pub const events`. Keep the prompt's chat handler blocking so captured answers can be cancelled before broadcast; a non-blocking handler cannot make answers private.

Event values still have [callback lifetimes](./memory). Copy text you keep, and pass a player's UUID to a [task](./scheduling) rather than saving the event pointer or its `Player` handle.

## Event resources in v0.2

Both `events` and `pumpkin.on` use a borrowed event resource. The SDK reads the typed record, calls the handler and writes the record back for blocking registrations. If you keep the original `ev.player` with `ev.player.keep()`, the SDK uses a fresh handle to write the event back. Call `deinit()` when you're done with the retained player. Other handles in the event still transfer to Pumpkin.

For a delayed notification, copy the player's UUID and use `server.getPlayerByUuid` inside a new task. The [migration guide](./migration#saved-handles) shows the two callbacks. Finish event edits before scheduling any work that depends on them.
