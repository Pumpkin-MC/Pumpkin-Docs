# GameTest 绑定

如果你在日志中看到 `gametest.register not implemented`，说明该调用已经到达 Pumpkin。在更改回调之前，请先检查服务器修订版本。

> [!WARNING] 警告
> 在 [Pumpkin 修订版本 `593f95d71`](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs) 中，`register` 和 `registerAsync` 会返回实现错误。示例会记录该错误，并让插件保持加载状态。

## 注册回调

把函数指针传给 `pumpkin.handlerId`，并把该 ID 放入对应的回调记录中。在使用注册构建器之前，请先检查 WIT 结果。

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

## 回调签名

整数 ID 并不编码 Zig 函数签名。请将其与该方法期望的记录匹配。

| `pumpkin.gametest` 中的记录 | 处理函数 |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

谓词会在调用期间借用其实体。绝不要保存或释放该句柄。`registerAsync` 指的是一个直接返回 WIT 结果的 GameTest 注册方法。在实现了 `idle` 或 `until` 的主机上，先检查结果，再对返回的 unit future 调用一次 `try future.wait()`。关于独立的任务 API，请参见[异步调用](./async)。
