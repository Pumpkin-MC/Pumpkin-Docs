# 同步和异步调用

如果要立即判断权限，继续使用 `player.hasPermission(node)`。异步 WIT 导入还提供以 `Async` 结尾的方法。`player.getId()` 等同步方法只有直接调用形式。

## 同时发起两次权限查询

玩家能使用 `/time` 或 `/weather` 中的至少一条命令吗？两项权限互相独立，可以先发起两次查询，再等待结果。

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

两次调用都会立即开始。先取回两个结果，再用 `or` 合并，避免短路跳过第二次等待。`ready()` 只查询状态，`wait()` 等待并消耗结果。复制操作不会创建第二个请求。除了 `error.Cancelled` 和 `error.Consumed`，还要检查 WIT 结果中的 `.ok` 和 `.err`。`cancel()` 无法撤销已生效的操作。借用的句柄要保留到操作结束，标有 **Consumes** 的参数在开始时移交。

## 等待结果时让服务器处理其他回调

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

只在定时任务或后续回调中调用 `tasks.then`。处理函数依次收到结果和附加数据。从事件中把 UUID 传给 `tasks.after`，在任务中发起请求。等待期间任务的内存仍然有效，局部变量的地址则可能失效。上一次执行还没结束时，重复任务会跳过对应的刻。取消等待中的任务时，SDK 会唤醒任务以释放资源。服务器句柄只在本次执行期间借用，请勿对它调用 `deinit()`。

## HTTP 和文件

在元数据中加入 `.permissions = &.{"http.outbound"}`，把上面的 `inspect` 换成 `fetch`。服务器负责 TLS。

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

分别检查传输错误和 HTTP 状态码。`max_body` 限制响应大小。读取文件用 `pumpkin.files.readAsync(path, limit)` 和 `fs.read.data`，写入用 `writeAsync(path, bytes)` 和 `fs.write.data`。结果分别为 `pumpkin.files.Error![]const u8` 和 `pumpkin.files.Error!void`。这些操作在调用 `tasks.then` 时开始。即使输入无效，回调也要等 `tasks.then` 返回后才会执行。写入会清空原文件，等写入成功后再读取。

[什么情况下回调会在同一刻执行？](./runtime#task)
