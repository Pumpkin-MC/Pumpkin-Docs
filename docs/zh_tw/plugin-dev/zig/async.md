# 同步和非同步呼叫

如果要立即判斷權限，繼續使用 `player.hasPermission(node)`。非同步 WIT 匯入還提供以 `Async` 結尾的方法。`player.getId()` 等同步方法只有直接呼叫形式。

## 同時發起兩次權限查詢

玩家可以使用 `/time` 或 `/weather` 其中至少一個指令嗎？兩個權限互相獨立，可以先發出兩次查詢，再等待結果。

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

兩次呼叫都會立即開始。先取回兩個結果，再用 `or` 合併，避免短路跳過第二次等待。`ready()` 只查詢狀態，`wait()` 等待並消耗結果。複製操作不會建立第二個請求。除了 `error.Cancelled` 和 `error.Consumed`，還要檢查 WIT 結果中的 `.ok` 和 `.err`。`cancel()` 無法撤銷已生效的操作。借用的控制代碼要保留到操作結束，標有 **Consumes** 的參數在開始時移交。

## 等待結果時讓伺服器處理其他回呼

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

只在排程任務或後續回呼中呼叫 `tasks.then`。處理函式依次收到結果和附加資料。從事件中把 UUID 傳給 `tasks.after`，在任務中發起請求。等待期間任務的記憶體仍然有效，局部變量的地址則可能失效。上一次執行還沒結束時，重復任務會跳過對應的刻。取消等待中的任務時，SDK 會喚醒任務以釋放資源。伺服器控制代碼只在本次執行期間借用，請勿對它呼叫 `deinit()`。

## HTTP 和檔案

在中繼資料中加入 `.permissions = &.{"http.outbound"}`，把上面的 `inspect` 換成 `fetch`。伺服器負責 TLS。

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

分別檢查傳輸錯誤和 HTTP 狀態碼。`max_body` 限制回應大小。讀取檔案用 `pumpkin.files.readAsync(path, limit)` 和 `fs.read.data`，寫入用 `writeAsync(path, bytes)` 和 `fs.write.data`。結果分別為 `pumpkin.files.Error![]const u8` 和 `pumpkin.files.Error!void`。這些操作在呼叫 `tasks.then` 時開始。即使輸入無效，回呼也要等 `tasks.then` 回傳後才會執行。寫入會清空原檔案，等寫入成功後再讀取。

[什麼情況下回呼會在同一刻執行？](./runtime#task)
