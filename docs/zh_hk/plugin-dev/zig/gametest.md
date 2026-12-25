# GameTest 綁定

如果你在日誌中看到 `gametest.register not implemented`，說明該調用已經到達 Pumpkin。在更改回調之前，請先檢查伺服器修訂版本。

> [!WARNING] 警告
> 在 [Pumpkin 修訂版本 `593f95d71`](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs) 中，`register` 和 `registerAsync` 會返回實現錯誤。示例會記錄該錯誤，並讓插件保持載入狀態。

## 註冊回調

把函數指標傳給 `pumpkin.handlerId`，並把該 ID 放入對應的回調記錄中。在使用註冊構建器之前，請先檢查 WIT 結果。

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

整數 ID 並不編碼 Zig 函數簽名。請將其與該方法期望的記錄匹配。

| `pumpkin.gametest` 中的記錄 | 處理函數 |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

謂詞會在調用期間借用其實體。絕不要儲存或釋放該句柄。`registerAsync` 指的是一個直接返回 WIT 結果的 GameTest 註冊方法。在實現了 `idle` 或 `until` 的主機上，先檢查結果，再對返回的 unit future 調用一次 `try future.wait()`。關於獨立的任務 API，請參見[非同步調用](./async)。
