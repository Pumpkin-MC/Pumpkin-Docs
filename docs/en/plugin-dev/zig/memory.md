# Handles and Memory

Your callbacks receive strings, lists, records and handles from the plugin API. A handle refers to something that lives in the server, such as a `Player`, a `World` or an `ItemStack`. All of these are cleaned up automatically when the callback returns, so a plugin doesn't leak memory or handles by accident.

## How Long Things Live

Treat the end of the callback as the latest point you can use its data. A handle can become invalid sooner if you transfer ownership. That includes event data, command arguments, return values of API calls, strings such as `player.getName()`, slices such as `server.getAllPlayers()`, and handles.

Inside the callback you can use all of it freely. What doesn't work is saving it in a global and using it in a later callback, because by then the memory has been reused and the handle released.

## Saving a Player for Later

If you keep the original `ev.player` with `ev.player.keep()`, the SDK uses a fresh handle to write the event back. Call `deinit()` when you're done with the retained player. Other handles in the event still transfer to Pumpkin. For delayed messages, look up the player by UUID in case they disconnected.

<!-- #region example -->
```zig
var host_id: ?pumpkin.uuid.Uuid = null;

fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    if (host_id == null) host_id = ev.player.getId();
}

fn notify(server: pumpkin.Server) void {
    const id = host_id orelse return;
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Ready"), false);
}
```
<!-- #endregion example -->

Some functions take ownership of a handle you pass in, `player.openGui(gui)` for example. Their documentation says "Consumes", and the handle shouldn't be used or released after the call.

## Keeping Data

Strings and slices from the API live in a memory arena that is reset after every callback. To keep one, copy it into memory that outlives the callback. `pumpkin.abi.heap` is an allocator for that:

```zig
var last_message: ?[]const u8 = null;

fn onChat(_: pumpkin.Server, ev: *pumpkin.EventData(.player_chat)) void {
    const copy = pumpkin.abi.heap.dupe(u8, ev.message) catch return;
    if (last_message) |old| pumpkin.abi.heap.free(old);
    last_message = copy;
}
```

For memory you only need during the callback, use `pumpkin.abi.arena()`. It is reset together with everything else when the callback returns, so you never free it yourself.

## Callbacks During API Calls

An API call can run another callback of your plugin before it returns. `player.openGui`, for example, first closes the screen the player has open, and that fires `inventory_close` while `openGui` is still running.

Memory and handles stay correct when this happens, because the inner callback only cleans up what it received itself. Your own state, however, can change during the call. Don't hold on to a pointer into one of your own maps or lists across an API call if one of your callbacks could change that map or list in the meantime.

## Ownership in the Helpers

Even when you own a player handle, `player.getName()` returns text from the current callback’s arena. Copy the string separately if it is needed later. Copying a handle into another Zig variable also does not clone the underlying server object.

| Value | Lifetime to account for |
| --- | --- |
| A UUID or integer in task or callback data | Copied by value. |
| A slice inside task data | Only its pointer and length are copied; its contents must outlive the task. |
| Menu icons, prompt labels and message spans | Consumed or built synchronously; stack arrays must remain valid until the opening call returns. |
| `menu.items(player)` | Owned by the menu; available through its `on_close` callback. |
| `config.value` strings and slices | Until another parsed value is installed or `deinit` runs, even if a defaults write fails after loading. |
| `store.allocator(entry)` allocations | Until that entry is removed or evicted. Look up its entry again in each callback. |
| HTTP bodies and socket callback data | Copy into owned memory before retaining them. |

For a durable menu or prompt flow, store UUIDs and application data instead of callback handles. A new menu can invoke the previous menu's close handler before `menu.open` returns, so record which page the new menu represents only after opening it. The [vault example](./menus#a-vault-with-pages) uses this ordering.

The plugin's heap is not automatically reset after a callback. Free your allocations when their owner is done; use `abi.arena()` for temporary work and a store's allocator for strings that belong to a stored entry. Never deinitialize a handle after passing it to an API documented as consuming it.

## Owned Handles and Suspended Tasks

For an independently owned handle such as `ctx.getServer()`, `keep()` removes it from automatic cleanup. Pair it with `deinit()` when finished, as in the [TCP listener](./networking#a-tcp-server). This cannot extend a host loan or duplicate a consumed resource. Use the server passed to each task invocation.

An [async task](./async) retains its arena across its own continuations. A separate task starts a fresh lifetime. Never pass a pending operation from an event to a later task. Start it inside the task and transfer it once to `tasks.then`.
