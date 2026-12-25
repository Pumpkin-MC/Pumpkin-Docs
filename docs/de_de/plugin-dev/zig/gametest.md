# GameTest bindings

If you see `gametest.register not implemented` in the log, the call reached Pumpkin. Check the server revision before changing your callback.

> [!WARNING]
> In [Pumpkin revision `593f95d71`](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs), `register` and `registerAsync` return an implementation error. The example logs that error and leaves the plugin loaded.

## Register a callback

Pass a function pointer to `pumpkin.handlerId` and put the ID in the matching callback record. Check the WIT result before using a registration builder.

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

## Callback signatures

The integer ID does not encode the Zig function signature. Match it to the record expected by the method.

| Record in `pumpkin.gametest` | Handler |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

The predicate borrows its entity for the duration of the call. Never save or release that handle. `registerAsync` names a GameTest registration method returning a WIT result directly. On hosts implementing `idle` or `until`, check the result before calling `try future.wait()` once on the returned unit future. See [Async calls](./async) for the separate task API.
