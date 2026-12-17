# 同步和非同步呼叫

玩家能用 `/time` 或 `/weather` 嗎？Pumpkin 會分別檢查這兩條指令的權限。兩項檢查互不依賴，可以同時發起。如果只需要立即得到一項檢查的結果，直接呼叫 `player.hasPermission(node)` 即可。

| 呼叫方式 | 操作何時開始 | 如何取得結果 |
| --- | --- | --- |
| `player.hasPermission(node)` | 立即開始 | 呼叫直接回傳 `bool` 值。 |
| `player.hasPermissionAsync(node)` | 立即開始 | 從 `pumpkin.abi.Pending(bool)` 中取出結果，只能取一次。 |
| `pumpkin.files.readAsync(path, limit)` 或 `pumpkin.http.getAsync(url, options)` | 交給任務時 | 後續回呼收到一個錯誤聯集型別的值。 |

只有非同步 WIT 匯入同時提供直接呼叫和以 `Async` 結尾的方法。請檢視產生的函式簽名。像 `player.getId()` 這樣的同步方法沒有回傳待處理結果的版本。

## 同時發起互不依賴的呼叫

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

為什麼要先儲存兩個布林值？如果寫成 `(try time.wait()) or (try weather.wait())`，第一項檢查通過時，Zig 就會跳過第二次等待。但兩個請求都已經發出。分開等待可以保證每個結果都恰好取用一次。

- `ready()` 只查詢狀態，不會取走結果。請避免在迴圈中不停輪詢。
- `wait()` 可能回傳 `error.Cancelled` 或 `error.Consumed`。如果 WIT 回傳的是 `result`，還要單獨檢查 `.ok` 或 `.err`。
- `cancel()` 會丟棄結果，並請求取消尚未完成的操作。已經生效的操作無法撤銷。
- 複製待處理的值後，兩個副本仍指向同一項操作。只能由一處取用結果。借用的引數必須在操作結束前保持有效。標有 **Consumes** 的引數在呼叫開始時就會移交所有權。

## 讓 Pumpkin 在結果就緒時執行回呼

本例中的插件要等伺服器回傳附魔清單才能繼續處理。插件載入時先安排一項任務，等清單就緒後，由 `report` 接著處理 `inspect` 發起的查詢。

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

只能在排程任務或其後續回呼中呼叫 `tasks.then(operation, handler, data)`。它接管這項操作，並在結果就緒後呼叫 `handler(result, data)`。在指令或事件處理函式中，要**先安排任務**，再在任務中發起操作。參見[延遲傳送歡迎訊息](./migration#saved-handles)。

任務暫停時，其記憶體配置區（arena）會保留，因此 `report` 仍可使用版本字串。指向 `inspect` 區域變數的指標則會在函式回傳後失效。請按值傳遞資料，或使用任務的記憶體配置區。在結果回傳之前，其他回呼可能已修改插件狀態。

## 發起非阻塞 HTTP 請求

在中繼資料中加入 `.permissions = &.{"http.outbound"}`，並將上面安排的任務從 `inspect` 改為 `fetch`。請使用可信的服務位址。Pumpkin 會處理 TLS。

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

傳輸錯誤和 HTTP 錯誤狀態碼分別由不同的分支處理。`max_body` 限制回應主體的位元組數，不能用來設定逾時。任務結束後還要使用的資料，請提前複製。

## 執行順序與取消操作

互不依賴的回呼可能以任意順序完成。如果後續操作依賴前一個結果，請在第一個操作的回呼中啟動它，參見[先寫入再讀取檔案](./files#async-files)。即使引數驗證失敗，錯誤也會進入佇列。處理函式要等 `tasks.then` 回傳後才會執行。

重複任務的上一次執行仍處於暫停狀態時，排程器會跳過這期間的遊戲刻。取消暫停的任務時，SDK 會喚醒它以釋放資源。SDK 只在本次執行期間借出任務的伺服器控制代碼，請勿對它呼叫 `deinit()`。限制每次讀取的資料量，確保每項任務都能結束。需要持續收發通訊端資料時，請使用[網路輔助函式](./networking)。

需要底層 I/O 時，可透過 `pumpkin.wasi` 使用產生的 Preview 3 匯入。帶型別的 future 和位元組流操作也可以交給 `tasks.then`。傳輸完成前要保持緩衝區有效，並處理只傳輸部分資料的情況。

[瞭解 SDK 何時能在同一個遊戲刻內執行回呼](./runtime#task)。
