# Zig の GameTest

[Pumpkin 593f95d71](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs) の `register` と `registerAsync` は `not implemented` を返します。登録結果を確認してから使用してください。この例はエラーを記録し、プラグインを有効なままにします。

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

`pumpkin.register` がコールバックをエクスポートします。`pumpkin.handlerId` の ID に型情報は含まれません。各レコードに合う関数を指定してください。

| `pumpkin.gametest` | Zig |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

エンティティの借用は呼び出し中だけ有効です。対応サーバーでは `idle` または `until` の結果を確認し、成功時に `try future.wait()` を一度呼びます。
