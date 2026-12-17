# Migrating from plugin API v0.1 to v0.2

If your plugin only registers commands, try rebuilding it with the new SDK first. Calls like `player.hasPermission(...)` still work. If you listen for events, [search for `_event`](#event-names) in your source. You'll usually find two places to edit per handler.

Already building successfully? Check [handles you save for later](#saved-handles). That change is easy to miss because the old code still compiles.

## Which SDK revision supports WIT 0.2?

Open `src/bindings/plugin.wit` in your copy of `pumpkin-api-zig`. Look for `package pumpkin:plugin@0.2.0;`.

Use Zig SDK [`v0.3.0`](https://github.com/Pumpkin-MC/pumpkin-api-zig/tree/v0.3.0) for the `pumpkin:plugin@0.2.0` API. The SDK fetches [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) automatically.

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

The older **Zig package tags `v0.2.x`** target the v0.1 plugin API. If you pinned one of them, update the dependency in `build.zig.zon`. You can leave your plugin’s `metadata.version` unchanged.

For a local checkout next to your plugin, replace the `pumpkin_api_zig` entry under `.dependencies` with this line.

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

For a published package, follow [Quick Start](./quick-start) and pick a release that lists the WIT revision your server uses. The examples here use Zig 0.17.1, `wasm-tools` and [WIT `6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58).

### Do I need to change my build script?

If you use `pumpkin_api.addPlugin`, keep it. You can also keep `pumpkin_api.target(b)` for dependencies and `pumpkin.register` in your plugin.

If you package the component yourself, remove the step that adds the Preview 2 reactor. Zig still targets `wasm32-wasi`. The SDK now adapts the standard library's Preview 1 calls to WASI Preview 3. Your server needs to provide Preview 3.

## Event names lost the `_event` suffix {#event-names}

Change the registration and the handler parameter together.

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

The same change applies to `pumpkin.on(ctx, .player_join, joined, .{})`. If you use the generated records directly, their names changed too.

| v0.1 | v0.2 |
| --- | --- |
| `.player_chat_event` | `.player_chat` |
| `.block_break_event` | `.block_break` |
| `pumpkin.event.PlayerJoinEventData` | `pumpkin.event.PlayerJoinEvent` |

Prefer `pumpkin.EventData(.player_join)` in a handler. Zig infers the record from the tag. If you used to switch on the raw event union, register a handler for each tag instead. The SDK reads the matching payload from the host's event resource. You'll find the fields in `src/bindings/pumpkin/event.zig`.

## Which command event should I use?

If your old `.player_command_send_event` handler checked `ev.command` or set `ev.cancelled`, change the registration **and** the parameter to `.player_command_preprocess`. A simple rename to `.player_command_send` gives you a different event.

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

Try this on a test server. Enter `/oldspawn` and then `/oldspawn home`. Only the exact first command is cancelled. The handler receives the command without the usual leading slash.

To hide a suggestion, use `.player_command_send` instead. Its `ev.commands` contains the names sent to the client. You can remove names, but adding names has no effect. Players can still type a hidden command. Enforce permissions in the command itself.

### When does Pumpkin see my edits?

With the default `.blocking = true`, the SDK reads the record, calls your handler and writes it back as soon as the handler returns, even if you changed nothing. With `.blocking = false`, it skips the setter. Use that for logging. A later task cannot cancel the command.

If you construct event records in tests, check `.block_break` for the new `target_world` field. For `.player_interact`, check `hand` and unwrap `clicked_face` only when present.

## Three calls worth searching for

Drop the server argument from **command sender** permission checks. A player's `player.hasPermission(node)` call stays the same.

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` now returns a boolean. A true result means the server queued the packet. The client could still disconnect before reaching the destination. If you only care about sending the request, explicitly discard the result with `_ =`.

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

Keep world age signed when storing it. If your file format needs `u64`, decide how to handle negative values before converting.

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` was removed

For a plain announcement, change one line.

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

For chat with a sender, use `server.broadcastMessage(message, sender)`. The call takes ownership of [both text components](./text). If your plugin also runs a TCP server, leave `net.Listener.broadcast` alone. It still writes to connected clients.

## Saving a player from an event {#saved-handles}

Two seconds after joining, a player might already be offline. Keeping a handle won't tell you whether they're still connected.

If you keep the original `ev.player` with `ev.player.keep()`, the SDK uses a fresh handle to write the event back. Call `deinit()` when you're done with the retained player. Other handles in the event still transfer to Pumpkin.

Pass the UUID to the timer and look up the player when you need them.

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

Try disconnecting during those two seconds. `getPlayerByUuid` returns `null` and the task exits quietly. If you're saving the text of a chat message, [copy the bytes](./memory) too. Copying a slice only copies its pointer and length.

### Can I cancel an event from a task?

No. Decide whether to cancel the event before the blocking handler returns. With `.blocking = false`, Pumpkin ignores your edits altogether. Use a task for work that can happen afterwards, like recording a moderation action.

### What can wait until the next tick?

Tell a player on join whether they have permission to use `/gamemode`. Pass their UUID to the task and start the check there. Look up the player again before sending the reply in case they disconnected.

```zig
fn scheduleCheck(player: pumpkin.Player) void {
    _ = pumpkin.tasks.after(.fromTicks(1), checkPermission, player.getId());
}

fn checkPermission(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    const pending = player.hasPermissionAsync("minecraft:command.gamemode");
    pumpkin.tasks.then(pending, reply, .{ .server = server, .id = id });
}

fn reply(allowed: bool, data: anytype) void {
    const player = data.server.getPlayerByUuid(data.id) orelse return;
    const text = if (allowed) "You can use /gamemode" else "You do not have permission to use /gamemode";
    player.sendSystemMessage(pumpkin.msg.plain(text), false);
}
```

Call `scheduleCheck(ev.player)` from the join handler. Test with and without the permission, then disconnect before the reply. The last lookup should simply return `null`. For a decision that must affect the current event, call `player.hasPermission` in the blocking handler instead.

If you see `error.Consumed`, check whether you passed the same operation to `tasks.then` and `wait()`. A copy shares the result. A call to `http.getAsync` needs `http.outbound` and starts when attached to the task. See [async calls](./async).

## Do I have to use async?

No. Keep `player.hasPermission(node)` if you need the answer to decide whether a command can run. When two checks are independent, [start both before waiting](./async). For a reply that can arrive later, pass a UUID to `tasks.after` and call `tasks.then` inside the task.

If you're moving a web request out of a command, there's one more change. Scheduling `http.get` only postpones the blocking call. `http.getAsync` lets the task yield and uses the host's TLS settings. Request `http.outbound` for that path. The [synchronous client](./networking) still uses sockets and a CA file.

## Other changes to check

- **Items.** Replace manual component copying with `item.copy(stack)`. Use `item.canStack(a, b)` if you'll use both stacks again. The raw `a.isSimilar(b)` consumes `b`.
- **Packets.** Compare your switches with the regenerated Java and Bedrock types. `ctx.registerJavaVersions` takes Java version values. `ctx.registerBedrockVersions` takes protocol numbers.
- **Commands.** If you change the command tree at runtime, call `ctx.reloadCommandsForEveryone()` to refresh it for players already online.
- **GameTest.** [Check the registration result](./gametest) before using the builder. Some hosts expose the interface but return an error.

## My plugin builds, but Pumpkin won't load it

Build the component and check its imports. Use your plugin’s filename. If you already copied it to the server, run the same two `wasm-tools` commands on the copy in `plugins/`.

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Look for imports such as `pumpkin:plugin/event@0.2.0` and `wasi:cli/environment@0.3.0`. If you see Pumpkin `@0.1.0`, check which dependency Zig resolved and whether the server still has an older copy. If the versions look right but Pumpkin reports a different API iteration, compare the WIT revisions. Development builds can change a record without changing the package version.

Before replacing a working installation, back up the component, configuration and `plugins/data/<plugin-name>/`. Try the upgrade with an existing profile on a test server. Keep the plugin name and [store format](./player-data) unchanged so you can tell whether the same file was read. Restart once more and check that new data survived. If you roll back, restore the matching server, plugin and data together.
