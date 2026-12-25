# GameTest 綁定

如果你在日誌中看到 `gametest.register not implemented`，表示該呼叫已經到達 Pumpkin。在變更回呼之前，請先檢查伺服器修訂版本。

> [!WARNING] 警告
> 在 [Pumpkin 修訂版本 `593f95d71`](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs) 中，`register` 和 `registerAsync` 會傳回實作錯誤。範例會記錄該錯誤，並讓插件保持載入狀態。

## 註冊回呼

把函式指標傳給 `pumpkin.handlerId`，並把該 ID 放入對應的回呼記錄中。在使用註冊建構器之前，請先檢查 WIT 結果。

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

整數 ID 並不編碼 Zig 函式簽名。請將其與該方法預期的記錄匹配。

| `pumpkin.gametest` 中的記錄 | 處理函式 |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

謂詞會在呼叫期間借用其實體。絕不要保存或釋放該控制代碼。`registerAsync` 指的是直接傳回 WIT 結果的 GameTest 註冊方法。在實作了 `idle` 或 `until` 的主機上，先檢查結果，再對傳回的 unit future 呼叫一次 `try future.wait()`。關於獨立的任務 API，請參見[非同步呼叫](./async)。
