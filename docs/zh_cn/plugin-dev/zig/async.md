# 同步和异步调用

玩家能否使用 `/time` 或 `/weather`？Pumpkin 会为每条命令单独检查权限。两项检查互不依赖，可以同时发起。如果你只需要立即得到一个答案，请使用 `player.hasPermission(node)`。

| 形式 | 工作何时开始 | 如何接收结果 |
| --- | --- | --- |
| `player.hasPermission(node)` | 立即开始 | 调用返回一个 `bool`。 |
| `player.hasPermissionAsync(node)` | 立即开始 | 消费一个 `pumpkin.abi.Pending(bool)`。 |
| `pumpkin.files.readAsync(path, limit)` 或 `pumpkin.http.getAsync(url, options)` | 附加到任务时 | 后续回调收到一个错误联合类型。 |

只有异步 WIT 导入才同时拥有直接方法和 `Async` 方法。请查看生成的签名。像 `player.getId()` 这样的同步 getter 没有 pending 形式。

## 同时发起相互独立的调用

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

为什么要保存两个布尔值？如果你写的是 `(try time.wait()) or (try weather.wait())`，那么第一个检查成功时，Zig 会跳过第二次等待。但此时两个请求都已经开始了。分别等待可以确保每个结果恰好被消费一次。

- `ready()` 只轮询，不消费结果。避免在循环中持续轮询。
- `wait()` 可能返回 `error.Cancelled` 或 `error.Consumed`。对于 WIT 的 `result`，请分别检查 `.ok` 或 `.err`。
- `cancel()` 会丢弃结果，并请求取消尚未完成的工作。它无法撤销已经生效的影响。
- pending 值的副本共享同一个操作。请只选择一个消费者。借用的参数必须在操作完成前保持有效。标有 **Consumes** 的参数会在调用开始时移交所有权。

## 让 Pumpkin 回调你

在这个示例中，服务器返回附魔列表之前，插件无事可做。在加载时调度一个任务，让 `report` 接着 `inspect` 的进度继续。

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

只有在已调度任务或其后续回调中才能调用 `tasks.then(operation, handler, data)`。它接收操作，并调用 `handler(result, data)`。在命令或事件中，请在开始操作**之前**调度任务。参见[延迟问候](./migration#saved-handles)。

任务所在的 arena 在挂起期间仍然有效，因此版本字符串在 `report` 中可用。指向 `inspect` 中局部变量的指针会比其栈帧存活得更久。请传递值，或使用任务 arena。在结果到达之前，其他回调可能会改变插件状态。

## 发起不阻塞的 HTTP 请求

在元数据中加入 `.permissions = &.{"http.outbound"}`，并把上面示例中的 `inspect` 换成 `fetch` 来调度。请使用受信任的端点。Pumpkin 负责处理 TLS。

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

传输错误和 HTTP 错误状态会走不同的分支。`max_body` 限制响应的字节数，但它不会设置截止时间。任务结束后，请复制你需要的任何数据。

## 顺序与取消

相互独立的后续回调可能以任意顺序完成。请在第一个操作的处理函数中发起依赖它的操作，正如[写入和读取文件](./files#async-files)所示。即使是验证错误也会经过队列。你的处理函数会在 `tasks.then` 返回之后运行。

重复任务在上一次执行处于挂起状态时会跳过相应的刻。取消一个挂起的任务会唤醒它，以释放其资源。对于此次执行，SDK 会把该任务的服务器句柄借给你。不要对它调用 `deinit()`。避免无界读取，并让每个任务都是有限的。对于持续的套接字流量，请使用[网络辅助函数](./networking)。

对于底层 I/O，`pumpkin.wasi` 公开了生成的 Preview 3 导入。带类型的 future 和字节流操作也可以传给 `tasks.then`。请让缓冲区保持存活直到传输完成，并处理部分传输。

[查看 SDK 何时能在同一刻运行你的回调](./runtime#task)。
