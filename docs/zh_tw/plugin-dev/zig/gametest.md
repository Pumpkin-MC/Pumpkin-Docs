# GameTest 繫結

如果記錄中出現 `gametest.register not implemented`，說明呼叫已到達 Pumpkin。修改回呼之前，請先檢查伺服器使用的版本。

> [!WARNING] 警告
> 在 [Pumpkin 版本 `6f6321a82`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-wasm-host/src/gametest.rs) 中，`register` 和 `registerAsync` 會傳回未實現的錯誤。下面的範例會將錯誤寫入記錄，並讓插件保持載入狀態。

## 註冊回呼

將函式指標傳給 `pumpkin.handlerId`，再把得到的 ID 放入對應的回呼記錄中。使用註冊建構器之前，請先檢查 WIT 傳回的結果。

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const gt = pumpkin.gametest;

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };
pub const metadata: pumpkin.Metadata = .{
    .name = "gametest-probe",
    .version = "1.0.0",
};

pub fn onLoad(_: pumpkin.Context) !void {
    const registration = gt.register("example", "smoke", .{ .id = pumpkin.handlerId(&smoke) });
    switch (registration) {
        .err => |reason| std.log.warn("GameTest unavailable: {s}", .{reason}),
        .ok => std.log.info("Registered example.smoke", .{}),
    }
}

fn smoke(t: gt.Test) void {
    switch (t.succeed()) {
        .err => |reason| std.log.err("GameTest failed: {s}", .{reason}),
        .ok => {},
    }
}

comptime {
    pumpkin.register(@This());
}
```

## 回呼簽名

整數 ID 不包含 Zig 函式的簽名資訊。請確保函式簽名與方法要求的記錄型別相匹配。

| `pumpkin.gametest` 中的記錄 | 處理函式 |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

謂詞函式只在呼叫期間借用實體。請勿儲存或釋放該控制代碼。`registerAsync` 是一個直接傳回 WIT 結果的 GameTest 註冊方法。如果宿主實作了 `idle` 或 `until`，請先檢查傳回結果，再對傳回的無值 future 呼叫一次 `try future.wait()`。有關獨立的任務 API，請參閱[非同步呼叫](./async)。
