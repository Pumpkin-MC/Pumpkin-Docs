# Sync and Async Calls

Can this player use `/time` or `/weather`? Pumpkin checks a separate permission for each command. You can start both checks together because neither depends on the other. If you only need one answer right away, use `player.hasPermission(node)`.

| Form | When work starts | How you receive the result |
| --- | --- | --- |
| `player.hasPermission(node)` | Immediately | The call returns a `bool`. |
| `player.hasPermissionAsync(node)` | Immediately | Consume one `pumpkin.abi.Pending(bool)`. |
| `pumpkin.files.readAsync(path, limit)` or `pumpkin.http.getAsync(url, options)` | When attached to a task | The continuation receives an error union. |

Only async WIT imports get both direct and `Async` methods. Check the generated signature. A synchronous getter such as `player.getId()` has no pending form.

## Start Independent Calls Together

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

Why store both booleans? If you write `(try time.wait()) or (try weather.wait())`, Zig skips the second wait whenever the first check succeeds. Both requests have already started. Waiting separately consumes each result exactly once.

- `ready()` polls without consuming. Avoid a loop that polls continuously.
- `wait()` can return `error.Cancelled` or `error.Consumed`. For a WIT `result`, inspect `.ok` or `.err` separately.
- `cancel()` discards the result and requests cancellation of unfinished work. It cannot reverse an effect already applied.
- A copy of a pending value shares the same operation. Choose one consumer. Keep borrowed arguments valid until completion. Arguments marked **Consumes** transfer when the call starts.

## Let Pumpkin Call You Back

Here the plugin has nothing to do until the server sends back its enchantment list. Schedule a task on load and let `report` pick up where `inspect` left off.

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const tasks = pumpkin.tasks;

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };
pub const metadata: pumpkin.Metadata = .{
    .name = "inspect-enchantments",
    .version = "1.0.0",
};

pub fn onLoad(_: pumpkin.Context) !void {
    _ = tasks.after(.fromTicks(1), inspect, {});
}

fn inspect(server: pumpkin.Server) void {
    tasks.then(server.getAllEnchantmentIdsAsync(), report, server.getMinecraftVersion());
}

fn report(ids: []const []const u8, version: []const u8) void {
    std.log.info("Minecraft {s} has {d} enchantments", .{ version, ids.len });
}

comptime {
    pumpkin.register(@This());
}
```

Call `tasks.then(operation, handler, data)` only in a scheduled task or one of its continuations. It takes the operation and calls `handler(result, data)`. In a command or event, schedule the task **before** starting the operation. See the [delayed greeting](./migration#saved-handles).

The task's arena survives suspension, so the version string is valid in `report`. A pointer to a local variable in `inspect` would outlive its stack frame. Pass values or use the task arena. Other callbacks may change plugin state before the result arrives.

## Make an HTTP Request without Blocking

Add `.permissions = &.{"http.outbound"}` to the metadata and schedule `fetch` in place of `inspect` above. Use a trusted endpoint. Pumpkin handles TLS.

```zig
fn fetch(_: pumpkin.Server) void {
    const request = pumpkin.http.getAsync("https://example.com/", .{ .max_body = 65536 });
    tasks.then(request, received, {});
}

fn received(result: pumpkin.http.AsyncResult, _: void) void {
    const response = result catch |err| {
        std.log.err("GET failed with {t}", .{err});
        return;
    };
    if (!response.ok()) {
        std.log.warn("Unexpected HTTP status {t}", .{response.status});
        return;
    }
    std.log.info("Received {d} bytes", .{response.body.len});
}
```

A transport error and an HTTP error status take different branches. `max_body` bounds the response bytes. It sets no deadline. Copy any data you need after the task finishes.

## Ordering and Cancellation

Independent continuations can complete in either order. Start a dependent operation in the first operation's handler, as in [writing and reading a file](./files#async-files). Even validation errors go through the queue. Your handler runs after `tasks.then` returns.

A repeating task skips ticks while its previous invocation is suspended. Cancelling a suspended task wakes it to release its resources. The SDK lends you the task's server handle for this invocation. Don't call `deinit()` on it. Avoid unbounded reads and keep each task finite. For recurring socket traffic, use [the network helpers](./networking).

For low-level I/O, `pumpkin.wasi` exposes generated Preview 3 imports. Typed futures and byte stream operations can also be passed to `tasks.then`. Keep the buffer alive until the transfer completes and handle partial transfers.

[See when the SDK can run your callback in the same tick](./runtime#task).
