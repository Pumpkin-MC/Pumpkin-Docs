# GameTest in Zig

[Pumpkin 593f95d71](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs) geeft bij `register` en `registerAsync` de fout `not implemented`. Controleer het resultaat voordat je de registratie gebruikt. Het voorbeeld logt de fout en houdt de plugin geladen.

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

`pumpkin.register` exporteert de callbacks. De ID van `pumpkin.handlerId` bevat geen typegegevens. Kies de juiste functie voor elk record.

| `pumpkin.gametest` | Zig |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

De entiteit is alleen tijdens de aanroep geleend. Controleer op ondersteunde servers het resultaat van `idle` of `until` voordat je één keer `try future.wait()` aanroept.
