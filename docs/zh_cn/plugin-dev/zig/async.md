# 同步和异步调用

玩家能用 `/time` 或 `/weather` 吗？Pumpkin 会分别检查这两条命令的权限。两项检查互不依赖，可以同时发起。如果只需要立即得到一项检查的结果，直接调用 `player.hasPermission(node)` 即可。

| 调用方式 | 操作何时开始 | 如何获取结果 |
| --- | --- | --- |
| `player.hasPermission(node)` | 立即开始 | 调用直接返回 `bool` 值。 |
| `player.hasPermissionAsync(node)` | 立即开始 | 从 `pumpkin.abi.Pending(bool)` 中取出结果，只能取一次。 |
| `pumpkin.files.readAsync(path, limit)` 或 `pumpkin.http.getAsync(url, options)` | 交给任务时 | 后续回调收到一个错误联合类型的值。 |

只有异步 WIT 导入同时提供直接调用和以 `Async` 结尾的方法。请查看生成的函数签名。像 `player.getId()` 这样的同步方法没有返回待处理结果的版本。

## 同时发起互不依赖的调用

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

为什么要先保存两个布尔值？如果写成 `(try time.wait()) or (try weather.wait())`，第一项检查通过时，Zig 就会跳过第二次等待。但两个请求都已经发出。分开等待可以保证每个结果都恰好取用一次。

- `ready()` 只查询状态，不会取走结果。请避免在循环中不停轮询。
- `wait()` 可能返回 `error.Cancelled` 或 `error.Consumed`。如果 WIT 返回的是 `result`，还要单独检查 `.ok` 或 `.err`。
- `cancel()` 会丢弃结果，并请求取消尚未完成的操作。已经生效的操作无法撤销。
- 复制待处理的值后，两个副本仍指向同一项操作。只能由一处取用结果。借用的参数必须在操作结束前保持有效。标有 **Consumes** 的参数在调用开始时就会移交所有权。

## 让 Pumpkin 在结果就绪时执行回调

本例中的插件要等服务器返回附魔列表才能继续处理。插件加载时先安排一项任务，等列表就绪后，由 `report` 接着处理 `inspect` 发起的查询。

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

只能在定时任务或其后续回调中调用 `tasks.then(operation, handler, data)`。它接管这项操作，并在结果就绪后调用 `handler(result, data)`。在命令或事件处理函数中，要**先安排任务**，再在任务中发起操作。参见[延迟发送欢迎消息](./migration#saved-handles)。

任务挂起时，其内存分配区（arena）会保留，因此 `report` 仍可使用版本字符串。指向 `inspect` 局部变量的指针则会在函数返回后失效。请按值传递数据，或使用任务的内存分配区。在结果返回之前，其他回调可能已修改插件状态。

## 发起非阻塞 HTTP 请求

在元数据中加入 `.permissions = &.{"http.outbound"}`，并将上面安排的任务从 `inspect` 改为 `fetch`。请使用可信的服务地址。Pumpkin 会处理 TLS。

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

传输错误和 HTTP 错误状态码分别由不同的分支处理。`max_body` 限制响应体的字节数，不能用来设置超时。任务结束后还要使用的数据，请提前复制。

## 执行顺序与取消操作

互不依赖的回调可能以任意顺序完成。如果后续操作依赖前一个结果，请在第一个操作的回调中启动它，参见[先写入再读取文件](./files#async-files)。即使参数验证失败，错误也会进入队列。处理函数要等 `tasks.then` 返回后才会执行。

重复任务的上一次执行仍处于挂起状态时，调度器会跳过这期间的游戏刻。取消挂起的任务时，SDK 会唤醒它以释放资源。SDK 只在本次执行期间借出任务的服务器句柄，请勿对它调用 `deinit()`。限制每次读取的数据量，确保每项任务都能结束。需要持续收发套接字数据时，请使用[网络辅助函数](./networking)。

需要底层 I/O 时，可通过 `pumpkin.wasi` 使用生成的 Preview 3 导入。带类型的 future 和字节流操作也可以交给 `tasks.then`。传输完成前要保持缓冲区有效，并处理只传输部分数据的情况。

[了解 SDK 何时能在同一个游戏刻内执行回调](./runtime#task)。
