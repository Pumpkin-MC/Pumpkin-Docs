# 同步與非同步呼叫

玩家可以使用 `/time` 或 `/weather` 嗎？Pumpkin 會為每條指令分別檢查權限。兩項檢查互不依賴，可以同時發起。如果你只需要立即得到一個答案，請使用 `player.hasPermission(node)`。

| 形式 | 工作何時開始 | 如何接收結果 |
| --- | --- | --- |
| `player.hasPermission(node)` | 立即開始 | 呼叫傳回一個 `bool`。 |
| `player.hasPermissionAsync(node)` | 立即開始 | 消費一個 `pumpkin.abi.Pending(bool)`。 |
| `pumpkin.files.readAsync(path, limit)` 或 `pumpkin.http.getAsync(url, options)` | 附加到任務時 | 後續回呼收到一個錯誤聯集型別。 |

只有非同步 WIT 匯入才同時擁有直接方法和 `Async` 方法。請查看產生的簽名。像 `player.getId()` 這樣的同步 getter 沒有 pending 形式。

## 同時發起相互獨立的呼叫

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

為什麼要保存兩個布林值？如果你寫的是 `(try time.wait()) or (try weather.wait())`，那麼第一個檢查成功時，Zig 會跳過第二次等待。但此時兩個請求都已經開始了。分別等待可以確保每個結果恰好被消費一次。

- `ready()` 只輪詢，不消費結果。避免在迴圈中持續輪詢。
- `wait()` 可能傳回 `error.Cancelled` 或 `error.Consumed`。對於 WIT 的 `result`，請分別檢查 `.ok` 或 `.err`。
- `cancel()` 會捨棄結果，並請求取消尚未完成的工作。它無法撤銷已經生效的影響。
- pending 值的副本共享同一個操作。請只選擇一個消費者。借用的參數必須在操作完成前保持有效。標有 **Consumes** 的參數會在呼叫開始時移交所有權。

## 讓 Pumpkin 回呼你

在這個範例中，伺服器傳回附魔列表之前，插件無事可做。在載入時排程一個任務，讓 `report` 接著 `inspect` 的進度繼續。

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

只有在已排程任務或其後續回呼中才能呼叫 `tasks.then(operation, handler, data)`。它接收操作，並呼叫 `handler(result, data)`。在指令或事件中，請在開始操作**之前**排程任務。參見[延遲問候](./migration#saved-handles)。

任務所在的 arena 在懸掛期間仍然有效，因此版本字串在 `report` 中可用。指向 `inspect` 中區域變數的指標會比其堆疊框架存活得更久。請傳遞值，或使用任務 arena。在結果到達之前，其他回呼可能會改變插件狀態。

## 發起不阻塞的 HTTP 請求

在元資料中加入 `.permissions = &.{"http.outbound"}`，並把上面範例中的 `inspect` 換成 `fetch` 來排程。請使用受信任的端點。Pumpkin 負責處理 TLS。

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

傳輸錯誤和 HTTP 錯誤狀態會走不同的分支。`max_body` 限制回應的位元組數，但它不會設定截止時間。任務結束後，請複製你需要的任何資料。

## 順序與取消

相互獨立的後續回呼可能以任意順序完成。請在第一個操作的處理函式中發起依賴它的操作，正如[寫入和讀取檔案](./files#async-files)所示。即使是驗證錯誤也會經過佇列。你的處理函式會在 `tasks.then` 傳回之後執行。

重複任務在上一次執行處於懸掛狀態時會跳過相應的刻。取消一個懸掛中的任務會喚醒它，以釋放其資源。對於此次執行，SDK 會把該任務的伺服器控制代碼借給你。不要對它呼叫 `deinit()`。避免無界讀取，並讓每個任務都是有限的。對於持續的套接字流量，請使用[網路輔助函式](./networking)。

對於底層 I/O，`pumpkin.wasi` 公開了產生的 Preview 3 匯入。帶型別的 future 和位元組串流操作也可以傳給 `tasks.then`。請讓緩衝區保持存活直到傳輸完成，並處理部分傳輸。

[查看 SDK 何時能在同一刻執行你的回呼](./runtime#task)。
