# GameTest 绑定

如果日志中出现 `gametest.register not implemented`，说明调用已到达 Pumpkin。修改回调之前，请先检查服务器使用的版本。

> [!WARNING] 警告
> 在 [Pumpkin 版本 `6f6321a82`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-wasm-host/src/gametest.rs) 中，`register` 和 `registerAsync` 会返回未实现的错误。下面的示例会将错误写入日志，并让插件保持加载状态。

## 注册回调

将函数指针传给 `pumpkin.handlerId`，再把得到的 ID 放入对应的回调记录中。使用注册构建器之前，请先检查 WIT 返回的结果。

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

整数 ID 不包含 Zig 函数的签名信息。请确保函数签名与方法要求的记录类型相匹配。

| `pumpkin.gametest` 中的记录 | 处理函数 |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

谓词函数只在调用期间借用实体。请勿保存或释放该句柄。`registerAsync` 是一个直接返回 WIT 结果的 GameTest 注册方法。如果宿主实现了 `idle` 或 `until`，请先检查返回结果，再对返回的无值 future 调用一次 `try future.wait()`。有关独立的任务 API，请参阅[异步调用](./async)。
