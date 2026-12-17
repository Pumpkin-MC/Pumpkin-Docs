# GameTest 繫結

如果記錄中出現 `gametest.register not implemented`，說明調用已到達 Pumpkin。修改回調之前，請先檢查伺服器使用的版本。

> [!WARNING] 警告
> 在 [Pumpkin 版本 `6f6321a82`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-wasm-host/src/gametest.rs) 中，`register` 和 `registerAsync` 會返回未實現的錯誤。下面的範例會將錯誤寫入記錄，並讓插件保持載入狀態。

## 註冊回調

將函數指針傳給 `pumpkin.handlerId`，再把得到的 ID 放入對應的回調記錄中。使用註冊構建器之前，請先檢查 WIT 返回的結果。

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

## 回調簽名

整數 ID 不包含 Zig 函數的簽名資訊。請確保函數簽名與方法要求的記錄類型相匹配。

| `pumpkin.gametest` 中的記錄 | 處理函數 |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

謂詞函數只在調用期間借用實體。請勿儲存或釋放該句柄。`registerAsync` 是一個直接返回 WIT 結果的 GameTest 註冊方法。如果宿主實作了 `idle` 或 `until`，請先檢查返回結果，再對返回的無值 future 調用一次 `try future.wait()`。有關獨立的任務 API，請參閱[非同步調用](./async)。
