# GameTest in Zig

[Pumpkin 593f95d71](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs) liefert für `register` und `registerAsync` den Fehler `not implemented`. Prüfe das Ergebnis, bevor du den Registrierungswert verwendest. Das Beispiel protokolliert den Fehler und lässt das Plugin geladen.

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

`pumpkin.register` exportiert die Rückrufe. Die ID aus `pumpkin.handlerId` enthält keine Typinformation. Verwende die passende Signatur.

| `pumpkin.gametest` | Zig |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

Die Entität ist nur für den Aufruf geliehen. Auf unterstützten Servern prüfe bei `idle` und `until` zuerst das Ergebnis und rufe anschließend einmal `try future.wait()` auf.
